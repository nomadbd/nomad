import React, { useEffect, useState, lazy, Suspense } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from 'react-router-dom';

import { supabase } from './supabaseClient';
import { CartProvider } from '@/components/cart/CartContext';
import {
  LoadingProvider,
  useGlobalLoading,
} from './context/LoadingContext';
import { useSession } from './hooks/useSession';

import ProfilePage from './pages/profile/ProfilePage';
import AdminDashboard from './pages/dashboard/AdminDashboard';
import PolicyPage from './pages/policy/PolicyPage';

import Header from './components/header/Header';
import Footer from './components/footer/Footer';
import SearchOverlay from './components/shop/search/SearchOverlay';
import ProductList from './components/products/ProductList';
import CartOverlay from './components/cart/CartOverlay';
import AuthOverlay from './components/auth/AuthOverlay';
import AuthForm from './components/auth/AuthForm';

const AmbassadorJoin = lazy(
  () => import('./components/ambassador/join/AmbassadorJoin')
);

const AmbassadorPortal = lazy(
  () => import('./components/ambassador/portal/AmbassadorPortal')
);

export function toCategorySlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const readInitialCheckoutFromUrl = (): boolean => {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('checkout') === '1';
};

const syncCheckoutUrlState = (active: boolean) => {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  if (active) {
    url.searchParams.set('bag', '1');
    url.searchParams.set('checkout', '1');
  } else {
    url.searchParams.delete('checkout');
  }
  const nextRelative = `${url.pathname}${url.search}${url.hash}`;
  const currentRelative = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (nextRelative !== currentRelative) {
    window.history.replaceState(window.history.state, '', nextRelative);
  }
};

interface CategorySummary {
  name: string;
  slug: string;
  count: number;
}

interface AppContentProps {
  session: any;
  isStaff: boolean;
  sessionLoading: boolean;
  isSearchOpen: boolean;
  setIsSearchOpen: React.Dispatch<React.SetStateAction<boolean>>;
  searchQuery: string;
  setSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  isAuthOpen: boolean;
  setIsAuthOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isCheckingOut: boolean;
  setIsCheckingOut: React.Dispatch<React.SetStateAction<boolean>>;
  categories: CategorySummary[];
  categoriesLoaded: boolean;
}

