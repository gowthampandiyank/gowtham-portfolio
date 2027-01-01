import React, { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ScrollProgress } from './components/ScrollProgress';
import { SmoothScrollProvider } from './components/SmoothScrollProvider';
import { HomePage } from './pages/HomePage';
import { usePortfolioStore } from './store/usePortfolioStore';
import { CookieConsentBanner } from './components/CookieConsentBanner';

const AboutPage = lazy(() => import('./pages/AboutPage').then((module) => ({ default: module.AboutPage })));
const WorkPage = lazy(() => import('./pages/WorkPage').then((module) => ({ default: module.WorkPage })));
const ExperiencePage = lazy(() => import('./pages/ExperiencePage').then((module) => ({ default: module.ExperiencePage })));
const ContactPage = lazy(() => import('./pages/ContactPage').then((module) => ({ default: module.ContactPage })));
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage').then((module) => ({ default: module.PrivacyPolicyPage })));
const TermsPage = lazy(() => import('./pages/TermsPage').then((module) => ({ default: module.TermsPage })));
import { CookiePolicyPage, RefundPolicyPage } from './pages/PolicyPages';
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((module) => ({ default: module.NotFoundPage })));
const AdminPortal = lazy(() => import('./components/AdminPortal').then((module) => ({ default: module.AdminPortal })));
const PortfolioChatWidget = lazy(() => import('./components/PortfolioChatWidget').then((module) => ({ default: module.PortfolioChatWidget })));

export default function App() {
  const { theme, fetchData, checkSupabaseAuth } = usePortfolioStore();
  const location = useLocation();
  const isAdminRoute = location.pathname === '/admin' || location.pathname.startsWith('/admin/');

  useEffect(() => {
    if (!location.hash) window.scrollTo(0, 0);
  }, [location.pathname, location.hash]);

  // Follow the operating-system theme until a visitor saves an explicit preference.
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const syncSystemTheme = (event: MediaQueryListEvent) => {
      if (localStorage.getItem('gp_portfolio_theme_v1') === null) {
        usePortfolioStore.setState({ theme: event.matches ? 'dark' : 'light' });
      }
    };
    media.addEventListener?.('change', syncSystemTheme);
    return () => media.removeEventListener?.('change', syncSystemTheme);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.body.classList.toggle('dark', theme === 'dark');
    document.documentElement.setAttribute('data-theme', theme);
    document.body.setAttribute('data-theme', theme);
  }, [theme]);

  // Keep public data loading separate from the admin-only session restore.
  useEffect(() => {
    if (!isAdminRoute) void fetchData();
    void checkSupabaseAuth();
  }, [isAdminRoute, fetchData, checkSupabaseAuth]);

  return (
    <SmoothScrollProvider>
      {isAdminRoute ? (
        <main className="min-h-screen" aria-label="Private administrator application">
          <Suspense fallback={null}>
            <Routes>
              <Route path="/admin" element={<AdminPortal />} />
              <Route path="/admin/*" element={<AdminPortal />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </main>
      ) : (
        <div className="min-h-screen flex flex-col justify-between selection:bg-[#111111] selection:text-white dark:selection:bg-white dark:selection:text-[#111111] relative pb-16 md:pb-0">
          <a href="#main-content" className="skip-link">Skip to main content</a>
          <ScrollProgress />
          <Navbar />
          <div id="main-content" tabIndex={-1} className="flex-1 relative z-10">
            <Suspense fallback={null}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/work" element={<WorkPage />} />
                <Route path="/projects" element={<WorkPage />} />
                <Route path="/experience" element={<ExperiencePage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="/cookie-policy" element={<CookiePolicyPage />} />
                <Route path="/refund-policy" element={<RefundPolicyPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </div>
          <Footer />
          <CookieConsentBanner />
          <Suspense fallback={null}>
            <PortfolioChatWidget />
          </Suspense>
        </div>
      )}
    </SmoothScrollProvider>
  );
}
