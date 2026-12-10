import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useCart } from '@/components/shop/cart/CartContext';
import { supabase } from '@/supabaseClient';
import { HEADER_CONSTANTS } from './header.constants';
import { CategoryItem, HeaderProps, PolicyNavItem } from './types';

interface UseHeaderStateParams {
  isSearchOpen: boolean;
  onSearchClose: () => void;
  searchQuery: string;
  isProfileActive: boolean;
  isCheckingOut: boolean;
  onCheckoutBack?: () => void;
  categories: readonly CategoryItem[];
  activeCategoryName?: string;
  searchInCategoryOnly: boolean;
  isSearchScrolled: boolean;
  searchBlurSignal: number;
  onCategoryMenuHeightChange?: HeaderProps['onCategoryMenuHeightChange'];
}

const sanitizePolicyItems = (rows: unknown): PolicyNavItem[] => {
  if (!Array.isArray(rows)) return [];
  return rows
    .filter(
      (item): item is { slug: string; title: string } =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as { slug?: unknown }).slug === 'string' &&
        typeof (item as { title?: unknown }).title === 'string'
    )
    .map((item) => ({
      slug: item.slug,
      title: item.title,
    }));
};

export const useHeaderState = ({
  isSearchOpen,
  onSearchClose,
  searchQuery,
  isProfileActive,
  isCheckingOut,
  onCheckoutBack,
  categories,
  activeCategoryName,
  searchInCategoryOnly,
  isSearchScrolled,
  searchBlurSignal,
  onCategoryMenuHeightChange,
}: UseHeaderStateParams) => {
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

  const matchedPolicy = policyItems.find(
    (item) => item.slug === activePolicySlug
  );
  const activePolicyTitle = matchedPolicy?.title || '';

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
      try {
        const { data, error } = await supabase
          .from('policy_pages')
          .select('slug, title')
          .eq('is_published', true)
          .neq('slug', HEADER_CONSTANTS.EXCLUDED_POLICY_SLUG)
          .order('sort_order', { ascending: true });

        if (!isMounted || error || !data) return;
        setPolicyItems(sanitizePolicyItems(data));
      } catch {
        if (isMounted) {
          setPolicyItems([]);
        }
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
      const nextHeight = innerEl.scrollHeight;
      setMeasuredMenuHeight(
        Number.isFinite(nextHeight) && nextHeight >= 0 ? nextHeight : 0
      );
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
    const safeHeight =
      Number.isFinite(measuredMenuHeight) && measuredMenuHeight >= 0
        ? measuredMenuHeight
        : 0;
    const activeCategoryOffset =
      isCategoryMenuOpen && isCategoryView && categories.length > 0
        ? safeHeight
        : 0;
    const activePolicyOffset =
      isPolicyMenuOpen && isPolicyView && policyItems.length > 0
        ? safeHeight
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

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsCategoryMenuOpen(false);
        setIsPolicyMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isCategoryMenuOpen, isPolicyMenuOpen]);

  useEffect(() => {
    if (isAdminRoute || isOnProfileView) return;

    const handleScroll = () => {
      if (isOverlayActive || isCategoryMenuOpen || isPolicyMenuOpen) {
        setShow(true);
        return;
      }

      const currentScrollY = window.scrollY;

      if (
        currentScrollY > lastScrollY.current &&
        currentScrollY > HEADER_CONSTANTS.SCROLL_HIDE_THRESHOLD_PX
      ) {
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

  return {
    navigate,
    show,
    isCategoryMenuOpen,
    setIsCategoryMenuOpen,
    isPolicyMenuOpen,
    setIsPolicyMenuOpen,
    policyItems,
    measuredMenuHeight,
    categoryMenuRef,
    categoryMenuInnerRef,
    policyMenuInnerRef,
    searchInputRef,
    isCartOpen,
    setIsCartOpen,
    cartItems,
    isAdminRoute,
    isOnProfileView,
    activePolicySlug,
    isPolicyView,
    activePolicyTitle,
    isCategoryView,
    currentCategory,
    isOverlayActive,
    isAllStoreActive,
    showScrolledCount,
    handleBackFromCheckout,
    handleCloseActiveOverlay,
  };
};
