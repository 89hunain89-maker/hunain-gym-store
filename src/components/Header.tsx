import React, { useState } from 'react';
import { Menu, Search, ShoppingBag, User as UserIcon, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function Header() {
  const {
    route,
    navigate,
    storefront,
    user,
    cartCount,
    setCartOpen,
    searchOpen,
    setSearchOpen,
  } = useStore();
  const [promoDismissed, setPromoDismissed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');

  const promoText = storefront?.siteContent.promoBannerText;
  const showPromo = Boolean(storefront?.siteContent.promoBannerActive && promoText && !promoDismissed);

  const navLinks = [
    { label: 'Home', path: '/' },
    { label: 'Shop', path: '/shop' },
    { label: 'Categories', path: '/categories' },
    { label: 'Deals', path: '/deals' },
    { label: 'About', path: '/about' },
    { label: 'Contact', path: '/contact' },
  ];

  const currentBase = route.split('?')[0];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0B0F14]/95 backdrop-blur-md border-b border-white/10">
      {showPromo && (
        <div className="bg-[#151B23] border-b border-white/10 px-4 py-1.5 text-xs text-[#D1D5DB] flex items-center justify-center relative">
          <p className="truncate pr-8 text-center">{promoText}</p>
          <button
            type="button"
            onClick={() => setPromoDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-3 p-1 text-[#9CA3AF] hover:text-[#F3F4F6] transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-2 -ml-2 text-[#D1D5DB] hover:text-[#F3F4F6]"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="font-display text-xl font-bold tracking-tight text-[#F3F4F6] whitespace-nowrap shrink-0"
          >
            Neon<span className="text-[#B6FF3B]">Fit</span>
          </a>
        </div>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium" aria-label="Main navigation">
          {navLinks.map((link) => {
            const active =
              link.path === '/'
                ? currentBase === '/'
                : currentBase.startsWith(link.path);
            return (
              <a
                key={link.path}
                href={link.path}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(link.path);
                }}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                  active
                    ? 'text-[#B6FF3B] border-[#B6FF3B]'
                    : 'text-[#D1D5DB] border-transparent hover:text-[#F3F4F6] hover:border-white/30'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Search, Account & Primary Cart Action */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(!searchOpen)}
            aria-label="Search equipment"
            className="p-2.5 rounded-lg text-[#D1D5DB] hover:text-[#F3F4F6] hover:bg-[#151B23] transition-colors whitespace-nowrap shrink-0"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() =>
              navigate(
                user && (user.role === 'admin' || user.role === 'staff')
                  ? '/admin'
                  : '/account'
              )
            }
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-[#D1D5DB] hover:text-[#F3F4F6] hover:bg-[#151B23] transition-colors whitespace-nowrap shrink-0"
          >
            <UserIcon className="w-4 h-4" />
            <span className="max-w-[100px] truncate">
              {user ? (user.role === 'admin' || user.role === 'staff' ? 'Dashboard' : user.name.split(' ')[0]) : 'Account'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-[#B6FF3B] text-[#0B0F14] hover:bg-[#c8ff66] transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Cart</span>
            <span className="font-mono-num text-xs font-bold">({cartCount})</span>
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-white/10 bg-[#151B23] px-4 sm:px-6 py-3">
          <form onSubmit={handleSearchSubmit} className="max-w-3xl mx-auto flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                autoFocus
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search dumbbells, Olympic bars, benches, treadmills, or brand..."
                className="w-full bg-[#0B0F14] border border-white/15 rounded-lg pl-10 pr-4 py-2.5 text-sm text-[#F3F4F6] placeholder-[#6B7280] focus:border-[#22D3EE] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-sm font-semibold whitespace-nowrap shrink-0 hover:bg-[#c8ff66] transition-colors"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              className="p-2.5 rounded-lg text-[#9CA3AF] hover:text-[#F3F4F6]"
              aria-label="Close search"
            >
              <X className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-white/10 bg-[#151B23] px-4 py-4 space-y-1">
          {navLinks.map((link) => (
            <a
              key={link.path}
              href={link.path}
              onClick={(e) => {
                e.preventDefault();
                setMobileMenuOpen(false);
                navigate(link.path);
              }}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-[#F3F4F6] hover:bg-[#1B222C]"
            >
              {link.label}
            </a>
          ))}
          <div className="pt-2 mt-2 border-t border-white/10 flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/track');
              }}
              className="flex-1 px-3 py-2.5 rounded-lg text-sm font-medium bg-[#1B222C] text-[#F3F4F6] text-center"
            >
              Track Order
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/account');
              }}
              className="flex-1 px-3 py-2.5 rounded-lg text-sm font-medium bg-[#1B222C] text-[#F3F4F6] text-center"
            >
              {user ? 'My Account' : 'Sign In'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
