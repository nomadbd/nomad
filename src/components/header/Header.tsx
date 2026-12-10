import React from 'react';
import { HeaderProps } from './types';
import { useHeaderState } from './useHeaderState';
import { HeaderLeftContent } from './HeaderLeftContent';
import { HeaderRightActions } from './HeaderRightActions';
import { HeaderDropdownMenu } from './HeaderDropdownMenu';

export type { CategoryItem, PolicyNavItem, HeaderProps } from './types';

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

  if (isAdminRoute || isOnProfileView) {
    return null;
  }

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
          padding: isPolicyView ? '16px 28px' : '16px 20px',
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
            onNavigateHome={() => navigate('/')}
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
          hasCategories={categories.length > 0}
          isCategoryMenuOpen={isCategoryMenuOpen}
          onToggleCategoryMenu={() => setIsCategoryMenuOpen((prev) => !prev)}
          onAuthOpen={onAuthOpen}
          isAuthOpen={isAuthOpen}
        />
      </div>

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
