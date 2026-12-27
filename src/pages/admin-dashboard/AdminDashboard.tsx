import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './AdminDashboard.module.css';
import { supabase } from '@/supabaseClient';

import AdminOverview from '@/components/admin/overview/AdminOverview';
import AdminOrders from '@/components/admin/orders/AdminOrders';
import AdminProducts from '@/components/admin/products/AdminProducts';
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

interface AuthenticityReportRow {
  id: string;
  reference_code: string;
  product_id: string | null;
  sku: string;
  verify_url: string | null;
  issue_category: string;
  reporter_name: string;
  reporter_email: string;
  details: string;
  status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'DISMISSED';
  is_seen: boolean;
  admin_notes: string | null;
  created_at: string;
}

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

  // Reports tab state
  const [reports, setReports] = useState<AuthenticityReportRow[]>([]);
  const [reportsLoading, setReportsLoading] = useState<boolean>(false);
  const [reportStatusFilter, setReportStatusFilter] = useState<string>('ALL');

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

  const fetchReportsAndCount = useCallback(async (markSeenIfOpen = false) => {
    setReportsLoading(true);
    try {
      const { data, error } = await supabase
        .from('authenticity_reports')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error || !data) return;
      const rows = data as AuthenticityReportRow[];
      setReports(rows);

      const unseenIds = rows.filter((r) => !r.is_seen).map((r) => r.id);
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
        setReports((prev) => prev.map((r) => ({ ...r, is_seen: true })));
        isMarkingReportsSeenRef.current = false;
        return;
      }

      setUnreadReportsCount(unseenIds.length);
    } catch (err) {
      isMarkingReportsSeenRef.current = false;
      console.error('Failed to fetch authenticity reports:', err);
    } finally {
      setReportsLoading(false);
    }
  }, []);

  const handleReportStatusUpdate = async (
    reportId: string,
    nextStatus: AuthenticityReportRow['status']
  ) => {
    const { error } = await supabase
      .from('authenticity_reports')
      .update({
        status: nextStatus,
        resolved_at: nextStatus === 'RESOLVED' ? new Date().toISOString() : null,
      })
      .eq('id', reportId);

    if (!error) {
      setReports((prev) =>
        prev.map((r) => (r.id === reportId ? { ...r, status: nextStatus } : r))
      );
    }
  };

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
    setIsLogisticsSettingsOpen(false);
    setSearchQuery('');
    setIsNotificationSearchVisible(false);
    setIsRecipientModalOpen(false);
    setIsNoticeComposerOpen(false);
    setActiveChat(null);

    if (tab === 'orders') {
      markPendingOrdersAsSeen();
    } else if (tab === 'reports') {
      fetchReportsAndCount(true);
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
      if (nextTab === 'orders') {
        markPendingOrdersAsSeen();
      } else if (nextTab === 'reports') {
        fetchReportsAndCount(true);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [markPendingOrdersAsSeen, fetchReportsAndCount]);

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
        fetchReportsAndCount(false);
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

    fetchReportsAndCount(activeTabRef.current === 'reports');

    const channel = supabase
      .channel('dashboard-authenticity-reports')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'authenticity_reports' },
        () => {
          if (isMarkingReportsSeenRef.current) return;
          fetchReportsAndCount(activeTabRef.current === 'reports');
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userEmail, fetchReportsAndCount]);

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

  const filteredReports = reports.filter((r) => {
    const matchesStatus =
      reportStatusFilter === 'ALL' || r.status === reportStatusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      r.reference_code.toLowerCase().includes(q) ||
      r.sku.toLowerCase().includes(q) ||
      r.reporter_name.toLowerCase().includes(q) ||
      r.reporter_email.toLowerCase().includes(q) ||
      r.details.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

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
            />
          )}
          {activeTab === 'reports' && (
            <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {['ALL', 'OPEN', 'IN_REVIEW', 'RESOLVED', 'DISMISSED'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setReportStatusFilter(st)}
                    style={{
                      padding: '6px 10px',
                      borderRadius: '6px',
                      border: '1px solid #27272a',
                      backgroundColor: reportStatusFilter === st ? '#f4f4f5' : '#141417',
                      color: reportStatusFilter === st ? '#09090b' : '#d4d4d8',
                      fontSize: '11px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {st}
                  </button>
                ))}
              </div>

              {reportsLoading ? (
                <div style={{ color: '#a1a1aa', fontSize: '13px' }}>Loading reports...</div>
              ) : filteredReports.length === 0 ? (
                <div style={{ color: '#a1a1aa', fontSize: '13px' }}>No authenticity reports found.</div>
              ) : (
                filteredReports.map((rep) => (
                  <div
                    key={rep.id}
                    style={{
                      border: '1px solid #27272a',
                      borderRadius: '10px',
                      padding: '14px',
                      backgroundColor: '#111114',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                      <strong style={{ fontFamily: 'monospace', color: '#ffffff', fontSize: '13px' }}>
                        {rep.reference_code} · {rep.sku}
                      </strong>
                      <select
                        value={rep.status}
                        onChange={(e) =>
                          handleReportStatusUpdate(
                            rep.id,
                            e.target.value as AuthenticityReportRow['status']
                          )
                        }
                        style={{
                          backgroundColor: '#18181b',
                          color: '#f4f4f5',
                          border: '1px solid #3f3f46',
                          borderRadius: '6px',
                          padding: '4px 8px',
                          fontSize: '11px',
                        }}
                      >
                        <option value="OPEN">OPEN</option>
                        <option value="IN_REVIEW">IN_REVIEW</option>
                        <option value="RESOLVED">RESOLVED</option>
                        <option value="DISMISSED">DISMISSED</option>
                      </select>
                    </div>
                    <div style={{ fontSize: '12px', color: '#d4d4d8' }}>
                      {rep.reporter_name} ({rep.reporter_email}) · {rep.issue_category}
                    </div>
                    <div style={{ fontSize: '13px', color: '#f4f4f5', lineHeight: 1.5 }}>
                      {rep.details}
                    </div>
                  </div>
                ))
              )}
            </div>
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
