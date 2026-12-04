import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useCart } from '@/context/CartContext';
import { toCategorySlug } from '@/App';
import {
  SearchIcon,
  CartIcon,
  UserIcon,
  CloseIcon,
  BackIcon,
  HomeIcon,
  MenuIcon,
} from '@/components/icons';

interface CategoryItem {
  name: string;
  slug?: string;
  count: number;
}

interface HeaderProps {
  onSearchOpen: () => void;
  onSearchClose: () => void;
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  onAuthOpen: () => void;
  isSearchOpen: boolean;
  isAuthOpen: boolean;
  isProfileActive?: boolean;
  isCheckingOut?: boolean;
  onCheckoutBack?: () => void;
  categories?: CategoryItem[];
  activeCategoryName?: string;
  activeCategoryCount?: number;
  searchResultCount?: number;
  searchInCategoryOnly?: boolean;
  onToggleSearchScope?: () => void;
  isSearchTyping?: boolean;
}

const Header: React.FC<HeaderProps> = ({
  onSearchOpen,
  onSearchClose,
  searchQuery,
  onSearchQueryChange,
  onAuthOpen,
  isSearchOpen,
  isAuthOpen,
  isProfileActive = false,
  isCheckingOut = false,
  onCheckoutBack,
  categories = [],
  activeCategoryName,
  activeCategoryCount,
  searchResultCount = 0,
  searchInCategoryOnly = true,
  onToggleSearchScope,
  isSearchTyping = false,
}) => {
  const [show, setShow] = useState(true);
  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);
  const lastScrollY = useRef(0);
  const ignoreNextPopstate = useRef(false);
  const categoryMenuRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const { isCartOpen, setIsCartOpen, cartItems } = useCart();
  const location = useLocation();
  const navigate = useNavigate();

  const isAdminRoute = location.pathname.startsWith('/admin');
  const isOnProfileView =
    isProfileActive ||
    location.pathname === '/profile' ||
    location.pathname.startsWith('/profile/');

  const pathMatch = location.pathname.match(/^\/category\/([^/]+)/);
  const decodedLegacyCategory = pathMatch
    ? decodeURIComponent(pathMatch[1])
    : undefined;
  const isCategoryView =
    !isAdminRoute &&
    !isOnProfileView &&
    Boolean(activeCategoryName || decodedLegacyCategory);
  const currentCategory = activeCategoryName || decodedLegacyCategory || '';

  const isOverlayActive = isSearchOpen || isCartOpen;
  const hasSearchText = searchQuery.trim().length > 0;
  const showSettledSearchMeta =
    isSearchOpen && hasSearchText && !isSearchTyping;

  useEffect(() => {
    setIsCategoryMenuOpen(false);
  }, [location.pathname, isOverlayActive]);

  useEffect(() => {
    if (!isCategoryMenuOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        categoryMenuRef.current &&
        !categoryMenuRef.current.contains(event.target as Node)
      ) {
        setIsCategoryMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isCategoryMenuOpen]);

  useEffect(() => {
    if (isAdminRoute || isOnProfileView) return;

    const handleScroll = () => {
      if (isOverlayActive || isCategoryMenuOpen) {
        setShow(true);
        return;
      }

      const currentScrollY = window.scrollY;

      if (currentScrollY > lastScrollY.current && currentScrollY > 80) {
        setShow(false);
      } else {
        setShow(true);
      }

      lastScrollY.current = currentScrollY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isOverlayActive, isCategoryMenuOpen, isOnProfileView, isAdminRoute]);

  useEffect(() => {
    if (isAdminRoute || isOnProfileView) return;
    if (isCartOpen && !isCheckingOut) {
      window.history.pushState({ nomadOverlay: 'cart' }, '');
    }
  }, [isCartOpen, isCheckingOut, isOnProfileView, isAdminRoute]);

  useEffect(() => {
    if (isAdminRoute || isOnProfileView) return;
    if (isCartOpen && isCheckingOut) {
      window.history.pushState({ nomadOverlay: 'checkout' }, '');
    }
  }, [isCartOpen, isCheckingOut, isOnProfileView, isAdminRoute]);

  useEffect(() => {
    if (isAdminRoute || isOnProfileView) return;
    if (isSearchOpen) {
      window.history.pushState({ nomadOverlay: 'search' }, '');
    }
  }, [isSearchOpen, isOnProfileView, isAdminRoute]);

  useEffect(() => {
    if (isAdminRoute || isOnProfileView) return;

    const handlePopState = () => {
      if (ignoreNextPopstate.current) {
        ignoreNextPopstate.current = false;
        return;
      }

      if (isCategoryMenuOpen) {
        setIsCategoryMenuOpen(false);
        return;
      }

      if (isCartOpen && isCheckingOut && onCheckoutBack) {
        onCheckoutBack();
        return;
      }

      if (isCartOpen) {
        setIsCartOpen(false);
        return;
      }

      if (isSearchOpen) {
        onSearchClose();
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [
    isCartOpen,
    isCheckingOut,
    isSearchOpen,
    isCategoryMenuOpen,
    onCheckoutBack,
    setIsCartOpen,
    onSearchClose,
    isOnProfileView,
    isAdminRoute,
  ]);

  if (isAdminRoute || isOnProfileView) {
    return null;
  }

  const handleBackFromCheckout = () => {
    if (onCheckoutBack) {
      onCheckoutBack();
    }
    if (window.history.state?.nomadOverlay === 'checkout') {
      ignoreNextPopstate.current = true;
      window.history.back();
    }
  };

  const handleCloseActiveOverlay = () => {
    const hadCheckoutState = window.history.state?.nomadOverlay === 'checkout';
    const hadCartState = window.history.state?.nomadOverlay === 'cart';
    const hadSearchState = window.history.state?.nomadOverlay === 'search';

    if (isSearchOpen) {
      onSearchClose();
    }

    if (isCartOpen) {
      if (isCheckingOut && onCheckoutBack) {
        onCheckoutBack();
      }
      setIsCartOpen(false);
    }

    if (hadCheckoutState || hadCartState || hadSearchState) {
      ignoreNextPopstate.current = true;
      window.history.back();
    }
  };

  const renderLeftContent = () => {
    if (isCartOpen && isCheckingOut) {
      return (
        <span
          style={{
            fontSize: '14px',
            fontWeight: '600',
            letterSpacing: '0.18em',
            color: 'white',
            textTransform: 'uppercase',
            fontFamily: 'monospace',
            whiteSpace: 'nowrap',
          }}
        >
          CHECKOUT
        </span>
      );
    }

    if (isCartOpen) {
      return (
        <span
          style={{
            fontSize: '14px',
            fontWeight: '600',
            letterSpacing: '0.18em',
            color: 'white',
            textTransform: 'uppercase',
            fontFamily: 'monospace',
            whiteSpace: 'nowrap',
          }}
        >
          NOMAD BAG ({cartItems.length})
        </span>
      );
    }

    if (isSearchOpen) {
      const placeholderText = isCategoryView
        ? searchInCategoryOnly
          ? `Search in ${currentCategory}...`
          : 'Search all store...'
        : 'Search...';

      return (
        <div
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
            placeholder={placeholderText}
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

          <span
            onClick={() => searchInputRef.current?.focus()}
            style={{
              fontSize: '11px',
              fontFamily: 'monospace',
              letterSpacing: '0.12em',
              color: '#777',
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
              flexShrink: 0,
              opacity: showSettledSearchMeta ? 1 : 0,
              transform: showSettledSearchMeta
                ? 'translateY(0)'
                : 'translateY(3px)',
              maxWidth: showSettledSearchMeta ? '90px' : '0px',
              overflow: 'hidden',
              pointerEvents: showSettledSearchMeta ? 'auto' : 'none',
              transition:
                'opacity 0.28s ease, transform 0.28s ease, max-width 0.28s ease',
            }}
          >
            {searchResultCount}{' '}
            {searchResultCount === 1 ? 'RESULT' : 'RESULTS'}
          </span>
        </div>
      );
    }

    if (isCategoryView) {
      return (
        <div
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
              navigate('/');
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
        style={{
          fontSize: '24px',
          fontWeight: '900',
          letterSpacing: '0.08em',
          color: 'white',
          textTransform: 'uppercase',
          whiteSpace: 'nowrap',
        }}
      >
        nomad
      </span>
    );
  };

  const showCategoryScopeButton =
    isSearchOpen &&
    isCategoryView &&
    Boolean(onToggleSearchScope) &&
    (!hasSearchText || !isSearchTyping);

  return (
    <header
      ref={categoryMenuRef}
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '16px 20px',
        backgroundColor: 'black',
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
        width: '100%',
        boxSizing: 'border-box',
        position: 'fixed',
        top: show ? '0' : '-80px',
        transition: 'top 0.3s ease',
        zIndex: 1000,
        gap: '12px',
      }}
    >
      <div
        onClick={() => {
          if (isSearchOpen) return;
          if (!isOverlayActive) {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }}
        style={{
          cursor: isSearchOpen ? 'text' : 'pointer',
          display: 'flex',
          alignItems: 'center',
          minHeight: '32px',
          flex: isSearchOpen ? 1 : 'initial',
          minWidth: 0,
        }}
      >
        {renderLeftContent()}
      </div>

      {isOverlayActive ? (
        <div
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
              aria-label="Toggle search scope"
              style={{
                background: 'none',
                border: '1px solid rgba(255, 255, 255, 0.18)',
                borderRadius: '2px',
                color: '#d4d4d4',
                cursor: 'pointer',
                padding: showCategoryScopeButton ? '4px 8px' : '4px 0px',
                fontSize: '10px',
                fontFamily: 'monospace',
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap',
                opacity: showCategoryScopeButton ? 1 : 0,
                transform: showCategoryScopeButton
                  ? 'scale(1)'
                  : 'scale(0.92)',
                maxWidth: showCategoryScopeButton ? '110px' : '0px',
                borderWidth: showCategoryScopeButton ? '1px' : '0px',
                overflow: 'hidden',
                pointerEvents: showCategoryScopeButton ? 'auto' : 'none',
                transition:
                  'opacity 0.28s ease, transform 0.28s ease, max-width 0.28s ease, padding 0.28s ease',
              }}
            >
              {searchInCategoryOnly ? 'ALL STORE' : `IN ${currentCategory}`}
            </button>
          )}

          {isCartOpen && isCheckingOut && (
            <button
              type="button"
              onClick={handleBackFromCheckout}
              aria-label="Back to bag"
              style={{
                background: 'none',
                border: 'none',
                color: 'white',
                cursor: 'pointer',
                padding: '5px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <BackIcon color="white" size={20} />
            </button>
          )}

          <button
            type="button"
            onClick={handleCloseActiveOverlay}
            aria-label="Close"
            style={{
              background: 'none',
              border: 'none',
              color: 'white',
              cursor: 'pointer',
              padding: '5px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CloseIcon color="white" size={20} />
          </button>
        </div>
      ) : (
        <div
          style={{
            display: 'flex',
            gap: '20px',
            alignItems: 'center',
            flexShrink: 0,
          }}
        >
          {isCategoryView && categories.length > 0 && (
            <button
              type="button"
              onClick={() => setIsCategoryMenuOpen((prev) => !prev)}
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
            >
              <MenuIcon stroke={isCategoryMenuOpen ? 'white' : '#b3b3b3'} />
            </button>
          )}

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
            onClick={() => setIsCartOpen(!isCartOpen)}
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

            {cartItems.length > 0 && (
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
                {cartItems.length}
              </span>
            )}
          </button>

          {!isCategoryView && (
            <button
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
      )}

      {isCategoryView && isCategoryMenuOpen && categories.length > 0 && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            backgroundColor: '#0a0a0a',
            borderBottom: '1px solid rgba(255, 255, 255, 0.12)',
            padding: '10px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            zIndex: 1001,
          }}
        >
          {categories.map((cat) => {
            const targetSlug = cat.slug || toCategorySlug(cat.name);
            const isSelected =
              cat.name.toLowerCase() === currentCategory.toLowerCase();
            return (
              <button
                key={targetSlug}
                type="button"
                onClick={() => {
                  setIsCategoryMenuOpen(false);
                  navigate(`/${targetSlug}`);
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: '8px 0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  color: isSelected ? '#ffffff' : '#b3b3b3',
                  fontWeight: isSelected ? '700' : '400',
                  fontSize: '12px',
                  letterSpacing: '0.14em',
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <span>{cat.name}</span>
                <span style={{ fontFamily: 'monospace', color: '#777' }}>
                  ({cat.count})
                </span>
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
};

export default Header;
