import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { BedDouble, GraduationCap, Receipt } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { PageHeader } from '../../components/ui/PageHeader';
import { FormField } from '../../components/ui/FormField';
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
  const navigate = useNavigate();
  const { notify } = useToast();
  const [profile, setProfile] = useState(null);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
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
      notify('Permitted contact details saved.', 'success');
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to update profile.', 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading your student dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Dashboard"
        subtitle="Personal academic enrollment, published results, and PKR fee summary."
        breadcrumbs={['Student Portal', 'My Dashboard']}
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => navigate('/student/academics')}
            >
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
              <span>Courses &amp; Results</span>
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => navigate('/student/academics')}
            >
              <Receipt className="h-4 w-4" aria-hidden="true" />
              <span>Fee Vouchers</span>
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => navigate('/student/hostel')}
            >
              <BedDouble className="h-4 w-4" aria-hidden="true" />
              <span>Hostel Portal</span>
            </Button>
          </>
        }
      />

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
          <FormField
            id="student-phone"
            label="Phone Number"
            error={errors.phone?.message}
          >
            <input
              id="student-phone"
              type="text"
              placeholder="+92-300-1234567"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              {...register('phone')}
            />
          </FormField>

          <FormField
            id="student-address"
            label="Current Address"
            error={errors.address?.message}
          >
            <input
              id="student-address"
              type="text"
              placeholder="City, Street / Hostel"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              {...register('address')}
            />
          </FormField>

          <FormField
            id="emergency-name"
            label="Emergency Contact Name"
            error={errors.emergencyName?.message}
          >
            <input
              id="emergency-name"
              type="text"
              placeholder="Guardian full name"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              {...register('emergencyName')}
            />
          </FormField>

          <FormField
            id="emergency-phone"
            label="Emergency Contact Phone"
            error={errors.emergencyPhone?.message}
          >
            <input
              id="emergency-phone"
              type="text"
              placeholder="+92-300-0000000"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              {...register('emergencyPhone')}
            />
          </FormField>

          <FormField
            id="emergency-relation"
            label="Emergency Relation"
            error={errors.emergencyRelation?.message}
            className="sm:col-span-2"
          >
            <input
              id="emergency-relation"
              type="text"
              placeholder="e.g., Father, Guardian"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              {...register('emergencyRelation')}
            />
          </FormField>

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