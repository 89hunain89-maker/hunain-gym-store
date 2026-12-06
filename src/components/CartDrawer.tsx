import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPkr } from '../lib/format';
import { EquipmentVisual } from './EquipmentVisual';

export function CartDrawer() {
  const {
    cartOpen,
    setCartOpen,
    quote,
    quoteLoading,
    updateCartQty,
    removeFromCart,
    selectedCity,
    setSelectedCity,
    storefront,
    navigate,
  } = useStore();

  if (!cartOpen) return null;

  const cities = storefront?.cities || ['Lahore', 'Karachi', 'Islamabad', 'Rawalpindi'];
  const items = quote?.items || [];

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Cart">
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-xs"
        onClick={() => setCartOpen(false)}
      />

      <aside className="relative z-10 w-full max-w-md bg-[#0B0F14] border-l border-white/10 h-full flex flex-col shadow-2xl">
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#B6FF3B]" />
            <h2 className="font-display text-lg font-semibold text-[#F3F4F6]">Your Cart</h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close cart drawer"
            className="p-2 rounded-lg text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-[#151B23]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-14 h-14 rounded-xl bg-[#151B23] border border-white/10 flex items-center justify-center mb-4">
                <ShoppingBag className="w-6 h-6 text-[#9CA3AF]" />
              </div>
              <p className="text-base font-semibold text-[#F3F4F6]">Your cart is empty</p>
              <p className="text-sm text-[#9CA3AF] mt-1 max-w-xs">
                Browse dumbbells, Olympic barbells, benches, and home-gym gear priced in PKR.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/shop');
                }}
                className="mt-5 px-5 py-2.5 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-sm font-semibold hover:bg-[#c8ff66] transition-colors"
              >
                Explore Equipment
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.productId}
                className="bg-[#151B23] border border-white/10 rounded-xl p-3 flex gap-3.5"
              >
                <div className="w-20 h-16 rounded-lg overflow-hidden bg-[#0B0F14] shrink-0">
                  <EquipmentVisual src={item.image} alt={item.name} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <a
                      href={`/product/${item.productId}`}
                      onClick={(e) => {
                        e.preventDefault();
                        setCartOpen(false);
                        navigate(`/product/${item.productId}`);
                      }}
                      className="text-sm font-semibold text-[#F3F4F6] hover:text-[#B6FF3B] line-clamp-2"
                    >
                      {item.name}
                    </a>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId)}
                      aria-label={`Remove ${item.name}`}
                      className="text-[#6B7280] hover:text-rose-400 p-1 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-2">
                    <div className="inline-flex items-center border border-white/15 rounded-lg bg-[#0B0F14]">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="px-2.5 py-1.5 text-[#D1D5DB] hover:text-[#F3F4F6]"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-mono-num text-xs px-2 text-[#F3F4F6]">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.availableStock}
                        onClick={() => updateCartQty(item.productId, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="px-2.5 py-1.5 text-[#D1D5DB] hover:text-[#F3F4F6] disabled:opacity-40"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="font-mono-num text-sm font-semibold text-[#F3F4F6]">
                      {formatPkr(item.lineTotalPkr)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && quote && (
          <div className="border-t border-white/10 bg-[#151B23] p-5 space-y-4">
            <div>
              <label htmlFor="drawer-city" className="block text-xs text-[#9CA3AF] mb-1.5">
                Delivery City Estimate
              </label>
              <select
                id="drawer-city"
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm text-[#F3F4F6]"
              >
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="Other City">Other City in Pakistan</option>
              </select>
            </div>

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#9CA3AF]">
                <span>Subtotal</span>
                <span className="font-mono-num text-[#F3F4F6]">{formatPkr(quote.subtotalPkr)}</span>
              </div>
              {quote.discountPkr > 0 && (
                <div className="flex justify-between text-[#22D3EE]">
                  <span>Discount ({quote.appliedCouponCode})</span>
                  <span className="font-mono-num">-{formatPkr(quote.discountPkr)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#9CA3AF]">
                <span>Estimated Delivery ({quote.estimatedDeliveryRange})</span>
                <span className="font-mono-num text-[#F3F4F6]">
                  {quote.deliveryFeePkr === 0 ? 'Free' : formatPkr(quote.deliveryFeePkr)}
                </span>
              </div>
              <div className="pt-2 border-t border-white/10 flex justify-between font-semibold text-base text-[#F3F4F6]">
                <span>Estimated Total</span>
                <span className="font-mono-num text-[#B6FF3B]">
                  {quoteLoading ? 'Calculating...' : formatPkr(quote.totalPkr)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/cart');
                }}
                className="px-4 py-2.5 rounded-lg border border-white/15 text-sm font-medium text-[#F3F4F6] hover:bg-[#1B222C] transition-colors"
              >
                View Cart
              </button>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/checkout');
                }}
                className="px-4 py-2.5 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-sm font-semibold hover:bg-[#c8ff66] transition-colors"
              >
                Checkout
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
