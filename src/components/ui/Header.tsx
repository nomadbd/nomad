import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useCart } from '@/context/CartContext';
import { supabase } from '@/supabaseClient';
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

interface PolicyNavItem {
  slug: string;
  title: string;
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
  isSearchScrolled?: boolean;
  searchBlurSignal?: number;
  onCategoryMenuHeightChange?: (height: number) => void;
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
  isSearchScrolled = false,
  searchBlurSignal = 0,
  onCategoryMenuHeightChange,
}) => {
  const [show, setShow] = useState(true);
  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);
  const [isPolicyMenuOpen, setIsPolicyMenuOpen] = useState(false);
  const [policyItems, setPolicyItems] = useState<PolicyNavItem[]>([]);
  const [measuredMenuHeight, setMeasuredMenuHeight] = useState(0);
  const lastScrollY = useRef(0);
  const ignoreNextPopstate = useRef(false);
  const categoryMenuRef = useRef<HTMLDivElement | null>(null);
  const categoryMenuInnerRef = useRef<HTMLDivElement | null>(null);
  const policyMenuInnerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const { isCartOpen, setIsCartOpen, cartItems } = useCart();
  const location = useLocation();
  const navigate = useNavigate();

  const isAdminRoute = location.pathname.startsWith('/admin');
  const isOnProfileView =
    isProfileActive ||
    location.pathname === '/profile' ||
    location.pathname.startsWith('/profile/');

  const policyMatch = location.pathname.match(/^\/policy\/([^/]+)/);
  const activePolicySlug = policyMatch
    ? decodeURIComponent(policyMatch[1])
    : '';
  const isPolicyView =
    !isAdminRoute && !isOnProfileView && Boolean(activePolicySlug);

  const activePolicyTitle =
    policyItems.find((item) => item.slug === activePolicySlug)?.title ||
    activePolicySlug.replace(/-/g, ' ');

  const pathMatch = location.pathname.match(/^\/category\/([^/]+)/);
  const decodedLegacyCategory = pathMatch
    ? decodeURIComponent(pathMatch[1])
    : undefined;
  const isCategoryView =
    !isAdminRoute &&
    !isOnProfileView &&
    !isPolicyView &&
    Boolean(activeCategoryName || decodedLegacyCategory);
  const currentCategory = activeCategoryName || decodedLegacyCategory || '';

  const isOverlayActive = isSearchOpen || isCartOpen;
  const hasSearchText = searchQuery.trim().length > 0;
  const isAllStoreActive = !searchInCategoryOnly;
  const showScrolledCount =
    isSearchOpen && hasSearchText && isSearchScrolled;

  useEffect(() => {
    if (!isPolicyView) return;
    let isMounted = true;

    const loadPolicies = async () => {
      const { data } = await supabase
        .from('policy_pages')
        .select('slug, title')
        .eq('is_published', true)
        .neq('slug', 'ambassador-terms')
        .order('sort_order', { ascending: true });

      if (isMounted && data) {
        setPolicyItems(data);
      }
    };

    loadPolicies();
    return () => {
      isMounted = false;
    };
  }, [isPolicyView]);

  useEffect(() => {
    const innerEl = isPolicyView
      ? policyMenuInnerRef.current
      : categoryMenuInnerRef.current;

    if (!innerEl) {
      setMeasuredMenuHeight(0);
      return;
    }

    const updateHeight = () => {
      setMeasuredMenuHeight(innerEl.scrollHeight);
    };

    updateHeight();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateHeight);
      observer.observe(innerEl);
      return () => observer.disconnect();
    }
  }, [
    categories.length,
    isCategoryView,
    isPolicyView,
    policyItems.length,
    isPolicyMenuOpen,
    isCategoryMenuOpen,
  ]);

  useEffect(() => {
    const activeCategoryOffset =
      isCategoryMenuOpen && isCategoryView && categories.length > 0
        ? measuredMenuHeight
        : 0;
    const activePolicyOffset =
      isPolicyMenuOpen && isPolicyView && policyItems.length > 0
        ? measuredMenuHeight
        : 0;

    onCategoryMenuHeightChange?.(activeCategoryOffset + activePolicyOffset);
  }, [
    isCategoryMenuOpen,
    isCategoryView,
    categories.length,
    isPolicyMenuOpen,
    isPolicyView,
    policyItems.length,
    measuredMenuHeight,
    onCategoryMenuHeightChange,
  ]);

  useEffect(() => {
    if (!isSearchOpen || searchBlurSignal === 0) return;
    if (document.activeElement === searchInputRef.current) {
      searchInputRef.current?.blur();
    }
  }, [searchBlurSignal, isSearchOpen]);

  useEffect(() => {
    setIsCategoryMenuOpen(false);
    setIsPolicyMenuOpen(false);
  }, [location.pathname, isOverlayActive]);

  useEffect(() => {
    if (!isCategoryMenuOpen && !isPolicyMenuOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        categoryMenuRef.current &&
        !categoryMenuRef.current.contains(event.target as Node)
      ) {
        setIsCategoryMenuOpen(false);
        setIsPolicyMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isCategoryMenuOpen, isPolicyMenuOpen]);

  useEffect(() => {
    if (isAdminRoute || isOnProfileView) return;

    const handleScroll = () => {
      if (isOverlayActive || isCategoryMenuOpen || isPolicyMenuOpen) {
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
  }, [
    isOverlayActive,
    isCategoryMenuOpen,
    isPolicyMenuOpen,
    isOnProfileView,
    isAdminRoute,
  ]);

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

      if (isPolicyMenuOpen) {
        setIsPolicyMenuOpen(false);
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
    isPolicyMenuOpen,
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
            placeholder="Search..."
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
                animation: 'matchFadeIn 0.14s ease-out',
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

          <span
            style={{
              fontSize: '14px',
              fontWeight: '700',
              letterSpacing: '0.14em',
              color: 'white',
              textTransform: 'uppercase',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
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

  return (
    <header
      ref={categoryMenuRef}
      style={{
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'black',
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
        width: '100%',
        boxSizing: 'border-box',
        position: 'fixed',
        top: show ? '0' : '-160px',
        transition: 'top 0.3s ease',
        zIndex: 1000,
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '16px 20px',
          minHeight: '70px',
          boxSizing: 'border-box',
          gap: '12px',
          width: '100%',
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
                type="button"
                onClick={handleBackFromCheckout}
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
              onClick={handleCloseActiveOverlay}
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
        ) : isPolicyView ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              flexShrink: 0,
            }}
          >
            {isPolicyMenuOpen && (
              <button
                type="button"
                onClick={() => setIsPolicyMenuOpen(false)}
                aria-label="Close policy menu"
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#ffffff',
                  cursor: 'pointer',
                  padding: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CloseIcon color="#ffffff" size={18} />
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsPolicyMenuOpen((prev) => !prev)}
              aria-label="Policy menu"
              aria-expanded={isPolicyMenuOpen}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MenuIcon stroke={isPolicyMenuOpen ? 'white' : '#b3b3b3'} />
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

            {isCategoryView && categories.length > 0 ? (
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
                aria-expanded={isCategoryMenuOpen}
              >
                <MenuIcon stroke={isCategoryMenuOpen ? 'white' : '#b3b3b3'} />
              </button>
            ) : (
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
      </div>

      {isPolicyView && policyItems.length > 0 && (
        <div
          aria-hidden={!isPolicyMenuOpen}
          style={{
            height: isPolicyMenuOpen ? `${measuredMenuHeight}px` : '0px',
            opacity: isPolicyMenuOpen ? 1 : 0,
            transform: isPolicyMenuOpen
              ? 'translateY(0)'
              : 'translateY(-6px)',
            overflow: 'hidden',
            backgroundColor: '#0a0a0a',
            borderTop: isPolicyMenuOpen
              ? '1px solid rgba(255, 255, 255, 0.08)'
              : '1px solid rgba(255, 255, 255, 0)',
            pointerEvents: isPolicyMenuOpen ? 'auto' : 'none',
            transition:
              'height 0.36s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.25s ease, transform 0.36s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.25s ease',
          }}
        >
          <div
            ref={policyMenuInnerRef}
            style={{
              padding: '10px 20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              boxSizing: 'border-box',
            }}
          >
            {policyItems.map((item) => {
              const isSelected = item.slug === activePolicySlug;
              return (
                <button
                  key={item.slug}
                  type="button"
                  tabIndex={isPolicyMenuOpen ? 0 : -1}
                  onClick={() => {
                    setIsPolicyMenuOpen(false);
                    navigate(`/policy/${item.slug}`);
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
                  <span>{item.title}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {isCategoryView && categories.length > 0 && (
        <div
          aria-hidden={!isCategoryMenuOpen}
          style={{
            height: isCategoryMenuOpen ? `${measuredMenuHeight}px` : '0px',
            opacity: isCategoryMenuOpen ? 1 : 0,
            transform: isCategoryMenuOpen
              ? 'translateY(0)'
              : 'translateY(-6px)',
            overflow: 'hidden',
            backgroundColor: '#0a0a0a',
            borderTop: isCategoryMenuOpen
              ? '1px solid rgba(255, 255, 255, 0.08)'
              : '1px solid rgba(255, 255, 255, 0)',
            pointerEvents: isCategoryMenuOpen ? 'auto' : 'none',
            transition:
              'height 0.36s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.25s ease, transform 0.36s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.25s ease',
          }}
        >
          <div
            ref={categoryMenuInnerRef}
            style={{
              padding: '10px 20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              boxSizing: 'border-box',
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
                  tabIndex={isCategoryMenuOpen ? 0 : -1}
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
        </div>
      )}

      <style>{`
        @keyframes matchFadeIn {
          from {
            opacity: 0;
            transform: translateY(2px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </header>
  );
};

export default Header;