const AppContent: React.FC<AppContentProps> = ({
  session,
  isStaff,
  sessionLoading,
  isSearchOpen,
  setIsSearchOpen,
  searchQuery,
  setSearchQuery,
  isAuthOpen,
  setIsAuthOpen,
  isCheckingOut,
  setIsCheckingOut,
  categories,
  categoriesLoaded,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isPageLoading } = useGlobalLoading();

  const [searchResultCount, setSearchResultCount] = useState<number>(0);
  const [searchInCategoryOnly, setSearchInCategoryOnly] =
    useState<boolean>(true);
  const [isSearchScrolled, setIsSearchScrolled] = useState<boolean>(false);
  const [searchBlurSignal, setSearchBlurSignal] = useState<number>(0);
  const [categoryMenuOffset, setCategoryMenuOffset] = useState<number>(0);
  const [hideSlugFooter, setHideSlugFooter] = useState<boolean>(false);

  const pathSegments = location.pathname.split('/').filter(Boolean);
  const firstSegment = pathSegments[0]
    ? decodeURIComponent(pathSegments[0])
    : '';
  const firstSegmentSlug = firstSegment ? toCategorySlug(firstSegment) : '';

  const matchedCategory =
    pathSegments.length === 1 && firstSegmentSlug
      ? categories.find((cat) => cat.slug === firstSegmentSlug)
      : undefined;

  const isAdminRoute = location.pathname.startsWith('/admin');
  const isProfileRoute =
    location.pathname === '/profile' ||
    location.pathname.startsWith('/profile/');
  const isPolicyRoute = location.pathname.startsWith('/policy/');
  const isHomeRoute = location.pathname === '/';
  const isCategoryRoute = Boolean(matchedCategory);
  const isSingleUnknownSlug =
    pathSegments.length === 1 && categoriesLoaded && !matchedCategory;

  useEffect(() => {
    let isMounted = true;

    if (!isSingleUnknownSlug || !firstSegment) {
      setHideSlugFooter(false);
      return;
    }

    setHideSlugFooter(true);

    const checkAmbassadorStatus = async () => {
      const cleanSlug = firstSegment.trim().toLowerCase();
      const { data } = await supabase
        .from('ambassador')
        .select('is_registered')
        .or(`token.ilike.${cleanSlug},assigned_slug.ilike.${cleanSlug}`)
        .maybeSingle();

      if (!isMounted) return;
      setHideSlugFooter(!data || !data.is_registered);
    };

    checkAmbassadorStatus();

    return () => {
      isMounted = false;
    };
  }, [isSingleUnknownSlug, firstSegment]);

  const showHeader = !isAdminRoute && !isProfileRoute;
  const showFooter =
    !isAdminRoute &&
    !isProfileRoute &&
    location.pathname !== '/update-password' &&
    pathSegments[0] !== 'vip' &&
    !hideSlugFooter;

  const hasHeaderBelowWhichLoaderShouldStart =
    isHomeRoute || isCategoryRoute || isProfileRoute || isPolicyRoute;

  useEffect(() => {
    setSearchInCategoryOnly(Boolean(matchedCategory));
    setIsSearchScrolled(false);
    setCategoryMenuOffset(0);
  }, [matchedCategory?.slug, isSearchOpen]);

  useEffect(() => {
    if (!isSearchOpen) {
      setIsSearchScrolled(false);
      return;
    }

    const handleAnyScroll = () => {
      const container = document.getElementById('search-overlay-scroll');
      const scrollTop = container ? container.scrollTop : window.scrollY;
      setIsSearchScrolled(scrollTop > 0);
      setSearchBlurSignal((prev) => prev + 1);
    };

    const handleTouchMove = () => {
      setIsSearchScrolled(true);
      setSearchBlurSignal((prev) => prev + 1);
    };

    const container = document.getElementById('search-overlay-scroll');
    container?.addEventListener('scroll', handleAnyScroll, {
      passive: true,
    });
    window.addEventListener('scroll', handleAnyScroll, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });

    return () => {
      container?.removeEventListener('scroll', handleAnyScroll);
      window.removeEventListener('scroll', handleAnyScroll);
      window.removeEventListener('touchmove', handleTouchMove);
    };
  }, [isSearchOpen]);

  useEffect(() => {
    if ((isHomeRoute || isCategoryRoute) && isPageLoading) {
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: 'auto',
      });
    }
  }, [isHomeRoute, isCategoryRoute, isPageLoading]);

  const handleSearchQueryUpdate = (value: string) => {
    setSearchQuery(value);
    setIsSearchScrolled(false);
  };

  const handleCloseSearch = () => {
    setIsSearchOpen(false);
    setSearchQuery('');
    setSearchResultCount(0);
    setIsSearchScrolled(false);
  };

  const renderLoader = () => {
    return (
      <div
        aria-hidden="true"
        style={{
          width: '100%',
          minHeight: '100%',
          backgroundColor: '#000',
          opacity: 0,
          transition: 'opacity 0.35s ease',
        }}
      />
    );
  };

  const headerProps = {
    onSearchOpen: () => setIsSearchOpen(true),
    onSearchClose: handleCloseSearch,
    searchQuery,
    onSearchQueryChange: handleSearchQueryUpdate,
    onAuthOpen: () => {
      if (session) {
        if (isStaff) {
          navigate('/admin');
        } else {
          navigate('/profile');
        }
      } else {
        setIsAuthOpen(true);
      }
    },
    isSearchOpen,
    isAuthOpen,
    isProfileActive: isProfileRoute,
    isCheckingOut,
    onCheckoutBack: () => setIsCheckingOut(false),
    categories: categories.map(({ name, slug, count }) => ({
      name,
      slug,
      count,
    })),
    activeCategoryName: matchedCategory?.name,
    activeCategoryCount: matchedCategory?.count,
    searchResultCount,
    searchInCategoryOnly,
    onToggleSearchScope: () => setSearchInCategoryOnly((prev) => !prev),
    isSearchScrolled,
    searchBlurSignal,
    onCategoryMenuHeightChange: setCategoryMenuOffset,
  };

  if (sessionLoading || (!categoriesLoaded && pathSegments.length === 1)) {
    if ((isHomeRoute || isCategoryRoute) && showHeader) {
      return (
        <>
          <Header {...headerProps} />

          <div
            style={{
              position: 'fixed',
              top: '70px',
              left: 0,
              right: 0,
              bottom: 0,
              zIndex: 999,
              backgroundColor: '#000',
              opacity: 0.9,
              overflowY: 'auto',
              transition: 'opacity 0.35s ease',
            }}
          >
            {renderLoader()}
          </div>
        </>
      );
    }

    return renderLoader();
  }

  const hideCatalogContent = (isHomeRoute || isCategoryRoute) && isPageLoading;
  const activeTopPadding = showHeader ? 70 + categoryMenuOffset : 0;

  const renderSingleSegmentRoute = () => {
    if (matchedCategory) {
      return (
        <main style={{ padding: 0, width: '100%' }}>
          <ProductList categorySlug={matchedCategory.slug} />
        </main>
      );
    }

    return <AmbassadorPortal />;
  };

  return (
    <>
      {isPageLoading && (
        <div
          style={
            hasHeaderBelowWhichLoaderShouldStart
              ? {
                  position: 'fixed',
                  top: `${70 + categoryMenuOffset}px`,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  zIndex: 999,
                  backgroundColor: '#000',
                  opacity: 0.9,
                  overflowY: 'auto',
                  pointerEvents: isAdminRoute ? 'auto' : 'none',
                  transition:
                    'top 0.36s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.35s ease',
                }
              : {
                  position: 'fixed',
                  inset: 0,
                  zIndex: 100000,
                  backgroundColor: '#000',
                  opacity: 0.9,
                  overflowY: 'auto',
                  pointerEvents: isAdminRoute ? 'auto' : 'none',
                  transition: 'opacity 0.35s ease',
                }
          }
        >
          {renderLoader()}
        </div>
      )}

      {showHeader && <Header {...headerProps} />}

      <div
        style={
          isAdminRoute
            ? {
                minHeight: '100dvh',
                backgroundColor: '#030303',
                color: '#fff',
                paddingTop: 0,
              }
            : {
                minHeight: '100vh',
                backgroundColor: '#000',
                color: '#fff',
                paddingTop: `${activeTopPadding}px`,
                opacity: hideCatalogContent ? 0 : 1,
                transform: hideCatalogContent
                  ? 'translateY(6px)'
                  : 'translateY(0)',
                pointerEvents: hideCatalogContent ? 'none' : 'auto',
                transition:
                  'padding-top 0.36s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.4s cubic-bezier(0.22, 1, 0.36, 1), transform 0.4s cubic-bezier(0.22, 1, 0.36, 1)',
              }
        }
      >
        <Suspense fallback={renderLoader()}>
          <div key={location.pathname} className="enterprise-page-transition">
            <Routes location={location}>
              <Route
                path="/"
                element={
                  <main style={{ padding: 0, width: '100%' }}>
                    <ProductList />
                  </main>
                }
              />

              <Route
                path="/category/:categoryName"
                element={
                  <main style={{ padding: 0, width: '100%' }}>
                    <ProductList />
                  </main>
                }
              />

              <Route
                path="/policy/:slug"
                element={<PolicyPage />}
              />

              <Route
                path="/profile"
                element={
                  session ? (
                    isStaff ? (
                      <Navigate to="/admin" replace />
                    ) : (
                      <ProfilePage />
                    )
                  ) : (
                    <Navigate to="/" replace />
                  )
                }
              />

              <Route
                path="/vip/:token"
                element={<AmbassadorJoin />}
              />

              <Route
                path="/admin"
                element={
                  session ? (
                    isStaff ? (
                      <AdminDashboard />
                    ) : (
                      <Navigate to="/profile" replace />
                    )
                  ) : (
                    <Navigate to="/" replace />
                  )
                }
              />

              <Route
                path="/update-password"
                element={<AuthForm isRecoveryPage={true} />}
              />

              <Route
                path="/:slug"
                element={renderSingleSegmentRoute()}
              />

              <Route
                path="*"
                element={<Navigate to="/" replace />}
              />
            </Routes>
          </div>
        </Suspense>

        {showFooter && <Footer />}
      </div>

      <SearchOverlay
        isOpen={isSearchOpen}
        onClose={handleCloseSearch}
        searchQuery={searchQuery}
        activeCategory={matchedCategory?.name}
        searchInCategoryOnly={searchInCategoryOnly}
        onResultsCountChange={setSearchResultCount}
      />
    </>
  );
};

