import React from 'react';
import {
  SearchIcon,
  CartIcon,
  UserIcon,
  CloseIcon,
  BackIcon,
  MenuIcon,
} from '@/components/icons';
import { useCart } from '@/components/cart/CartContext';
import { HEADER_CONSTANTS } from './header.constants';

interface HeaderRightActionsProps {
  readonly isOverlayActive: boolean;
  readonly isSearchOpen: boolean;
  readonly isCategoryView: boolean;
  readonly onToggleSearchScope?: () => void;
  readonly isAllStoreActive: boolean;
  readonly isCartOpen: boolean;
  readonly isCheckingOut: boolean;
  readonly onBackFromCheckout: () => void;
  readonly onCloseActiveOverlay: () => void;
  readonly isPolicyView: boolean;
  readonly isPolicyMenuOpen: boolean;
  readonly onTogglePolicyMenu: () => void;
  readonly onSearchOpen: () => void;
  readonly onToggleCart: () => void;
  readonly cartCount: number;
  readonly hasCategories: boolean;
  readonly isCategoryMenuOpen: boolean;
  readonly onToggleCategoryMenu: () => void;
  readonly onAuthOpen: () => void;
  readonly isAuthOpen: boolean;
}

export const HeaderRightActions: React.FC<HeaderRightActionsProps> = ({
  isOverlayActive,
  isSearchOpen,
  isCategoryView,
  onToggleSearchScope,
  isAllStoreActive,
  isCartOpen,
  isCheckingOut,
  onBackFromCheckout,
  onCloseActiveOverlay,
  isPolicyView,
  isPolicyMenuOpen,
  onTogglePolicyMenu,
  onSearchOpen,
  onToggleCart,
  cartCount,
  hasCategories,
  isCategoryMenuOpen,
  onToggleCategoryMenu,
  onAuthOpen,
  isAuthOpen,
}) => {
  const { inspectedCartItem, setInspectedCartItem } = useCart();

  if (isOverlayActive) {
    const showBackToBag = isCartOpen && !isCheckingOut && Boolean(inspectedCartItem);

    return (
      <div
        key="overlay-actions"
        className="enterprise-header-transition"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          flexShrink: 0,
        }}
      >
        {isSearchOpen && isCategoryView && onToggleSearchScope && (
          <button
            type="button"
            onClick={onToggleSearchScope}
            aria-pressed={isAllStoreActive}
            aria-label="Search all store"
            style={{
              backgroundColor: isAllStoreActive
                ? 'rgba(255, 255, 255, 0.16)'
                : 'transparent',
              border: isAllStoreActive
                ? '1px solid rgba(255, 255, 255, 0.5)'
                : '1px solid rgba(255, 255, 255, 0.2)',
              borderRadius: '999px',
              color: isAllStoreActive ? '#ffffff' : '#a3a3a3',
              cursor: 'pointer',
              padding: '4px 10px',
              fontSize: '10px',
              fontFamily: 'monospace',
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.2s ease',
            }}
          >
            ALL
          </button>
        )}

        {isCartOpen && isCheckingOut && (
          <button
            key="checkout-back-btn"
            className="enterprise-header-transition"
            type="button"
            onClick={onBackFromCheckout}
            aria-label="Back to bag"
            style={{
              background: 'none',
              border: 'none',
              color: '#b3b3b3',
              cursor: 'pointer',
              padding: '5px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <BackIcon color="#b3b3b3" size={20} />
          </button>
        )}

        {showBackToBag && (
          <button
            key="product-inspect-back-btn"
            className="enterprise-header-transition"
            type="button"
            onClick={() => setInspectedCartItem(null)}
            aria-label="Back to bag"
            style={{
              background: 'none',
              border: 'none',
              color: '#b3b3b3',
              cursor: 'pointer',
              padding: '5px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <BackIcon color="#b3b3b3" size={20} />
          </button>
        )}

        <button
          type="button"
          onClick={onCloseActiveOverlay}
          aria-label="Close"
          style={{
            background: 'none',
            border: 'none',
            color: '#b3b3b3',
            cursor: 'pointer',
            padding: '5px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <CloseIcon color="#b3b3b3" size={20} />
        </button>
      </div>
    );
  }

  if (isPolicyView) {
    return (
      <div
        key="policy-actions"
        className="enterprise-header-transition"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          onClick={onTogglePolicyMenu}
          aria-label="Policy menu"
          aria-expanded={isPolicyMenuOpen}
          aria-controls={HEADER_CONSTANTS.POLICY_MENU_ID}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: 0,
            margin: 0,
            marginRight: '8px',
            width: '24px',
            height: '24px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <MenuIcon
            stroke={isPolicyMenuOpen ? '#ffffff' : '#c8c8c8'}
            size={19}
          />
        </button>
      </div>
    );
  }

  return (
    <div
      key="default-actions"
      className="enterprise-header-transition"
      style={{
        display: 'flex',
        gap: '20px',
        alignItems: 'center',
        flexShrink: 0,
      }}
    >
      <button
        type="button"
        onClick={onSearchOpen}
        style={{
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          padding: 0,
        }}
        aria-label="Search"
      >
        <SearchIcon stroke={isSearchOpen ? 'white' : '#b3b3b3'} />
      </button>

      <button
        type="button"
        onClick={onToggleCart}
        style={{
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          padding: 0,
          display: 'block',
          lineHeight: 0,
          position: 'relative',
        }}
        aria-label="Cart"
      >
        <CartIcon stroke={isCartOpen ? 'white' : '#b3b3b3'} />

        {cartCount > 0 && (
          <span
            style={{
              position: 'absolute',
              top: '-6px',
              right: '-6px',
              backgroundColor: 'white',
              color: 'black',
              borderRadius: '50%',
              width: '15px',
              height: '15px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '10px',
              fontWeight: 'bold',
              fontFamily: 'monospace',
            }}
          >
            {cartCount}
          </span>
        )}
      </button>

      {isCategoryView && hasCategories ? (
        <button
          key="category-menu-icon"
          className="enterprise-header-transition"
          type="button"
          onClick={onToggleCategoryMenu}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          aria-label="Switch category"
          aria-expanded={isCategoryMenuOpen}
          aria-controls={HEADER_CONSTANTS.CATEGORY_MENU_ID}
        >
          <MenuIcon stroke={isCategoryMenuOpen ? 'white' : '#b3b3b3'} />
        </button>
      ) : (
        <button
          key="user-profile-icon"
          className="enterprise-header-transition"
          type="button"
          onClick={onAuthOpen}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: 0,
            display: 'block',
            lineHeight: 0,
          }}
          aria-label="Profile"
        >
          <UserIcon stroke={isAuthOpen ? 'white' : '#b3b3b3'} />
        </button>
      )}
    </div>
  );
};
