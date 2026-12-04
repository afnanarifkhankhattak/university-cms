import { useCallback, useEffect, useState } from 'react';
import { BellRing, Building2, Users } from 'lucide-react';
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
import { notificationService } from '../../services/notificationService';
import { formatDate } from '../../utils/formatters';
import { ROLES } from '../../utils/constants';

export function AcademicStructurePage() {
  const { notify } = useToast();
  const [activeTab, setActiveTab] = useState('students');
  const [departments, setDepartments] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [students, setStudents] = useState([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [deptForm, setDeptForm] = useState({ code: '', name: '', description: '' });
  const [progForm, setProgForm] = useState({ departmentId: '', code: '', name: '' });
  const [semForm, setSemForm] = useState({
    name: '',
    code: '',
    startDate: '',
    endDate: '',
    enrollmentOpen: true,
    isCurrent: false,
  });
  const [noticeForm, setNoticeForm] = useState({
    title: '',
    message: '',
    targetRole: ROLES.STUDENT,
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dList, pList, sList, stList] = await Promise.all([
        academicService.getDepartments(),
        academicService.getPrograms(),
        academicService.getSemesters(),
        studentAcademicService.getStudents({ search: studentSearch }),
      ]);
      setDepartments(dList);
      setPrograms(pList);
      setSemesters(sList);
      setStudents(stList);

      if (dList.length) {
        setProgForm((prev) => ({ ...prev, departmentId: prev.departmentId || dList[0]._id }));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load academic structure.');
    } finally {
      setLoading(false);
    }
  }, [studentSearch]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateDepartment = async (e) => {
    e.preventDefault();
    try {
      await academicService.createDepartment(deptForm);
      setDeptForm({ code: '', name: '', description: '' });
      notify('Department created.', 'success');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to create department.', 'error');
    }
  };

  const handleCreateProgram = async (e) => {
    e.preventDefault();
    try {
      await academicService.createProgram(progForm);
      setProgForm((prev) => ({ ...prev, code: '', name: '' }));
      notify('Program created.', 'success');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to create program.', 'error');
    }
  };

  const handleCreateSemester = async (e) => {
    e.preventDefault();
    try {
      await academicService.createSemester(semForm);
      setSemForm({
        name: '',
        code: '',
        startDate: '',
        endDate: '',
        enrollmentOpen: true,
        isCurrent: false,
      });
      notify('Semester created.', 'success');
      await loadAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to create semester.', 'error');
    }
  };

  const handleSendNotice = async (e) => {
    e.preventDefault();
    try {
      const result = await notificationService.send({
        ...noticeForm,
        module: 'ACADEMIC',
      });
      setNoticeForm({ title: '', message: '', targetRole: ROLES.STUDENT });
      notify(`Notification delivered to ${result.deliveredCount} user(s).`, 'success');
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to send notification.', 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading students, departments, programs & semesters..." />;
  if (error) return <ErrorState message={error} onRetry={loadAll} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Students, Departments, Programs & Semesters"
        subtitle="Manage student directory records, academic structure, semesters, and announcements."
        breadcrumbs={['Academic Admin', 'Students & Structure']}
      />

      <SectionTabs
        activeTab={activeTab}
        onChange={setActiveTab}
        ariaLabel="Students and Structure Sections"
        tabs={[
          {
            id: 'students',
            label: 'Students Directory',
            icon: Users,
            count: students.length,
          },
          {
            id: 'structure',
            label: 'Departments & Programs',
            icon: Building2,
            count: departments.length + programs.length,
          },
          {
            id: 'semesters',
            label: 'Semesters & Notices',
            icon: BellRing,
            count: semesters.length,
          },
        ]}
      />

      {activeTab === 'students' && (
        <Card
          title="Students Directory"
          subtitle="Search enrolled students by name or registration number"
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
      )}

      {activeTab === 'structure' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card title="Add Department">
              <form onSubmit={handleCreateDepartment} className="space-y-3">
                <FormField id="dept-code" label="Department Code" required>
                  <input
                    id="dept-code"
                    type="text"
                    required
                    placeholder="e.g., CS"
                    value={deptForm.code}
                    onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </FormField>

                <FormField id="dept-name" label="Department Name" required>
                  <input
                    id="dept-name"
                    type="text"
                    required
                    placeholder="e.g., Computer Science"
                    value={deptForm.name}
                    onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </FormField>

                <Button type="submit">Create Department</Button>
              </form>
            </Card>

            <Card title="Add Program">
              <form onSubmit={handleCreateProgram} className="space-y-3">
                <FormField id="prog-dept" label="Department" required>
                  <select
                    id="prog-dept"
                    value={progForm.departmentId}
                    onChange={(e) => setProgForm({ ...progForm, departmentId: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    {departments.map((d) => (
                      <option key={d._id} value={d._id}>
                        {d.code} — {d.name}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField id="prog-code" label="Program Code" required>
                  <input
                    id="prog-code"
                    type="text"
                    required
                    placeholder="e.g., BSCS"
                    value={progForm.code}
                    onChange={(e) => setProgForm({ ...progForm, code: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </FormField>

                <FormField id="prog-name" label="Program Name" required>
                  <input
                    id="prog-name"
                    type="text"
                    required
                    placeholder="e.g., BS Computer Science"
                    value={progForm.name}
                    onChange={(e) => setProgForm({ ...progForm, name: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </FormField>

                <Button type="submit">Create Program</Button>
              </form>
            </Card>
          </div>

          <Card title="Departments">
            <DataTable
              columns={[
                { key: 'code', label: 'Code' },
                { key: 'name', label: 'Name' },
                {
                  key: 'isActive',
                  label: 'Status',
                  render: (row) => <StatusBadge status={row.isActive ? 'ACTIVE' : 'INACTIVE'} />,
                },
              ]}
              rows={departments}
            />
          </Card>

          <Card title="Programs">
            <DataTable
              columns={[
                { key: 'code', label: 'Code' },
                { key: 'name', label: 'Program' },
                {
                  key: 'departmentId',
                  label: 'Department',
                  render: (row) => row.departmentId?.name || '—',
                },
                { key: 'degreeLevel', label: 'Level' },
                { key: 'totalCreditHours', label: 'Credits' },
              ]}
              rows={programs}
            />
          </Card>
        </div>
      )}

      {activeTab === 'semesters' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card title="Add Semester">
              <form onSubmit={handleCreateSemester} className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormField id="sem-name" label="Semester Name" required>
                    <input
                      id="sem-name"
                      type="text"
                      required
                      placeholder="e.g., Spring 2027"
                      value={semForm.name}
                      onChange={(e) => setSemForm({ ...semForm, name: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </FormField>

                  <FormField id="sem-code" label="Semester Code" required>
                    <input
                      id="sem-code"
                      type="text"
                      required
                      placeholder="e.g., SPR2027"
                      value={semForm.code}
                      onChange={(e) => setSemForm({ ...semForm, code: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </FormField>

                  <FormField id="sem-start" label="Start Date" required>
                    <input
                      id="sem-start"
                      type="date"
                      required
                      value={semForm.startDate}
                      onChange={(e) => setSemForm({ ...semForm, startDate: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </FormField>

                  <FormField id="sem-end" label="End Date" required>
                    <input
                      id="sem-end"
                      type="date"
                      required
                      value={semForm.endDate}
                      onChange={(e) => setSemForm({ ...semForm, endDate: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </FormField>
                </div>

                <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={semForm.isCurrent}
                    onChange={(e) => setSemForm({ ...semForm, isCurrent: e.target.checked })}
                  />
                  Mark as Current Semester
                </label>
                <Button type="submit">Create Semester</Button>
              </form>
            </Card>

            <Card title="Send Academic Notification">
              <form onSubmit={handleSendNotice} className="space-y-3">
                <FormField id="notice-audience" label="Target Audience" required>
                  <select
                    id="notice-audience"
                    value={noticeForm.targetRole}
                    onChange={(e) => setNoticeForm({ ...noticeForm, targetRole: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value={ROLES.STUDENT}>All Active Students</option>
                    <option value={ROLES.HOSTEL_ADMIN}>Hostel Administrators</option>
                    <option value={ROLES.ACADEMIC_ADMIN}>Academic Administrators</option>
                  </select>
                </FormField>

                <FormField id="notice-title" label="Notification Title" required>
                  <input
                    id="notice-title"
                    type="text"
                    required
                    placeholder="e.g., Midterm Schedule Released"
                    value={noticeForm.title}
                    onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </FormField>

                <FormField id="notice-message" label="Announcement Message" required>
                  <textarea
                    id="notice-message"
                    rows={2}
                    required
                    placeholder="Write announcement message..."
                    value={noticeForm.message}
                    onChange={(e) => setNoticeForm({ ...noticeForm, message: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </FormField>

                <Button type="submit">Send Notification</Button>
              </form>
            </Card>
          </div>

          <Card title="Semesters">
            <DataTable
              columns={[
                { key: 'code', label: 'Code' },
                { key: 'name', label: 'Semester' },
                { key: 'startDate', label: 'Start', render: (row) => formatDate(row.startDate) },
                { key: 'endDate', label: 'End', render: (row) => formatDate(row.endDate) },
                {
                  key: 'isCurrent',
                  label: 'Current',
                  render: (row) =>
                    row.isCurrent ? <StatusBadge status="ACTIVE" /> : <span>—</span>,
                },
              ]}
              rows={semesters}
            />
          </Card>
        </div>
      )}
    </div>
  );
}