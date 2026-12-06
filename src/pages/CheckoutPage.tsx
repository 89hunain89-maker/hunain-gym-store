import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, CreditCard, Lock, ShieldCheck, Truck } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatPkr } from '../lib/format';
import { useStore } from '../context/StoreContext';
import type { Order, PaymentMethod } from '../types';

export function CheckoutPage({
  onOrderConfirmed,
}: {
  onOrderConfirmed: (order: Order) => void;
}) {
  const {
    cart,
    quote,
    refreshQuote,
    selectedCity,
    setSelectedCity,
    couponCode,
    setCouponCode,
    storefront,
    user,
    clearCart,
    navigate,
  } = useStore();

  const cities = storefront?.cities || ['Lahore', 'Karachi', 'Islamabad', 'Rawalpindi'];

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [cityChoice, setCityChoice] = useState(selectedCity || 'Lahore');
  const [customCity, setCustomCity] = useState('');
  const [area, setArea] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [acceptedPolicies, setAcceptedPolicies] = useState(false);

  const [couponInput, setCouponInput] = useState(couponCode);
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Hosted Payment Gateway Modal State (Never collects raw card PAN/CVV/PIN)
  const [pendingGatewayOrder, setPendingGatewayOrder] = useState<{
    order: Order;
    sessionId: string;
  } | null>(null);
  const [gatewayProcessing, setGatewayProcessing] = useState(false);
  const [gatewayError, setGatewayError] = useState<string | null>(null);
  const [selectedCardBrand, setSelectedCardBrand] = useState<'Visa' | 'Mastercard' | 'PayPak'>('Visa');

  const resolvedCity = cityChoice === 'Other City' ? customCity.trim() || 'Other City' : cityChoice;

  useEffect(() => {
    setSelectedCity(resolvedCity);
  }, [resolvedCity, setSelectedCity]);

  useEffect(() => {
    if (quote && !quote.codAvailable && paymentMethod === 'COD') {
      setPaymentMethod('CARD_GATEWAY');
    }
  }, [quote, paymentMethod]);

  const applySavedAddress = (addrId: string) => {
    const addr = user?.addresses.find((a) => a.id === addrId);
    if (!addr) return;
    setCustomerName(addr.fullName);
    setCustomerPhone(addr.phone);
    if (cities.includes(addr.city)) {
      setCityChoice(addr.city);
      setCustomCity('');
    } else {
      setCityChoice('Other City');
      setCustomCity(addr.city);
    }
    setArea(addr.area);
    setStreetAddress(addr.streetAddress);
    setLandmark(addr.landmark || '');
    setPostalCode(addr.postalCode);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!acceptedPolicies) {
      setError('Please confirm that you have reviewed the return, warranty, and privacy policies.');
      return;
    }

    setSubmitting(true);
    try {
      // Re-verify fresh server quote right before submission
      const fresh = await refreshQuote(cart, resolvedCity, couponCode);
      if (!fresh || fresh.items.length === 0) {
        setError('Your cart is empty or contains unavailable items.');
        return;
      }
      if (fresh.warnings.some((w) => w.includes('adjusted') || w.includes('out of stock'))) {
        setError('Stock changed while reviewing checkout. Please review the updated quantities.');
        return;
      }

      const res = await apiRequest<{ order: Order; gatewaySessionId: string | null }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          idempotencyKey,
          items: cart,
          customerName,
          customerPhone,
          customerEmail: customerEmail || undefined,
          city: resolvedCity,
          area,
          streetAddress,
          landmark: landmark || undefined,
          postalCode,
          paymentMethod,
          couponCode: couponCode || undefined,
        }),
      });

      if (paymentMethod === 'COD') {
        clearCart();
        onOrderConfirmed(res.order);
        navigate(`/order-confirmation/${res.order.orderNumber}`);
      } else if (res.gatewaySessionId) {
        setGatewayError(null);
        setPendingGatewayOrder({ order: res.order, sessionId: res.gatewaySessionId });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGatewayOutcome = async (outcome: 'paid' | 'failed') => {
    if (!pendingGatewayOrder) return;
    setGatewayProcessing(true);
    setGatewayError(null);
    try {
      const res = await apiRequest<{ order: Order }>('/api/payments/gateway-confirm', {
        method: 'POST',
        body: JSON.stringify({
          orderId: pendingGatewayOrder.order.id,
          sessionId: pendingGatewayOrder.sessionId,
          outcome,
          cardBrand: selectedCardBrand,
          last4: selectedCardBrand === 'PayPak' ? '8814' : selectedCardBrand === 'Mastercard' ? '5412' : '4242',
        }),
      });
      clearCart();
      setPendingGatewayOrder(null);
      onOrderConfirmed(res.order);
      navigate(`/order-confirmation/${res.order.orderNumber}`);
    } catch (err) {
      setGatewayError(
        err instanceof Error
          ? err.message
          : 'Card authorization failed. Retry safely without creating a duplicate order.'
      );
    } finally {
      setGatewayProcessing(false);
    }
  };

  if (cart.length === 0 && !pendingGatewayOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#F3F4F6]">No items in cart</h1>
        <p className="text-sm text-[#9CA3AF] mt-2">Add equipment to your cart before proceeding to checkout.</p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-5 px-5 py-2.5 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-sm font-semibold"
        >
          Go to Shop
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold text-[#F3F4F6]">Checkout</h1>
        <p className="text-sm text-[#9CA3AF] mt-1">
          All PKR totals and stock availability are verified server-side before order confirmation.
        </p>
      </div>

      {error && (
        <div className="mb-6 bg-rose-950/50 border border-rose-500/40 rounded-xl p-4 flex items-start gap-3 text-sm text-rose-200">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Saved Addresses */}
          {user && user.addresses.length > 0 && (
            <div className="bg-[#151B23] border border-white/10 rounded-xl p-5">
              <p className="text-xs font-medium text-[#9CA3AF] mb-2.5">Fill from saved address</p>
              <div className="flex flex-wrap gap-2">
                {user.addresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => applySavedAddress(addr.id)}
                    className="px-3.5 py-2 rounded-lg bg-[#0B0F14] border border-white/15 text-xs font-medium text-[#F3F4F6] hover:border-[#B6FF3B]"
                  >
                    {addr.label} · {addr.city}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Customer Contact & Pakistan Delivery Details */}
          <div className="bg-[#151B23] border border-white/10 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#F3F4F6]">
              1. Contact &amp; Delivery Address
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="chk-name" className="block text-xs text-[#9CA3AF] mb-1.5">
                  Full Name *
                </label>
                <input
                  id="chk-name"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Hamza Tariq"
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-[#F3F4F6]"
                />
              </div>

              <div>
                <label htmlFor="chk-phone" className="block text-xs text-[#9CA3AF] mb-1.5">
                  Mobile Number (Pakistan) *
                </label>
                <input
                  id="chk-phone"
                  required
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="0300-1234567"
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm font-mono-num text-[#F3F4F6]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="chk-email" className="block text-xs text-[#9CA3AF] mb-1.5">
                Email Address (Optional, for order receipt)
              </label>
              <input
                id="chk-email"
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="customer@example.com"
                className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-[#F3F4F6]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="chk-city" className="block text-xs text-[#9CA3AF] mb-1.5">
                  City *
                </label>
                <select
                  id="chk-city"
                  value={cityChoice}
                  onChange={(e) => setCityChoice(e.target.value)}
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-[#F3F4F6]"
                >
                  {cities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value="Other City">Other City in Pakistan</option>
                </select>
              </div>

              {cityChoice === 'Other City' ? (
                <div>
                  <label htmlFor="chk-custom-city" className="block text-xs text-[#9CA3AF] mb-1.5">
                    Specify City / Tehsil *
                  </label>
                  <input
                    id="chk-custom-city"
                    required
                    value={customCity}
                    onChange={(e) => setCustomCity(e.target.value)}
                    placeholder="e.g. Bahawalpur"
                    className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-[#F3F4F6]"
                  />
                </div>
              ) : (
                <div>
                  <label htmlFor="chk-postal" className="block text-xs text-[#9CA3AF] mb-1.5">
                    Postal Code *
                  </label>
                  <input
                    id="chk-postal"
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="e.g. 54000"
                    className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm font-mono-num text-[#F3F4F6]"
                  />
                </div>
              )}
            </div>

            {cityChoice === 'Other City' && (
              <div>
                <label htmlFor="chk-postal-alt" className="block text-xs text-[#9CA3AF] mb-1.5">
                  Postal Code *
                </label>
                <input
                  id="chk-postal-alt"
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="e.g. 63100"
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm font-mono-num text-[#F3F4F6]"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="chk-area" className="block text-xs text-[#9CA3AF] mb-1.5">
                  Area / Sector / Town *
                </label>
                <input
                  id="chk-area"
                  required
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="DHA Phase 5 / Gulberg III"
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-[#F3F4F6]"
                />
              </div>
              <div>
                <label htmlFor="chk-landmark" className="block text-xs text-[#9CA3AF] mb-1.5">
                  Nearby Landmark (Optional)
                </label>
                <input
                  id="chk-landmark"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="Near Main Market / Mosque"
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-[#F3F4F6]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="chk-street" className="block text-xs text-[#9CA3AF] mb-1.5">
                Complete House / Street / Building Address *
              </label>
              <input
                id="chk-street"
                required
                value={streetAddress}
                onChange={(e) => setStreetAddress(e.target.value)}
                placeholder="House 42-B, Street 9"
                className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-[#F3F4F6]"
              />
            </div>
          </div>

          {/* Payment Method */}
          <div className="bg-[#151B23] border border-white/10 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#F3F4F6]">2. Payment Method</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                disabled={quote ? !quote.codAvailable : false}
                onClick={() => setPaymentMethod('COD')}
                className={`text-left p-4 rounded-xl border transition-all ${
                  paymentMethod === 'COD'
                    ? 'border-[#B6FF3B] bg-[#0B0F14]'
                    : 'border-white/15 bg-[#0B0F14]/60 hover:border-white/30'
                } disabled:opacity-45 disabled:cursor-not-allowed`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#F3F4F6]">Cash on Delivery (COD)</span>
                  <Truck className="w-4 h-4 text-[#B6FF3B]" />
                </div>
                <p className="text-xs text-[#9CA3AF] mt-1.5 leading-relaxed">
                  {quote && !quote.codAvailable
                    ? quote.codRestrictionReason
                    : 'Pay in PKR cash to the courier upon delivery inspection.'}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('CARD_GATEWAY')}
                className={`text-left p-4 rounded-xl border transition-all ${
                  paymentMethod === 'CARD_GATEWAY'
                    ? 'border-[#B6FF3B] bg-[#0B0F14]'
                    : 'border-white/15 bg-[#0B0F14]/60 hover:border-white/30'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#F3F4F6]">Online Card Payment</span>
                  <CreditCard className="w-4 h-4 text-[#22D3EE]" />
                </div>
                <p className="text-xs text-[#9CA3AF] mt-1.5 leading-relaxed">
                  Hosted tokenized gateway checkout supporting Pakistani Visa, Mastercard &amp; PayPak cards.
                </p>
              </button>
            </div>

            <div className="flex items-start gap-2.5 text-xs text-[#9CA3AF] bg-[#0B0F14] border border-white/10 rounded-lg p-3">
              <Lock className="w-4 h-4 text-[#22D3EE] shrink-0 mt-0.5" />
              <p>
                Security notice: NeonFit Store never collects, transmits, or stores raw card numbers, CVV, or PIN codes in its database.
              </p>
            </div>
          </div>

          {/* Policies Confirmation (PRD Section 7) */}
          <div className="bg-[#151B23] border border-white/10 rounded-xl p-5">
            <label className="flex items-start gap-3 text-xs text-[#D1D5DB] cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedPolicies}
                onChange={(e) => setAcceptedPolicies(e.target.checked)}
                className="mt-0.5 rounded border-white/20 bg-[#0B0F14] accent-[#B6FF3B]"
              />
              <span className="leading-relaxed">
                I have reviewed and agree to NeonFit Store&apos;s{' '}
                <button
                  type="button"
                  onClick={() => navigate('/policies/shipping')}
                  className="text-[#22D3EE] underline"
                >
                  Shipping Policy
                </button>
                ,{' '}
                <button
                  type="button"
                  onClick={() => navigate('/policies/returns')}
                  className="text-[#22D3EE] underline"
                >
                  7-Day Return, Exchange &amp; Warranty Policy
                </button>
                , and{' '}
                <button
                  type="button"
                  onClick={() => navigate('/policies/privacy')}
                  className="text-[#22D3EE] underline"
                >
                  Privacy Policy
                </button>
                .
              </span>
            </label>
          </div>
        </div>

        {/* Review Items & Final Server Total */}
        <aside className="lg:col-span-5 bg-[#151B23] border border-white/10 rounded-xl p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-semibold text-[#F3F4F6]">Review Order</h2>

          <div className="divide-y divide-white/10 max-h-64 overflow-y-auto pr-1">
            {quote?.items.map((item) => (
              <div key={item.productId} className="py-3 flex justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="text-[#F3F4F6] font-medium truncate">{item.name}</p>
                  <p className="font-mono-num text-xs text-[#9CA3AF]">
                    Qty {item.quantity} × {formatPkr(item.unitPricePkr)}
                  </p>
                </div>
                <span className="font-mono-num text-[#F3F4F6] shrink-0">
                  {formatPkr(item.lineTotalPkr)}
                </span>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              placeholder="Discount code"
              className="flex-1 bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-xs font-mono-num uppercase text-[#F3F4F6]"
            />
            <button
              type="button"
              onClick={() => setCouponCode(couponInput.trim().toUpperCase())}
              className="px-4 py-2 rounded-lg bg-[#1B222C] border border-white/15 text-xs font-semibold text-[#F3F4F6]"
            >
              Apply
            </button>
          </div>
          {quote?.couponError && <p className="text-xs text-rose-400">{quote.couponError}</p>}

          {quote && (
            <div className="pt-4 border-t border-white/10 space-y-2 text-sm">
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
                <span>Delivery to {resolvedCity}</span>
                <span className="font-mono-num text-[#F3F4F6]">
                  {quote.deliveryFeePkr === 0 ? 'Free' : formatPkr(quote.deliveryFeePkr)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-[#9CA3AF]">
                <span>Estimated Delivery Window</span>
                <span>{quote.estimatedDeliveryRange}</span>
              </div>
              <div className="pt-3 border-t border-white/10 flex justify-between items-baseline">
                <span className="font-semibold text-[#F3F4F6]">Final Total</span>
                <span className="font-mono-num text-xl font-bold text-[#B6FF3B]">
                  {formatPkr(quote.totalPkr)}
                </span>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            onClick={() => {
              // keep same idempotency key unless user clears
              if (!idempotencyKey) setIdempotencyKey(crypto.randomUUID());
            }}
            className="w-full py-3.5 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-sm font-semibold hover:bg-[#c8ff66] disabled:opacity-50 transition-colors"
          >
            {submitting
              ? 'Verifying Stock & Creating Order...'
              : paymentMethod === 'COD'
              ? 'Confirm Cash on Delivery Order'
              : 'Continue to Secure Card Gateway'}
          </button>
        </aside>
      </form>

      {/* Hosted Payment Gateway Modal (Tokenized Session Only) */}
      {pendingGatewayOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Hosted Payment Gateway"
        >
          <div className="bg-[#151B23] border border-white/15 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#22D3EE]" />
                <h3 className="font-display text-lg font-semibold text-[#F3F4F6]">
                  Hosted Card Gateway Session
                </h3>
              </div>
              <span className="font-mono-num text-xs text-[#9CA3AF]">
                {pendingGatewayOrder.order.orderNumber}
              </span>
            </div>

            <div className="bg-[#0B0F14] border border-white/10 rounded-xl p-4 space-y-1">
              <p className="text-xs text-[#9CA3AF]">Amount Authorized</p>
              <p className="font-mono-num text-2xl font-bold text-[#B6FF3B]">
                {formatPkr(pendingGatewayOrder.order.totalPkr)}
              </p>
              <p className="text-xs text-[#6B7280] pt-1">
                Tokenized Session: <span className="font-mono-num">{pendingGatewayOrder.sessionId.slice(0, 18)}...</span>
              </p>
            </div>

            <div>
              <label className="block text-xs text-[#9CA3AF] mb-2">
                Select Pakistani / International Card Network (Tokenized Demo)
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['Visa', 'Mastercard', 'PayPak'] as const).map((brand) => (
                  <button
                    key={brand}
                    type="button"
                    onClick={() => setSelectedCardBrand(brand)}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors ${
                      selectedCardBrand === brand
                        ? 'border-[#B6FF3B] bg-[#0B0F14] text-[#B6FF3B]'
                        : 'border-white/15 bg-[#0B0F14] text-[#D1D5DB]'
                    }`}
                  >
                    {brand}
                  </button>
                ))}
              </div>
            </div>

            {gatewayError && (
              <div className="bg-rose-950/60 border border-rose-500/40 rounded-lg p-3 text-xs text-rose-200">
                {gatewayError}
              </div>
            )}

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                disabled={gatewayProcessing}
                onClick={() => handleGatewayOutcome('paid')}
                className="w-full py-3 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-sm font-semibold hover:bg-[#c8ff66] disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{gatewayProcessing ? 'Processing...' : 'Authorize Payment (Success)'}</span>
              </button>
              <button
                type="button"
                disabled={gatewayProcessing}
                onClick={() => handleGatewayOutcome('failed')}
                className="w-full py-2.5 rounded-lg border border-white/15 text-xs font-medium text-[#D1D5DB] hover:bg-[#1B222C]"
              >
                Test Declined Payment (Safe Retry Path)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
