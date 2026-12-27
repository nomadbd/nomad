import React, { useEffect, useState, lazy, Suspense } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';

import { supabase } from './supabaseClient';
import { CartProvider } from '@/components/cart/CartContext';
import {
  LoadingProvider,
  useGlobalLoading,
} from './context/LoadingContext';
import { useSession } from './hooks/useSession';

import ProfilePage from './components/profile/ProfilePage';
import AdminDashboard from './pages/admin-dashboard/AdminDashboard';
import PolicyPage from './pages/policy/PolicyPage';
import ProductVerifyPage from '@/components/pages/verify/ProductVerifyPage';

import Header, { StorefrontHeaderBadge } from './components/header/Header';
import Footer from './components/footer/Footer';
import SearchOverlay from './components/search/SearchOverlay';
import ProductList from './components/products/ProductList';
import CartOverlay from './components/cart/CartOverlay';
import AuthOverlay from './components/auth/AuthOverlay';
import AuthForm from './components/auth/AuthForm';

const PartnerJoin = lazy(
  () => import('./pages/partner-join/PartnerJoin')
);

const PartnerPortal = lazy(
  () => import('./pages/partner-join/PartnerPortal')
);

const POST_AUTH_REDIRECT_KEY = 'nomad_post_auth_redirect';

export function toCategorySlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const sanitizePostAuthTarget = (rawTarget: string | null): string | null => {
  if (!rawTarget) return null;
  const trimmed = rawTarget.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return null;
  if (trimmed === '/admin' || trimmed.startsWith('/admin/')) return null;
  return trimmed;
};

const isExplicitInboxTarget = (target: string | null): boolean => {
  if (!target) return false;
  return (
    target === '/messages' ||
    target.startsWith('/messages?') ||
    target === '/notifications' ||
    target.startsWith('/notifications?')
  );
};

const readInitialCheckoutFromUrl = (): boolean => {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('checkout') === '1' || params.get('bag') === '1';
};

const syncCheckoutUrlState = (active: boolean) => {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  if (active) {
    url.searchParams.set('bag', '1');
  } else {
    url.searchParams.delete('bag');
    url.searchParams.delete('checkout');
  }
  const nextRelative = `${url.pathname}${url.search}${url.hash}`;
  const currentRelative = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (nextRelative !== currentRelative) {
    window.history.replaceState(window.history.state, '', nextRelative);
  }
};

const readInitialSearchOpenFromUrl = (): boolean => {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('search') === '1' || Boolean(params.get('q'));
};

const readInitialSearchQueryFromUrl = (): string => {
  if (typeof window === 'undefined') return '';
  const params = new URLSearchParams(window.location.search);
  return params.get('q') || '';
};

const syncSearchUrlState = (open: boolean, query: string) => {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  const trimmed = query.trim();
  if (open || trimmed) {
    url.searchParams.set('search', '1');
    if (trimmed) {
      url.searchParams.set('q', query);
    } else {
      url.searchParams.delete('q');
    }
  } else {
    url.searchParams.delete('search');
    url.searchParams.delete('q');
  }
  const nextRelative = `${url.pathname}${url.search}${url.hash}`;
  const currentRelative = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (nextRelative !== currentRelative) {
    window.history.replaceState(window.history.state, '', nextRelative);
  }
};

const silentBlackScreenStyle: React.CSSProperties = {
  minHeight: '100vh',
  width: '100%',
  backgroundColor: '#000000',
};

const ProtectedRouteRedirect: React.FC<{
  targetPath: '/notifications' | '/messages';
  onRequireAuth: () => void;
}> = ({ targetPath, onRequireAuth }) => {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    try {
      const candidate = `${location.pathname}${location.search}` || targetPath;
      const safeTarget = sanitizePostAuthTarget(candidate) ?? targetPath;
      sessionStorage.setItem(POST_AUTH_REDIRECT_KEY, safeTarget);
    } catch {}
    onRequireAuth();
    navigate('/', { replace: true });
  }, [navigate, onRequireAuth, targetPath, location.pathname, location.search]);

  return <div style={silentBlackScreenStyle} />;
};

const PostAuthRedirectHandler: React.FC<{
  session: any;
  isStaff: boolean;
  loading: boolean;
  onCloseAuth: () => void;
}> = ({ session, isStaff, loading, onCloseAuth }) => {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (loading || !session) return;

    try {
      const rawTarget = sessionStorage.getItem(POST_AUTH_REDIRECT_KEY);
      if (!rawTarget) return;

      const safeTarget = sanitizePostAuthTarget(rawTarget);
      if (!safeTarget) {
        sessionStorage.removeItem(POST_AUTH_REDIRECT_KEY);
        return;
      }

      const inboxIntent = isExplicitInboxTarget(safeTarget);
      const nextPath = inboxIntent ? safeTarget : isStaff ? '/admin' : safeTarget;

      if (inboxIntent) {
        try {
          localStorage.setItem(
            'currentView',
            safeTarget.startsWith('/messages') ? 'communication' : 'notifications'
          );
        } catch {}
      }

      sessionStorage.removeItem(POST_AUTH_REDIRECT_KEY);
      onCloseAuth();

      const currentFull = `${location.pathname}${location.search}`;
      if (currentFull !== nextPath) {
        navigate(nextPath, { replace: true });
      }
    } catch {}
  }, [
    loading,
    session,
    isStaff,
    location.pathname,
    location.search,
    navigate,
    onCloseAuth,
  ]);

  return null;
};

