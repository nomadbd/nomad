import React, { useEffect, useRef, useState } from 'react';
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
  const sidebarRef = useRef<HTMLElement | null>(null);
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : false
  );

  useEffect(() => {
    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (menuOpen && sidebarRef.current) {
      sidebarRef.current.scrollTop = 0;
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

  const isVisible = isDesktop || menuOpen;

  return (
    <aside
      ref={sidebarRef}
      className={`${styles.nomadSidebar} ${menuOpen ? styles.menuOpen : ''}`}
      style={{
        position: 'fixed',
        top: '60px',
        left: 0,
        bottom: 0,
        right: isDesktop ? 'auto' : 0,
        width: isDesktop ? '220px' : '100%',
        height: 'calc(100dvh - 60px)',
        maxHeight: 'calc(100dvh - 60px)',
        zIndex: isDesktop ? 100 : 999,
        backgroundColor: '#060606',
        borderRight: isDesktop ? '1px solid #1a1a1a' : 'none',
        padding: isDesktop ? '16px 12px 40px 12px' : '16px 16px 80px 16px',
        overflowY: 'auto',
        overflowX: 'hidden',
        WebkitOverflowScrolling: 'touch',
        display: isVisible ? 'block' : 'none',
        boxSizing: 'border-box',
      }}
    >
      <div className={styles.sidebarStack} style={{ width: '100%' }}>
        <nav className={styles.nomadNav} data-nomad-nav style={{ width: '100%' }}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              className={`${styles.navBtn} ${activeTab === tab.id ? styles.navBtnActive : ''}`}
              onClick={() => onTabChange(tab.id)}
            >
              {tab.label}
            </button>
          ))}

          <div style={{ marginTop: '16px', borderTop: '1px solid #1a1a1a', paddingTop: '12px' }}>
            <button
              className={styles.navBtn}
              onClick={onOpenProfile}
              style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '2px' }}
            >
              <span style={{ color: '#ffffff', fontWeight: 'bold', fontSize: '11px', textTransform: 'uppercase' }}>
                {userName || userEmail || 'PROFILE'}
              </span>
              {userDesignation && (
                <span style={{ fontSize: '9px', color: '#888888', letterSpacing: '1px', textTransform: 'uppercase' }}>
                  {userDesignation}
                </span>
              )}
            </button>
          </div>
        </nav>
      </div>
    </aside>
  );
};
