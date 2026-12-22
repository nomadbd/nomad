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
  | 'banners'
  | 'logistics'
  | 'messages'
  | 'notifications'
  | 'customers'
  | 'partners'
  | 'staff'
  | 'history'
  | 'footer';

const SEEN_PENDING_ORDERS_STORAGE_KEY = 'nomad_seen_pending_order_ids_v1';

const readSeenOrderIds = (): Set<string> => {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(SEEN_PENDING_ORDERS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
};

const writeSeenOrderIds = (ids: Set<string>) => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SEEN_PENDING_ORDERS_STORAGE_KEY, JSON.stringify(Array.from(ids)));
  } catch {}
};

export const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();

  const getTabFromURL = (): TabType => {
    if (typeof window === 'undefined') return 'overview';
    const params = new URLSearchParams(window.location.search);
    const tab = params.get('tab') as TabType;
    const validTabs: TabType[] = [
      'overview', 'orders', 'products', 'banners', 'logistics', 'messages',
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

  const [loading, setLoading] = useState<boolean>(true);
  const [isProfileOpen, setIsProfileOpen] = useState<boolean>(false);

  const mainScrollRef = useRef<HTMLElement | null>(null);
  const userEmailRef = useRef<string>('');
  const activeTabRef = useRef<TabType>(activeTab);
  const pendingOrderIdsRef = useRef<Set<string>>(new Set());
  const seenOrderIdsRef = useRef<Set<string>>(readSeenOrderIds());

  useEffect(() => {
    userEmailRef.current = userEmail.trim().toLowerCase();
  }, [userEmail]);

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  const markPendingOrdersAsSeen = useCallback((idsToMark?: string[]) => {
    const targetIds = idsToMark ?? Array.from(pendingOrderIdsRef.current);
    if (targetIds.length === 0) {
      setPendingOrdersCount(0);
      return;
    }

    let changed = false;
    targetIds.forEach((id) => {
      const normalizedId = String(id);
      if (!seenOrderIdsRef.current.has(normalizedId)) {
        seenOrderIdsRef.current.add(normalizedId);
        changed = true;
      }
    });

    if (changed) {
      writeSeenOrderIds(seenOrderIdsRef.current);
    }

    let unseenCount = 0;
    pendingOrderIdsRef.current.forEach((id) => {
      if (!seenOrderIdsRef.current.has(id)) {
        unseenCount += 1;
      }
    });
    setPendingOrdersCount(unseenCount);
  }, []);

  const syncPendingOrdersCount = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('id, status');

      if (error || !data) return;

      const currentPendingIds = new Set<string>();
      data.forEach((row: any) => {
        const rawStatus = String(row.status ?? 'Pending').trim().toLowerCase();
        const isPending = rawStatus === '' || rawStatus === 'pending';
        if (isPending && row.id != null) {
          currentPendingIds.add(String(row.id));
        }
      });

      pendingOrderIdsRef.current = currentPendingIds;

      const cleanedSeen = new Set<string>();
      seenOrderIdsRef.current.forEach((id) => {
        if (currentPendingIds.has(id)) {
          cleanedSeen.add(id);
        }
      });
      seenOrderIdsRef.current = cleanedSeen;
      writeSeenOrderIds(cleanedSeen);

      if (activeTabRef.current === 'orders') {
        markPendingOrdersAsSeen(Array.from(currentPendingIds));
        return;
      }

      let unseen = 0;
      currentPendingIds.forEach((id) => {
        if (!cleanedSeen.has(id)) {
          unseen += 1;
        }
      });
      setPendingOrdersCount(unseen);
    } catch (err) {
      console.error('Failed to sync pending orders count:', err);
    }
  }, [markPendingOrdersAsSeen]);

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
    setIsAddOpen(false);
    setIsLogisticsSettingsOpen(false);
    setSearchQuery('');
    setActiveChat(null);

    if (tab === 'orders') {
      markPendingOrdersAsSeen();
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
      if (nextTab === 'orders') {
        markPendingOrdersAsSeen();
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [markPendingOrdersAsSeen]);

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
        { event: 'INSERT', schema: 'public', table: 'orders' },
        (payload: any) => {
          const newRow = payload?.new;
          if (!newRow || newRow.id == null) return;
          const id = String(newRow.id);
          const rawStatus = String(newRow.status ?? 'Pending').trim().toLowerCase();
          const isPending = rawStatus === '' || rawStatus === 'pending';

          if (isPending) {
            pendingOrderIdsRef.current.add(id);
            seenOrderIdsRef.current.delete(id);
            writeSeenOrderIds(seenOrderIdsRef.current);

            if (activeTabRef.current === 'orders') {
              markPendingOrdersAsSeen([id]);
            } else {
              let unseen = 0;
              pendingOrderIdsRef.current.forEach((orderId) => {
                if (!seenOrderIdsRef.current.has(orderId)) unseen += 1;
              });
              setPendingOrdersCount(unseen);
            }
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders' },
        (payload: any) => {
          const updatedRow = payload?.new;
          if (!updatedRow || updatedRow.id == null) return;
          const id = String(updatedRow.id);
          const rawStatus = String(updatedRow.status ?? 'Pending').trim().toLowerCase();
          const isPending = rawStatus === '' || rawStatus === 'pending';

          if (!isPending) {
            pendingOrderIdsRef.current.delete(id);
            seenOrderIdsRef.current.delete(id);
            writeSeenOrderIds(seenOrderIdsRef.current);
          } else {
            pendingOrderIdsRef.current.add(id);
          }

          let unseen = 0;
          pendingOrderIdsRef.current.forEach((orderId) => {
            if (!seenOrderIdsRef.current.has(orderId)) unseen += 1;
          });
          setPendingOrdersCount(unseen);
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'orders' },
        (payload: any) => {
          const oldRow = payload?.old;
          if (!oldRow || oldRow.id == null) return;
          const id = String(oldRow.id);
          pendingOrderIdsRef.current.delete(id);
          seenOrderIdsRef.current.delete(id);
          writeSeenOrderIds(seenOrderIdsRef.current);

          let unseen = 0;
          pendingOrderIdsRef.current.forEach((orderId) => {
            if (!seenOrderIdsRef.current.has(orderId)) unseen += 1;
          });
          setPendingOrdersCount(unseen);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userEmail, syncPendingOrdersCount, markPendingOrdersAsSeen]);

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

  return (
    <div className={styles.dashboardShell}>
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
          unreadMessagesCount={unreadMessagesCount}
          pendingOrdersCount={pendingOrdersCount}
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
