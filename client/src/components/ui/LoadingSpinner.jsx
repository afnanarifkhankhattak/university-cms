import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading data...' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-8 text-slate-600"
    >
      <Loader2 className="h-6 w-6 animate-spin text-indigo-600" aria-hidden="true" />
      <span className="text-sm">{label}</span>
    </div>
  );
}