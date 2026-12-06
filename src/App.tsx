import { useEffect, useState } from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { AccountPage } from './pages/AccountPage';
import { AboutPage, ContactPage, PolicyPage } from './pages/InfoAndPolicyPages';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import type { Order } from './types';

function AppShell() {
  const { route, toastMessage } = useStore();
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const basePath = route.split('?')[0];

  useEffect(() => {
    const titles: Record<string, string> = {
      '/': 'NeonFit Store — Gym & Home Workout Equipment Pakistan',
      '/shop': 'Shop Gym Equipment — NeonFit Store',
      '/categories': 'Equipment Categories — NeonFit Store',
      '/deals': 'Deals & Offers — NeonFit Store',
      '/cart': 'Shopping Cart — NeonFit Store',
      '/checkout': 'Checkout — NeonFit Store',
      '/track': 'Track Order — NeonFit Store',
      '/account': 'My Account — NeonFit Store',
      '/about': 'About Us — NeonFit Store',
      '/contact': 'Contact & Support — NeonFit Store',
      '/policies/shipping': 'Shipping & Delivery Policy — NeonFit Store',
      '/policies/returns': 'Returns & Warranty Policy — NeonFit Store',
      '/policies/privacy': 'Privacy Policy & Terms — NeonFit Store',
      '/admin': 'Operations Dashboard — NeonFit Store',
    };
    document.title = titles[basePath] || 'NeonFit Store — Pakistan Gym Equipment';
  }, [basePath]);

  const renderPage = () => {
    if (basePath === '/' || basePath === '') {
      return <HomePage />;
    }
    if (basePath === '/shop') {
      return <ShopPage />;
    }
    if (basePath === '/categories') {
      return <ShopPage showCategoriesHeader />;
    }
    if (basePath === '/deals') {
      return <ShopPage initialDealsOnly />;
    }
    if (basePath.startsWith('/product/')) {
      const id = decodeURIComponent(basePath.replace('/product/', ''));
      return <ProductDetailPage productId={id} />;
    }
    if (basePath === '/cart') {
      return <CartPage />;
    }
    if (basePath === '/checkout') {
      return <CheckoutPage onOrderConfirmed={setConfirmedOrder} />;
    }
    if (basePath.startsWith('/order-confirmation/')) {
      const orderNumber = decodeURIComponent(basePath.replace('/order-confirmation/', ''));
      return <OrderConfirmationPage order={confirmedOrder} orderNumber={orderNumber} />;
    }
    if (basePath === '/track') {
      return <TrackOrderPage />;
    }
    if (basePath === '/account') {
      return <AccountPage />;
    }
    if (basePath === '/about') {
      return <AboutPage />;
    }
    if (basePath === '/contact') {
      return <ContactPage />;
    }
    if (basePath === '/policies/shipping') {
      return <PolicyPage kind="shipping" />;
    }
    if (basePath === '/policies/returns') {
      return <PolicyPage kind="returns" />;
    }
    if (basePath === '/policies/privacy') {
      return <PolicyPage kind="privacy" />;
    }
    if (basePath === '/admin') {
      return <AdminDashboardPage />;
    }
    return <HomePage />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F14] text-[#F3F4F6]">
      <Header />
      <main className="flex-1">{renderPage()}</main>
      <Footer />
      <CartDrawer />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-[#151B23] border border-[#B6FF3B]/60 text-[#F3F4F6] px-4 py-2.5 rounded-lg text-xs font-medium shadow-xl"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}
