import React from 'react';
import { createPortal } from 'react-dom';
import { PlusIcon, SearchIcon, FilterIcon, MenuIcon, CloseIcon, SettingsIcon } from '../../components/icons';
import { InboxIcon } from '../../components/icons/InboxIcon';
import type { TabType } from '../AdminDashboard';

interface AdminHeaderProps {
  styles: { [key: string]: string };
  isHeaderVisible?: boolean;
  isSearchOpen: boolean;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onCloseSearch: () => void;
  activeTab: TabType;
  isAddOpen: boolean;
  onToggleAdd: () => void;
  isApplicationsOpen?: boolean;
  onToggleApplications?: () => void;
  onToggleSearch: () => void;
  isFilterOpen: boolean;
  onToggleFilter: () => void;
  isLogisticsSettingsOpen: boolean;
  onToggleLogisticsSettings: () => void;
  menuOpen: boolean;
  onToggleMenu: () => void;
  subPage?: string | null;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  styles,
  isSearchOpen,
  searchQuery,
  onSearchChange,
  onCloseSearch,
  activeTab,
  isAddOpen,
  onToggleAdd,
  isApplicationsOpen = false,
  onToggleApplications,
  onToggleSearch,
  isFilterOpen,
  onToggleFilter,
  isLogisticsSettingsOpen,
  onToggleLogisticsSettings,
  menuOpen,
  onToggleMenu,
  subPage,
}) => {
  const getHeaderTitle = () => {
    if (subPage === 'history') return 'ACTIVITY LOGS';

    switch (activeTab) {
      case 'overview': return 'OVERVIEW';
      case 'orders': return 'ORDERS';
      case 'products': return 'PRODUCTS';
      case 'banners': return 'BANNERS';
      case 'logistics': return 'LOGISTICS';
      case 'messages': return 'MESSAGES';
      case 'notifications': return 'NOTIFICATIONS';
      case 'reminders': return 'REMINDERS';
      case 'partners': return 'PARTNERS';
      case 'staff': return 'STAFF';
      case 'customers': return 'CUSTOMERS';
      case 'footer': return 'FOOTER';
      case 'history': return 'ACTIVITY LOGS';
      default: return 'NOMAD';
    }
  };

  const headerContent = (
    <header className={styles.nomadHeader}>
      {isSearchOpen ? (
        <div className={styles.searchRow}>
          <div className={styles.searchBox}>
            <div className={styles.searchIconWrap}>
              <SearchIcon width={14} height={14} stroke="#888888" />
            </div>
            <input
              type="text"
              placeholder="SEARCH..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              autoFocus
              className={styles.searchInput}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className={styles.clearSearchBtn}
              >
                ✕
              </button>
            )}
          </div>
          <button
            type="button"
            className={`${styles.nomadActionBtn} ${styles.closeSearchBtn}`}
            onClick={onCloseSearch}
          >
            <CloseIcon width={14} height={14} stroke="#ffffff" />
          </button>
        </div>
      ) : (
        <>
          <div className={styles.nomadBrandLink}>
            <h1 className={styles.headerTitle}>
              {getHeaderTitle()}
            </h1>
          </div>

          <div className={styles.headerActions}>
            {!menuOpen && (
              <>
                {activeTab === 'partners' && onToggleApplications && (
                  <button
                    type="button"
                    className={`${styles.nomadActionBtn} ${isApplicationsOpen ? styles.nomadActionBtnActive : ''}`}
                    onClick={onToggleApplications}
                    title="Partner Applications"
                  >
                    <InboxIcon size={18} color={isApplicationsOpen ? '#ffffff' : '#888888'} />
                  </button>
                )}

                {(activeTab === 'products' || activeTab === 'banners' || activeTab === 'partners' || activeTab === 'messages' || activeTab === 'staff' || activeTab === 'reminders') && (
                  <button
                    type="button"
                    className={`${styles.nomadActionBtn} ${isAddOpen ? styles.nomadActionBtnActive : ''}`}
                    onClick={onToggleAdd}
                    title="Add Item"
                  >
                    <PlusIcon width={18} height={18} stroke={isAddOpen ? '#ffffff' : '#888888'} />
                  </button>
                )}

                {activeTab !== 'overview' && activeTab !== 'banners' && (
                  <button
                    type="button"
                    className={`${styles.nomadActionBtn} ${isSearchOpen ? styles.nomadActionBtnActive : ''}`}
                    onClick={onToggleSearch}
                    title="Search"
                  >
                    <SearchIcon width={18} height={18} stroke={isSearchOpen ? '#ffffff' : '#888888'} />
                  </button>
                )}

                {activeTab !== 'reminders' && activeTab !== 'banners' && (
                  <button
                    type="button"
                    className={`${styles.nomadActionBtn} ${isFilterOpen ? styles.nomadActionBtnActive : ''}`}
                    onClick={onToggleFilter}
                    title="Filter Panel"
                  >
                    <FilterIcon width={18} height={18} stroke={isFilterOpen ? '#ffffff' : '#888888'} />
                  </button>
                )}

                {activeTab === 'logistics' && (
                  <button
                    type="button"
                    className={`${styles.nomadActionBtn} ${isLogisticsSettingsOpen ? styles.nomadActionBtnActive : ''}`}
                    onClick={onToggleLogisticsSettings}
                    title="Logistics Settings"
                  >
                    <SettingsIcon width={18} height={18} stroke={isLogisticsSettingsOpen ? '#ffffff' : '#888888'} />
                  </button>
                )}
              </>
            )}

            <button
              type="button"
              className={`${styles.nomadMenuToggle} ${styles.nomadMenuToggleBtn} ${menuOpen ? styles.nomadMenuToggleBtnActive : ''}`}
              onClick={onToggleMenu}
              title="Toggle Navigation"
            >
              {menuOpen ? (
                <CloseIcon width={18} height={18} stroke="#ffffff" />
              ) : (
                <MenuIcon width={20} height={18} stroke="#888888" />
              )}
            </button>
          </div>
        </>
      )}
    </header>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(headerContent, document.body);
  }

  return headerContent;
};