const App: React.FC = () => {
  const { session, isStaff, loading } = useSession();

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isCheckingOut, setIsCheckingOutState] = useState<boolean>(
    readInitialCheckoutFromUrl
  );
  const [categories, setCategories] = useState<CategorySummary[]>([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);

  const setIsCheckingOut: React.Dispatch<React.SetStateAction<boolean>> = (
    value
  ) => {
    setIsCheckingOutState((prev) => {
      const next = typeof value === 'function' ? value(prev) : value;
      syncCheckoutUrlState(next);
      return next;
    });
  };

  useEffect(() => {
    const handlePopState = () => {
      setIsCheckingOutState(readInitialCheckoutFromUrl());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadCategories = async () => {
      try {
        const { data, error } = await supabase
          .from('products')
          .select('category')
          .in('status', ['active', 'sold_out']);

        if (error) throw error;

        if (isMounted && data) {
          const map = new Map<string, CategorySummary>();

          for (const row of data) {
            const rawName =
              typeof row.category === 'string' ? row.category.trim() : '';
            if (!rawName) continue;
            const slug = toCategorySlug(rawName);
            if (!slug) continue;

            const existing = map.get(slug);
            if (existing) {
              existing.count += 1;
            } else {
              map.set(slug, { name: rawName, slug, count: 1 });
            }
          }

          setCategories(Array.from(map.values()));
        }
      } catch (err) {
        console.error('Error loading categories:', err);
      } finally {
        if (isMounted) {
          setCategoriesLoaded(true);
        }
      }
    };

    loadCategories();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <LoadingProvider>
      <CartProvider>
        <Router>
          <AppContent
            session={session}
            isStaff={isStaff}
            sessionLoading={loading}
            isSearchOpen={isSearchOpen}
            setIsSearchOpen={setIsSearchOpen}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            isAuthOpen={isAuthOpen}
            setIsAuthOpen={setIsAuthOpen}
            isCheckingOut={isCheckingOut}
            setIsCheckingOut={setIsCheckingOut}
            categories={categories}
            categoriesLoaded={categoriesLoaded}
          />

          <CartOverlay
            session={session}
            isCheckingOut={isCheckingOut}
            setIsCheckingOut={setIsCheckingOut}
          />

          <AuthOverlay
            isOpen={isAuthOpen}
            onClose={() => setIsAuthOpen(false)}
          />
        </Router>
      </CartProvider>
    </LoadingProvider>
  );
};

export default App;
