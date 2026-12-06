import React, { useState, useEffect, useRef } from 'react';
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
const TAB_REMINDER_PREFIX = 'admin_tab_reminder_shown_';

export const AdminDashboard: React.FC = () => {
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
  const [loading, setLoading] = useState<boolean>(true);
  const [isProfileOpen, setIsProfileOpen] = useState<boolean>(false);

  const [showEntryReminder, setShowEntryReminder] = useState<boolean>(false);
  const [showTabReminder, setShowTabReminder] = useState<boolean>(false);
  const [tabReminderCategory, setTabReminderCategory] = useState<string>('');
  const hadEntryReminderRef = useRef<boolean>(false);
  const initialTabCheckedRef = useRef<boolean>(false);

  const markTabReminderSeen = (tab: TabType) => {
    try {
      sessionStorage.setItem(`${TAB_REMINDER_PREFIX}${tab}`, '1');
    } catch {
      // ignore storage errors
    }
  };

  const triggerTabReminderOnce = (tab: TabType) => {
    try {
      const storageKey = `${TAB_REMINDER_PREFIX}${tab}`;
      if (sessionStorage.getItem(storageKey)) {
        return;
      }

      sessionStorage.setItem(storageKey, '1');
      setTabReminderCategory(tab);
      setShowTabReminder(true);

      setTimeout(() => {
        setShowTabReminder(false);
      }, 10000);
    } catch {
      setTabReminderCategory(tab);
      setShowTabReminder(true);
      setTimeout(() => {
        setShowTabReminder(false);
      }, 10000);
    }
  };

  const handleTabChange = (tab: TabType) => {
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

    if (!loading) {
      triggerTabReminderOnce(tab);
    }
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
      const nextTab = getTabFromURL();
      setActiveTab(nextTab);
      if (!loading) {
        triggerTabReminderOnce(nextTab);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [loading]);

  useEffect(() => {
    const { body } = document;

    if (menuOpen) {
      const scrollY = window.scrollY;
      body.style.position = 'fixed';
      body.style.top = `-${scrollY}px`;
      body.style.width = '100%';
      body.style.overflow = 'hidden';
      body.dataset.savedScrollY = scrollY.toString();
    } else {
      const savedScrollY = parseInt(body.dataset.savedScrollY || '0', 10);

      const timer = setTimeout(() => {
        body.style.position = '';
        body.style.top = '';
        body.style.width = '';
        body.style.overflow = '';
        window.scrollTo(0, savedScrollY);
      }, 230);

      return () => clearTimeout(timer);
    }
  }, [menuOpen]);

  const fetchCurrentUserAndRole = async () => {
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
      } else {
        window.location.href = '/';
      }
    } catch (err) {
      console.error('Error fetching user profile:', err);
    }
  };

  useEffect(() => {
    let isMounted = true;
    let shouldShowEntry = false;

    try {
      shouldShowEntry = !sessionStorage.getItem(ENTRY_REMINDER_KEY);
      if (shouldShowEntry) {
        sessionStorage.setItem(ENTRY_REMINDER_KEY, '1');
      }
    } catch {
      shouldShowEntry = true;
    }

    hadEntryReminderRef.current = shouldShowEntry;
    setShowEntryReminder(shouldShowEntry);

    const initDashboard = async () => {
      const startTime = Date.now();
      await fetchCurrentUserAndRole();

      const elapsedTime = Date.now() - startTime;
      const minLoadingTime = shouldShowEntry ? 10000 : 0;
      const remainingTime = Math.max(0, minLoadingTime - elapsedTime);

      setTimeout(() => {
        if (isMounted) {
          setShowEntryReminder(false);
          setLoading(false);
        }
      }, remainingTime);
    };

    initDashboard();

    return () => {
      isMounted = false;
    };
  }, []);

  const normalizedRole = userRole.toUpperCase().trim();
  const hasAdminAccess = ['SUPER_ADMIN', 'ADMIN', 'STAFF'].includes(normalizedRole);

  useEffect(() => {
    if (!loading && !hasAdminAccess) {
      window.location.href = '/profile';
    }
  }, [loading, hasAdminAccess]);

  useEffect(() => {
    if (!loading && hasAdminAccess && !initialTabCheckedRef.current) {
      initialTabCheckedRef.current = true;
      if (hadEntryReminderRef.current) {
        markTabReminderSeen(activeTab);
      } else {
        triggerTabReminderOnce(activeTab);
      }
    }
  }, [loading, hasAdminAccess, activeTab]);

  if (loading) {
    if (showEntryReminder) {
      return <ReminderLoading />;
    }
    return null;
  }

  if (!hasAdminAccess) {
    return null;
  }

  if (showTabReminder) {
    return <ReminderLoading category={tabReminderCategory} />;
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
