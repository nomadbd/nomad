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

interface DebugInfo {
  winY: number;
  htmlScroll: number;
  bodyScroll: number;
  sbScrollTop: number;
  sbScrollHeight: number;
  sbClientHeight: number;
  sbRectTop: number;
  navRectTop: number;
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
  const navRef = useRef<HTMLElement | null>(null);
  const [debugInfo, setDebugInfo] = useState<DebugInfo | null>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const readMetrics = () => {
      const sb = sidebarRef.current;
      const nav = navRef.current;
      setDebugInfo({
        winY: Math.round(window.scrollY),
        htmlScroll: Math.round(document.documentElement.scrollTop),
        bodyScroll: Math.round(document.body.scrollTop),
        sbScrollTop: sb ? Math.round(sb.scrollTop) : -1,
        sbScrollHeight: sb ? Math.round(sb.scrollHeight) : -1,
        sbClientHeight: sb ? Math.round(sb.clientHeight) : -1,
        sbRectTop: sb ? Math.round(sb.getBoundingClientRect().top) : -1,
        navRectTop: nav ? Math.round(nav.getBoundingClientRect().top) : -1,
      });
    };

    readMetrics();
    const t1 = setTimeout(readMetrics, 120);
    const t2 = setTimeout(readMetrics, 400);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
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
      ref={sidebarRef}
      className={`${styles.nomadSidebar} ${menuOpen ? styles.menuOpen : ''}`}
    >
      {menuOpen && debugInfo && (
        <div
          style={{
            backgroundColor: '#1b1100',
            border: '1px solid #f59e0b',
            color: '#fde68a',
            padding: '8px 10px',
            marginBottom: '10px',
            fontSize: '10px',
            lineHeight: 1.45,
            fontFamily: 'monospace',
            borderRadius: '4px',
            flexShrink: 0,
          }}
        >
          <div>
            winY: <b>{debugInfo.winY}</b> | html: <b>{debugInfo.htmlScroll}</b> | body: <b>{debugInfo.bodyScroll}</b>
          </div>
          <div>
            sbScrollTop: <b>{debugInfo.sbScrollTop}</b> (h:{debugInfo.sbScrollHeight}/c:{debugInfo.sbClientHeight})
          </div>
          <div>
            sbTop: <b>{debugInfo.sbRectTop}</b> | navTop: <b>{debugInfo.navRectTop}</b>
          </div>
        </div>
      )}

      <div className={styles.sidebarStack}>
        <nav ref={navRef} className={styles.nomadNav} data-nomad-nav>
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
