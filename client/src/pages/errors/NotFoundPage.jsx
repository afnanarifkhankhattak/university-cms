import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button } from '../../components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
          <Compass className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-lg font-bold text-slate-900">Page Not Found (404)</h1>
        <p className="mt-2 text-sm text-slate-500">
          The page you requested does not exist in this portal.
        </p>
        <Link to="/login" className="mt-5 inline-block">
          <Button>Go to Login</Button>
        </Link>
      </div>
    </div>
  );
}