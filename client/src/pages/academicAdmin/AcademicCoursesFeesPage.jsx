import { useCallback, useEffect, useState } from 'react';
import { Award, BookOpen, Receipt } from 'lucide-react';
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
import { academicService } from '../../services/academicService';
import { studentAcademicService } from '../../services/studentAcademicService';
import { formatCurrencyPKR, formatDate } from '../../utils/formatters';

export function AcademicCoursesFeesPage() {
  const { notify } = useToast();
  const [activeTab, setActiveTab] = useState('courses');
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
        studentAcademicService.getStudents(),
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
  }, []);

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

  if (loading) return <LoadingSpinner label="Loading courses, exams & PKR fees..." />;
  if (error) return <ErrorState message={error} onRetry={loadAll} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Courses, Enrollments, Exams & PKR Fees"
        subtitle="Register students, configure courses and sections, publish exam grades, and verify PKR fees."
        breadcrumbs={['Academic Admin', 'Courses, Exams & Fees']}
      />

      <SectionTabs
        activeTab={activeTab}
        onChange={setActiveTab}
        ariaLabel="Courses, Exams and Fees Sections"
        tabs={[
          {
            id: 'courses',
            label: 'Courses & Enrollments',
            icon: BookOpen,
            count: enrollments.length,
          },
          {
            id: 'exams',
            label: 'Exams & Results',
            icon: Award,
            count: results.length,
          },
          {
            id: 'fees',
            label: 'PKR Fee Vouchers',
            icon: Receipt,
            count: fees.length,
          },
        ]}
      />

      {activeTab === 'courses' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card title="Register Student">
              <form onSubmit={handleRegisterStudent} className="space-y-3">
                <FormField id="reg-fullname" label="Full Name" required>
                  <input
                    id="reg-fullname"
                    type="text"
                    required
                    placeholder="Student full name"
                    value={regForm.fullName}
                    onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </FormField>

                <FormField id="reg-email" label="Email Address" required>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    placeholder="student@university.edu.pk"
                    value={regForm.email}
                    onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </FormField>

                <FormField id="reg-no" label="Registration / Roll #" required>
                  <input
                    id="reg-no"
                    type="text"
                    required
                    placeholder="e.g., 4790-FOC/BSSE/F23"
                    value={regForm.registrationNumber}
                    onChange={(e) => setRegForm({ ...regForm, registrationNumber: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </FormField>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <FormField id="reg-dept" label="Department" required>
                    <select
                      id="reg-dept"
                      value={regForm.departmentId}
                      onChange={(e) => setRegForm({ ...regForm, departmentId: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                    >
                      {departments.map((d) => (
                        <option key={d._id} value={d._id}>
                          {d.code}
                        </option>
                      ))}
                    </select>
                  </FormField>

                  <FormField id="reg-prog" label="Program" required>
                    <select
                      id="reg-prog"
                      value={regForm.programId}
                      onChange={(e) => setRegForm({ ...regForm, programId: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                    >
                      {programs.map((p) => (
                        <option key={p._id} value={p._id}>
                          {p.code}
                        </option>
                      ))}
                    </select>
                  </FormField>

                  <FormField id="reg-gender" label="Gender" required>
                    <select
                      id="reg-gender"
                      value={regForm.gender}
                      onChange={(e) => setRegForm({ ...regForm, gender: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                    >
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </FormField>
                </div>

                <Button type="submit">Register Student</Button>
              </form>
            </Card>

            <Card title="Create Course & Section">
              <form onSubmit={handleCreateCourse} className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormField id="course-code" label="Course Code" required>
                    <input
                      id="course-code"
                      type="text"
                      required
                      placeholder="e.g., CS-301"
                      value={courseForm.courseCode}
                      onChange={(e) => setCourseForm({ ...courseForm, courseCode: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </FormField>

                  <FormField id="course-credits" label="Credit Hours" required>
                    <input
                      id="course-credits"
                      type="number"
                      min={1}
                      max={6}
                      required
                      value={courseForm.creditHours}
                      onChange={(e) =>
                        setCourseForm({ ...courseForm, creditHours: Number(e.target.value) })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </FormField>
                </div>

                <FormField id="course-title" label="Course Title" required>
                  <input
                    id="course-title"
                    type="text"
                    required
                    placeholder="e.g., Database Systems"
                    value={courseForm.title}
                    onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </FormField>

                <Button type="submit">Add Course</Button>
              </form>

              <form onSubmit={handleCreateSection} className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                <FormField id="sec-course" label="Select Course" required>
                  <select
                    id="sec-course"
                    value={sectionForm.courseId}
                    onChange={(e) => setSectionForm({ ...sectionForm, courseId: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    {courses.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.courseCode} — {c.title}
                      </option>
                    ))}
                  </select>
                </FormField>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormField id="sec-code" label="Section Code" required>
                    <input
                      id="sec-code"
                      type="text"
                      required
                      placeholder="e.g., A"
                      value={sectionForm.sectionCode}
                      onChange={(e) => setSectionForm({ ...sectionForm, sectionCode: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </FormField>

                  <FormField id="sec-cap" label="Max Seats" required>
                    <input
                      id="sec-cap"
                      type="number"
                      min={1}
                      required
                      value={sectionForm.maxCapacity}
                      onChange={(e) =>
                        setSectionForm({ ...sectionForm, maxCapacity: Number(e.target.value) })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </FormField>
                </div>

                <FormField id="sec-instructor" label="Instructor Name" required>
                  <input
                    id="sec-instructor"
                    type="text"
                    required
                    placeholder="Instructor full name"
                    value={sectionForm.instructorName}
                    onChange={(e) =>
                      setSectionForm({ ...sectionForm, instructorName: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </FormField>

                <Button type="submit" variant="secondary">
                  Add Section
                </Button>
              </form>
            </Card>
          </div>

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
                  render: (e) =>
                    `${e.courseId?.courseCode || ''} (${e.courseSectionId?.sectionCode || ''})`,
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
        </div>
      )}

      {activeTab === 'exams' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card title="Schedule Examination">
              <form onSubmit={handleCreateExam} className="space-y-3">
                <FormField id="exam-section" label="Course Section" required>
                  <select
                    id="exam-section"
                    value={examForm.courseSectionId}
                    onChange={(e) => setExamForm({ ...examForm, courseSectionId: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    {sections.map((sec) => (
                      <option key={sec._id} value={sec._id}>
                        {sec.courseId?.courseCode} — Sec {sec.sectionCode}
                      </option>
                    ))}
                  </select>
                </FormField>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormField id="exam-type" label="Exam Type" required>
                    <select
                      id="exam-type"
                      value={examForm.examType}
                      onChange={(e) => setExamForm({ ...examForm, examType: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    >
                      <option value="QUIZ">Quiz</option>
                      <option value="MIDTERM">Midterm</option>
                      <option value="FINAL">Final</option>
                      <option value="LAB">Lab</option>
                    </select>
                  </FormField>

                  <FormField id="exam-date" label="Exam Date" required>
                    <input
                      id="exam-date"
                      type="date"
                      required
                      value={examForm.examDate}
                      onChange={(e) => setExamForm({ ...examForm, examDate: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </FormField>
                </div>

                <FormField id="exam-title" label="Exam Title" required>
                  <input
                    id="exam-title"
                    type="text"
                    required
                    placeholder="e.g., Midterm Exam"
                    value={examForm.title}
                    onChange={(e) => setExamForm({ ...examForm, title: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </FormField>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormField id="exam-max-marks" label="Max Marks" required>
                    <input
                      id="exam-max-marks"
                      type="number"
                      min={1}
                      required
                      value={examForm.totalMarks}
                      onChange={(e) =>
                        setExamForm({ ...examForm, totalMarks: Number(e.target.value) })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </FormField>

                  <FormField id="exam-weightage" label="Weightage (%)" required>
                    <input
                      id="exam-weightage"
                      type="number"
                      min={0}
                      max={100}
                      required
                      value={examForm.weightagePercent}
                      onChange={(e) =>
                        setExamForm({ ...examForm, weightagePercent: Number(e.target.value) })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </FormField>
                </div>

                <Button type="submit">Create Exam Record</Button>
              </form>
            </Card>

            <Card title="Record & Publish Exam Result">
              <form onSubmit={handleRecordResult} className="space-y-3">
                <FormField id="res-exam" label="Examination" required>
                  <select
                    id="res-exam"
                    value={resultForm.examId}
                    onChange={(e) => setResultForm({ ...resultForm, examId: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    {exams.map((ex) => (
                      <option key={ex._id} value={ex._id}>
                        {ex.title} (Max: {ex.totalMarks})
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField id="res-student" label="Student" required>
                  <select
                    id="res-student"
                    value={resultForm.studentId}
                    onChange={(e) => setResultForm({ ...resultForm, studentId: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    {students.map((st) => (
                      <option key={st._id} value={st._id}>
                        {st.registrationNumber} — {st.userId?.fullName}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField id="res-marks" label="Obtained Marks" required>
                  <input
                    id="res-marks"
                    type="number"
                    min={0}
                    required
                    value={resultForm.obtainedMarks}
                    onChange={(e) =>
                      setResultForm({ ...resultForm, obtainedMarks: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </FormField>

                <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={resultForm.isPublished}
                    onChange={(e) => setResultForm({ ...resultForm, isPublished: e.target.checked })}
                  />
                  Publish result to student immediately
                </label>

                <Button type="submit">Save Result</Button>
              </form>
            </Card>
          </div>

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
        </div>
      )}

      {activeTab === 'fees' && (
        <div className="space-y-6">
          <Card title="Issue PKR Fee Voucher">
            <form onSubmit={handleCreateVoucher} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <FormField id="fee-student" label="Student" required className="lg:col-span-2">
                <select
                  id="fee-student"
                  value={feeForm.studentId}
                  onChange={(e) => setFeeForm({ ...feeForm, studentId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {students.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.registrationNumber} — {s.userId?.fullName}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField id="fee-voucher" label="Voucher #" required>
                <input
                  id="fee-voucher"
                  type="text"
                  required
                  placeholder="e.g., VCH-2026-001"
                  value={feeForm.voucherNumber}
                  onChange={(e) => setFeeForm({ ...feeForm, voucherNumber: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </FormField>

              <FormField id="fee-category" label="Category" required>
                <select
                  id="fee-category"
                  value={feeForm.category}
                  onChange={(e) => setFeeForm({ ...feeForm, category: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="TUITION">Tuition</option>
                  <option value="HOSTEL">Hostel</option>
                  <option value="EXAMINATION">Exam</option>
                  <option value="LIBRARY">Library</option>
                </select>
              </FormField>

              <FormField id="fee-due" label="Due Date" required>
                <input
                  id="fee-due"
                  type="date"
                  required
                  value={feeForm.dueDate}
                  onChange={(e) => setFeeForm({ ...feeForm, dueDate: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </FormField>

              <FormField id="fee-amount" label="Total Amount (PKR)" required className="sm:col-span-2">
                <input
                  id="fee-amount"
                  type="number"
                  min={1}
                  required
                  value={feeForm.totalAmount}
                  onChange={(e) => setFeeForm({ ...feeForm, totalAmount: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </FormField>

              <div className="flex items-end sm:col-span-3">
                <Button type="submit">Generate PKR Voucher</Button>
              </div>
            </form>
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
      )}
    </div>
  );
}