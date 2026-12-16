import React, { useEffect, useState } from 'react';
import { HeaderProps, StorefrontHeaderBadge } from './types';
import { useHeaderState } from './useHeaderState';
import {
  ensureMatchFadeInKeyframes,
  getHeaderBarStyle,
  getHeaderContainerStyle,
} from './header.styles';
import { HeaderLeftContent } from './HeaderLeftContent';
import { HeaderRightActions } from './HeaderRightActions';
import { HeaderDropdownMenu } from './HeaderDropdownMenu';
import { HeaderErrorBoundary } from './HeaderErrorBoundary';

export type {
  CategoryItem,
  PolicyNavItem,
  StorefrontHeaderBadge,
  HeaderProps,
} from './types';

const INVITE_RETURN_STORAGE_KEY = 'nomad_invite_return_to';

const HeaderContent: React.FC<HeaderProps> = ({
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
  storefrontPartner = null,
  hideCategoryMenu = false,
}) => {
  const {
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
  } = useHeaderState({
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
  });

  const [inviteReturnPath, setInviteReturnPath] = useState<string | null>(null);

  useEffect(() => {
    ensureMatchFadeInKeyframes();
  }, []);

  useEffect(() => {
    if (!isPolicyView) {
      setInviteReturnPath(null);
      return;
    }

    try {
      const savedPath = sessionStorage.getItem(INVITE_RETURN_STORAGE_KEY);
      setInviteReturnPath(savedPath);
    } catch {
      setInviteReturnPath(null);
    }
  }, [isPolicyView, activePolicySlug]);

  const handlePolicyLeftAction = () => {
    if (isPolicyView && inviteReturnPath) {
      const targetPath = inviteReturnPath;
      try {
        sessionStorage.removeItem(INVITE_RETURN_STORAGE_KEY);
      } catch {}
      setInviteReturnPath(null);
      navigate(targetPath);
      return;
    }

    navigate('/');
  };

  if (isAdminRoute || isOnProfileView) {
    return null;
  }

  return (
    <header
      ref={categoryMenuRef}
      style={getHeaderContainerStyle(show)}
    >
      <div style={getHeaderBarStyle(isPolicyView)}>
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
            flex: isSearchOpen || isPolicyView ? 1 : 'initial',
            minWidth: 0,
          }}
        >
          <HeaderLeftContent
            isCartOpen={isCartOpen}
            isCheckingOut={isCheckingOut}
            cartCount={cartItems.length}
            isSearchOpen={isSearchOpen}
            searchInputRef={searchInputRef}
            searchQuery={searchQuery}
            onSearchQueryChange={onSearchQueryChange}
            showScrolledCount={showScrolledCount}
            searchResultCount={searchResultCount}
            isPolicyView={isPolicyView}
            activePolicyTitle={activePolicyTitle}
            isCategoryView={isCategoryView}
            currentCategory={currentCategory}
            activeCategoryCount={activeCategoryCount}
            onNavigateHome={handlePolicyLeftAction}
            hasInviteReturn={Boolean(isPolicyView && inviteReturnPath)}
            storefrontPartner={storefrontPartner}
          />
        </div>

        <HeaderRightActions
          isOverlayActive={isOverlayActive}
          isSearchOpen={isSearchOpen}
          isCategoryView={isCategoryView}
          onToggleSearchScope={onToggleSearchScope}
          isAllStoreActive={isAllStoreActive}
          isCartOpen={isCartOpen}
          isCheckingOut={isCheckingOut}
          onBackFromCheckout={handleBackFromCheckout}
          onCloseActiveOverlay={handleCloseActiveOverlay}
          isPolicyView={isPolicyView}
          isPolicyMenuOpen={isPolicyMenuOpen}
          onTogglePolicyMenu={() => setIsPolicyMenuOpen((prev) => !prev)}
          onSearchOpen={onSearchOpen}
          onToggleCart={() => setIsCartOpen(!isCartOpen)}
          cartCount={cartItems.length}
          hasCategories={!hideCategoryMenu && categories.length > 0}
          isCategoryMenuOpen={!hideCategoryMenu && isCategoryMenuOpen}
          onToggleCategoryMenu={() => {
            if (!hideCategoryMenu) {
              setIsCategoryMenuOpen((prev) => !prev);
            }
          }}
          onAuthOpen={onAuthOpen}
          isAuthOpen={isAuthOpen}
        />
      </div>

      {!hideCategoryMenu && (
        <HeaderDropdownMenu
          isPolicyView={isPolicyView}
          isCategoryView={isCategoryView}
          policyItems={policyItems}
          categories={categories}
          isPolicyMenuOpen={isPolicyMenuOpen}
          isCategoryMenuOpen={isCategoryMenuOpen}
          measuredMenuHeight={measuredMenuHeight}
          policyMenuInnerRef={policyMenuInnerRef}
          categoryMenuInnerRef={categoryMenuInnerRef}
          activePolicySlug={activePolicySlug}
          currentCategory={currentCategory}
          onSelectPolicy={(slug) => {
            setIsPolicyMenuOpen(false);
            navigate(`/policy/${slug}`);
          }}
          onSelectCategory={(targetSlug) => {
            setIsCategoryMenuOpen(false);
            navigate(`/${targetSlug}`);
          }}
        />
      )}
    </header>
  );
};

const Header: React.FC<HeaderProps> = (props) => {
  return (
    <HeaderErrorBoundary>
      <HeaderContent {...props} />
    </HeaderErrorBoundary>
  );
};

export default Header;
