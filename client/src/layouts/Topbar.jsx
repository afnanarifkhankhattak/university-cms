import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck, LogOut, Menu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ui/ToastProvider';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { StatusBadge } from '../components/ui/StatusBadge';
import { notificationService } from '../services/notificationService';
import { formatDate } from '../utils/formatters';
import { ROLE_LABELS } from '../utils/constants';

export function Topbar({ onOpenMenu }) {
  const { user, logout, isAuthenticated } = useAuth();
  const { notify } = useToast();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const data = await notificationService.getMine();
      setNotifications(data.items || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Keep topbar resilient if a background request fails
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markRead(id);
      await loadNotifications();
    } catch (err) {
      notify(err.response?.data?.message || 'Could not mark notification read.', 'error');
    }
  };

  const handleMarkAllRead = async () => {
    const unreadItems = notifications.filter((n) => !n.isRead);
    if (!unreadItems.length) return;
    setMarkingAll(true);
    try {
      await Promise.all(unreadItems.map((n) => notificationService.markRead(n._id)));
      await loadNotifications();
      notify('All notifications marked as read.', 'success');
    } catch (err) {
      notify(err.response?.data?.message || 'Could not update notifications.', 'error');
    } finally {
      setMarkingAll(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    notify('You have been logged out.', 'info');
  };

  return (
    <>
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open navigation menu"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div>
            <p className="text-sm font-semibold text-slate-900">
              {user?.fullName || 'Campus User'}
            </p>
            <p className="text-xs text-slate-500">
              {ROLE_LABELS[user?.role] || user?.role}
              {user?.studentProfile?.registrationNumber
                ? ` • ${user.studentProfile.registrationNumber}`
                : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              loadNotifications();
              setDrawerOpen(true);
            }}
            aria-label="Open notifications"
            className="relative rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </button>

          <Button variant="secondary" size="sm" onClick={handleLogout}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Logout</span>
          </Button>
        </div>
      </header>

      <Modal
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="My Notifications"
        maxWidth="max-w-lg"
      >
        {unreadCount > 0 && (
          <div className="mb-3 flex justify-end">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={markingAll}
              onClick={handleMarkAllRead}
            >
              <CheckCheck className="h-4 w-4" aria-hidden="true" />
              <span>Mark all read ({unreadCount})</span>
            </Button>
          </div>
        )}

        {notifications.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No notifications in your inbox yet.
          </p>
        ) : (
          <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
            {notifications.map((item) => (
              <div
                key={item._id}
                className={`rounded-xl border p-3.5 ${
                  item.isRead
                    ? 'border-slate-200 bg-slate-50/70'
                    : 'border-indigo-200 bg-indigo-50/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {item.title}
                      </span>
                      <StatusBadge status={item.module} />
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{item.message}</p>
                    <p className="mt-1.5 text-[11px] text-slate-400">
                      {formatDate(item.createdAt)}
                    </p>
                  </div>
                  {!item.isRead && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(item._id)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-indigo-700 ring-1 ring-indigo-200 hover:bg-indigo-50"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Mark read
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </>
  );
}