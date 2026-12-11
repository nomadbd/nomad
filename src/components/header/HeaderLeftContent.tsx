import React from 'react';
import { HomeIcon } from '@/components/icons';
import { useCart } from '@/components/cart/CartContext';
import { HEADER_CONSTANTS } from './header.constants';

interface HeaderLeftContentProps {
  readonly isCartOpen: boolean;
  readonly isCheckingOut: boolean;
  readonly cartCount: number;
  readonly isSearchOpen: boolean;
  readonly searchInputRef: React.RefObject<HTMLInputElement | null>;
  readonly searchQuery: string;
  readonly onSearchQueryChange: (value: string) => void;
  readonly showScrolledCount: boolean;
  readonly searchResultCount: number;
  readonly isPolicyView: boolean;
  readonly activePolicyTitle: string;
  readonly isCategoryView: boolean;
  readonly currentCategory: string;
  readonly activeCategoryCount?: number;
  readonly onNavigateHome: () => void;
}

export const HeaderLeftContent: React.FC<HeaderLeftContentProps> = ({
  isCartOpen,
  isCheckingOut,
  cartCount,
  isSearchOpen,
  searchInputRef,
  searchQuery,
  onSearchQueryChange,
  showScrolledCount,
  searchResultCount,
  isPolicyView,
  activePolicyTitle,
  isCategoryView,
  currentCategory,
  activeCategoryCount,
  onNavigateHome,
}) => {
  const {
    inspectedCartItem,
    selectedItemKeys,
    selectedSubtotal,
    triggerHeaderCheckout,
  } = useCart();

  if (isCartOpen && isCheckingOut) {
    return (
      <span
        key="checkout-title"
        style={{
          fontSize: '14px',
          fontWeight: '600',
          letterSpacing: '0.18em',
          color: 'white',
          textTransform: 'uppercase',
          fontFamily: 'monospace',
          whiteSpace: 'nowrap',
          display: 'inline-block',
        }}
      >
        CHECKOUT
      </span>
    );
  }

  if (isCartOpen) {
    const selectedCount = selectedItemKeys.length;
    const showHeaderCheckoutPill = !inspectedCartItem && selectedCount > 0;

    if (showHeaderCheckoutPill) {
      return (
        <button
          key="header-checkout-pill"
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            triggerHeaderCheckout();
          }}
          style={{
            backgroundColor: '#ffffff',
            color: '#000000',
            border: 'none',
            borderRadius: '999px',
            padding: '7px 14px',
            fontSize: '11px',
            fontWeight: '700',
            letterSpacing: '0.11em',
            textTransform: 'uppercase',
            fontFamily: 'monospace',
            whiteSpace: 'nowrap',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            boxShadow: '0 4px 16px rgba(255, 255, 255, 0.16)',
            transition: 'all 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
            animation: 'matchFadeIn 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <span>CHECKOUT ({selectedCount})</span>
          <span style={{ opacity: 0.45 }}>·</span>
          <span>৳{selectedSubtotal}</span>
        </button>
      );
    }

    return (
      <span
        key="cart-title"
        style={{
          fontSize: '14px',
          fontWeight: '600',
          letterSpacing: '0.18em',
          color: 'white',
          textTransform: 'uppercase',
          fontFamily: 'monospace',
          whiteSpace: 'nowrap',
          display: 'inline-block',
          transition: 'opacity 0.22s ease',
        }}
      >
        NOMAD BAG ({cartCount})
      </span>
    );
  }

  if (isSearchOpen) {
    return (
      <div
        key="search-input"
        style={{
          display: 'flex',
          alignItems: 'center',
          width: '100%',
          gap: '8px',
          minWidth: 0,
        }}
      >
        <input
          ref={searchInputRef}
          type="text"
          placeholder="Search..."
          aria-label="Search..."
          value={searchQuery}
          onChange={(e) => onSearchQueryChange(e.target.value)}
          autoFocus
          style={{
            flex: 1,
            minWidth: 0,
            background: 'transparent',
            border: 'none',
            outline: 'none',
            color: 'white',
            fontSize: '16px',
            fontWeight: '500',
            letterSpacing: '0.08em',
            padding: 0,
            margin: 0,
          }}
        />

        {showScrolledCount && (
          <span
            onClick={() => searchInputRef.current?.focus()}
            style={{
              fontSize: '10px',
              fontFamily: 'monospace',
              letterSpacing: '0.1em',
              color: '#b8b8b8',
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
              flexShrink: 0,
              animation: HEADER_CONSTANTS.MATCH_ANIMATION,
            }}
          >
            {searchResultCount}{' '}
            {searchResultCount === 1 ? 'MATCH' : 'MATCHES'}
          </span>
        )}
      </div>
    );
  }

  if (isPolicyView) {
    return (
      <div
        key="policy-view"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          minWidth: 0,
          width: '100%',
        }}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onNavigateHome();
          }}
          aria-label="Home"
          style={{
            background: 'none',
            border: 'none',
            color: '#c8c8c8',
            cursor: 'pointer',
            padding: 0,
            margin: 0,
            width: '24px',
            height: '24px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <HomeIcon stroke="#c8c8c8" size={19} />
        </button>

        <span
          style={{
            fontSize: '13.5px',
            fontWeight: '700',
            letterSpacing: '0.11em',
            color: '#ffffff',
            textTransform: 'uppercase',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            display: 'inline-block',
            opacity: activePolicyTitle ? 1 : 0,
          }}
        >
          {activePolicyTitle}
        </span>
      </div>
    );
  }

  if (isCategoryView) {
    return (
      <div
        key="category-view"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          minWidth: 0,
        }}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onNavigateHome();
          }}
          aria-label="Home"
          style={{
            background: 'none',
            border: 'none',
            color: '#b3b3b3',
            cursor: 'pointer',
            padding: '2px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <HomeIcon stroke="#b3b3b3" size={20} />
        </button>

        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: '6px',
            overflow: 'hidden',
            whiteSpace: 'nowrap',
          }}
        >
          <span
            style={{
              fontSize: '14px',
              fontWeight: '700',
              letterSpacing: '0.14em',
              color: 'white',
              textTransform: 'uppercase',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {currentCategory}
          </span>
          {typeof activeCategoryCount === 'number' && (
            <span
              style={{
                fontSize: '12px',
                fontWeight: '500',
                color: '#888',
                fontFamily: 'monospace',
                flexShrink: 0,
              }}
            >
              ({activeCategoryCount})
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <span
      key="brand-logo"
      style={{
        fontSize: '24px',
        fontWeight: '900',
        letterSpacing: '0.08em',
        color: 'white',
        textTransform: 'uppercase',
        whiteSpace: 'nowrap',
        display: 'inline-block',
      }}
    >
      nomad
    </span>
  );
};
