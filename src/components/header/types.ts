export interface CategoryItem {
  readonly name: string;
  readonly slug?: string;
  readonly count: number;
}

export interface PolicyNavItem {
  readonly slug: string;
  readonly title: string;
}

export interface StorefrontHeaderBadge {
  readonly name: string;
  readonly slug: string;
  readonly discountPercent?: number;
}

export interface HeaderProps {
  readonly onSearchOpen: () => void;
  readonly onSearchClose: () => void;
  readonly searchQuery: string;
  readonly onSearchQueryChange: (value: string) => void;
  readonly onAuthOpen: () => void;
  readonly isSearchOpen: boolean;
  readonly isAuthOpen: boolean;
  readonly isProfileActive?: boolean;
  readonly isCheckingOut?: boolean;
  readonly onCheckoutBack?: () => void;
  readonly categories?: readonly CategoryItem[];
  readonly activeCategoryName?: string;
  readonly activeCategoryCount?: number;
  readonly searchResultCount?: number;
  readonly searchInCategoryOnly?: boolean;
  readonly onToggleSearchScope?: () => void;
  readonly isSearchScrolled?: boolean;
  readonly searchBlurSignal?: number;
  readonly onCategoryMenuHeightChange?: (height: number) => void;
  readonly storefrontPartner?: StorefrontHeaderBadge | null;
  readonly hideCategoryMenu?: boolean;
}
