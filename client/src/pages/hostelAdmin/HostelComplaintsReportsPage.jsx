import { useCallback, useEffect, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ErrorState } from '../../components/ui/ErrorState';
import { useToast } from '../../components/ui/ToastProvider';
import { hostelService } from '../../services/hostelService';

export function HostelComplaintsReportsPage() {
  const { notify } = useToast();
  const [complaints, setComplaints] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [cList, mList, rData] = await Promise.all([
        hostelService.getAllComplaints(),
        hostelService.getMaintenance(),
        hostelService.getReports(),
      ]);
      setComplaints(cList);
      setMaintenance(mList);
      setReports(rData);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load complaints & reports.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleResolveComplaint = async (id, status) => {
    try {
      await hostelService.updateComplaintStatus(id, {
        status,
        resolutionNotes: `Updated to ${status} by hostel administration.`,
        createMaintenanceOrder: status === 'IN_PROGRESS',
      });
      notify(`Complaint marked ${status}.`, 'success');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to update complaint.', 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading complaints, maintenance & reports..." />;
  if (error) return <ErrorState message={error} onRetry={loadAll} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
          Complaints, Maintenance &amp; Occupancy Reports
        </h1>
      </div>

      <Card title="Hostel Complaints">
        <DataTable
          columns={[
            { key: 'subject', label: 'Subject' },
            { key: 'category', label: 'Category' },
            { key: 'priority', label: 'Priority', render: (c) => <StatusBadge status={c.priority} /> },
            { key: 'status', label: 'Status', render: (c) => <StatusBadge status={c.status} /> },
            {
              key: 'actions',
              label: 'Actions',
              render: (c) =>
                c.status !== 'RESOLVED' ? (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleResolveComplaint(c._id, 'IN_PROGRESS')}
                    >
                      Start / Work Order
                    </Button>
                    <Button size="sm" onClick={() => handleResolveComplaint(c._id, 'RESOLVED')}>
                      Resolve
                    </Button>
                  </div>
                ) : (
                  <span>Resolved</span>
                ),
            },
          ]}
          rows={complaints}
        />
      </Card>

      <Card title="Maintenance Work Orders">
        <DataTable
          columns={[
            { key: 'title', label: 'Work Order' },
            { key: 'hostel', label: 'Hostel', render: (m) => m.hostelId?.name || '—' },
            { key: 'status', label: 'Status', render: (m) => <StatusBadge status={m.status} /> },
          ]}
          rows={maintenance}
        />
      </Card>

      <Card title="Hostel Occupancy Report">
        <DataTable
          columns={[
            { key: 'code', label: 'Code' },
            { key: 'name', label: 'Hostel' },
            { key: 'totalRooms', label: 'Rooms' },
            { key: 'occupiedBeds', label: 'Occupied' },
            { key: 'availableBeds', label: 'Available' },
            { key: 'occupancyRate', label: 'Occupancy %', render: (r) => `${r.occupancyRate}%` },
          ]}
          rows={reports?.occupancyReport || []}
        />
      </Card>
    </div>
  );
}