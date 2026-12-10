import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useCart } from '@/context/CartContext';
import { supabase } from '@/supabaseClient';
import { CategoryItem, HeaderProps, PolicyNavItem } from './types';

interface UseHeaderStateParams {
  isSearchOpen: boolean;
  onSearchClose: () => void;
  searchQuery: string;
  isProfileActive: boolean;
  isCheckingOut: boolean;
  onCheckoutBack?: () => void;
  categories: CategoryItem[];
  activeCategoryName?: string;
  searchInCategoryOnly: boolean;
  isSearchScrolled: boolean;
  searchBlurSignal: number;
  onCategoryMenuHeightChange?: HeaderProps['onCategoryMenuHeightChange'];
}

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
