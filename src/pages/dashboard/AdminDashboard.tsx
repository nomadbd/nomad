import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './AdminDashboard.module.css';
import { supabase } from '@/supabaseClient';

import {
  AdminOverview,
  AdminOrders,
  AdminProducts,
  AdminStaff,
  AdminCustomers,
  AdminLogistics,
  BannerManager,
  StaffProfile,
  AdminMessages,
  AdminNotifications
} from '../../components/admin';
import AdminReminders from '../../components/admin/reminders/AdminReminders';
import { SendInvite, AmbassadorList } from '../../components/admin/ambassadors';
import AdminActivityLog from '../../components/admin/history/AdminActivityLog';

import { AdminHeader } from './AdminHeader';
import { AdminSidebar } from './AdminSidebar';
import ReminderLoading from '../../components/ui/ReminderLoading';

export type TabType =
  | 'overview'
  | 'orders'
  | 'products'
  | 'banners'
  | 'logistics'
  | 'messages'
  | 'notifications'
  | 'customers'
  | 'ambassadors'
  | 'staff'
  | 'reminders'
  | 'history';

const ENTRY_REMINDER_KEY = 'admin_entry_reminder_shown';
const ENTRY_REMINDER_WINDOW_TAG = '[ADMIN_ENTRY_REMINDER_SHOWN]';
const DURATION_STORAGE_KEY = 'admin_reminder_duration_seconds';
const DEFAULT_REMINDER_DURATION_MS = 10000;
let inMemoryReminderShown = false;

const hasShownReminderInSession = (): boolean => {
  if (inMemoryReminderShown) return true;

  try {
    if (sessionStorage.getItem(ENTRY_REMINDER_KEY) === '1') {
      inMemoryReminderShown = true;
      return true;
    }
  } catch {
    // Ignore sessionStorage errors
  }

  try {
    if (typeof window !== 'undefined' && typeof window.name === 'string') {
      if (window.name.includes(ENTRY_REMINDER_WINDOW_TAG)) {
        inMemoryReminderShown = true;
        return true;
      }
    }
  } catch {
    // Ignore window.name errors
  }

  return false;
};

const markReminderShownInSession = (): void => {
  inMemoryReminderShown = true;

  try {
    sessionStorage.setItem(ENTRY_REMINDER_KEY, '1');
  } catch {
    // Ignore sessionStorage write errors
  }

  try {
    if (typeof window !== 'undefined' && typeof window.name === 'string') {
      if (!window.name.includes(ENTRY_REMINDER_WINDOW_TAG)) {
        window.name = `${window.name}${ENTRY_REMINDER_WINDOW_TAG}`;
      }
    }
  } catch {
    // Ignore window.name write errors
  }
};

