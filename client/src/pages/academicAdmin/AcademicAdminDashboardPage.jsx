import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Users } from 'lucide-react';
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
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ErrorState } from '../../components/ui/ErrorState';
import { EmptyState } from '../../components/ui/EmptyState';
import { studentAcademicService } from '../../services/studentAcademicService';
import { formatCurrencyPKR } from '../../utils/formatters';

export function AcademicAdminDashboardPage() {
  const navigate = useNavigate();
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

  if (loading) return <LoadingSpinner label="Loading academic metrics & fee summary..." />;
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />;

  const m = data?.metrics || {};
  const deptChart = data?.studentsByDepartment || [];
  const feeSummary = data?.feeSummary || {};

  return (
    <div className="space-y-6">
      <PageHeader
        title="Academic Administration Dashboard"
        subtitle="Student enrollment counts, course sections, exam results, and PKR fee collection."
        breadcrumbs={['Academic Admin', 'Dashboard']}
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => navigate('/academic-admin/students')}
            >
              <Users className="h-4 w-4" aria-hidden="true" />
              <span>Students &amp; Structure</span>
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => navigate('/academic-admin/courses-fees')}
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>Courses, Exams &amp; Fees</span>
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card title="Total Students">
          <p className="text-2xl font-bold text-slate-900">{m.totalStudents ?? 0}</p>
          <p className="text-xs text-slate-500">Active: {m.activeStudents ?? 0}</p>
        </Card>
        <Card title="Courses / Sections">
          <p className="text-2xl font-bold text-slate-900">
            {m.totalCourses ?? 0} / {m.totalSections ?? 0}
          </p>
        </Card>
        <Card title="Pending Enrollments">
          <p className="text-2xl font-bold text-slate-900">{m.pendingEnrollments ?? 0}</p>
          <p className="text-xs text-slate-500">Enrolled: {m.enrolledStudentsCount ?? 0}</p>
        </Card>
        <Card title="Pending Fee Checks">
          <p className="text-2xl font-bold text-slate-900">{m.pendingPayments ?? 0}</p>
          <p className="text-xs text-slate-500">
            Published results: {m.publishedResultsCount ?? 0}
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card
          title="Students by Department"
          subtitle="Distribution across academic departments"
          className="lg:col-span-2"
        >
          {deptChart.length === 0 ? (
            <EmptyState
              title="No department student data yet"
              description="Register students and assign departments to view distribution."
            />
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="code" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Students" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card title="PKR Fee Ledger Summary">
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <span className="text-slate-600">Total Billed</span>
              <span className="font-semibold text-slate-900">
                {formatCurrencyPKR(feeSummary.totalBilledPKR ?? 0)}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <span className="text-slate-600">Verified Collected</span>
              <span className="font-semibold text-emerald-700">
                {formatCurrencyPKR(feeSummary.totalCollectedPKR ?? 0)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Outstanding Balance</span>
              <span className="font-semibold text-rose-700">
                {formatCurrencyPKR(feeSummary.totalBalancePKR ?? 0)}
              </span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}