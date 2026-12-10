export interface CategoryItem {
  name: string;
  slug?: string;
  count: number;
}

export interface PolicyNavItem {
  slug: string;
  title: string;
}

export interface HeaderProps {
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