export const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();

  const getTabFromURL = (): TabType => {
    if (typeof window === 'undefined') return 'overview';
    const params = new URLSearchParams(window.location.search);
    const tab = params.get('tab') as TabType;
    const validTabs: TabType[] = [
      'overview', 'orders', 'products', 'banners', 'logistics', 'messages',
      'notifications', 'customers', 'ambassadors', 'staff', 'reminders', 'history'
    ];
    return validTabs.includes(tab) ? tab : 'overview';
  };

  const [activeTab, setActiveTab] = useState<TabType>(getTabFromURL);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [isFilterOpen, setIsFilterOpen] = useState<boolean>(false);
  const [isAddOpen, setIsAddOpen] = useState<boolean>(false);
  const [isLogisticsSettingsOpen, setIsLogisticsSettingsOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [activeChat, setActiveChat] = useState<{
    id: string;
    userName: string;
    userEmail?: string;
    userPhone?: string;
    role: string;
  } | null>(null);

  const [userName, setUserName] = useState<string>('');
  const [userEmail, setUserEmail] = useState<string>('');
  const [userRole, setUserRole] = useState<string>('');
  const [userDesignation, setUserDesignation] = useState<string>('');
  const [profileData, setProfileData] = useState<any>(null);

  const initialShouldShowReminder = !hasShownReminderInSession();
  if (initialShouldShowReminder) {
    markReminderShownInSession();
  }

  const [loading, setLoading] = useState<boolean>(true);
  const [showEntryReminder, setShowEntryReminder] = useState<boolean>(initialShouldShowReminder);
  const [reminderDurationMs, setReminderDurationMs] = useState<number>(DEFAULT_REMINDER_DURATION_MS);
  const [isProfileOpen, setIsProfileOpen] = useState<boolean>(false);

  const reminderTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shouldShowEntryRef = useRef<boolean>(initialShouldShowReminder);
  const scrollToTopOnTabChangeRef = useRef<boolean>(false);

  const handleTabChange = (tab: TabType) => {
    scrollToTopOnTabChangeRef.current = true;
    setActiveTab(tab);
    setMenuOpen(false);
    setIsSearchOpen(false);
    setIsAddOpen(false);
    setIsLogisticsSettingsOpen(false);
    setSearchQuery('');
    setActiveChat(null);

    const searchParams = new URLSearchParams(window.location.search);
    searchParams.set('tab', tab);
    const newPath = `${window.location.pathname}?${searchParams.toString()}`;

    window.history.pushState({ path: newPath }, '', newPath);
  };

  const toggleMenu = () => {
    setMenuOpen((wasOpen) => {
      const next = !wasOpen;
      if (next) {
        setIsSearchOpen(false);
        setIsFilterOpen(false);
      }
      return next;
    });
  };

  useEffect(() => {
    const handlePopState = () => {
      scrollToTopOnTabChangeRef.current = true;
      setActiveTab(getTabFromURL());
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const { body } = document;

    if (menuOpen) {
      const scrollY = window.scrollY;
      body.style.position = 'fixed';
      body.style.top = `-${scrollY}px`;
      body.style.width = '100%';
      body.style.overflow = 'hidden';
      body.dataset.savedScrollY = scrollY.toString();
      return;
    }

    const savedScrollY = parseInt(body.dataset.savedScrollY || '0', 10);
    const shouldResetTop = scrollToTopOnTabChangeRef.current;
    scrollToTopOnTabChangeRef.current = false;

    body.style.position = '';
    body.style.top = '';
    body.style.width = '';
    body.style.overflow = '';
    delete body.dataset.savedScrollY;

    if (shouldResetTop) {
      window.scrollTo(0, 0);
    } else if (savedScrollY > 0) {
      window.scrollTo(0, savedScrollY);
    }
  }, [menuOpen]);

  const fetchCurrentUserAndRole = async (): Promise<boolean> => {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (user) {
        setUserEmail(user.email || '');

        const { data: profile, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (!error && profile) {
          setUserName(profile.name || '');
          setUserRole(profile.role || '');
          setUserDesignation(profile.designation || '');
          setProfileData({ ...profile, email: user.email });
        } else {
          setProfileData({ email: user.email });
        }
        return true;
      } else {
        navigate('/', { replace: true });
        return false;
      }
    } catch (err) {
      console.error('Error fetching user profile:', err);
      return false;
    }
  };

  const getReminderDurationMs = async (): Promise<number> => {
    try {
      const { data, error } = await supabase
        .from('reminders')
        .select('display_duration_seconds')
        .limit(1)
        .maybeSingle();

      if (!error && data) {
        const numericSec = Number(data.display_duration_seconds);
        if (!Number.isNaN(numericSec) && numericSec >= 1 && numericSec <= 120) {
          return numericSec * 1000;
        }
      }

      const localSaved = Number(localStorage.getItem(DURATION_STORAGE_KEY));
      if (!Number.isNaN(localSaved) && localSaved >= 1 && localSaved <= 120) {
        return localSaved * 1000;
      }
    } catch {
      // Fallback to default duration
    }
    return DEFAULT_REMINDER_DURATION_MS;
  };

  useEffect(() => {
    let isMounted = true;
    const shouldShowEntry = shouldShowEntryRef.current;

    const initDashboard = async () => {
      const startTime = Date.now();
      const [hasUser, durationMs] = await Promise.all([
        fetchCurrentUserAndRole(),
        shouldShowEntry ? getReminderDurationMs() : Promise.resolve(DEFAULT_REMINDER_DURATION_MS),
      ]);

      if (!isMounted) return;

      setReminderDurationMs(durationMs);

      if (!hasUser || !shouldShowEntry) {
        setShowEntryReminder(false);
        setLoading(false);
        return;
      }

      const elapsedTime = Date.now() - startTime;
      const remainingTime = Math.max(0, durationMs - elapsedTime);

      reminderTimerRef.current = setTimeout(() => {
        if (isMounted) {
          setShowEntryReminder(false);
          setLoading(false);
        }
      }, remainingTime);
    };

    initDashboard();

    return () => {
      isMounted = false;
      if (reminderTimerRef.current) {
        clearTimeout(reminderTimerRef.current);
      }
    };
  }, []);

  const normalizedRole = userRole.toUpperCase().trim();
  const hasAdminAccess = ['SUPER_ADMIN', 'ADMIN', 'STAFF'].includes(normalizedRole);

  useEffect(() => {
    if (!loading && !hasAdminAccess) {
      navigate('/profile', { replace: true });
    }
  }, [loading, hasAdminAccess, navigate]);

  if (loading) {
    return showEntryReminder ? <ReminderLoading durationMs={reminderDurationMs} /> : null;
  }

  if (!hasAdminAccess) {
    return null;
  }

  const isChatOpen = activeTab === 'messages' && !!activeChat;

  return (
    <div
      style={{
        backgroundColor: '#030303',
        color: '#fff',
        minHeight: '100dvh',
        fontFamily: 'monospace, sans-serif',
        width: '100%',
        maxWidth: '100%',
      }}
    >
      {!isChatOpen && (
        <AdminHeader
          styles={styles}
          isHeaderVisible={true}
          isSearchOpen={isSearchOpen}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onCloseSearch={() => {
            setIsSearchOpen(false);
            setSearchQuery('');
          }}
          activeTab={activeTab}
          isAddOpen={isAddOpen}
          onToggleAdd={() => setIsAddOpen(!isAddOpen)}
          onToggleSearch={() => setIsSearchOpen(!isSearchOpen)}
          isFilterOpen={isFilterOpen}
          onToggleFilter={() => setIsFilterOpen(!isFilterOpen)}
          isLogisticsSettingsOpen={isLogisticsSettingsOpen}
          onToggleLogisticsSettings={() => setIsLogisticsSettingsOpen(!isLogisticsSettingsOpen)}
          menuOpen={menuOpen}
          onToggleMenu={toggleMenu}
        />
      )}

      <div className={`${styles.nomadLayout} ${menuOpen ? styles.menuLocked : ''}`}>
        <AdminSidebar
          styles={styles}
          menuOpen={menuOpen}
          activeTab={activeTab}
          onTabChange={handleTabChange}
          userName={userName}
          userEmail={userEmail}
          userDesignation={userDesignation}
          onOpenProfile={() => setIsProfileOpen(true)}
        />

        {menuOpen && (
          <button
            type="button"
            className={styles.menuBackdrop}
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          />
        )}

        <main className={styles.nomadMain}>
          {activeTab === 'overview' && (
            <AdminOverview key="overview" userRole={userRole} showFilter={isFilterOpen} dateFormat="DD/MM/YYYY" />
          )}
          {activeTab === 'orders' && (
            <AdminOrders
              key="orders"
              isSearchOpen={isSearchOpen}
              isFilterOpen={isFilterOpen}
              onToggleSearch={() => setIsSearchOpen(prev => !prev)}
              onToggleFilter={() => setIsFilterOpen(prev => !prev)}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              dateFormat="DD/MM/YYYY"
            />
          )}
          {activeTab === 'products' && (
            <AdminProducts
              key="products"
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              isFilterOpen={isFilterOpen}
              isSearchOpen={isSearchOpen}
              dateFormat="DD/MM/YYYY"
              isAddOpen={isAddOpen}
              onToggleAdd={() => setIsAddOpen(prev => !prev)}
              onCloseAdd={() => setIsAddOpen(false)}
            />
          )}
          {activeTab === 'banners' && (
            <BannerManager
              key="banners"
              isAddOpen={isAddOpen}
              onCloseAdd={() => setIsAddOpen(false)}
            />
          )}
          {activeTab === 'logistics' && (
            <AdminLogistics
              key="logistics"
              searchQuery={searchQuery}
              isFilterOpen={isFilterOpen}
              isSettingsOpen={isLogisticsSettingsOpen}
            />
          )}
          {activeTab === 'messages' && (
            <AdminMessages
              key="messages"
              searchQuery={searchQuery}
              isFilterOpen={isFilterOpen}
              isSearchOpen={isSearchOpen}
              isAddOpen={isAddOpen}
              onCloseAdd={() => setIsAddOpen(false)}
              activeThreadId={activeChat?.id || null}
              onSelectThread={(id, thread) => {
                if (!id || !thread) {
                  setActiveChat(null);
                } else {
                  setActiveChat({
                    id: thread.id,
                    userName: thread.userName,
                    userEmail: thread.userEmail,
                    userPhone: thread.userPhone,
                    role: thread.role,
                  });
                }
              }}
            />
          )}
          {activeTab === 'notifications' && (
            <AdminNotifications key="notifications" />
          )}
          {activeTab === 'customers' && (
            <AdminCustomers
              key="customers"
              searchQuery={searchQuery}
              isFilterOpen={isFilterOpen}
              dateFormat="DD/MM/YYYY"
            />
          )}
          {activeTab === 'ambassadors' && (
            <>
              <AmbassadorList
                key="ambassadors-list"
                searchQuery={searchQuery}
                isFilterOpen={isFilterOpen}
                onOpenChat={(ambassadorId, ambassadorEmail) => {
                  handleTabChange('messages');
                  setActiveChat({
                    id: ambassadorId,
                    userName: '',
                    userEmail: ambassadorEmail,
                    role: 'AMBASSADOR',
                  });
                }}
              />
              <SendInvite
                key="ambassadors-invite"
                isOpen={isAddOpen}
                onClose={() => setIsAddOpen(false)}
              />
            </>
          )}
          {activeTab === 'staff' && (
            <AdminStaff
              key="staff"
              searchQuery={searchQuery}
              isFilterOpen={isFilterOpen}
              isSearchOpen={isSearchOpen}
              dateFormat="DD/MM/YYYY"
              isAddOpen={isAddOpen}
              onCloseAdd={() => setIsAddOpen(false)}
            />
          )}
          {activeTab === 'reminders' && (
            <AdminReminders
              key="reminders"
              searchQuery={searchQuery}
              isAddOpen={isAddOpen}
              onCloseAdd={() => setIsAddOpen(false)}
            />
          )}
          {activeTab === 'history' && (
            <AdminActivityLog
              key="history"
              onBack={() => handleTabChange('overview')}
            />
          )}
        </main>
      </div>

      <StaffProfile
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        profile={profileData}
        onRefreshProfile={fetchCurrentUserAndRole}
      />
    </div>
  );
};

export default AdminDashboard;
