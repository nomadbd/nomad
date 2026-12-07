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
    { id: 'banners', label: 'BANNERS' },
    { id: 'logistics', label: 'LOGISTICS' },
    { id: 'messages', label: 'MESSAGES' },
    { id: 'notifications', label: 'NOTIFICATIONS' },
    { id: 'reminders', label: 'REMINDERS' },
    { id: 'ambassadors', label: 'AMBASSADORS' },
    { id: 'staff', label: 'STAFF' },
    { id: 'customers', label: 'CUSTOMERS' },
    { id: 'history', label: 'ACTIVITY LOGS' },
  ];

  return (
    <aside
      className={`${styles.nomadSidebar} ${menuOpen ? styles.menuOpen : ''}`}
    >
      <div className={styles.sidebarStack}>
        <nav ref={navScrollRef} className={styles.nomadNav} data-nomad-nav>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`${styles.navBtn} ${activeTab === tab.id ? styles.navBtnActive : ''}`}
              onClick={() => onTabChange(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <div className={styles.sidebarFooter}>
          <button
            type="button"
            className={styles.profileBtn}
            onClick={onOpenProfile}
          >
            <span className={styles.profileName}>
              {userName || userEmail || 'PROFILE'}
            </span>
            {userDesignation && (
              <span className={styles.profileDesignation}>
                {userDesignation}
              </span>
            )}
          </button>
        </div>
      </div>
    </aside>
  );
}; 
