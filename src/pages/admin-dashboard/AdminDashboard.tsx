import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './AdminDashboard.module.css';
import { supabase } from '@/supabaseClient';

import AdminOverview from '@/components/admin/overview/AdminOverview';
import AdminOrders from '@/components/admin/orders/AdminOrders';
import AdminProducts from '@/components/admin/products/AdminProducts';
import { AuthenticityReports } from '@/components/admin/reports';
import AdminStaff from '@/components/admin/staff/AdminStaff';
import AdminCustomers from '../../components/admin/customers/AdminCustomers';
import AdminLogistics from '../../components/admin/logistics/AdminLogistics';
import BannerManager from '../../components/admin/banners/BannerManager';
import StaffProfile from '../../components/admin/staff/StaffProfile';
import AdminMessages from '../../components/admin/messages/AdminMessages';
import AdminNotifications from '../../components/admin/notifications/AdminNotifications';
import SendInvite from '../../components/admin/partners/SendInvite';
import { PartnerList } from '@/components/admin/partners/PartnerList';
import AdminActivityLog from '../../components/admin/history/AdminActivityLog';
import AdminFooter from '../../components/admin/footer/AdminFooter';

import { AdminHeader } from './AdminHeader';
import { AdminSidebar } from './AdminSidebar';

export type TabType =
  | 'overview'
  | 'orders'
  | 'products'
  | 'reports'
  | 'banners'
  | 'logistics'
  | 'messages'
  | 'notifications'
  | 'customers'
  | 'partners'
  | 'staff'
  | 'history'
  | 'footer';

const LOW_STOCK_THRESHOLD = 5;

