import { useCallback, useEffect, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { ErrorState } from '../../components/ui/ErrorState';
import { useToast } from '../../components/ui/ToastProvider';
import { academicService } from '../../services/academicService';
import { notificationService } from '../../services/notificationService';
import { formatDate } from '../../utils/formatters';
import { ROLES } from '../../utils/constants';

export function AcademicStructurePage() {
  const { notify } = useToast();
  const [departments, setDepartments] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [deptForm, setDeptForm] = useState({ code: '', name: '', description: '' });
  const [progForm, setProgForm] = useState({
    departmentId: '',
    code: '',
    name: '',
    degreeLevel: 'BS',
    totalSemesters: 8,
    totalCreditHours: 132,
  });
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
      const [dList, pList, sList] = await Promise.all([
        academicService.getDepartments(),
        academicService.getPrograms(),
        academicService.getSemesters(),
      ]);
      setDepartments(dList);
      setPrograms(pList);
      setSemesters(sList);
      if (dList.length && !progForm.departmentId) {
        setProgForm((prev) => ({ ...prev, departmentId: dList[0]._id }));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load academic structure.');
    } finally {
      setLoading(false);
    }
  }, [progForm.departmentId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateDepartment = async (e) => {
    e.preventDefault();
    try {
      await academicService.createDepartment(deptForm);
      setDeptForm({ code: '', name: '', description: '' });
      notify('Department saved to MongoDB Atlas.', 'success');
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
      notify('Program saved to MongoDB Atlas.', 'success');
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
      notify('Semester saved to MongoDB Atlas.', 'success');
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

  if (loading) return <LoadingSpinner label="Loading departments, programs & semesters..." />;
  if (error) return <ErrorState message={error} onRetry={loadAll} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
          Departments, Programs, Semesters &amp; Announcements
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Live full-stack integration with Express + MongoDB Atlas.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Add Department">
          <form onSubmit={handleCreateDepartment} className="space-y-3">
            <input
              type="text"
              required
              placeholder="Code (e.g., CS)"
              value={deptForm.code}
              onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Department Name (e.g., Computer Science)"
              value={deptForm.name}
              onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <Button type="submit">Create Department</Button>
          </form>
        </Card>

        <Card title="Add Program">
          <form onSubmit={handleCreateProgram} className="space-y-3">
            <select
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
            <input
              type="text"
              required
              placeholder="Program Code (e.g., BSCS)"
              value={progForm.code}
              onChange={(e) => setProgForm({ ...progForm, code: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Program Name (e.g., BS Computer Science)"
              value={progForm.name}
              onChange={(e) => setProgForm({ ...progForm, name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <Button type="submit">Create Program</Button>
          </form>
        </Card>

        <Card title="Add Semester">
          <form onSubmit={handleCreateSemester} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Name (e.g., Spring 2027)"
                value={semForm.name}
                onChange={(e) => setSemForm({ ...semForm, name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Code (e.g., SPR2027)"
                value={semForm.code}
                onChange={(e) => setSemForm({ ...semForm, code: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="date"
                required
                value={semForm.startDate}
                onChange={(e) => setSemForm({ ...semForm, startDate: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="date"
                required
                value={semForm.endDate}
                onChange={(e) => setSemForm({ ...semForm, endDate: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-700">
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
            <select
              value={noticeForm.targetRole}
              onChange={(e) => setNoticeForm({ ...noticeForm, targetRole: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value={ROLES.STUDENT}>All Active Students</option>
              <option value={ROLES.HOSTEL_ADMIN}>Hostel Administrators</option>
              <option value={ROLES.ACADEMIC_ADMIN}>Academic Administrators</option>
            </select>
            <input
              type="text"
              required
              placeholder="Notification Title"
              value={noticeForm.title}
              onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              required
              placeholder="Announcement message..."
              value={noticeForm.message}
              onChange={(e) => setNoticeForm({ ...noticeForm, message: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <Button type="submit">Send Notification</Button>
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
  );
}