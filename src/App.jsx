import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import CreatePage from './pages/CreatePage';
import LibraryPage from './pages/LibraryPage';
import LoginPage from './pages/LoginPage';
import SessionExpiryBanner from './components/auth/SessionExpiryBanner';
import useAuth from './hooks/useAuth';

const AdminPage = lazy(() => import('./pages/AdminPage'));

function PageLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div
        className="h-12 w-12 animate-spin rounded-full border-2 border-muted border-t-primary motion-reduce:animate-none"
        aria-label="載入中"
        role="status"
      />
    </div>
  );
}

// 保護路由組件
function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <PageLoading />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return (
    <>
      <SessionExpiryBanner />
      {children}
    </>
  );
}

function ProtectedAdminRoute({ children }) {
  const { isAuthenticated, isLoading, isAdmin, profile, profileError } = useAuth();
  const location = useLocation();

  if (isLoading || (isAuthenticated && !profile && !profileError)) {
    return <PageLoading />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  return (
    <>
      <SessionExpiryBanner />
      {children}
    </>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route path="/" element={
            <ProtectedRoute>
              <CreatePage />
            </ProtectedRoute>
          } />

          <Route path="/library" element={
            <ProtectedRoute>
              <LibraryPage />
            </ProtectedRoute>
          } />

          <Route path="/admin" element={
            <ProtectedAdminRoute>
              <Suspense fallback={<PageLoading />}>
                <AdminPage />
              </Suspense>
            </ProtectedAdminRoute>
          } />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
