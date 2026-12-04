import React, { useEffect, useState, lazy, Suspense } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from 'react-router-dom';

import { CartProvider } from './context/CartContext';
import {
  LoadingProvider,
  useGlobalLoading,
} from './context/LoadingContext';
import { useSession } from './hooks/useSession';

import ProfilePage from './pages/profile/ProfilePage';
import AdminDashboard from './pages/dashboard/AdminDashboard';

import Header from './components/ui/Header';
import SearchOverlay from './components/shop/search/SearchOverlay';
import ProductList from './components/shop/products/ProductList';
import CartOverlay from './components/shop/cart/CartOverlay';
import AuthOverlay from './components/auth/AuthOverlay';
import AuthForm from './components/auth/AuthForm';
import ReminderLoading from './components/ui/ReminderLoading';

const AmbassadorJoin = lazy(
  () => import('./components/ambassador/join/AmbassadorJoin')
);

const AmbassadorPortal = lazy(
  () => import('./components/ambassador/portal/AmbassadorPortal')
);

interface AppContentProps {
  session: any;
  sessionLoading: boolean;
  isSearchOpen: boolean;
  setIsSearchOpen: React.Dispatch<React.SetStateAction<boolean>>;
  searchQuery: string;
  setSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  isAuthOpen: boolean;
  setIsAuthOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isCheckingOut: boolean;
  setIsCheckingOut: React.Dispatch<React.SetStateAction<boolean>>;
}

const AppContent: React.FC<AppContentProps> = ({
  session,
  sessionLoading,
  isSearchOpen,
  setIsSearchOpen,
  searchQuery,
  setSearchQuery,
  isAuthOpen,
  setIsAuthOpen,
  isCheckingOut,
  setIsCheckingOut,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isPageLoading } = useGlobalLoading();

  const isAdminRoute = location.pathname.startsWith('/admin');
  const isProfileRoute =
    location.pathname === '/profile' ||
    location.pathname.startsWith('/profile/');
  const isHomeRoute = location.pathname === '/';
  const isCategoryRoute = location.pathname.startsWith('/category/');
  const showHeader = !isAdminRoute && !isProfileRoute;

  const hasHeaderBelowWhichLoaderShouldStart =
    isHomeRoute || isCategoryRoute || isProfileRoute;

  useEffect(() => {
    if ((isHomeRoute || isCategoryRoute) && isPageLoading) {
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: 'auto',
      });
    }
  }, [isHomeRoute, isCategoryRoute, isPageLoading]);

  const handleCloseSearch = () => {
    setIsSearchOpen(false);
    setSearchQuery('');
  };

  const renderLoader = () => {
    if (isAdminRoute) {
      return <ReminderLoading label="" />;
    }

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
    onSearchQueryChange: setSearchQuery,
    onAuthOpen: () => {
      if (session) {
        navigate('/profile');
      } else {
        setIsAuthOpen(true);
      }
    },
    isSearchOpen,
    isAuthOpen,
    isProfileActive: isProfileRoute,
    isCheckingOut,
    onCheckoutBack: () => setIsCheckingOut(false),
  };

  if (sessionLoading) {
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

  return (
    <>
      {isPageLoading && (
        <div
          style={
            hasHeaderBelowWhichLoaderShouldStart
              ? {
                  position: 'fixed',
                  top: '70px',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  zIndex: 999,
                  backgroundColor: '#000',
                  opacity: 0.9,
                  overflowY: 'auto',
                  pointerEvents: isAdminRoute ? 'auto' : 'none',
                  transition: 'opacity 0.35s ease',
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
        style={{
          minHeight: '100vh',
          backgroundColor: '#000',
          color: '#fff',
          paddingTop: showHeader ? '70px' : 0,
          opacity: hideCatalogContent ? 0 : 1,
          transform: hideCatalogContent ? 'translateY(6px)' : 'translateY(0)',
          pointerEvents: hideCatalogContent ? 'none' : 'auto',
          transition:
            'opacity 0.4s cubic-bezier(0.22, 1, 0.36, 1), transform 0.4s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <Suspense fallback={renderLoader()}>
          <Routes>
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
              path="/profile"
              element={
                session ? (
                  <ProfilePage />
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
              path="/:slug"
              element={<AmbassadorPortal />}
            />

            <Route
              path="/admin"
              element={
                session ? (
                  <AdminDashboard />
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
              path="*"
              element={<Navigate to="/" replace />}
            />
          </Routes>
        </Suspense>
      </div>
    </>
  );
};

const App: React.FC = () => {
  const { session, loading } = useSession();

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  const handleCloseSearch = () => {
    setIsSearchOpen(false);
    setSearchQuery('');
  };

  return (
    <LoadingProvider>
      <CartProvider>
        <Router>
          <AppContent
            session={session}
            sessionLoading={loading}
            isSearchOpen={isSearchOpen}
            setIsSearchOpen={setIsSearchOpen}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            isAuthOpen={isAuthOpen}
            setIsAuthOpen={setIsAuthOpen}
            isCheckingOut={isCheckingOut}
            setIsCheckingOut={setIsCheckingOut}
          />

          <CartOverlay
            session={session}
            isCheckingOut={isCheckingOut}
            setIsCheckingOut={setIsCheckingOut}
          />

          <SearchOverlay
            isOpen={isSearchOpen}
            onClose={handleCloseSearch}
            searchQuery={searchQuery}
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
