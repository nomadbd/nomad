import React, { useEffect, useRef } from 'react';
import type { TabType } from '../AdminDashboard';

interface AdminSidebarProps {
  styles: { [key: string]: string };
  menuOpen: boolean;
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
  userName: string;
  userEmail: string;
  userDesignation: string;
  onOpenProfile: () => void;
  unreadMessagesCount?: number;
  pendingOrdersCount?: number;
  unreadReportsCount?: number;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  styles,
  menuOpen,
  activeTab,
  onTabChange,
  userName,
  userEmail,
  userDesignation,
  onOpenProfile,
  unreadMessagesCount = 0,
  pendingOrdersCount = 0,
  unreadReportsCount = 0,
}) => {
  const navScrollRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (menuOpen && navScrollRef.current) {
      navScrollRef.current.scrollTop = 0;
    }
  }, [menuOpen]);

  const tabs: { id: TabType; label: string }[] = [
    { id: 'overview', label: 'OVERVIEW' },
    { id: 'orders', label: 'ORDERS' },
    { id: 'products', label: 'PRODUCTS' },
    { id: 'reports', label: 'REPORTS' },
    { id: 'banners', label: 'BANNERS' },
    { id: 'logistics', label: 'LOGISTICS' },
    { id: 'messages', label: 'MESSAGES' },
    { id: 'notifications', label: 'NOTIFICATIONS' },
    { id: 'partners', label: 'PARTNERS' },
    { id: 'staff', label: 'STAFF' },
    { id: 'customers', label: 'CUSTOMERS' },
    { id: 'footer', label: 'FOOTER' },
    { id: 'history', label: 'ACTIVITY LOGS' },
  ];

  const safeUnread = Math.max(0, Number(unreadMessagesCount) || 0);
  const safePendingOrders = Math.max(0, Number(pendingOrdersCount) || 0);
  const safeUnreadReports = Math.max(0, Number(unreadReportsCount) || 0);

  return (
    <aside
      className={`${styles.nomadSidebar} ${menuOpen ? styles.menuOpen : ''}`}
    >
      <nav ref={navScrollRef} className={styles.nomadNav} data-nomad-nav>
        {tabs.map((tab) => {
          const isMessagesTab = tab.id === 'messages';
          const isOrdersTab = tab.id === 'orders';
          const isReportsTab = tab.id === 'reports';
          const badgeCount = isMessagesTab
            ? safeUnread
            : isOrdersTab
            ? safePendingOrders
            : isReportsTab
            ? safeUnreadReports
            : 0;
          const showBadge = badgeCount > 0;
          const badgeText = badgeCount > 99 ? '99+' : String(badgeCount);
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              className={`${styles.navBtn} ${isActive ? styles.navBtnActive : ''} ${
                showBadge ? styles.navBtnUnread || '' : ''
              }`}
              style={
                showBadge
                  ? {
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      color: '#ffffff',
                      fontWeight: 700,
                      borderLeft: '3px solid #38bdf8',
                      backgroundColor: isActive
                        ? undefined
                        : 'rgba(56, 189, 248, 0.1)',
                    }
                  : undefined
              }
              onClick={() => onTabChange(tab.id)}
            >
              <span>{tab.label}</span>
              {showBadge && (
                <span
                  style={{
                    minWidth: '20px',
                    height: '20px',
                    padding: '0 6px',
                    borderRadius: '999px',
                    backgroundColor: '#38bdf8',
                    color: '#09090b',
                    fontSize: '11px',
                    fontWeight: 800,
                    lineHeight: '20px',
                    textAlign: 'center',
                    letterSpacing: 0,
                  }}
                >
                  {badgeText}
                </span>
              )}
            </button>
          );
        })}

        <div className={styles.sidebarDivider} />

        <button
          type="button"
          className={styles.accountRowBtn}
          onClick={onOpenProfile}
        >
          <span className={styles.accountName}>
            {userName || userEmail || 'PROFILE'}
          </span>
          {userDesignation && (
            <span className={styles.accountDesignation}>
              {userDesignation}
            </span>
          )}
        </button>
      </nav>
    </aside>
  );
};
