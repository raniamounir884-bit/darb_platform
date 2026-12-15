import { Bell, CheckCheck } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { formatRelativeTimeAr } from '../lib/format';
import type { AppNotification } from '../types';

interface NotificationsViewProps {
  notifications: AppNotification[];
  onRefresh: () => Promise<void>;
  onNavigateTab: (tab: string) => void;
}

export function NotificationsView({ notifications, onRefresh, onNavigateTab }: NotificationsViewProps) {
  async function handleReadAll() {
    await apiFetch('/api/notifications/read-all', { method: 'PATCH' });
    await onRefresh();
  }

  async function handleOpenNotification(n: AppNotification) {
    if (!n.is_read) {
      await apiFetch(`/api/notifications/${n.id}/read`, { method: 'PATCH' });
      await onRefresh();
    }
    if (n.link_tab) {
      onNavigateTab(n.link_tab);
    }
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#102C25]">الإشعارات</h1>
          <p className="text-sm text-[#77766C] mt-1">
            تنبيهات طلبات التوظيف، مواعيد الاستشارات، والرسائل الواردة
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={handleReadAll}
            className="min-h-[42px] px-4 rounded-xl border border-[#E5DED1] bg-white hover:border-[#79543B] text-xs font-semibold text-[#4B3428] inline-flex items-center gap-1.5 transition-colors"
          >
            <CheckCheck className="w-4 h-4 text-[#173D32]" />
            <span>تحديد الكل كمقروء</span>
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="darb-card rounded-2xl p-10 text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#EEE8DC] text-[#79543B] flex items-center justify-center mx-auto">
            <Bell className="w-6 h-6" />
          </div>
          <p className="text-base font-bold text-[#102C25]">لا توجد إشعارات حالياً</p>
          <p className="text-sm text-[#77766C]">ستصلك التنبيهات فور وجود تحديثات على حسابك.</p>
        </div>
      ) : (
        <div className="darb-card rounded-2xl divide-y divide-[#EEE8DC] overflow-hidden">
          {notifications.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => handleOpenNotification(n)}
              className={`w-full text-right p-4 sm:p-5 transition-colors flex items-start justify-between gap-4 ${
                n.is_read ? 'hover:bg-[#EEE8DC]/35' : 'bg-[#EEE8DC]/60 hover:bg-[#EEE8DC]/85'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-[#102C25]">{n.title}</h3>
                  {!n.is_read && (
                    <span className="text-[11px] font-semibold text-[#173D32]">جديد</span>
                  )}
                </div>
                <p className="text-sm text-[#252D27]">{n.body}</p>
                <p className="text-xs text-[#77766C]">{formatRelativeTimeAr(n.created_at)}</p>
              </div>
              {!n.is_read && (
                <span className="w-2 h-2 rounded-full bg-[#B69A68] shrink-0 mt-2" aria-hidden="true" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
