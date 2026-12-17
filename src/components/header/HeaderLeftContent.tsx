import React from 'react';
import { HomeIcon, BackIcon } from '@/components/icons';
import { HEADER_CONSTANTS } from './header.constants';
import { StorefrontHeaderBadge } from './types';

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
  readonly hasInviteReturn?: boolean;
  readonly storefrontPartner?: StorefrontHeaderBadge | null;
}

export const HeaderLeftContent: React.FC<HeaderLeftContentProps> = ({
  isCartOpen,
  isCheckingOut,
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
  hasInviteReturn = false,
  storefrontPartner = null,
}) => {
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
        NOMAD BAG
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
          enterKeyHint="done"
          value={searchQuery}
          onChange={(e) => onSearchQueryChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              e.currentTarget.blur();
            }
          }}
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
          aria-label={hasInviteReturn ? 'Back to invitation' : 'Home'}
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
          {hasInviteReturn ? (
            <BackIcon stroke="#c8c8c8" size={19} />
          ) : (
            <HomeIcon stroke="#c8c8c8" size={19} />
          )}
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

  if (storefrontPartner?.name) {
    return (
      <div
        key="storefront-brand-logo"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          gap: '1px',
          minWidth: 0,
          maxWidth: '100%',
        }}
      >
        <span
          style={{
            fontSize: '22px',
            fontWeight: '900',
            letterSpacing: '0.08em',
            color: 'white',
            textTransform: 'uppercase',
            lineHeight: 1.05,
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          nomad
        </span>

        <span
          style={{
            fontSize: '10px',
            fontWeight: '700',
            letterSpacing: '0.12em',
            color: '#a1a1aa',
            textTransform: 'uppercase',
            lineHeight: 1.15,
            maxWidth: '240px',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {storefrontPartner.name}
        </span>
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
