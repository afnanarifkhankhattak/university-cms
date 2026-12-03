import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Button } from '../../components/ui/Button';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ErrorState } from '../../components/ui/ErrorState';
import { useToast } from '../../components/ui/ToastProvider';
import { academicService } from '../../services/academicService';
import { studentAcademicService } from '../../services/studentAcademicService';
import { formatCurrencyPKR } from '../../utils/formatters';

const profileSchema = z.object({
  phone: z.string().trim().max(25).optional(),
  address: z.string().trim().max(300).optional(),
  emergencyName: z.string().trim().max(100).optional(),
  emergencyRelation: z.string().trim().max(50).optional(),
  emergencyPhone: z.string().trim().max(25).optional(),
});

export function StudentDashboardPage() {
  const { notify } = useToast();
  const [profile, setProfile] = useState(null);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(profileSchema),
  });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [meData, ovData] = await Promise.all([
        academicService.getMyProfile(),
        studentAcademicService.getStudentDashboard(),
      ]);
      setProfile(meData);
      setOverview(ovData);
      reset({
        phone: meData?.phone || '',
        address: meData?.address || '',
        emergencyName: meData?.emergencyContact?.name || '',
        emergencyRelation: meData?.emergencyContact?.relation || '',
        emergencyPhone: meData?.emergencyContact?.phone || '',
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load student dashboard.');
    } finally {
      setLoading(false);
    }
  }, [reset]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const onSubmit = async (values) => {
    try {
      const updated = await academicService.updateMyProfile({
        phone: values.phone,
        address: values.address,
        emergencyContact: {
          name: values.emergencyName || '',
          relation: values.emergencyRelation || '',
          phone: values.emergencyPhone || '',
        },
      });
      setProfile(updated);
      notify('Permitted contact details saved to MongoDB Atlas.', 'success');
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to update profile.', 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading your student dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">Student Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">
          Personal academic enrollment, published results, and PKR fee summary.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card title="Registration & Status">
          <p className="text-base font-bold text-slate-900">
            {profile?.registrationNumber || '—'}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <StatusBadge status={profile?.academicStatus || 'ACTIVE'} />
            <span className="text-xs text-slate-500">
              {profile?.programId?.code || '—'} • {profile?.currentSemesterId?.name || '—'}
            </span>
          </div>
        </Card>

        <Card title="Enrolled Courses">
          <p className="text-2xl font-bold text-slate-900">{overview?.enrollmentsCount ?? 0}</p>
          <p className="text-xs text-slate-500">
            Pending requests: {overview?.pendingEnrollmentsCount ?? 0}
          </p>
        </Card>

        <Card title="Published Results">
          <p className="text-2xl font-bold text-slate-900">{overview?.publishedResultsCount ?? 0}</p>
          <p className="text-xs text-slate-500">
            Department: {profile?.departmentId?.code || '—'}
          </p>
        </Card>

        <Card title="Fee Balance">
          <p className="text-xl font-bold text-slate-900">
            {formatCurrencyPKR(overview?.outstandingBalancePKR ?? 0)}
          </p>
          <p className="text-xs text-slate-500">PKR remaining balance</p>
        </Card>
      </div>

      <Card
        title="Update Permitted Contact & Emergency Information"
        subtitle="Only self-editable contact fields are permitted for students."
      >
        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Phone Number</label>
            <input
              type="text"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              {...register('phone')}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Current Address</label>
            <input
              type="text"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              {...register('address')}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Emergency Contact Name
            </label>
            <input
              type="text"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              {...register('emergencyName')}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Emergency Contact Phone
            </label>
            <input
              type="text"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              {...register('emergencyPhone')}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">
              Emergency Relation
            </label>
            <input
              type="text"
              placeholder="e.g., Father, Guardian"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              {...register('emergencyRelation')}
            />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" loading={isSubmitting}>
              Save Profile Changes
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}