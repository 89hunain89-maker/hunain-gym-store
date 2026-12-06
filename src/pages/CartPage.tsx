import React, { useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPkr } from '../lib/format';
import { EquipmentVisual } from '../components/EquipmentVisual';

export function CartPage() {
  const {
    quote,
    quoteLoading,
    updateCartQty,
    removeFromCart,
    selectedCity,
    setSelectedCity,
    couponCode,
    setCouponCode,
    storefront,
    navigate,
  } = useStore();

  const [codeInput, setCodeInput] = useState(couponCode);
  const cities = storefront?.cities || ['Lahore', 'Karachi', 'Islamabad', 'Rawalpindi'];
  const items = quote?.items || [];

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponCode(codeInput.trim().toUpperCase());
  };

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center">
        <div className="w-16 h-16 rounded-2xl bg-[#151B23] border border-white/10 flex items-center justify-center mx-auto mb-5">
          <ShoppingBag className="w-7 h-7 text-[#9CA3AF]" />
        </div>
        <h1 className="font-display text-3xl font-bold text-[#F3F4F6]">Your shopping cart is empty</h1>
        <p className="text-sm text-[#9CA3AF] mt-2">
          Add dumbbells, barbells, benches, or home-gym essentials to calculate PKR totals and delivery estimates.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-sm font-semibold hover:bg-[#c8ff66] transition-colors"
        >
          <span>Browse Equipment</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <h1 className="font-display text-3xl font-bold text-[#F3F4F6] mb-6">Shopping Cart</h1>

      {quote?.warnings && quote.warnings.length > 0 && (
        <div className="mb-6 bg-[#151B23] border border-amber-400/40 rounded-xl p-4 text-sm text-amber-200 space-y-1">
          {quote.warnings.map((w, idx) => (
            <p key={idx}>{w}</p>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-4">
          {items.map((item) => (
            <div
              key={item.productId}
              className="bg-[#151B23] border border-white/10 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4"
            >
              <a
                href={`/product/${item.productId}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(`/product/${item.productId}`);
                }}
                className="w-28 aspect-[4/3] rounded-lg overflow-hidden bg-[#0B0F14] shrink-0 block"
              >
                <EquipmentVisual src={item.image} alt={item.name} />
              </a>

              <div className="flex-1 min-w-0">
                <p className="font-mono-num text-xs text-[#9CA3AF]">SKU {item.sku}</p>
                <a
                  href={`/product/${item.productId}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`/product/${item.productId}`);
                  }}
                  className="text-base font-semibold text-[#F3F4F6] hover:text-[#B6FF3B] block mt-0.5"
                >
                  {item.name}
                </a>
                <p className="font-mono-num text-xs text-[#9CA3AF] mt-1">
                  {formatPkr(item.unitPricePkr)} each · {item.weightKg} kg
                </p>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-5">
                <div className="inline-flex items-center border border-white/15 rounded-lg bg-[#0B0F14]">
                  <button
                    type="button"
                    onClick={() => updateCartQty(item.productId, item.quantity - 1)}
                    aria-label="Decrease quantity"
                    className="px-3 py-2 text-[#D1D5DB] hover:text-[#F3F4F6]"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono-num text-sm px-3 text-[#F3F4F6]">{item.quantity}</span>
                  <button
                    type="button"
                    disabled={item.quantity >= item.availableStock}
                    onClick={() => updateCartQty(item.productId, item.quantity + 1)}
                    aria-label="Increase quantity"
                    className="px-3 py-2 text-[#D1D5DB] hover:text-[#F3F4F6] disabled:opacity-40"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="text-right min-w-[110px]">
                  <div className="font-mono-num text-sm font-semibold text-[#F3F4F6]">
                    {formatPkr(item.lineTotalPkr)}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => removeFromCart(item.productId)}
                  aria-label={`Remove ${item.name}`}
                  className="p-2 text-[#6B7280] hover:text-rose-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Summary Panel */}
        <aside className="lg:col-span-4 bg-[#151B23] border border-white/10 rounded-xl p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-semibold text-[#F3F4F6]">Order Summary</h2>

          <div>
            <label htmlFor="cart-city" className="block text-xs text-[#9CA3AF] mb-1.5">
              Estimate Delivery by City
            </label>
            <select
              id="cart-city"
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2.5 text-sm text-[#F3F4F6]"
            >
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              <option value="Other City">Other City in Pakistan</option>
            </select>
          </div>

          <form onSubmit={handleApplyCoupon} className="space-y-2">
            <label htmlFor="cart-coupon" className="block text-xs text-[#9CA3AF]">
              Discount Code
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="cart-coupon"
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="e.g. NEON10"
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg pl-8 pr-3 py-2 text-sm font-mono-num uppercase text-[#F3F4F6]"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#1B222C] border border-white/15 text-xs font-semibold text-[#F3F4F6] hover:border-[#B6FF3B]"
              >
                Apply
              </button>
            </div>
            {quote?.couponError && <p className="text-xs text-rose-400">{quote.couponError}</p>}
            {quote?.appliedCouponCode && (
              <p className="text-xs text-[#22D3EE]">
                Code {quote.appliedCouponCode} applied (-{formatPkr(quote.discountPkr)})
              </p>
            )}
          </form>

          {quote && (
            <div className="pt-4 border-t border-white/10 space-y-2.5 text-sm">
              <div className="flex justify-between text-[#9CA3AF]">
                <span>Item Subtotal</span>
                <span className="font-mono-num text-[#F3F4F6]">{formatPkr(quote.subtotalPkr)}</span>
              </div>
              {quote.discountPkr > 0 && (
                <div className="flex justify-between text-[#22D3EE]">
                  <span>Discount</span>
                  <span className="font-mono-num">-{formatPkr(quote.discountPkr)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#9CA3AF]">
                <span>Delivery ({quote.estimatedDeliveryRange})</span>
                <span className="font-mono-num text-[#F3F4F6]">
                  {quote.deliveryFeePkr === 0 ? 'Free' : formatPkr(quote.deliveryFeePkr)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-[#6B7280]">
                <span>Parcel Weight</span>
                <span className="font-mono-num">{quote.totalWeightKg} kg</span>
              </div>
              <div className="pt-3 border-t border-white/10 flex justify-between items-baseline">
                <span className="font-semibold text-[#F3F4F6]">Order Total</span>
                <span className="font-mono-num text-lg font-bold text-[#B6FF3B]">
                  {quoteLoading ? 'Updating...' : formatPkr(quote.totalPkr)}
                </span>
              </div>
            </div>
          )}

          {quote && !quote.codAvailable && quote.codRestrictionReason && (
            <p className="text-xs text-[#22D3EE] bg-[#0B0F14] border border-white/10 rounded-lg p-3">
              {quote.codRestrictionReason}
            </p>
          )}

          <button
            type="button"
            onClick={() => navigate('/checkout')}
            className="w-full py-3 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-sm font-semibold hover:bg-[#c8ff66] transition-colors flex items-center justify-center gap-2"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </aside>
      </div>
    </div>
  );
}
