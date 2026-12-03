import { useCallback, useEffect, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ErrorState } from '../../components/ui/ErrorState';
import { useToast } from '../../components/ui/ToastProvider';
import { hostelService } from '../../services/hostelService';

export function HostelOperationsPage() {
  const { notify } = useToast();
  const [hostels, setHostels] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [applications, setApplications] = useState([]);
  const [allocations, setAllocations] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [roomSearch, setRoomSearch] = useState('');
  const [roomTypeFilter, setRoomTypeFilter] = useState('');

  const [hostelForm, setHostelForm] = useState({
    code: '',
    name: '',
    genderType: 'MALE',
    location: '',
    wardenName: '',
  });
  const [roomForm, setRoomForm] = useState({
    hostelId: '',
    roomNumber: '',
    floor: 1,
    roomType: 'DOUBLE',
    capacity: 2,
  });
  const [allocForm, setAllocForm] = useState({
    studentId: '',
    roomId: '',
    bedNumber: 1,
    applicationId: '',
  });
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [hList, rList, appList, allocList, trList] = await Promise.all([
        hostelService.getHostels(),
        hostelService.getRooms({ search: roomSearch, roomType: roomTypeFilter }),
        hostelService.getAllApplications(),
        hostelService.getAllocations(),
        hostelService.getAllTransferRequests(),
      ]);
      setHostels(hList);
      setRooms(rList);
      setApplications(appList);
      setAllocations(allocList);
      setTransfers(trList);

      if (hList.length && !roomForm.hostelId) {
        setRoomForm((prev) => ({ ...prev, hostelId: hList[0]._id }));
      }
      if (rList.length && !allocForm.roomId) {
        setAllocForm((prev) => ({ ...prev, roomId: rList[0]._id }));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load hostel operations.');
    } finally {
      setLoading(false);
    }
  }, [roomSearch, roomTypeFilter, roomForm.hostelId, allocForm.roomId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateHostel = async (e) => {
    e.preventDefault();
    try {
      await hostelService.createHostel(hostelForm);
      setHostelForm({ code: '', name: '', genderType: 'MALE', location: '', wardenName: '' });
      notify('Hostel created.', 'success');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to create hostel.', 'error');
    }
  };

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    try {
      await hostelService.createRoom(roomForm);
      setRoomForm((prev) => ({ ...prev, roomNumber: '' }));
      notify('Room created with bed capacity tracking.', 'success');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to create room.', 'error');
    }
  };

  const handleAppDecision = async (id, decision) => {
    try {
      await hostelService.decideApplication(id, { decision });
      notify(`Application marked ${decision}.`, 'success');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to update application.', 'error');
    }
  };

  const handleAllocate = async (e) => {
    e.preventDefault();
    try {
      await hostelService.allocateRoom({
        studentId: allocForm.studentId.trim(),
        roomId: allocForm.roomId,
        bedNumber: Number(allocForm.bedNumber),
        applicationId: allocForm.applicationId.trim() || null,
      });
      setAllocForm((prev) => ({ ...prev, studentId: '', applicationId: '' }));
      notify('Room & bed allocated in database transaction.', 'success');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Allocation failed.', 'error');
    }
  };

  const confirmCancelAllocation = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await hostelService.cancelAllocation(cancelTarget._id, {
        endReason: 'Cancelled by hostel administrator',
      });
      notify('Allocation cancelled and bed freed.', 'success');
      setCancelTarget(null);
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to cancel allocation.', 'error');
    } finally {
      setCancelling(false);
    }
  };

  const handleTransferDecision = async (tr, decision) => {
    try {
      await hostelService.decideTransferRequest(tr._id, {
        decision,
        targetRoomId: tr.requestedRoomId?._id || tr.currentRoomId?._id,
        targetBedNumber: 1,
      });
      notify(`Transfer request ${decision}.`, 'success');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to process transfer.', 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading hostels, rooms & allocations..." />;
  if (error) return <ErrorState message={error} onRetry={loadAll} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
          Hostels, Rooms, Applications &amp; Allocations
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Atomic capacity protection prevents double bed bookings or over-capacity allocations.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card title="Create Hostel">
          <form onSubmit={handleCreateHostel} className="space-y-3">
            <input
              type="text"
              required
              placeholder="Code (e.g., H1)"
              value={hostelForm.code}
              onChange={(e) => setHostelForm({ ...hostelForm, code: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Hostel Name (e.g., Iqbal Hall)"
              value={hostelForm.name}
              onChange={(e) => setHostelForm({ ...hostelForm, name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={hostelForm.genderType}
              onChange={(e) => setHostelForm({ ...hostelForm, genderType: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="MIXED">Mixed</option>
            </select>
            <input
              type="text"
              required
              placeholder="Location / Wing"
              value={hostelForm.location}
              onChange={(e) => setHostelForm({ ...hostelForm, location: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Warden Name"
              value={hostelForm.wardenName}
              onChange={(e) => setHostelForm({ ...hostelForm, wardenName: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <Button type="submit">Add Hostel</Button>
          </form>
        </Card>

        <Card title="Create Room">
          <form onSubmit={handleCreateRoom} className="space-y-3">
            <select
              value={roomForm.hostelId}
              onChange={(e) => setRoomForm({ ...roomForm, hostelId: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {hostels.map((h) => (
                <option key={h._id} value={h._id}>
                  {h.code} — {h.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Room Number (e.g., A-101)"
              value={roomForm.roomNumber}
              onChange={(e) => setRoomForm({ ...roomForm, roomNumber: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={roomForm.roomType}
                onChange={(e) => setRoomForm({ ...roomForm, roomType: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="SINGLE">Single</option>
                <option value="DOUBLE">Double</option>
                <option value="TRIPLE">Triple</option>
                <option value="QUAD">Quad</option>
              </select>
              <input
                type="number"
                min={1}
                max={12}
                required
                placeholder="Bed Capacity"
                value={roomForm.capacity}
                onChange={(e) => setRoomForm({ ...roomForm, capacity: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <Button type="submit">Add Room</Button>
          </form>
        </Card>

        <Card title="Allocate Bed to Student">
          <form onSubmit={handleAllocate} className="space-y-3">
            <input
              type="text"
              required
              placeholder="Student Mongo ID"
              value={allocForm.studentId}
              onChange={(e) => setAllocForm({ ...allocForm, studentId: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={allocForm.roomId}
              onChange={(e) => setAllocForm({ ...allocForm, roomId: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {rooms.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.roomNumber} ({r.availableBeds} beds free / {r.capacity})
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={12}
              required
              placeholder="Bed Number (e.g., 1)"
              value={allocForm.bedNumber}
              onChange={(e) => setAllocForm({ ...allocForm, bedNumber: Number(e.target.value) })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <Button type="submit">Allocate Bed</Button>
          </form>
        </Card>
      </div>

      <Card
        title="Rooms Directory"
        subtitle="Search by room number or filter by room type"
        action={
          <div className="flex flex-wrap gap-2">
            <input
              type="search"
              placeholder="Search room #..."
              value={roomSearch}
              onChange={(e) => setRoomSearch(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
            />
            <select
              value={roomTypeFilter}
              onChange={(e) => setRoomTypeFilter(e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
            >
              <option value="">All Types</option>
              <option value="SINGLE">Single</option>
              <option value="DOUBLE">Double</option>
              <option value="TRIPLE">Triple</option>
              <option value="QUAD">Quad</option>
            </select>
          </div>
        }
      >
        <DataTable
          columns={[
            { key: 'roomNumber', label: 'Room #' },
            { key: 'hostel', label: 'Hostel', render: (r) => r.hostelId?.name || '—' },
            { key: 'roomType', label: 'Type' },
            { key: 'capacity', label: 'Capacity' },
            { key: 'occupiedBeds', label: 'Occupied' },
            { key: 'availableBeds', label: 'Available' },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          ]}
          rows={rooms}
        />
      </Card>

      <Card title="Hostel Applications">
        <DataTable
          columns={[
            {
              key: 'student',
              label: 'Student',
              render: (a) =>
                `${a.studentId?.userId?.fullName || 'Student'} (${a.studentId?.registrationNumber || '—'})`,
            },
            { key: 'preferredRoomType', label: 'Room Type' },
            { key: 'reason', label: 'Reason' },
            { key: 'status', label: 'Status', render: (a) => <StatusBadge status={a.status} /> },
            {
              key: 'actions',
              label: 'Decision',
              render: (a) =>
                a.status === 'PENDING' ? (
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => handleAppDecision(a._id, 'APPROVED')}>
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleAppDecision(a._id, 'REJECTED')}
                    >
                      Reject
                    </Button>
                  </div>
                ) : (
                  <span>—</span>
                ),
            },
          ]}
          rows={applications}
        />
      </Card>

      <Card title="Allocations & History">
        <DataTable
          columns={[
            {
              key: 'student',
              label: 'Student',
              render: (al) => al.studentId?.registrationNumber || '—',
            },
            { key: 'room', label: 'Room', render: (al) => al.roomId?.roomNumber || '—' },
            { key: 'bedNumber', label: 'Bed #' },
            { key: 'status', label: 'Status', render: (al) => <StatusBadge status={al.status} /> },
            {
              key: 'action',
              label: 'Action',
              render: (al) =>
                al.status === 'ACTIVE' ? (
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => setCancelTarget(al)}
                  >
                    Cancel Allocation
                  </Button>
                ) : (
                  <span>—</span>
                ),
            },
          ]}
          rows={allocations}
        />
      </Card>

      <Card title="Room Transfer Requests">
        <DataTable
          columns={[
            {
              key: 'student',
              label: 'Student',
              render: (t) => t.studentId?.registrationNumber || '—',
            },
            { key: 'from', label: 'Current', render: (t) => t.currentRoomId?.roomNumber || '—' },
            { key: 'to', label: 'Requested', render: (t) => t.requestedRoomId?.roomNumber || 'Any' },
            { key: 'reason', label: 'Reason' },
            { key: 'status', label: 'Status', render: (t) => <StatusBadge status={t.status} /> },
            {
              key: 'actions',
              label: 'Action',
              render: (t) =>
                t.status === 'PENDING' ? (
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => handleTransferDecision(t, 'APPROVED')}>
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleTransferDecision(t, 'REJECTED')}
                    >
                      Reject
                    </Button>
                  </div>
                ) : (
                  <span>—</span>
                ),
            },
          ]}
          rows={transfers}
        />
      </Card>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={confirmCancelAllocation}
        loading={cancelling}
        title="Cancel Room Allocation"
        message={`Release Bed #${cancelTarget?.bedNumber} in Room ${cancelTarget?.roomId?.roomNumber || ''} for ${cancelTarget?.studentId?.registrationNumber || 'this student'}?`}
        confirmLabel="Cancel & Release Bed"
      />
    </div>
  );
}