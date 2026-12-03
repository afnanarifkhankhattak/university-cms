import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '../../components/ui/Card';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ErrorState } from '../../components/ui/ErrorState';
import { EmptyState } from '../../components/ui/EmptyState';
import { studentAcademicService } from '../../services/studentAcademicService';
import { formatCurrencyPKR } from '../../utils/formatters';

export function AcademicAdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await studentAcademicService.getAcademicDashboard();
      setData(res);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load academic dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) return <LoadingSpinner label="Loading academic & fee metrics..." />;
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />;

  const m = data?.metrics || {};
  const chartData = data?.studentsByDepartmentChart || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
          Academic Administration Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Live student counts, enrollments, results, and PKR fee collection from MongoDB Atlas.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card title="Total Students">
          <p className="text-2xl font-bold text-slate-900">{m.totalStudents ?? 0}</p>
          <p className="text-xs text-slate-500">Active: {m.activeStudents ?? 0}</p>
        </Card>
        <Card title="Courses / Sections">
          <p className="text-lg font-bold text-slate-900">
            {m.totalCourses ?? 0} / {m.totalSections ?? 0}
          </p>
        </Card>
        <Card title="Pending Enrollments">
          <p className="text-2xl font-bold text-slate-900">{m.pendingEnrollments ?? 0}</p>
          <p className="text-xs text-slate-500">Enrolled: {m.enrolledCount ?? 0}</p>
        </Card>
        <Card title="Pending Fee Checks">
          <p className="text-2xl font-bold text-slate-900">{m.pendingFeeVerifications ?? 0}</p>
          <p className="text-xs text-slate-500">Published results: {m.publishedResults ?? 0}</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card
          title="Students by Department"
          subtitle="Live distribution across academic departments"
          className="lg:col-span-2"
        >
          {chartData.length === 0 ? (
            <EmptyState
              title="No student department data yet"
              description="Register students to view department counts here."
            />
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="department" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="students" name="Students" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card title="PKR Fee Ledger Summary">
          <div className="space-y-3 text-sm">
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500">Total Billed</span>
              <strong className="text-slate-900">{formatCurrencyPKR(m.totalBilledPKR)}</strong>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500">Verified Collected</span>
              <strong className="text-emerald-700">{formatCurrencyPKR(m.totalCollectedPKR)}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Outstanding Balance</span>
              <strong className="text-rose-700">{formatCurrencyPKR(m.totalOutstandingPKR)}</strong>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}