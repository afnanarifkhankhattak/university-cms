import { useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';
import { ROLE_HOME_ROUTES } from '../../utils/constants';

export function UnauthorizedPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleGoHome = () => {
    if (user?.role && ROLE_HOME_ROUTES[user.role]) {
      navigate(ROLE_HOME_ROUTES[user.role], { replace: true });
    } else {
      navigate('/login', { replace: true });
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-lg font-bold text-slate-900">Access Denied (403)</h1>
        <p className="mt-2 text-sm text-slate-500">
          Your current role does not have permission to view this page.
        </p>
        <Button className="mt-5" onClick={handleGoHome}>
          Return to My Dashboard
        </Button>
      </div>
    </div>
  );
}