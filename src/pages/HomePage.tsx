import { useState } from 'react';
import { ArrowRight, ShieldCheck, Truck, CreditCard } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { EquipmentVisual } from '../components/EquipmentVisual';
import { ProductCard } from '../components/ProductCard';
import type { ProductCategory } from '../types';

const CATEGORY_META: Record<ProductCategory, { range: string; summary: string }> = {
  Dumbbells: { range: 'PKR 1,500–35,000', summary: 'Hex rubber & quick-dial adjustable sets' },
  'Barbells & Plates': { range: 'PKR 3,000–45,000', summary: 'Olympic bars, bumpers & collars' },
  'Benches & Racks': { range: 'PKR 8,000–120,000', summary: 'FID benches, squat stands & power cages' },
  Resistance: { range: 'PKR 500–6,000', summary: 'Loop bands, resistance tubes & anchors' },
  Cardio: { range: 'PKR 800–250,000+', summary: 'AC treadmills, bikes & speed ropes' },
  Accessories: { range: 'PKR 500–12,000', summary: 'Leather belts, wrist wraps & straps' },
  'Recovery & Mobility': { range: 'PKR 700–10,000', summary: 'Foam rollers, mats & mobility gear' },
  'Home Gym': { range: 'PKR 1,500–80,000', summary: 'Kettlebells, pull-up bars & kits' },
};

