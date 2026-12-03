import { useCallback, useEffect, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ErrorState } from '../../components/ui/ErrorState';
import { useToast } from '../../components/ui/ToastProvider';
import { academicService } from '../../services/academicService';
import { studentAcademicService } from '../../services/studentAcademicService';
import { formatCurrencyPKR, formatDate } from '../../utils/formatters';

export function AcademicCoursesFeesPage() {
  const { notify } = useToast();
  const [departments, setDepartments] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [sections, setSections] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [exams, setExams] = useState([]);
  const [results, setResults] = useState([]);
  const [fees, setFees] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [studentSearch, setStudentSearch] = useState('');

  const [regForm, setRegForm] = useState({
    fullName: '',
    email: '',
    password: 'CampusPass123!',
    registrationNumber: '',
    departmentId: '',
    programId: '',
    gender: 'MALE',
  });
  const [courseForm, setCourseForm] = useState({
    courseCode: '',
    title: '',
    creditHours: 3,
    departmentId: '',
  });
  const [sectionForm, setSectionForm] = useState({
    courseId: '',
    sectionCode: 'A',
    instructorName: '',
    schedule: 'Mon/Wed 10:00 AM',
    maxCapacity: 35,
  });
  const [examForm, setExamForm] = useState({
    courseSectionId: '',
    examType: 'MIDTERM',
    title: '',
    examDate: '',
    totalMarks: 50,
    weightagePercent: 25,
  });
  const [resultForm, setResultForm] = useState({
    examId: '',
    studentId: '',
    obtainedMarks: 40,
    isPublished: true,
  });
  const [feeForm, setFeeForm] = useState({
    studentId: '',
    voucherNumber: '',
    category: 'TUITION',
    totalAmount: 45000,
    dueDate: '',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [
        dList,
        pList,
        stList,
        cList,
        secList,
        enrList,
        exList,
        resList,
        feeList,
        payList,
      ] = await Promise.all([
        academicService.getDepartments(),
        academicService.getPrograms(),
        studentAcademicService.getStudents({ search: studentSearch }),
        studentAcademicService.getCourses(),
        studentAcademicService.getCourseSections(),
        studentAcademicService.getAllEnrollments(),
        studentAcademicService.getExams(),
        studentAcademicService.getAdminResults(),
        studentAcademicService.getAdminFees(),
        studentAcademicService.getAdminPayments(),
      ]);

      setDepartments(dList);
      setPrograms(pList);
      setStudents(stList);
      setCourses(cList);
      setSections(secList);
      setEnrollments(enrList);
      setExams(exList);
      setResults(resList);
      setFees(feeList);
      setPayments(payList);

      if (dList.length) {
        setRegForm((prev) => ({ ...prev, departmentId: prev.departmentId || dList[0]._id }));
        setCourseForm((prev) => ({ ...prev, departmentId: prev.departmentId || dList[0]._id }));
      }
      if (pList.length) {
        setRegForm((prev) => ({ ...prev, programId: prev.programId || pList[0]._id }));
      }
      if (cList.length) {
        setSectionForm((prev) => ({ ...prev, courseId: prev.courseId || cList[0]._id }));
      }
      if (secList.length) {
        setExamForm((prev) => ({ ...prev, courseSectionId: prev.courseSectionId || secList[0]._id }));
      }
      if (exList.length) {
        setResultForm((prev) => ({ ...prev, examId: prev.examId || exList[0]._id }));
      }
      if (stList.length) {
        setResultForm((prev) => ({ ...prev, studentId: prev.studentId || stList[0]._id }));
        setFeeForm((prev) => ({ ...prev, studentId: prev.studentId || stList[0]._id }));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load academic records.');
    } finally {
      setLoading(false);
    }
  }, [studentSearch]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleRegisterStudent = async (e) => {
    e.preventDefault();
    try {
      await studentAcademicService.registerStudent(regForm);
      setRegForm((prev) => ({
        ...prev,
        fullName: '',
        email: '',
        registrationNumber: '',
      }));
      notify('Student account & record registered.', 'success');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Student registration failed.', 'error');
    }
  };

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    try {
      await studentAcademicService.createCourse(courseForm);
      setCourseForm((prev) => ({ ...prev, courseCode: '', title: '' }));
      notify('Course created.', 'success');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to create course.', 'error');
    }
  };

  const handleCreateSection = async (e) => {
    e.preventDefault();
    try {
      await studentAcademicService.createCourseSection(sectionForm);
      setSectionForm((prev) => ({ ...prev, instructorName: '' }));
      notify('Course section created.', 'success');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to create section.', 'error');
    }
  };

  const handleEnrollmentDecision = async (id, decision) => {
    try {
      await studentAcademicService.decideEnrollment(id, { decision });
      notify(`Enrollment marked ${decision}.`, 'success');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to update enrollment.', 'error');
    }
  };

  const handleCreateExam = async (e) => {
    e.preventDefault();
    try {
      await studentAcademicService.createExam(examForm);
      setExamForm((prev) => ({ ...prev, title: '' }));
      notify('Examination scheduled.', 'success');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to create exam.', 'error');
    }
  };

  const handleRecordResult = async (e) => {
    e.preventDefault();
    try {
      await studentAcademicService.recordResult(resultForm);
      notify('Result recorded with computed grade.', 'success');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to record result.', 'error');
    }
  };

  const handleCreateVoucher = async (e) => {
    e.preventDefault();
    try {
      await studentAcademicService.createFeeVoucher(feeForm);
      setFeeForm((prev) => ({ ...prev, voucherNumber: '' }));
      notify('PKR fee voucher created.', 'success');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to create fee voucher.', 'error');
    }
  };

  const handleVerifyPayment = async (id, decision) => {
    try {
      await studentAcademicService.verifyPayment(id, { decision });
      notify(`Payment ${decision}. Fee balance updated.`, 'success');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to verify payment.', 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading students, courses, exams & PKR fees..." />;
  if (error) return <ErrorState message={error} onRetry={loadAll} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
          Students, Courses, Enrollments, Exams &amp; PKR Fees
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card title="Register Student">
          <form onSubmit={handleRegisterStudent} className="space-y-2.5">
            <input
              type="text"
              required
              placeholder="Full Name"
              value={regForm.fullName}
              onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <input
              type="email"
              required
              placeholder="Email Address"
              value={regForm.email}
              onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Reg # (e.g., 4790-FOC/BSSE/F23)"
              value={regForm.registrationNumber}
              onChange={(e) => setRegForm({ ...regForm, registrationNumber: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={regForm.departmentId}
                onChange={(e) => setRegForm({ ...regForm, departmentId: e.target.value })}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
              >
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.code}
                  </option>
                ))}
              </select>
              <select
                value={regForm.programId}
                onChange={(e) => setRegForm({ ...regForm, programId: e.target.value })}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
              >
                {programs.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.code}
                  </option>
                ))}
              </select>
            </div>
            <select
              value={regForm.gender}
              onChange={(e) => setRegForm({ ...regForm, gender: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            >
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </select>
            <Button type="submit" size="sm">
              Register Student
            </Button>
          </form>
        </Card>

        <Card title="Create Course & Section">
          <form onSubmit={handleCreateCourse} className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="Code (e.g., CS-301)"
                value={courseForm.courseCode}
                onChange={(e) => setCourseForm({ ...courseForm, courseCode: e.target.value })}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
              />
              <input
                type="number"
                min={1}
                max={6}
                required
                placeholder="Credits"
                value={courseForm.creditHours}
                onChange={(e) => setCourseForm({ ...courseForm, creditHours: Number(e.target.value) })}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
              />
            </div>
            <input
              type="text"
              required
              placeholder="Course Title"
              value={courseForm.title}
              onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <Button type="submit" size="sm">
              Add Course
            </Button>
          </form>

          <form onSubmit={handleCreateSection} className="mt-4 space-y-2 border-t border-slate-100 pt-3">
            <select
              value={sectionForm.courseId}
              onChange={(e) => setSectionForm({ ...sectionForm, courseId: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
            >
              {courses.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.courseCode} — {c.title}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="Section (e.g., A)"
                value={sectionForm.sectionCode}
                onChange={(e) => setSectionForm({ ...sectionForm, sectionCode: e.target.value })}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
              />
              <input
                type="number"
                min={1}
                required
                placeholder="Max Seats"
                value={sectionForm.maxCapacity}
                onChange={(e) => setSectionForm({ ...sectionForm, maxCapacity: Number(e.target.value) })}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
              />
            </div>
            <input
              type="text"
              required
              placeholder="Instructor Name"
              value={sectionForm.instructorName}
              onChange={(e) => setSectionForm({ ...sectionForm, instructorName: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
            />
            <Button type="submit" size="sm" variant="secondary">
              Add Section
            </Button>
          </form>
        </Card>

        <Card title="Issue PKR Fee Voucher">
          <form onSubmit={handleCreateVoucher} className="space-y-2.5">
            <select
              value={feeForm.studentId}
              onChange={(e) => setFeeForm({ ...feeForm, studentId: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
            >
              {students.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.registrationNumber} — {s.userId?.fullName}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Voucher # (e.g., VCH-2026-001)"
              value={feeForm.voucherNumber}
              onChange={(e) => setFeeForm({ ...feeForm, voucherNumber: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={feeForm.category}
                onChange={(e) => setFeeForm({ ...feeForm, category: e.target.value })}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
              >
                <option value="TUITION">Tuition</option>
                <option value="HOSTEL">Hostel</option>
                <option value="EXAMINATION">Exam</option>
                <option value="LIBRARY">Library</option>
              </select>
              <input
                type="number"
                min={1}
                required
                placeholder="Amount (PKR)"
                value={feeForm.totalAmount}
                onChange={(e) => setFeeForm({ ...feeForm, totalAmount: Number(e.target.value) })}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
              />
            </div>
            <input
              type="date"
              required
              value={feeForm.dueDate}
              onChange={(e) => setFeeForm({ ...feeForm, dueDate: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <Button type="submit" size="sm">
              Generate PKR Voucher
            </Button>
          </form>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Schedule Examination">
          <form onSubmit={handleCreateExam} className="space-y-2.5">
            <select
              value={examForm.courseSectionId}
              onChange={(e) => setExamForm({ ...examForm, courseSectionId: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
            >
              {sections.map((sec) => (
                <option key={sec._id} value={sec._id}>
                  {sec.courseId?.courseCode} — Sec {sec.sectionCode}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={examForm.examType}
                onChange={(e) => setExamForm({ ...examForm, examType: e.target.value })}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
              >
                <option value="QUIZ">Quiz</option>
                <option value="MIDTERM">Midterm</option>
                <option value="FINAL">Final</option>
                <option value="LAB">Lab</option>
              </select>
              <input
                type="date"
                required
                value={examForm.examDate}
                onChange={(e) => setExamForm({ ...examForm, examDate: e.target.value })}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
              />
            </div>
            <input
              type="text"
              required
              placeholder="Exam Title (e.g., Midterm Exam)"
              value={examForm.title}
              onChange={(e) => setExamForm({ ...examForm, title: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={1}
                required
                placeholder="Total Marks"
                value={examForm.totalMarks}
                onChange={(e) => setExamForm({ ...examForm, totalMarks: Number(e.target.value) })}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
              />
              <input
                type="number"
                min={0}
                max={100}
                required
                placeholder="Weightage %"
                value={examForm.weightagePercent}
                onChange={(e) =>
                  setExamForm({ ...examForm, weightagePercent: Number(e.target.value) })
                }
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
              />
            </div>
            <Button type="submit" size="sm">
              Create Exam Record
            </Button>
          </form>
        </Card>

        <Card title="Record & Publish Exam Result">
          <form onSubmit={handleRecordResult} className="space-y-2.5">
            <select
              value={resultForm.examId}
              onChange={(e) => setResultForm({ ...resultForm, examId: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
            >
              {exams.map((ex) => (
                <option key={ex._id} value={ex._id}>
                  {ex.title} (Max: {ex.totalMarks})
                </option>
              ))}
            </select>
            <select
              value={resultForm.studentId}
              onChange={(e) => setResultForm({ ...resultForm, studentId: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
            >
              {students.map((st) => (
                <option key={st._id} value={st._id}>
                  {st.registrationNumber} — {st.userId?.fullName}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={0}
              required
              placeholder="Obtained Marks"
              value={resultForm.obtainedMarks}
              onChange={(e) =>
                setResultForm({ ...resultForm, obtainedMarks: Number(e.target.value) })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={resultForm.isPublished}
                onChange={(e) => setResultForm({ ...resultForm, isPublished: e.target.checked })}
              />
              Publish result to student immediately
            </label>
            <Button type="submit" size="sm">
              Save Result
            </Button>
          </form>
        </Card>
      </div>

      <Card
        title="Students Directory"
        action={
          <input
            type="search"
            placeholder="Search name or reg #..."
            value={studentSearch}
            onChange={(e) => setStudentSearch(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
          />
        }
      >
        <DataTable
          columns={[
            { key: 'registrationNumber', label: 'Reg #' },
            { key: 'name', label: 'Name', render: (s) => s.userId?.fullName || '—' },
            { key: 'dept', label: 'Dept', render: (s) => s.departmentId?.code || '—' },
            { key: 'prog', label: 'Program', render: (s) => s.programId?.code || '—' },
            {
              key: 'academicStatus',
              label: 'Status',
              render: (s) => <StatusBadge status={s.academicStatus} />,
            },
          ]}
          rows={students}
        />
      </Card>

      <Card title="Course Enrollment Requests">
        <DataTable
          columns={[
            {
              key: 'student',
              label: 'Student',
              render: (e) => e.studentId?.registrationNumber || '—',
            },
            {
              key: 'course',
              label: 'Course',
              render: (e) => `${e.courseId?.courseCode || ''} (${e.courseSectionId?.sectionCode || ''})`,
            },
            { key: 'status', label: 'Status', render: (e) => <StatusBadge status={e.status} /> },
            {
              key: 'actions',
              label: 'Decision',
              render: (e) =>
                e.status === 'PENDING' ? (
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => handleEnrollmentDecision(e._id, 'ENROLLED')}>
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleEnrollmentDecision(e._id, 'REJECTED')}
                    >
                      Reject
                    </Button>
                  </div>
                ) : (
                  <span>—</span>
                ),
            },
          ]}
          rows={enrollments}
        />
      </Card>

      <Card title="Recorded Results">
        <DataTable
          columns={[
            {
              key: 'student',
              label: 'Student',
              render: (r) => r.studentId?.registrationNumber || '—',
            },
            { key: 'exam', label: 'Exam', render: (r) => r.examId?.title || '—' },
            {
              key: 'marks',
              label: 'Marks',
              render: (r) => `${r.obtainedMarks} / ${r.examId?.totalMarks ?? '—'}`,
            },
            { key: 'grade', label: 'Grade', render: (r) => <strong>{r.grade}</strong> },
            {
              key: 'published',
              label: 'Visibility',
              render: (r) => (
                <StatusBadge status={r.isPublished ? 'APPROVED' : 'PENDING'} />
              ),
            },
          ]}
          rows={results}
        />
      </Card>

      <Card title="PKR Fee Vouchers & Payment Verification">
        <DataTable
          columns={[
            { key: 'voucherNumber', label: 'Voucher #' },
            {
              key: 'student',
              label: 'Student',
              render: (f) => f.studentId?.registrationNumber || '—',
            },
            { key: 'category', label: 'Category' },
            {
              key: 'totalAmount',
              label: 'Total',
              render: (f) => formatCurrencyPKR(f.totalAmount),
            },
            {
              key: 'balanceAmount',
              label: 'Balance',
              render: (f) => formatCurrencyPKR(f.balanceAmount),
            },
            { key: 'status', label: 'Status', render: (f) => <StatusBadge status={f.status} /> },
          ]}
          rows={fees}
        />

        <div className="mt-4">
          <DataTable
            columns={[
              { key: 'referenceNumber', label: 'Challan / Ref #' },
              {
                key: 'student',
                label: 'Student',
                render: (p) => p.studentId?.registrationNumber || '—',
              },
              { key: 'amount', label: 'Amount', render: (p) => formatCurrencyPKR(p.amount) },
              {
                key: 'paymentDate',
                label: 'Date',
                render: (p) => formatDate(p.paymentDate),
              },
              {
                key: 'verificationStatus',
                label: 'Verification',
                render: (p) => <StatusBadge status={p.verificationStatus} />,
              },
              {
                key: 'actions',
                label: 'Action',
                render: (p) =>
                  p.verificationStatus === 'PENDING_VERIFICATION' ? (
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => handleVerifyPayment(p._id, 'VERIFIED')}>
                        Verify
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => handleVerifyPayment(p._id, 'REJECTED')}
                      >
                        Reject
                      </Button>
                    </div>
                  ) : (
                    <span>—</span>
                  ),
              },
            ]}
            rows={payments}
          />
        </div>
      </Card>
    </div>
  );
}