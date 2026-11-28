import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './components/ToastProvider';
import { SiteSettingsProvider } from './context/SiteSettingsContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { FloatingContact } from './components/FloatingContact';
import { HomePage } from './pages/HomePage';

const CollectionPage = lazy(() =>
  import('./pages/CollectionPage').then((m) => ({ default: m.CollectionPage }))
);
const ProductDetailPage = lazy(() =>
  import('./pages/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage }))
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);

function PageLoader() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#16181C] border-t-transparent" />
    </div>
  );
}

function StorefrontLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <div className="flex-1">{children}</div>
      <Footer />
      <FloatingContact />
    </div>
  );
}

export function App() {
  return (
    <ToastProvider>
      <SiteSettingsProvider>
        <BrowserRouter>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route
                path="/"
                element={
                  <StorefrontLayout>
                    <HomePage />
                  </StorefrontLayout>
                }
              />
              <Route
                path="/collections/:slug"
                element={
                  <StorefrontLayout>
                    <CollectionPage />
                  </StorefrontLayout>
                }
              />
              <Route
                path="/search"
                element={
                  <StorefrontLayout>
                    <CollectionPage />
                  </StorefrontLayout>
                }
              />
              <Route
                path="/products/:slug"
                element={
                  <StorefrontLayout>
                    <ProductDetailPage />
                  </StorefrontLayout>
                }
              />
              <Route path="/admin" element={<AdminPage />} />
              <Route
                path="*"
                element={
                  <StorefrontLayout>
                    <HomePage />
                  </StorefrontLayout>
                }
              />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </SiteSettingsProvider>
    </ToastProvider>
  );
}

export default App;
