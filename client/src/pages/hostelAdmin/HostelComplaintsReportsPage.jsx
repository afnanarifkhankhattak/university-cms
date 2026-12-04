import { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { PageHeader } from '../../components/ui/PageHeader';
import { FormField } from '../../components/ui/FormField';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ErrorState } from '../../components/ui/ErrorState';
import { useToast } from '../../components/ui/ToastProvider';
import { hostelService } from '../../services/hostelService';

export function HostelComplaintsReportsPage() {
  const { notify } = useToast();
  const [hostels, setHostels] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [workOrderForm, setWorkOrderForm] = useState({
    hostelId: '',
    title: '',
    description: '',
    priority: 'MEDIUM',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [hList, cList, mList, rData] = await Promise.all([
        hostelService.getHostels(),
        hostelService.getAllComplaints(),
        hostelService.getMaintenance(),
        hostelService.getReports(),
      ]);
      setHostels(hList);
      setComplaints(cList);
      setMaintenance(mList);
      setReports(rData);

      if (hList.length) {
        setWorkOrderForm((prev) => (prev.hostelId ? prev : { ...prev, hostelId: hList[0]._id }));
      }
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

  const handleCreateWorkOrder = async (e) => {
    e.preventDefault();
    try {
      await hostelService.createMaintenance(workOrderForm);
      setWorkOrderForm((prev) => ({ ...prev, title: '', description: '' }));
      notify('Maintenance work order created.', 'success');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to create work order.', 'error');
    }
  };

  const handleExportOccupancyCsv = () => {
    const rows = reports?.occupancyReport || [];
    if (!rows.length) {
      notify('No occupancy data available to export.', 'info');
      return;
    }
    const headers = ['Code', 'Hostel', 'Rooms', 'Occupied Beds', 'Available Beds', 'Occupancy %'];
    const csvLines = [
      headers.join(','),
      ...rows.map((r) =>
        [
          `"${r.code || ''}"`,
          `"${(r.name || '').replace(/"/g, '""')}"`,
          r.totalRooms ?? 0,
          r.occupiedBeds ?? 0,
          r.availableBeds ?? 0,
          `${r.occupancyRate ?? 0}%`,
        ].join(',')
      ),
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hostel-occupancy-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    notify('Occupancy report exported as CSV.', 'success');
  };

  if (loading) return <LoadingSpinner label="Loading complaints, maintenance & reports..." />;
  if (error) return <ErrorState message={error} onRetry={loadAll} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Complaints, Maintenance & Occupancy Reports"
        subtitle="Track student complaints, manage maintenance work orders, and export occupancy reports."
        breadcrumbs={['Hostel Admin', 'Complaints & Reports']}
      />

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

      <Card title="Log Maintenance Work Order">
        <form onSubmit={handleCreateWorkOrder} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <FormField id="wo-hostel" label="Hostel" required>
            <select
              id="wo-hostel"
              value={workOrderForm.hostelId}
              onChange={(e) => setWorkOrderForm({ ...workOrderForm, hostelId: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {hostels.map((h) => (
                <option key={h._id} value={h._id}>
                  {h.code} — {h.name}
                </option>
              ))}
            </select>
          </FormField>

          <FormField id="wo-title" label="Work Order Title" required>
            <input
              id="wo-title"
              type="text"
              required
              placeholder="e.g., Water pump repair"
              value={workOrderForm.title}
              onChange={(e) => setWorkOrderForm({ ...workOrderForm, title: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </FormField>

          <FormField id="wo-priority" label="Priority" required>
            <select
              id="wo-priority"
              value={workOrderForm.priority}
              onChange={(e) => setWorkOrderForm({ ...workOrderForm, priority: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </select>
          </FormField>

          <FormField id="wo-desc" label="Work Description" required className="sm:col-span-3">
            <input
              id="wo-desc"
              type="text"
              required
              placeholder="Describe the repair or maintenance task..."
              value={workOrderForm.description}
              onChange={(e) => setWorkOrderForm({ ...workOrderForm, description: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </FormField>

          <div className="sm:col-span-3">
            <Button type="submit">Create Work Order</Button>
          </div>
        </form>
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

      <Card
        title="Hostel Occupancy Report"
        action={
          <Button type="button" variant="secondary" size="sm" onClick={handleExportOccupancyCsv}>
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV</span>
          </Button>
        }
      >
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