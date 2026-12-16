import { useEffect, useState } from 'react';
import {
  Bell,
  Briefcase,
  Building2,
  Compass,
  LogOut,
  MessageSquare,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthModal } from './components/AuthModal';
import { EmployerDashboard } from './components/EmployerDashboard';
import { ExpertsView } from './components/ExpertsView';
import { HomeView } from './components/HomeView';
import { JobsView } from './components/JobsView';
import { MessagesView } from './components/MessagesView';
import { NotificationsView } from './components/NotificationsView';
import { ProfileView } from './components/ProfileView';
import { setAuthToken } from './lib/api';
import { DEMO_NOTIFICATIONS } from './lib/demoData';
import { ROLE_LABELS } from './lib/format';
import { cachePartnerHint, type PartnerSummary } from './lib/messaging';
import {
  SUPABASE_AUTO_CONNECT_ENABLED,
  fetchProfileByEmailFromSupabase,
  fetchProfileByIdFromSupabase,
  isSupabaseConfigured,
  supabase,
} from './lib/supabase';
import type { AppNotification, UserProfile } from './types';

type ActiveTab =
  | 'home'
  | 'jobs'
  | 'experts'
  | 'messages'
  | 'notifications'
  | 'profile'
  | 'employer'
  | 'admin';

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register' | 'admin'>('login');

  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [chatPartnerId, setChatPartnerId] = useState<string | null>(null);
  const [chatPartnerHint, setChatPartnerHint] = useState<PartnerSummary | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  // Restore active user profile from Supabase session on reload (only when auto-connect is enabled)
  useEffect(() => {
    if (!SUPABASE_AUTO_CONNECT_ENABLED || !isSupabaseConfigured || !supabase) return;
    const client = supabase;

    const restoreSessionProfile = async () => {
      try {
        const { data } = await client.auth.getSession();
        const supaUser = data.session?.user;
        if (!supaUser) return;
        const profile =
          (await fetchProfileByIdFromSupabase(supaUser.id)) ||
          (supaUser.email ? await fetchProfileByEmailFromSupabase(supaUser.email) : null);
        if (profile) {
          setAuthToken(data.session?.access_token || 'supabase_session');
          setCurrentUser(profile);
        }
      } catch {
        // ignore session restore error
      }
    };

    void restoreSessionProfile();
    const { data: authListener } = client.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setAuthToken(null);
        setCurrentUser(null);
      } else if (event === 'SIGNED_IN') {
        void restoreSessionProfile();
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  function handleAuthenticated(token: string, user: UserProfile) {
    setAuthToken(token);
    setCurrentUser(user);
    if (!SUPABASE_AUTO_CONNECT_ENABLED) {
      setNotifications(DEMO_NOTIFICATIONS.map((n) => ({ ...n, user_id: user.id })));
    }
    if (user.role === 'admin') {
      setActiveTab('admin');
    } else if (user.role === 'employer') {
      setActiveTab('employer');
    } else {
      setActiveTab('home');
    }
  }

  function handleLogout() {
    if (SUPABASE_AUTO_CONNECT_ENABLED && isSupabaseConfigured && supabase) {
      void supabase.auth.signOut();
    }
    setAuthToken(null);
    setCurrentUser(null);
    setNotifications([]);
    setActiveTab('home');
  }

  function openAuth(mode: 'login' | 'register' | 'admin' = 'login') {
    setAuthInitialMode(mode);
    setAuthModalOpen(true);
  }

  function handleMessageUser(partnerId: string, partnerHint?: PartnerSummary) {
    if (partnerHint) {
      cachePartnerHint(partnerHint);
      setChatPartnerHint(partnerHint);
    } else {
      setChatPartnerHint(null);
    }
    setChatPartnerId(partnerId);
    setActiveTab('messages');
  }

  function handleSelectJob(jobId: string) {
    setSelectedJobId(jobId);
    setActiveTab('jobs');
  }

  const unreadNotifsCount = notifications.filter((n) => !n.is_read).length;

  const navItems: { id: ActiveTab; label: string; icon: typeof Compass; requiresAuth?: boolean }[] = [
    { id: 'home', label: 'الرئيسية', icon: Compass },
    { id: 'jobs', label: 'الوظائف', icon: Briefcase },
    { id: 'experts', label: 'الخبراء', icon: Users },
    ...(currentUser?.role === 'employer'
      ? [{ id: 'employer' as ActiveTab, label: 'لوحة الشركة', icon: Building2, requiresAuth: true }]
      : []),
    ...(currentUser?.role === 'admin'
      ? [{ id: 'admin' as ActiveTab, label: 'الإدارة', icon: ShieldCheck, requiresAuth: true }]
      : []),
    { id: 'messages' as ActiveTab, label: 'الرسائل', icon: MessageSquare },
  ];

  const mobileBottomNav: { id: ActiveTab; label: string; icon: typeof Compass }[] = [
    { id: 'home', label: 'الرئيسية', icon: Compass },
    { id: 'jobs', label: 'الوظائف', icon: Briefcase },
    { id: 'experts', label: 'الخبراء', icon: Users },
    ...(currentUser
      ? [
          {
            id: (currentUser.role === 'employer'
              ? 'employer'
              : currentUser.role === 'admin'
                ? 'admin'
                : 'messages') as ActiveTab,
            label:
              currentUser.role === 'employer'
                ? 'الشركة'
                : currentUser.role === 'admin'
                  ? 'الإدارة'
                  : 'الرسائل',
            icon:
              currentUser.role === 'employer'
                ? Building2
                : currentUser.role === 'admin'
                  ? ShieldCheck
                  : MessageSquare,
          },
          { id: 'profile' as ActiveTab, label: 'حسابي', icon: User },
        ]
      : [{ id: 'messages' as ActiveTab, label: 'الرسائل', icon: MessageSquare }]),
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4ED] text-[#252D27]">
      {/* Deep Forest Green Top Navigation Bar */}
      <header className="sticky top-0 z-30 h-14 sm:h-16 bg-[#102C25] text-[#F7F4ED] border-b border-[#285746]/60 shadow-[0_2px_10px_rgba(16,44,37,0.12)]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="text-lg sm:text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 font-display flex items-center gap-2"
          >
            <span className="text-[#B69A68]">درب</span>
            <span className="text-[#D8C3A5]/60 font-normal text-sm">|</span>
            <span className="text-sm font-bold tracking-wider text-[#F7F4ED]">DARB</span>
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#D8C3A5]">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1.5 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    isActive
                      ? 'text-white border-[#B69A68] font-semibold'
                      : 'border-transparent hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            {currentUser && (
              <button
                type="button"
                onClick={() => setActiveTab('notifications')}
                className={`py-1.5 transition-colors whitespace-nowrap shrink-0 border-b-2 inline-flex items-center gap-1.5 ${
                  activeTab === 'notifications'
                    ? 'text-white border-[#B69A68] font-semibold'
                    : 'border-transparent hover:text-white'
                }`}
              >
                <span>الإشعارات</span>
                {unreadNotifsCount > 0 && (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#B69A68] text-[#102C25] text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadNotifsCount}
                  </span>
                )}
              </button>
            )}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {currentUser ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('notifications')}
                  className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#D8C3A5] hover:bg-[#173D32] relative"
                  aria-label="الإشعارات"
                >
                  <Bell className="w-5 h-5" />
                  {unreadNotifsCount > 0 && (
                    <span className="absolute top-2.5 left-2.5 w-2 h-2 rounded-full bg-[#B69A68]" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('profile')}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[#173D32] hover:bg-[#285746] border border-[#285746] text-xs font-semibold text-white whitespace-nowrap shrink-0 inline-flex items-center gap-2 transition-colors"
                >
                  <User className="w-4 h-4 text-[#B69A68]" />
                  <span className="max-w-[110px] truncate">{currentUser.name}</span>
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#285746] text-[#D8C3A5] hover:text-white hover:bg-[#79543B] hover:border-[#79543B] transition-colors"
                  aria-label="تسجيل الخروج"
                  title="تسجيل الخروج"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openAuth('login')}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#173D32] hover:bg-[#285746] border border-[#B69A68]/40 text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
              >
                تسجيل الدخول
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-12">
        {activeTab === 'home' && (
          <HomeView
            currentUser={currentUser}
            onNavigateTab={(tab) => setActiveTab(tab as ActiveTab)}
            onSelectJob={handleSelectJob}
            onOpenAuth={(mode) => openAuth(mode)}
          />
        )}

        {activeTab === 'jobs' && (
          <JobsView
            currentUser={currentUser}
            initialJobId={selectedJobId}
            onRequireAuth={() => openAuth('login')}
            onMessageEmployer={handleMessageUser}
            onUserUpdated={setCurrentUser}
          />
        )}

        {activeTab === 'experts' && (
          <ExpertsView
            currentUser={currentUser}
            onRequireAuth={() => openAuth('login')}
            onMessageUser={handleMessageUser}
          />
        )}

        {activeTab === 'messages' && (
          <MessagesView
            currentUser={currentUser}
            initialPartnerId={chatPartnerId}
            initialPartnerHint={chatPartnerHint}
            incomingMessage={null}
            onThreadsUpdated={() => {}}
            onRequireAuth={() => openAuth('login')}
          />
        )}

        {activeTab === 'notifications' && currentUser && (
          <NotificationsView
            notifications={notifications}
            onMarkAllRead={() =>
              setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
            }
            onMarkRead={(id) =>
              setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)))
            }
            onNavigateTab={(tab) => setActiveTab(tab as ActiveTab)}
          />
        )}

        {activeTab === 'profile' && currentUser && (
          <ProfileView user={currentUser} onUserUpdated={setCurrentUser} />
        )}

        {activeTab === 'employer' && currentUser && (currentUser.role === 'employer' || currentUser.role === 'admin') && (
          <EmployerDashboard currentUser={currentUser} onMessageApplicant={handleMessageUser} />
        )}

        {activeTab === 'admin' && currentUser && currentUser.role === 'admin' && <AdminDashboard />}
      </main>

      <footer className="hidden md:block border-t border-[#E5DED1] bg-[#EEE8DC]/70 py-6">
        <div className="max-w-7xl mx-auto px-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#77766C]">
          <span>منصة درب المهنية — العراق · العملة المعتمدة: الدينار العراقي (IQD)</span>
          <div className="flex items-center gap-5">
            {currentUser ? (
              <span className="text-[#252D27] font-medium">الحساب النشط: {ROLE_LABELS[currentUser.role]}</span>
            ) : (
              <button
                type="button"
                onClick={() => openAuth('admin')}
                className="text-[#79543B] hover:text-[#4B3428] font-medium underline"
              >
                بوابة الإدارة
              </button>
            )}
          </div>
        </div>
      </footer>

      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E5DED1] shadow-[0_-4px_16px_rgba(16,44,37,0.06)]"
        aria-label="التنقل السريع"
      >
        <div
          className={`grid h-16 items-center ${
            mobileBottomNav.length === 5 ? 'grid-cols-5' : 'grid-cols-4'
          }`}
        >
          {mobileBottomNav.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors ${
                  isActive ? 'text-[#173D32] font-semibold' : 'text-[#77766C]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-medium leading-none whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authInitialMode}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />
    </div>
  );
}
