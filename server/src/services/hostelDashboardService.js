import { Hostel } from '../models/Hostel.js';
import { Room } from '../models/Room.js';
import { HostelApplication } from '../models/HostelApplication.js';
import { RoomAllocation } from '../models/RoomAllocation.js';
import { Complaint } from '../models/Complaint.js';
import { MaintenanceRequest } from '../models/MaintenanceRequest.js';

export const getHostelDashboardData = async () => {
  const [hostels, rooms, applications, activeAllocations, complaints, maintenance] =
    await Promise.all([
      Hostel.find().lean(),
      Room.find().populate('hostelId', 'code name').lean(),
      HostelApplication.find().lean(),
      RoomAllocation.find({ status: 'ACTIVE' }).lean(),
      Complaint.find().lean(),
      MaintenanceRequest.find().lean(),
    ]);

  const totalBeds = rooms.reduce((sum, r) => sum + (r.capacity || 0), 0);
  const occupiedBeds = rooms.reduce((sum, r) => sum + (r.occupiedBeds || 0), 0);
  const availableBeds = Math.max(0, totalBeds - occupiedBeds);

  const pendingApplications = applications.filter((a) => a.status === 'PENDING').length;
  const approvedApplications = applications.filter(
    (a) => a.status === 'APPROVED' || a.status === 'ALLOCATED'
  ).length;
  const pendingComplaints = complaints.filter(
    (c) => c.status === 'OPEN' || c.status === 'IN_PROGRESS'
  ).length;

  const hostelOccupancyChart = hostels.map((h) => {
    const hRooms = rooms.filter((r) => {
      const hId = r.hostelId?._id ? r.hostelId._id.toString() : r.hostelId?.toString();
      return hId === h._id.toString();
    });
    const cap = hRooms.reduce((acc, r) => acc + r.capacity, 0);
    const occ = hRooms.reduce((acc, r) => acc + r.occupiedBeds, 0);
    return {
      name: h.code,
      fullName: h.name,
      occupied: occ,
      available: Math.max(0, cap - occ),
    };
  });

  const recentActivities = [
    ...applications.slice(0, 4).map((a) => ({
      id: `app-${a._id}`,
      type: 'APPLICATION',
      summary: `Application (${a.preferredRoomType}) — ${a.status}`,
      createdAt: a.createdAt,
    })),
    ...complaints.slice(0, 4).map((c) => ({
      id: `cmp-${c._id}`,
      type: 'COMPLAINT',
      summary: `${c.category}: ${c.subject} — ${c.status}`,
      createdAt: c.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 6);

  return {
    metrics: {
      totalHostels: hostels.length,
      totalRooms: rooms.length,
      totalBeds,
      occupiedBeds,
      availableBeds,
      activeAllocationsCount: activeAllocations.length,
      pendingApplications,
      approvedApplications,
      pendingComplaints,
      openMaintenance: maintenance.filter((m) => m.status !== 'COMPLETED' && m.status !== 'CANCELLED')
        .length,
    },
    hostelOccupancyChart,
    recentActivities,
  };
};

export const getHostelReportsData = async () => {
  const hostels = await listHostelsWithOccupancyReport();
  const rooms = await Room.find()
    .populate('hostelId', 'code name')
    .sort({ roomNumber: 1 })
    .lean();

  const availableRooms = rooms
    .filter((r) => r.status !== 'MAINTENANCE' && r.occupiedBeds < r.capacity)
    .map((r) => ({
      _id: r._id,
      hostelName: r.hostelId?.name || '—',
      roomNumber: r.roomNumber,
      roomType: r.roomType,
      capacity: r.capacity,
      occupiedBeds: r.occupiedBeds,
      availableBeds: Math.max(0, r.capacity - r.occupiedBeds),
      status: r.status,
    }));

  return {
    generatedAt: new Date().toISOString(),
    occupancyReport: hostels,
    roomAvailabilityReport: availableRooms,
  };
};

const listHostelsWithOccupancyReport = async () => {
  const hostels = await Hostel.find().sort({ code: 1 }).lean();
  const rooms = await Room.find().lean();

  return hostels.map((h) => {
    const hRooms = rooms.filter((r) => r.hostelId.toString() === h._id.toString());
    const totalBeds = hRooms.reduce((sum, r) => sum + r.capacity, 0);
    const occupiedBeds = hRooms.reduce((sum, r) => sum + r.occupiedBeds, 0);
    const availableBeds = Math.max(0, totalBeds - occupiedBeds);
    const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

    return {
      _id: h._id,
      code: h.code,
      name: h.name,
      genderType: h.genderType,
      status: h.status,
      totalRooms: hRooms.length,
      totalBeds,
      occupiedBeds,
      availableBeds,
      occupancyRate,
    };
  });
};