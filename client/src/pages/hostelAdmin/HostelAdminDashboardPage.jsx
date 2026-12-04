import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, ClipboardList } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '../../components/ui/Card';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ErrorState } from '../../components/ui/ErrorState';
import { EmptyState } from '../../components/ui/EmptyState';
import { hostelService } from '../../services/hostelService';
import { formatDate } from '../../utils/formatters';

export function HostelAdminDashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await hostelService.getDashboard();
      setData(res);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load hostel dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) return <LoadingSpinner label="Loading hostel occupancy & metrics..." />;
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />;

  const m = data?.metrics || {};
  const chartData = (data?.hostelOccupancyChart || []).map((item) => ({
    ...item,
    displayName: item.fullName ? `${item.name} — ${item.fullName}` : item.name,
  }));
  const activities = data?.recentActivities || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Hostel Administration Dashboard"
        subtitle="Real-time bed capacity, room applications, and maintenance overview."
        breadcrumbs={['Hostel Admin', 'Dashboard']}
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => navigate('/hostel-admin/operations')}
            >
              <Building2 className="h-4 w-4" aria-hidden="true" />
              <span>Rooms &amp; Allocations</span>
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => navigate('/hostel-admin/complaints')}
            >
              <ClipboardList className="h-4 w-4" aria-hidden="true" />
              <span>Complaints &amp; Reports</span>
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card title="Total Hostels">
          <p className="text-2xl font-bold text-slate-900">{m.totalHostels ?? 0}</p>
        </Card>
        <Card title="Total Rooms">
          <p className="text-2xl font-bold text-slate-900">{m.totalRooms ?? 0}</p>
        </Card>
        <Card title="Beds (Occ / Avail)">
          <p className="text-lg font-bold text-slate-900">
            {m.occupiedBeds ?? 0} / {m.availableBeds ?? 0}
          </p>
          <p className="text-xs text-slate-500">Total beds: {m.totalBeds ?? 0}</p>
        </Card>
        <Card title="Pending Apps / Open Issues">
          <p className="text-lg font-bold text-slate-900">
            {m.pendingApplications ?? 0} / {m.pendingComplaints ?? 0}
          </p>
          <p className="text-xs text-slate-500">Approved apps: {m.approvedApplications ?? 0}</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card
          title="Bed Occupancy by Hostel"
          subtitle="Comparison of occupied vs. available beds across hostels"
          className="lg:col-span-2"
        >
          {chartData.length === 0 ? (
            <EmptyState
              title="No hostel bed data yet"
              description="Create a hostel and rooms under Hostels, Rooms & Apps to visualize bed occupancy."
            />
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="displayName" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="occupied" name="Occupied Beds" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="available" name="Available Beds" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card title="Recent Hostel Activity">
          {activities.length === 0 ? (
            <p className="text-xs text-slate-500">No recent hostel activity recorded.</p>
          ) : (
            <ul className="space-y-3">
              {activities.map((act) => (
                <li
                  key={act.id}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs"
                >
                  <p className="font-semibold text-slate-800">{act.summary}</p>
                  <p className="mt-1 text-[11px] text-slate-400">{formatDate(act.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}