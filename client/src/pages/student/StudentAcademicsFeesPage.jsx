import { useCallback, useEffect, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ErrorState } from '../../components/ui/ErrorState';
import { useToast } from '../../components/ui/ToastProvider';
import { studentAcademicService } from '../../services/studentAcademicService';
import { formatCurrencyPKR, formatDate } from '../../utils/formatters';

export function StudentAcademicsFeesPage() {
  const { notify } = useToast();
  const [sections, setSections] = useState([]);
  const [myEnrollments, setMyEnrollments] = useState([]);
  const [myResults, setMyResults] = useState([]);
  const [myFees, setMyFees] = useState([]);
  const [myPayments, setMyPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [payForm, setPayForm] = useState({
    feeId: '',
    amount: '',
    paymentMethod: 'BANK_CHALLAN',
    referenceNumber: '',
    notes: '',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [secList, enrList, resList, feeList, payList] = await Promise.all([
        studentAcademicService.getCourseSections(),
        studentAcademicService.getMyEnrollments(),
        studentAcademicService.getMyResults(),
        studentAcademicService.getMyFees(),
        studentAcademicService.getMyPayments(),
      ]);
      setSections(secList);
      setMyEnrollments(enrList);
      setMyResults(resList);
      setMyFees(feeList);
      setMyPayments(payList);

      if (feeList.length) {
        setPayForm((prev) => ({
          ...prev,
          feeId: prev.feeId || feeList[0]._id,
          amount: prev.amount || feeList[0].balanceAmount || feeList[0].totalAmount,
        }));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load academic & fee records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleRequestEnrollment = async (courseSectionId) => {
    try {
      await studentAcademicService.submitEnrollment({ courseSectionId });
      notify('Enrollment request submitted.', 'success');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Enrollment request failed.', 'error');
    }
  };

  const handleSubmitPayment = async (e) => {
    e.preventDefault();
    try {
      await studentAcademicService.submitPayment({
        ...payForm,
        amount: Number(payForm.amount),
      });
      setPayForm((prev) => ({ ...prev, referenceNumber: '', notes: '' }));
      notify('Payment submitted for administrative verification.', 'success');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Payment submission failed.', 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading courses, results & PKR fees..." />;
  if (error) return <ErrorState message={error} onRetry={loadAll} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
          Courses, Enrollments, Published Results &amp; PKR Fees
        </h1>
      </div>

      <Card title="Available Course Sections">
        <DataTable
          columns={[
            { key: 'courseCode', label: 'Code', render: (s) => s.courseId?.courseCode || '—' },
            { key: 'title', label: 'Course', render: (s) => s.courseId?.title || '—' },
            { key: 'sectionCode', label: 'Section' },
            { key: 'instructorName', label: 'Instructor' },
            {
              key: 'seats',
              label: 'Seats Left',
              render: (s) => `${s.availableSeats} / ${s.maxCapacity}`,
            },
            {
              key: 'enroll',
              label: 'Action',
              render: (s) => (
                <Button
                  size="sm"
                  disabled={!s.isOpen || s.availableSeats <= 0}
                  onClick={() => handleRequestEnrollment(s._id)}
                >
                  Request Enrollment
                </Button>
              ),
            },
          ]}
          rows={sections}
        />
      </Card>

      <Card title="My Course Enrollments">
        <DataTable
          columns={[
            { key: 'course', label: 'Course', render: (e) => e.courseId?.title || '—' },
            {
              key: 'section',
              label: 'Section',
              render: (e) => e.courseSectionId?.sectionCode || '—',
            },
            { key: 'status', label: 'Status', render: (e) => <StatusBadge status={e.status} /> },
          ]}
          rows={myEnrollments}
        />
      </Card>

      <Card title="My Published Examination Results">
        <DataTable
          columns={[
            { key: 'exam', label: 'Examination', render: (r) => r.examId?.title || '—' },
            {
              key: 'marks',
              label: 'Marks',
              render: (r) => `${r.obtainedMarks} / ${r.examId?.totalMarks ?? '—'}`,
            },
            { key: 'grade', label: 'Grade', render: (r) => <strong>{r.grade}</strong> },
            { key: 'remarks', label: 'Remarks' },
          ]}
          rows={myResults}
          emptyTitle="No published results yet"
          emptyDescription="Results appear here once recorded and published by Academic Administration."
        />
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="My PKR Fee Vouchers">
          <DataTable
            columns={[
              { key: 'voucherNumber', label: 'Voucher #' },
              { key: 'category', label: 'Category' },
              {
                key: 'balanceAmount',
                label: 'Balance',
                render: (f) => formatCurrencyPKR(f.balanceAmount),
              },
              { key: 'dueDate', label: 'Due', render: (f) => formatDate(f.dueDate) },
              { key: 'status', label: 'Status', render: (f) => <StatusBadge status={f.status} /> },
            ]}
            rows={myFees}
          />
        </Card>

        <Card
          title="Submit Payment Challan / Transfer Proof"
          subtitle="Payments stay PENDING_VERIFICATION until verified by Academic Administration."
        >
          <form onSubmit={handleSubmitPayment} className="space-y-3">
            <select
              value={payForm.feeId}
              onChange={(e) => setPayForm({ ...payForm, feeId: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {myFees.map((f) => (
                <option key={f._id} value={f._id}>
                  {f.voucherNumber} — Bal: {formatCurrencyPKR(f.balanceAmount)}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={1}
                required
                placeholder="Amount (PKR)"
                value={payForm.amount}
                onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <select
                value={payForm.paymentMethod}
                onChange={(e) => setPayForm({ ...payForm, paymentMethod: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="BANK_CHALLAN">Bank Challan</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="CASH_COUNTER">Cash Counter</option>
              </select>
            </div>
            <input
              type="text"
              required
              placeholder="Challan / Transaction Reference #"
              value={payForm.referenceNumber}
              onChange={(e) => setPayForm({ ...payForm, referenceNumber: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <Button type="submit" disabled={!myFees.length}>
              Submit Payment Proof
            </Button>
          </form>

          <div className="mt-4">
            <DataTable
              columns={[
                { key: 'referenceNumber', label: 'Ref #' },
                { key: 'amount', label: 'Amount', render: (p) => formatCurrencyPKR(p.amount) },
                {
                  key: 'verificationStatus',
                  label: 'Status',
                  render: (p) => <StatusBadge status={p.verificationStatus} />,
                },
              ]}
              rows={myPayments}
            />
          </div>
        </Card>
      </div>
    </div>
  );
}