export function HomePage() {
  const { storefront, loadingStorefront, navigate } = useStore();
  const [showcaseTab, setShowcaseTab] = useState<'best' | 'new' | 'deals'>('best');

  const content = storefront?.siteContent;
  const bestSellers = storefront?.bestSellers || [];
  const newArrivals = storefront?.newArrivals || [];
  const deals = storefront?.deals || [];
  const categories = storefront?.categories || [];

  const activeList =
    showcaseTab === 'best'
      ? bestSellers
      : showcaseTab === 'new'
      ? newArrivals
      : deals;

  return (
    <div className="space-y-16 sm:space-y-20 pb-8">
      {/* Hero Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch bg-[#151B23] border border-white/10 rounded-2xl overflow-hidden">
          <div className="lg:col-span-6 p-6 sm:p-10 lg:p-12 flex flex-col justify-center">
            <p className="text-xs font-medium text-[#22D3EE] tracking-wide">
              {content?.heroEyebrow || 'Pakistan Nationwide Delivery · Pricing in PKR'}
            </p>
            <h1
              className="mt-3 font-display font-bold text-[#F3F4F6] tracking-tight leading-[1.08]"
              style={{ fontSize: 'clamp(2.1rem, 3.6vw, 3.4rem)', textWrap: 'balance' }}
            >
              {content?.heroHeadline || 'Commercial-grade iron built for Pakistani home gyms.'}
            </h1>
            <p className="mt-4 text-[15px] sm:text-base text-[#9CA3AF] leading-relaxed max-w-xl">
              {content?.heroSubheadline ||
                'Shop calibrated dumbbells, Olympic barbells, power racks, and cardio hardware with transparent PKR pricing, Cash on Delivery, and verified courier tracking.'}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-sm font-semibold hover:bg-[#c8ff66] transition-colors whitespace-nowrap"
              >
                <span>Shop Now</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/track')}
                className="px-5 py-3 rounded-lg border border-white/15 text-sm font-medium text-[#F3F4F6] hover:bg-[#1B222C] transition-colors whitespace-nowrap"
              >
                Track Order
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 min-h-[260px] sm:min-h-[340px] lg:min-h-[440px] bg-[#0B0F14] relative">
            <EquipmentVisual
              src={content?.heroImage || '/src/assets/images/hero_neonfit_gym_1796560308017.jpg'}
              alt="NeonFit matte black steel power rack and Olympic barbell setup"
              className="w-full h-full object-cover"
            />
            <div className="hidden lg:block absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#151B23] to-transparent pointer-events-none" />
          </div>
        </div>

        {/* Adjacent Trust Strip */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-[#151B23] border border-white/10 rounded-xl p-4 flex items-start gap-3.5">
            <Truck className="w-5 h-5 text-[#B6FF3B] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-[#F3F4F6]">Nationwide Pakistan Delivery</h2>
              <p className="text-xs text-[#9CA3AF] mt-1 leading-relaxed">
                2–4 business days in Lahore, Islamabad, Rawalpindi &amp; Karachi; 3–8 days nationwide via tracked courier.
              </p>
            </div>
          </div>
          <div className="bg-[#151B23] border border-white/10 rounded-xl p-4 flex items-start gap-3.5">
            <CreditCard className="w-5 h-5 text-[#22D3EE] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-[#F3F4F6]">COD &amp; Secure Card Gateway</h2>
              <p className="text-xs text-[#9CA3AF] mt-1 leading-relaxed">
                Pay Cash on Delivery where eligible or complete checkout via hosted tokenized card gateway.
              </p>
            </div>
          </div>
          <div className="bg-[#151B23] border border-white/10 rounded-xl p-4 flex items-start gap-3.5">
            <ShieldCheck className="w-5 h-5 text-[#B6FF3B] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-[#F3F4F6]">Verified Warranty &amp; Support</h2>
              <p className="text-xs text-[#9CA3AF] mt-1 leading-relaxed">
                7-day return window plus up to 5-year structural frame warranty backed by our Lahore support desk.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F3F4F6]">
              Equipment Categories
            </h2>
            <p className="text-sm text-[#9CA3AF] mt-1">
              Explore 8 hardware lines engineered for home setups and commercial training floors.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/categories')}
            className="text-sm font-medium text-[#22D3EE] hover:text-[#B6FF3B] transition-colors inline-flex items-center gap-1"
          >
            <span>View all categories</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories.map((cat) => {
            const meta = CATEGORY_META[cat];
            return (
              <button
                key={cat}
                type="button"
                onClick={() => navigate(`/shop?category=${encodeURIComponent(cat)}`)}
                className="text-left bg-[#151B23] border border-white/10 rounded-xl p-5 hover:border-[#B6FF3B]/50 hover:-translate-y-0.5 transition-all group"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-[#F3F4F6] group-hover:text-[#B6FF3B] transition-colors">
                    {cat}
                  </h3>
                  <ArrowRight className="w-4 h-4 text-[#6B7280] group-hover:text-[#B6FF3B] transition-colors" />
                </div>
                <p className="text-xs text-[#9CA3AF] mt-1.5 line-clamp-1">{meta.summary}</p>
                <p className="font-mono-num text-xs text-[#22D3EE] mt-3">{meta.range}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Curated Showcase Tabs (Best Sellers / New Arrivals / Deals) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="inline-flex items-center gap-1 p-1 bg-[#151B23] border border-white/10 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setShowcaseTab('best')}
              className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                showcaseTab === 'best'
                  ? 'bg-[#B6FF3B] text-[#0B0F14]'
                  : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
              }`}
            >
              Best Sellers
            </button>
            <button
              type="button"
              onClick={() => setShowcaseTab('new')}
              className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                showcaseTab === 'new'
                  ? 'bg-[#B6FF3B] text-[#0B0F14]'
                  : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
              }`}
            >
              New Arrivals
            </button>
            <button
              type="button"
              onClick={() => setShowcaseTab('deals')}
              className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                showcaseTab === 'deals'
                  ? 'bg-[#B6FF3B] text-[#0B0F14]'
                  : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
              }`}
            >
              Promotional Offers
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="text-sm font-medium text-[#22D3EE] hover:text-[#B6FF3B] transition-colors inline-flex items-center gap-1 self-start sm:self-auto"
          >
            <span>Browse full catalog</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loadingStorefront ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-80 rounded-xl bg-[#151B23] border border-white/10 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {activeList.slice(0, 8).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Active Offers Callout */}
      {storefront && storefront.activeCoupons.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="bg-[#151B23] border border-white/10 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F3F4F6]">
                Active Storefront Discount Codes
              </h2>
              <p className="text-sm text-[#9CA3AF] mt-1">
                Apply any eligible code directly in your cart or at checkout for instant server-verified PKR savings.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              {storefront.activeCoupons.map((c) => (
                <div
                  key={c.code}
                  className="bg-[#0B0F14] border border-white/10 rounded-xl px-4 py-3"
                >
                  <div className="font-mono-num text-sm font-semibold text-[#B6FF3B]">{c.code}</div>
                  <div className="text-xs text-[#9CA3AF] mt-0.5">
                    {c.type === 'percent' ? `${c.value}% off` : `PKR ${c.value.toLocaleString()} off`} · Min PKR{' '}
                    {c.minOrderPkr.toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