const InviteTokenRoute: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [inviteData, setInviteData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [notFound, setNotFound] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;

    async function loadInvite() {
      const cleanToken = (token || '').trim();
      if (!cleanToken) {
        if (isMounted) {
          setNotFound(true);
          setLoading(false);
        }
        return;
      }

      const { data, error } = await supabase
        .from('affiliate_partners')
        .select('*')
        .eq('token', cleanToken)
        .maybeSingle();

      if (!isMounted) return;

      if (error || !data) {
        setNotFound(true);
        setInviteData(null);
      } else {
        setInviteData(data);
      }
      setLoading(false);
    }

    loadInvite();

    return () => {
      isMounted = false;
    };
  }, [token]);

  if (loading) {
    return <div style={silentBlackScreenStyle} />;
  }

  if (notFound || !inviteData) {
    return (
      <div
        style={{
          minHeight: '100vh',
          backgroundColor: '#000000',
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          fontFamily: 'monospace, sans-serif',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '380px',
            border: '1px solid #1a1a1a',
            backgroundColor: '#050505',
            padding: '32px 24px',
            textAlign: 'center',
          }}
        >
          <h2
            style={{
              fontSize: '14px',
              letterSpacing: '2px',
              color: '#ef4444',
              margin: 0,
            }}
          >
            INVITATION NOT FOUND
          </h2>
          <p
            style={{
              color: '#888888',
              fontSize: '11px',
              marginTop: '12px',
              lineHeight: '1.6',
            }}
          >
            This private invitation link is invalid or does not exist.
          </p>
        </div>
      </div>
    );
  }

  return <PartnerJoin initialInviteData={inviteData} />;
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
  const [activeStorefrontBadge, setActiveStorefrontBadge] =
    useState<StorefrontHeaderBadge | null>(null);
  const [hideSlugChrome, setHideSlugChrome] = useState<boolean>(true);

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
  const isVerifyRoute = location.pathname === '/verify';
  const isProfileRoute =
    location.pathname === '/profile' ||
    location.pathname === '/notifications' ||
    location.pathname === '/messages' ||
    location.pathname.startsWith('/profile/');
  const isInviteRoute =
    pathSegments[0] === 'invite' || pathSegments[0] === 'vip';
  const isHomeRoute = location.pathname === '/';
  const isCategoryRoute = Boolean(matchedCategory);
  const isSingleSlugRoute = pathSegments.length === 1 && !isVerifyRoute;

  useEffect(() => {
    let isMounted = true;

    if (!isSingleSlugRoute || !firstSegment || isInviteRoute) {
      setActiveStorefrontBadge(null);
      setHideSlugChrome(false);
      return;
    }

    if (categoriesLoaded && matchedCategory) {
      setActiveStorefrontBadge(null);
      setHideSlugChrome(false);
      return;
    }

    setHideSlugChrome(true);

    const checkPartnerStatus = async () => {
      const cleanSlug = firstSegment.trim().toLowerCase();

      const { data: partnerRecord, error } = await supabase
        .from('affiliate_partners')
        .select(
          'is_registered, is_active, assigned_slug, display_name, discount_percent'
        )
        .eq('assigned_slug', cleanSlug)
        .eq('is_registered', true)
        .eq('is_active', true)
        .maybeSingle();

      if (!isMounted) return;

      if (error || !partnerRecord) {
        setHideSlugChrome(true);
        setActiveStorefrontBadge(null);
        return;
      }

      setHideSlugChrome(false);
      setActiveStorefrontBadge({
        name: (
          partnerRecord.display_name ||
          partnerRecord.assigned_slug ||
          cleanSlug
        ).trim(),
        slug: (partnerRecord.assigned_slug || cleanSlug).trim().toLowerCase(),
        discountPercent: Number(partnerRecord.discount_percent ?? 0),
      });
    };

    checkPartnerStatus();

    return () => {
      isMounted = false;
    };
  }, [
    isSingleSlugRoute,
    firstSegment,
    isInviteRoute,
    matchedCategory,
    categoriesLoaded,
  ]);

  const shouldHidePartnerChrome =
    isInviteRoute ||
    (isSingleSlugRoute && !matchedCategory && hideSlugChrome);

  const showHeader =
    !isAdminRoute && !isProfileRoute && !isVerifyRoute && !shouldHidePartnerChrome;

  const showFooter =
    !isAdminRoute &&
    !isProfileRoute &&
    !isVerifyRoute &&
    !shouldHidePartnerChrome &&
    location.pathname !== '/update-password';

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
    syncSearchUrlState(true, value);
  };

  const handleOpenSearch = () => {
    setIsSearchOpen(true);
    syncSearchUrlState(true, searchQuery);
  };

  const handleCloseSearch = () => {
    setIsSearchOpen(false);
    setSearchQuery('');
    setSearchResultCount(0);
    setIsSearchScrolled(false);
    syncSearchUrlState(false, '');
  };

  const renderLoader = () => <div style={silentBlackScreenStyle} />;

  const headerProps = {
    onSearchOpen: handleOpenSearch,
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
    storefrontPartner: activeStorefrontBadge,
    hideCategoryMenu: Boolean(activeStorefrontBadge),
  };

  const isWaitingForInitialData =
    sessionLoading || (!categoriesLoaded && isSingleSlugRoute && !isInviteRoute);

  const activeTopPadding = showHeader ? 70 + categoryMenuOffset : 0;

  const renderSingleSegmentRoute = () => {
    if (matchedCategory) {
      return (
        <main style={{ padding: 0, width: '100%' }}>
          <ProductList categorySlug={matchedCategory.slug} />
        </main>
      );
    }

    return (
      <PartnerPortal
        searchQuery={searchQuery}
        onClearSearch={handleCloseSearch}
      />
    );
  };

  return (
    <>
      {showHeader && <Header {...headerProps} />}

      <div
        style={
          isAdminRoute || isVerifyRoute
            ? {
                minHeight: '100dvh',
                backgroundColor: isAdminRoute ? '#030303' : '#09090b',
                color: '#fff',
                paddingTop: 0,
                opacity: isWaitingForInitialData ? 0 : 1,
                pointerEvents: isWaitingForInitialData ? 'none' : 'auto',
                transition: shouldHidePartnerChrome
                  ? 'none'
                  : 'opacity 0.25s ease',
              }
            : {
                minHeight: '100vh',
                backgroundColor: '#000',
                color: '#fff',
                paddingTop: `${activeTopPadding}px`,
                opacity: isWaitingForInitialData ? 0 : 1,
                pointerEvents: isWaitingForInitialData ? 'none' : 'auto',
                transition: shouldHidePartnerChrome
                  ? 'none'
                  : 'opacity 0.25s ease',
              }
        }
      >
        <Suspense fallback={renderLoader()}>
          <div
            key={location.pathname}
            className={
              isProfileRoute ? undefined : 'enterprise-page-transition'
            }
          >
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

              <Route path="/verify" element={<ProductVerifyPage />} />

              <Route path="/policy/:slug" element={<PolicyPage />} />

              <Route
                path="/profile"
                element={
                  sessionLoading ? (
                    renderLoader()
                  ) : session ? (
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
                path="/notifications"
                element={
                  sessionLoading ? (
                    renderLoader()
                  ) : session ? (
                    <ProfilePage initialTab="notifications" />
                  ) : (
                    <ProtectedRouteRedirect
                      targetPath="/notifications"
                      onRequireAuth={() => setIsAuthOpen(true)}
                    />
                  )
                }
              />

              <Route
                path="/messages"
                element={
                  sessionLoading ? (
                    renderLoader()
                  ) : session ? (
                    <ProfilePage initialTab="communication" />
                  ) : (
                    <ProtectedRouteRedirect
                      targetPath="/messages"
                      onRequireAuth={() => setIsAuthOpen(true)}
                    />
                  )
                }
              />

              <Route path="/invite/:token" element={<InviteTokenRoute />} />

              <Route path="/vip/:token" element={<InviteTokenRoute />} />

              <Route
                path="/admin"
                element={
                  sessionLoading ? (
                    renderLoader()
                  ) : session ? (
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

              <Route path="/:slug" element={renderSingleSegmentRoute()} />

              <Route
                path="*"
                element={
                  sessionLoading ? renderLoader() : <Navigate to="/" replace />
                }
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
        partnerSlug={activeStorefrontBadge?.slug ?? null}
        partnerDiscountPercent={activeStorefrontBadge?.discountPercent ?? 0}
      />
    </>
  );
};

const App: React.FC = () => {
  const { session, isStaff, loading } = useSession();

  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(
    readInitialSearchOpenFromUrl
  );
  const [searchQuery, setSearchQuery] = useState<string>(
    readInitialSearchQueryFromUrl
  );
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
      setIsSearchOpen(readInitialSearchOpenFromUrl());
      setSearchQuery(readInitialSearchQueryFromUrl());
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
          <PostAuthRedirectHandler
            session={session}
            isStaff={isStaff}
            loading={loading}
            onCloseAuth={() => setIsAuthOpen(false)}
          />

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