export const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();

  const getTabFromURL = (): TabType => {
    if (typeof window === 'undefined') return 'overview';
    const params = new URLSearchParams(window.location.search);
    const tab = params.get('tab') as TabType;
    const validTabs: TabType[] = [
      'overview', 'orders', 'products', 'reports', 'banners', 'logistics', 'messages',
      'notifications', 'customers', 'partners', 'staff', 'history', 'footer'
    ];
    return validTabs.includes(tab) ? tab : 'overview';
  };

  const [activeTab, setActiveTab] = useState<TabType>(getTabFromURL);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [isFilterOpen, setIsFilterOpen] = useState<boolean>(false);
  const [isAddOpen, setIsAddOpen] = useState<boolean>(false);
  const [isProductEditOpen, setIsProductEditOpen] = useState<boolean>(false);
  const [closeProductEditSignal, setCloseProductEditSignal] = useState<number>(0);
  const [isLogisticsSettingsOpen, setIsLogisticsSettingsOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isNotificationSearchVisible, setIsNotificationSearchVisible] = useState<boolean>(false);
  const [isRecipientModalOpen, setIsRecipientModalOpen] = useState<boolean>(false);
  const [isNoticeComposerOpen, setIsNoticeComposerOpen] = useState<boolean>(false);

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
  const [unreadMessagesCount, setUnreadMessagesCount] = useState<number>(0);
  const [pendingOrdersCount, setPendingOrdersCount] = useState<number>(0);
  const [unreadReportsCount, setUnreadReportsCount] = useState<number>(0);
  const [soldOutProductsCount, setSoldOutProductsCount] = useState<number>(0);
  const [lowStockProductsCount, setLowStockProductsCount] = useState<number>(0);

  const [loading, setLoading] = useState<boolean>(true);
  const [isProfileOpen, setIsProfileOpen] = useState<boolean>(false);

  const mainScrollRef = useRef<HTMLElement | null>(null);
  const userEmailRef = useRef<string>('');
  const activeTabRef = useRef<TabType>(activeTab);
  const isMarkingSeenRef = useRef<boolean>(false);
  const isMarkingReportsSeenRef = useRef<boolean>(false);

  useEffect(() => {
    userEmailRef.current = userEmail.trim().toLowerCase();
  }, [userEmail]);

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  const syncProductStockAlerts = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('stock_quantity, status');

      if (error || !data) return;

      let soldOut = 0;
      let lowStock = 0;

      data.forEach((row: any) => {
        const status = String(row.status ?? 'active').toLowerCase();
        if (status === 'archived' || status === 'hidden') return;

        const qty = Number(row.stock_quantity ?? 0);
        if (qty <= 0) {
          soldOut += 1;
        } else if (qty <= LOW_STOCK_THRESHOLD) {
          lowStock += 1;
        }
      });

      setSoldOutProductsCount(soldOut);
      setLowStockProductsCount(lowStock);
    } catch (err) {
      console.error('Failed to sync product stock alerts:', err);
    }
  }, []);

  const syncUnreadReportsCount = useCallback(async (markSeenIfOpen = false) => {
    try {
      const { data, error } = await supabase
        .from('authenticity_reports')
        .select('id, is_seen');

      if (error || !data) return;

      const unseenIds = data
        .filter((row: any) => row.is_seen !== true && row.id != null)
        .map((row: any) => String(row.id));

      if (
        (markSeenIfOpen || activeTabRef.current === 'reports') &&
        unseenIds.length > 0 &&
        !isMarkingReportsSeenRef.current
      ) {
        isMarkingReportsSeenRef.current = true;
        setUnreadReportsCount(0);
        await supabase
          .from('authenticity_reports')
          .update({ is_seen: true, seen_at: new Date().toISOString() })
          .in('id', unseenIds);
        isMarkingReportsSeenRef.current = false;
        return;
      }

      setUnreadReportsCount(unseenIds.length);
    } catch (err) {
      isMarkingReportsSeenRef.current = false;
      console.error('Failed to sync authenticity reports count:', err);
    }
  }, []);

  const syncPendingOrdersCount = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('id, status, is_seen');

      if (error || !data) return;

      const unseenIds: string[] = [];
      data.forEach((row: any) => {
        const rawStatus = String(row.status ?? 'Pending').trim().toLowerCase();
        const isPending = rawStatus === '' || rawStatus === 'pending';
        if (isPending && row.is_seen !== true && row.id != null) {
          unseenIds.push(String(row.id));
        }
      });

      if (activeTabRef.current === 'orders' && unseenIds.length > 0 && !isMarkingSeenRef.current) {
        isMarkingSeenRef.current = true;
        setPendingOrdersCount(0);
        await supabase
          .from('orders')
          .update({ is_seen: true, seen_at: new Date().toISOString() })
          .in('id', unseenIds);
        isMarkingSeenRef.current = false;
        return;
      }

      setPendingOrdersCount(unseenIds.length);
    } catch (err) {
      isMarkingSeenRef.current = false;
      console.error('Failed to sync pending orders count:', err);
    }
  }, []);

  const markPendingOrdersAsSeen = useCallback(async () => {
    if (isMarkingSeenRef.current) return;
    isMarkingSeenRef.current = true;
    setPendingOrdersCount(0);
    try {
      const { error } = await supabase
        .from('orders')
        .update({ is_seen: true, seen_at: new Date().toISOString() })
        .eq('status', 'Pending')
        .eq('is_seen', false);

      if (error) {
        await syncPendingOrdersCount();
      }
    } finally {
      isMarkingSeenRef.current = false;
    }
  }, [syncPendingOrdersCount]);

  const fetchUnreadMessagesCount = useCallback(async (emailOverride?: string) => {
    const myEmail = (emailOverride ?? userEmailRef.current).trim().toLowerCase();
    try {
      const { data, error } = await supabase
        .from('communications')
        .select('sender_email, channel_id, channel_type')
        .eq('is_read', false);

      if (error || !data) return;

      const uniqueSenders = new Set<string>();
      data.forEach((row: any) => {
        const sender = (row.sender_email || '').trim().toLowerCase();
        if (!sender || (myEmail && sender === myEmail)) return;
        const key =
          row.channel_type === 'staff_group' || row.channel_id === 'all_staff'
            ? 'all_staff'
            : String(row.channel_id || sender).trim().toLowerCase();
        uniqueSenders.add(key);
      });

      setUnreadMessagesCount(uniqueSenders.size);
    } catch (err) {
      console.error('Failed to fetch unread message count:', err);
    }
  }, []);

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    setMenuOpen(false);
    setIsSearchOpen(false);
    setIsFilterOpen(false);
    setIsAddOpen(false);
    setIsProductEditOpen(false);
    setIsLogisticsSettingsOpen(false);
    setSearchQuery('');
    setIsNotificationSearchVisible(false);
    setIsRecipientModalOpen(false);
    setIsNoticeComposerOpen(false);
    setActiveChat(null);

    if (tab === 'orders') {
      markPendingOrdersAsSeen();
    } else if (tab === 'reports') {
      setUnreadReportsCount(0);
      syncUnreadReportsCount(true);
    } else if (tab === 'products') {
      syncProductStockAlerts();
    }

    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTop = 0;
    }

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
      const nextTab = getTabFromURL();
      setActiveTab(nextTab);
      setIsFilterOpen(false);
      setIsProductEditOpen(false);
      if (nextTab === 'orders') {
        markPendingOrdersAsSeen();
      } else if (nextTab === 'reports') {
        setUnreadReportsCount(0);
        syncUnreadReportsCount(true);
      } else if (nextTab === 'products') {
        syncProductStockAlerts();
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [markPendingOrdersAsSeen, syncUnreadReportsCount, syncProductStockAlerts]);

  const fetchCurrentUserAndRole = async (): Promise<boolean> => {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (user) {
        const email = user.email || '';
        setUserEmail(email);
        userEmailRef.current = email.trim().toLowerCase();

        const { data: profile, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (!error && profile) {
          setUserName(profile.name || '');
          setUserRole(profile.role || '');
          setUserDesignation(profile.designation || '');
          setProfileData({ ...profile, email });
        } else {
          setProfileData({ email });
        }

        fetchUnreadMessagesCount(email);
        syncPendingOrdersCount();
        syncUnreadReportsCount(false);
        syncProductStockAlerts();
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

  useEffect(() => {
    let isMounted = true;

    const initDashboard = async () => {
      await fetchCurrentUserAndRole();

      if (!isMounted) return;

      setLoading(false);
    };

    initDashboard();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!userEmail) return;

    fetchUnreadMessagesCount(userEmail);

    const channel = supabase
      .channel('dashboard-unread-messages')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'communications' },
        () => {
          fetchUnreadMessagesCount();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userEmail, fetchUnreadMessagesCount]);

  useEffect(() => {
    if (!userEmail) return;

    syncPendingOrdersCount();

    const channel = supabase
      .channel('dashboard-pending-orders')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => {
          if (isMarkingSeenRef.current) return;
          syncPendingOrdersCount();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userEmail, syncPendingOrdersCount]);

  useEffect(() => {
    if (!userEmail) return;

    syncUnreadReportsCount(activeTabRef.current === 'reports');

    const channel = supabase
      .channel('dashboard-authenticity-reports')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'authenticity_reports' },
        () => {
          if (isMarkingReportsSeenRef.current) return;
          syncUnreadReportsCount(activeTabRef.current === 'reports');
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userEmail, syncUnreadReportsCount]);

  useEffect(() => {
    if (!userEmail) return;

    syncProductStockAlerts();

    const channel = supabase
      .channel('dashboard-product-stock-alerts')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'products' },
        () => {
          syncProductStockAlerts();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userEmail, syncProductStockAlerts]);

  const normalizedRole = userRole.toUpperCase().trim();
  const hasAdminAccess = ['SUPER_ADMIN', 'ADMIN', 'STAFF'].includes(normalizedRole);

  useEffect(() => {
    if (!loading && !hasAdminAccess) {
      navigate('/profile', { replace: true });
    }
  }, [loading, hasAdminAccess, navigate]);

  if (loading) {
    return null;
  }

  if (!hasAdminAccess) {
    return null;
  }

  const isChatOpen = activeTab === 'messages' && !!activeChat;
  const isHeaderHidden =
    isChatOpen ||
    (activeTab === 'notifications' && (isRecipientModalOpen || isNoticeComposerOpen));

  return (
    <div className={styles.dashboardShell}>
      {!isHeaderHidden && (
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
          showSearch={activeTab !== 'notifications' || isNotificationSearchVisible}
          isAddOpen={isAddOpen}
          onToggleAdd={() => setIsAddOpen(!isAddOpen)}
          isProductEditOpen={isProductEditOpen}
          onCloseProductEdit={() => setCloseProductEditSignal((n) => n + 1)}
          onToggleSearch={() => setIsSearchOpen(!isSearchOpen)}
          isFilterOpen={isFilterOpen}
          onToggleFilter={() => setIsFilterOpen(!isFilterOpen)}
          isLogisticsSettingsOpen={isLogisticsSettingsOpen}
          onToggleLogisticsSettings={() => setIsLogisticsSettingsOpen(!isLogisticsSettingsOpen)}
          menuOpen={menuOpen}
          onToggleMenu={toggleMenu}
          unreadMessagesCount={unreadMessagesCount}
          pendingOrdersCount={pendingOrdersCount}
          unreadReportsCount={unreadReportsCount}
          soldOutProductsCount={soldOutProductsCount}
          lowStockProductsCount={lowStockProductsCount}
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
          unreadMessagesCount={unreadMessagesCount}
          pendingOrdersCount={pendingOrdersCount}
          unreadReportsCount={unreadReportsCount}
        />

        {menuOpen && (
          <button
            type="button"
            className={styles.menuBackdrop}
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          />
        )}

        <main ref={mainScrollRef} className={styles.nomadMain}>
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
              onEditingStateChange={setIsProductEditOpen}
              closeEditSignal={closeProductEditSignal}
            />
          )}
          {activeTab === 'reports' && (
            <AuthenticityReports
              key="reports"
              searchQuery={searchQuery}
              isFilterOpen={isFilterOpen}
              onReportsSeen={() => setUnreadReportsCount(0)}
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
              onNavigateToTab={(tabName, userId) => {
                handleTabChange(tabName);
                if (tabName === 'partners' && userId) {
                  setActiveChat({
                    id: userId,
                    userName: '',
                    role: 'PARTNER',
                  });
                }
              }}
            />
          )}
          {activeTab === 'notifications' && (
            <AdminNotifications
              key="notifications"
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onSearchVisibilityChange={setIsNotificationSearchVisible}
              onRecipientModalChange={setIsRecipientModalOpen}
              onComposerOpenChange={setIsNoticeComposerOpen}
              onCloseSearch={() => {
                setIsSearchOpen(false);
                setSearchQuery('');
              }}
            />
          )}
          {activeTab === 'customers' && (
            <AdminCustomers
              key="customers"
              searchQuery={searchQuery}
              isFilterOpen={isFilterOpen}
              dateFormat="DD/MM/YYYY"
            />
          )}
          {activeTab === 'partners' && (
            isAddOpen ? (
              <SendInvite
                key="partners-invite"
                isOpen={true}
                onClose={() => setIsAddOpen(false)}
              />
            ) : (
              <PartnerList
                key="partners-list"
                searchQuery={searchQuery}
                isFilterOpen={isFilterOpen}
                onOpenChat={(partnerId, partnerEmail) => {
                  handleTabChange('messages');
                  setActiveChat({
                    id: partnerId,
                    userName: '',
                    userEmail: partnerEmail,
                    role: 'PARTNER',
                  });
                }}
              />
            )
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
          {activeTab === 'history' && (
            <AdminActivityLog
              key="history"
              searchQuery={searchQuery}
              isFilterOpen={isFilterOpen}
              onBack={() => handleTabChange('overview')}
            />
          )}
          {activeTab === 'footer' && (
            <AdminFooter key="footer" />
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
