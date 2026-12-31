import React from 'react';
import { createPortal } from 'react-dom';
import { PlusIcon, SearchIcon, FilterIcon, MenuIcon, CloseIcon, SettingsIcon } from '../../components/icons';
import type { TabType } from './AdminDashboard';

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
  isProductEditOpen?: boolean;
  onCloseProductEdit?: () => void;
  onToggleSearch: () => void;
  isFilterOpen: boolean;
  onToggleFilter: () => void;
  isLogisticsSettingsOpen: boolean;
  onToggleLogisticsSettings: () => void;
  menuOpen: boolean;
  onToggleMenu: () => void;
  subPage?: string | null;
  unreadMessagesCount?: number;
  pendingOrdersCount?: number;
  unreadReportsCount?: number;
  soldOutProductsCount?: number;
  lowStockProductsCount?: number;
  showSearch?: boolean;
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
  isProductEditOpen = false,
  onCloseProductEdit,
  onToggleSearch,
  isFilterOpen,
  onToggleFilter,
  isLogisticsSettingsOpen,
  onToggleLogisticsSettings,
  menuOpen,
  onToggleMenu,
  subPage,
  unreadMessagesCount = 0,
  pendingOrdersCount = 0,
  unreadReportsCount = 0,
  soldOutProductsCount = 0,
  lowStockProductsCount = 0,
  showSearch = true,
}) => {
  const hasMenuIndicator =
    !menuOpen &&
    (Math.max(0, Number(unreadMessagesCount) || 0) +
      Math.max(0, Number(pendingOrdersCount) || 0) +
      Math.max(0, Number(unreadReportsCount) || 0)) > 0;

  const soldOutCount = Math.max(0, Number(soldOutProductsCount) || 0);
  const lowStockCount = Math.max(0, Number(lowStockProductsCount) || 0);
  const filterAlertColor =
    activeTab === 'products' && !menuOpen
      ? soldOutCount > 0
        ? '#ef4444'
        : lowStockCount > 0
        ? '#f59e0b'
        : null
      : null;

  const getHeaderTitle = () => {
    if (subPage === 'history') return 'ACTIVITY LOGS';

    switch (activeTab) {
      case 'overview': return 'OVERVIEW';
      case 'orders': return 'ORDERS';
      case 'products': return 'PRODUCTS';
      case 'reports': return 'REPORTS';
      case 'banners': return 'BANNERS';
      case 'logistics': return 'LOGISTICS';
      case 'messages': return 'MESSAGES';
      case 'notifications': return 'NOTIFICATIONS';
      case 'partners': return 'PARTNERS';
      case 'staff': return 'STAFF';
      case 'customers': return 'CUSTOMERS';
      case 'footer': return 'FOOTER';
      case 'history': return 'ACTIVITY LOGS';
      default: return 'NOMAD';
    }
  };

  const canShowSearch =
    activeTab !== 'overview' &&
    activeTab !== 'banners' &&
    activeTab !== 'footer' &&
    showSearch;

  const headerContent = (
    <header className={styles.nomadHeader}>
      {isSearchOpen && canShowSearch ? (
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
            <CloseIcon color="#ffffff" size={14} />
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
                {(activeTab === 'products' || activeTab === 'banners' || activeTab === 'partners' || activeTab === 'messages' || activeTab === 'staff') && (() => {
                  const isProductsCreateOrEdit = activeTab === 'products' && (isAddOpen || isProductEditOpen);
                  return (
                    <button
                      type="button"
                      className={`${styles.nomadActionBtn} ${(isAddOpen || isProductsCreateOrEdit) ? styles.nomadActionBtnActive : ''}`}
                      onClick={() => {
                        if (activeTab === 'products' && isProductEditOpen && onCloseProductEdit) {
                          onCloseProductEdit();
                        } else {
                          onToggleAdd();
                        }
                      }}
                      title={isProductsCreateOrEdit ? 'Close' : 'Add Item'}
                    >
                      {isProductsCreateOrEdit ? (
                        <CloseIcon color="#ffffff" size={18} />
                      ) : (
                        <PlusIcon width={18} height={18} stroke={isAddOpen ? '#ffffff' : '#888888'} />
                      )}
                    </button>
                  );
                })()}

                {canShowSearch && (
                  <button
                    type="button"
                    className={`${styles.nomadActionBtn} ${isSearchOpen ? styles.nomadActionBtnActive : ''}`}
                    onClick={onToggleSearch}
                    title="Search"
                  >
                    <SearchIcon width={18} height={18} stroke={isSearchOpen ? '#ffffff' : '#888888'} />
                  </button>
                )}

                {activeTab !== 'banners' && activeTab !== 'notifications' && activeTab !== 'partners' && activeTab !== 'customers' && activeTab !== 'footer' && (
                  <button
                    type="button"
                    className={`${styles.nomadActionBtn} ${isFilterOpen ? styles.nomadActionBtnActive : ''}`}
                    onClick={onToggleFilter}
                    title="Filter Panel"
                    style={{ position: 'relative' }}
                  >
                    <FilterIcon width={18} height={18} stroke={isFilterOpen ? '#ffffff' : '#888888'} />
                    {filterAlertColor && (
                      <span
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          top: '6px',
                          right: '6px',
                          width: '7px',
                          height: '7px',
                          borderRadius: '999px',
                          backgroundColor: filterAlertColor,
                          boxShadow: '0 0 0 2px #09090b',
                          pointerEvents: 'none',
                        }}
                      />
                    )}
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
              style={{ position: 'relative' }}
            >
              {menuOpen ? (
                <CloseIcon color="#ffffff" size={18} />
              ) : (
                <MenuIcon width={20} height={18} stroke="#888888" />
              )}
              {hasMenuIndicator && (
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    top: '6px',
                    right: '6px',
                    width: '8px',
                    height: '8px',
                    borderRadius: '999px',
                    backgroundColor: '#38bdf8',
                    boxShadow: '0 0 0 2px #09090b',
                  }}
                />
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
