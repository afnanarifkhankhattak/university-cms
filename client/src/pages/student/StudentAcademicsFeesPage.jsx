import { useCallback, useEffect, useState } from 'react';
import { BookOpen, Printer, Receipt } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { PageHeader } from '../../components/ui/PageHeader';
import { SectionTabs } from '../../components/ui/SectionTabs';
import { FormField } from '../../components/ui/FormField';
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
  const [activeTab, setActiveTab] = useState('academics');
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

  const handlePrintChallan = (voucher) => {
    const win = window.open('', '_blank', 'width=720,height=640');
    if (!win) {
      notify('Allow pop-ups to print the fee challan.', 'info');
      return;
    }
    win.document.write(`
      <html>
        <head>
          <title>Fee Challan - ${voucher.voucherNumber}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 28px; color: #0f172a; }
            h1 { font-size: 20px; margin-bottom: 4px; }
            p.sub { color: #64748b; font-size: 13px; margin-top: 0; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #cbd5e1; padding: 10px 12px; text-align: left; font-size: 14px; }
            th { background: #f8fafc; }
          </style>
        </head>
        <body>
          <h1>University Campus Management System — PKR Fee Challan</h1>
          <p class="sub">Generated on ${new Date().toLocaleDateString()}</p>
          <table>
            <tr><th>Voucher Number</th><td>${voucher.voucherNumber || '—'}</td></tr>
            <tr><th>Category</th><td>${voucher.category || '—'}</td></tr>
            <tr><th>Total Amount</th><td>${formatCurrencyPKR(voucher.totalAmount ?? voucher.balanceAmount ?? 0)}</td></tr>
            <tr><th>Remaining Balance</th><td>${formatCurrencyPKR(voucher.balanceAmount ?? 0)}</td></tr>
            <tr><th>Due Date</th><td>${formatDate(voucher.dueDate)}</td></tr>
            <tr><th>Status</th><td>${voucher.status || '—'}</td></tr>
          </table>
        </body>
      </html>
    `);
    win.document.close();
    win.focus();
    win.print();
  };

  if (loading) return <LoadingSpinner label="Loading courses, results & PKR fees..." />;
  if (error) return <ErrorState message={error} onRetry={loadAll} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Courses, Enrollments, Published Results & PKR Fees"
        subtitle="Manage course enrollments, check published exam results, and track PKR fee vouchers."
        breadcrumbs={['Student Portal', 'Academics & Fees']}
      />

      <SectionTabs
        activeTab={activeTab}
        onChange={setActiveTab}
        ariaLabel="Academics and Fees Sections"
        tabs={[
          {
            id: 'academics',
            label: 'Courses & Results',
            icon: BookOpen,
            count: myEnrollments.length + myResults.length,
          },
          {
            id: 'fees',
            label: 'PKR Fee Vouchers & Payments',
            icon: Receipt,
            count: myFees.length,
          },
        ]}
      />

      {activeTab === 'academics' ? (
        <div className="space-y-6">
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
        </div>
      ) : (
        <div className="space-y-6">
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
                { key: 'dueDate', label: 'Due Date', render: (f) => formatDate(f.dueDate) },
                { key: 'status', label: 'Status', render: (f) => <StatusBadge status={f.status} /> },
                {
                  key: 'challan',
                  label: 'Challan',
                  render: (f) => (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => handlePrintChallan(f)}
                    >
                      <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Print</span>
                    </Button>
                  ),
                },
              ]}
              rows={myFees}
            />
          </Card>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card
              title="Submit Payment Challan / Transfer Proof"
              subtitle="Payments stay PENDING_VERIFICATION until verified by Academic Administration."
            >
              <form onSubmit={handleSubmitPayment} className="space-y-3">
                <FormField id="pay-voucher" label="Select Fee Voucher" required>
                  <select
                    id="pay-voucher"
                    value={payForm.feeId}
                    onChange={(e) => setPayForm({ ...payForm, feeId: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    {myFees.map((f) => (
                      <option key={f._id} value={f._id}>
                        {f.voucherNumber} • Bal: {formatCurrencyPKR(f.balanceAmount)}
                      </option>
                    ))}
                  </select>
                </FormField>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormField id="pay-amount" label="Amount (PKR)" required>
                    <input
                      id="pay-amount"
                      type="number"
                      min={1}
                      required
                      placeholder="45000"
                      value={payForm.amount}
                      onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </FormField>

                  <FormField id="pay-method" label="Payment Method" required>
                    <select
                      id="pay-method"
                      value={payForm.paymentMethod}
                      onChange={(e) => setPayForm({ ...payForm, paymentMethod: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    >
                      <option value="BANK_CHALLAN">Bank Challan</option>
                      <option value="BANK_TRANSFER">Bank Transfer</option>
                      <option value="CASH_COUNTER">Cash Counter</option>
                    </select>
                  </FormField>
                </div>

                <FormField id="pay-ref" label="Challan / Transaction Reference #" required>
                  <input
                    id="pay-ref"
                    type="text"
                    required
                    placeholder="Enter bank challan or transfer reference"
                    value={payForm.referenceNumber}
                    onChange={(e) => setPayForm({ ...payForm, referenceNumber: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </FormField>

                <Button type="submit" disabled={!myFees.length}>
                  Submit Payment Proof
                </Button>
              </form>
            </Card>

            <Card title="Submitted Payment Proofs">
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
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}