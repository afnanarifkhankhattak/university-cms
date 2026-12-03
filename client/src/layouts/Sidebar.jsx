import { NavLink } from 'react-router-dom';
import {
  BedDouble,
  BookOpen,
  Building2,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { ROLES, ROLE_LABELS } from '../utils/constants';

const NAV_BY_ROLE = {
  [ROLES.STUDENT]: [
    { to: '/student/dashboard', label: 'My Dashboard', icon: LayoutDashboard },
    { to: '/student/academics', label: 'Academics & Fees', icon: GraduationCap },
    { to: '/student/hostel', label: 'Hostel & Roommates', icon: BedDouble },
  ],
  [ROLES.HOSTEL_ADMIN]: [
    { to: '/hostel-admin/dashboard', label: 'Hostel Dashboard', icon: LayoutDashboard },
    { to: '/hostel-admin/operations', label: 'Hostels, Rooms & Apps', icon: Building2 },
    { to: '/hostel-admin/complaints', label: 'Complaints & Reports', icon: ClipboardList },
  ],
  [ROLES.ACADEMIC_ADMIN]: [
    { to: '/academic-admin/dashboard', label: 'Academic Dashboard', icon: LayoutDashboard },
    { to: '/academic-admin/students', label: 'Students & Structure', icon: Users },
    { to: '/academic-admin/courses-fees', label: 'Courses, Exams & Fees', icon: BookOpen },
  ],
};

export function Sidebar({ role, mobileOpen, onClose }) {
  const items = NAV_BY_ROLE[role] || [];

  const content = (
    <aside className="flex h-full w-64 flex-col border-r border-slate-200 bg-white">
      <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">University CMS</p>
            <p className="text-[11px] font-medium text-indigo-600">
              {ROLE_LABELS[role] || 'Portal'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Primary Sidebar Navigation" className="flex-1 space-y-1 p-3">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block lg:shrink-0">{content}</div>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onClose}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full">{content}</div>
        </div>
      )}
    </>
  );
}