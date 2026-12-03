const BADGE_STYLES = {
  ACTIVE: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  APPROVED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  ENROLLED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  VERIFIED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  PAID: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  RESOLVED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  AVAILABLE: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  PENDING: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  PENDING_VERIFICATION: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  PARTIALLY_PAID: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  OPEN: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  IN_PROGRESS: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  ALLOCATED: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  REJECTED: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  CANCELLED: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  UNPAID: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  OVERDUE: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  FULL: 'bg-slate-100 text-slate-700 ring-slate-600/20',
};

export function StatusBadge({ status = 'PENDING' }) {
  const normalized = String(status).toUpperCase();
  const style = BADGE_STYLES[normalized] || 'bg-slate-100 text-slate-700 ring-slate-600/20';

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style}`}
    >
      {normalized.replaceAll('_', ' ')}
    </span>
  );
}