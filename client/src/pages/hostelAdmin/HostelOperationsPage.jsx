import { useCallback, useEffect, useState } from 'react';
import { ArrowLeftRight, BedDouble, Building2 } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { PageHeader } from '../../components/ui/PageHeader';
import { SectionTabs } from '../../components/ui/SectionTabs';
import { FormField } from '../../components/ui/FormField';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ErrorState } from '../../components/ui/ErrorState';
import { useToast } from '../../components/ui/ToastProvider';
import { hostelService } from '../../services/hostelService';

const DEFAULT_CAPACITY_BY_TYPE = {
  SINGLE: 1,
  DOUBLE: 2,
  TRIPLE: 3,
  QUAD: 4,
};

export function HostelOperationsPage() {
  const { notify } = useToast();
  const [activeTab, setActiveTab] = useState('rooms');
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

      if (hList.length) {
        setRoomForm((prev) => (prev.hostelId ? prev : { ...prev, hostelId: hList[0]._id }));
      }
      if (rList.length) {
        setAllocForm((prev) => (prev.roomId ? prev : { ...prev, roomId: rList[0]._id }));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load hostel operations.');
    } finally {
      setLoading(false);
    }
  }, [roomSearch, roomTypeFilter]);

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

  const handleQuickAllocateFromApp = (application) => {
    const regNo = application.studentId?.registrationNumber || '';
    const matchingRoom =
      rooms.find(
        (r) =>
          r.status === 'AVAILABLE' &&
          r.availableBeds > 0 &&
          (!application.preferredRoomType || r.roomType === application.preferredRoomType)
      ) ||
      rooms.find((r) => r.status === 'AVAILABLE' && r.availableBeds > 0) ||
      rooms[0];

    setAllocForm((prev) => ({
      ...prev,
      studentId: regNo,
      roomId: matchingRoom?._id || prev.roomId,
      bedNumber: 1,
      applicationId: application._id,
    }));
    setActiveTab('allocations');
    notify(`Pre-filled bed allocation for ${regNo || 'student'}.`, 'info');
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
      <PageHeader
        title="Hostels, Rooms, Applications & Allocations"
        subtitle="Manage hostel buildings, configure rooms, review applications, and assign beds."
        breadcrumbs={['Hostel Admin', 'Hostels, Rooms & Apps']}
      />

      <SectionTabs
        activeTab={activeTab}
        onChange={setActiveTab}
        ariaLabel="Hostel Operations Sections"
        tabs={[
          {
            id: 'rooms',
            label: 'Hostels & Rooms',
            icon: Building2,
            count: rooms.length,
          },
          {
            id: 'allocations',
            label: 'Applications & Allocations',
            icon: BedDouble,
            count: applications.length + allocations.length,
          },
          {
            id: 'transfers',
            label: 'Transfer Requests',
            icon: ArrowLeftRight,
            count: transfers.length,
          },
        ]}
      />

      {activeTab === 'rooms' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card title="Create Hostel">
              <form onSubmit={handleCreateHostel} className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormField id="hostel-code" label="Hostel Code" required>
                    <input
                      id="hostel-code"
                      type="text"
                      required
                      placeholder="e.g., H1"
                      value={hostelForm.code}
                      onChange={(e) => setHostelForm({ ...hostelForm, code: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </FormField>

                  <FormField id="hostel-gender" label="Gender Type" required>
                    <select
                      id="hostel-gender"
                      value={hostelForm.genderType}
                      onChange={(e) => setHostelForm({ ...hostelForm, genderType: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    >
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                      <option value="MIXED">Mixed</option>
                    </select>
                  </FormField>
                </div>

                <FormField id="hostel-name" label="Hostel Name" required>
                  <input
                    id="hostel-name"
                    type="text"
                    required
                    placeholder="e.g., Iqbal Hall"
                    value={hostelForm.name}
                    onChange={(e) => setHostelForm({ ...hostelForm, name: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </FormField>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormField id="hostel-location" label="Location / Wing" required>
                    <input
                      id="hostel-location"
                      type="text"
                      required
                      placeholder="e.g., North Campus"
                      value={hostelForm.location}
                      onChange={(e) => setHostelForm({ ...hostelForm, location: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </FormField>

                  <FormField id="hostel-warden" label="Warden Name">
                    <input
                      id="hostel-warden"
                      type="text"
                      placeholder="Optional"
                      value={hostelForm.wardenName}
                      onChange={(e) => setHostelForm({ ...hostelForm, wardenName: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </FormField>
                </div>

                <Button type="submit">Add Hostel</Button>
              </form>
            </Card>

            <Card title="Create Room">
              <form onSubmit={handleCreateRoom} className="space-y-3">
                <FormField id="room-hostel" label="Target Hostel" required>
                  <select
                    id="room-hostel"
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
                </FormField>

                <FormField id="room-number" label="Room Number" required>
                  <input
                    id="room-number"
                    type="text"
                    required
                    placeholder="e.g., A-101"
                    value={roomForm.roomNumber}
                    onChange={(e) => setRoomForm({ ...roomForm, roomNumber: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </FormField>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormField id="room-type" label="Room Type" required>
                    <select
                      id="room-type"
                      value={roomForm.roomType}
                      onChange={(e) => {
                        const nextType = e.target.value;
                        setRoomForm({
                          ...roomForm,
                          roomType: nextType,
                          capacity: DEFAULT_CAPACITY_BY_TYPE[nextType] ?? roomForm.capacity,
                        });
                      }}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    >
                      <option value="SINGLE">Single (1 bed)</option>
                      <option value="DOUBLE">Double (2 beds)</option>
                      <option value="TRIPLE">Triple (3 beds)</option>
                      <option value="QUAD">Quad (4 beds)</option>
                    </select>
                  </FormField>

                  <FormField id="room-capacity" label="Bed Capacity" required>
                    <input
                      id="room-capacity"
                      type="number"
                      min={1}
                      max={12}
                      required
                      value={roomForm.capacity}
                      onChange={(e) => setRoomForm({ ...roomForm, capacity: Number(e.target.value) })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </FormField>
                </div>

                <Button type="submit">Add Room</Button>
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
        </div>
      )}

      {activeTab === 'allocations' && (
        <div className="space-y-6">
          <Card
            title="Allocate Bed to Student"
            subtitle="Enter a student's roll/registration number or click Allocate Bed on an approved application below."
          >
            <form onSubmit={handleAllocate} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                id="alloc-student"
                label="Student Roll / Reg. No."
                required
                hint={allocForm.applicationId ? 'Linked to selected application' : ''}
              >
                <input
                  id="alloc-student"
                  type="text"
                  required
                  placeholder="e.g., 4789-FOC/BSSE/F23"
                  value={allocForm.studentId}
                  onChange={(e) =>
                    setAllocForm({ ...allocForm, studentId: e.target.value, applicationId: '' })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </FormField>

              <FormField id="alloc-room" label="Room" required>
                <select
                  id="alloc-room"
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
              </FormField>

              <FormField id="alloc-bed" label="Bed Number" required>
                <input
                  id="alloc-bed"
                  type="number"
                  min={1}
                  max={12}
                  required
                  value={allocForm.bedNumber}
                  onChange={(e) => setAllocForm({ ...allocForm, bedNumber: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </FormField>

              <div className="sm:col-span-3">
                <Button type="submit">Allocate Bed</Button>
              </div>
            </form>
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
                  label: 'Decision / Action',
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
                    ) : a.status === 'APPROVED' ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleQuickAllocateFromApp(a)}
                      >
                        Allocate Bed
                      </Button>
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
        </div>
      )}

      {activeTab === 'transfers' && (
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
      )}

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