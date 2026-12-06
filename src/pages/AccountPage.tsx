import React, { useEffect, useState } from 'react';
import { LogOut, MapPin, Package, Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatDateShort, formatPkr } from '../lib/format';
import { useStore } from '../context/StoreContext';
import type { Address, Order, User } from '../types';

export function AccountPage() {
  const { user, setSession, logout, refreshUser, navigate, showToast } = useStore();

  const [authTab, setAuthTab] = useState<'login' | 'register' | 'forgot'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    fullName: '',
    phone: '',
    city: 'Lahore',
    area: '',
    streetAddress: '',
    landmark: '',
    postalCode: '',
  });

  useEffect(() => {
    if (!user) return;
    setOrdersLoading(true);
    apiRequest<{ orders: Order[] }>('/api/account/orders')
      .then((res) => setOrders(res.orders))
      .catch(() => {})
      .finally(() => setOrdersLoading(false));
  }, [user]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthMessage(null);
    setSubmitting(true);
    try {
      if (authTab === 'login') {
        const res = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        await setSession(res.token, res.user);
        showToast(`Welcome back, ${res.user.name}`);
        if (res.user.role === 'admin' || res.user.role === 'staff') {
          navigate('/admin');
        }
      } else if (authTab === 'register') {
        const res = await apiRequest<{ token: string; user: User }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ name, email, phone, password }),
        });
        await setSession(res.token, res.user);
        showToast('Account created');
      } else {
        const res = await apiRequest<{ message: string }>('/api/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email }),
        });
        setAuthMessage(res.message);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest<{ addresses: Address[] }>('/api/account/addresses', {
        method: 'POST',
        body: JSON.stringify(addrForm),
      });
      await refreshUser();
      setShowAddAddress(false);
      setAddrForm({
        label: 'Home',
        fullName: '',
        phone: '',
        city: 'Lahore',
        area: '',
        streetAddress: '',
        landmark: '',
        postalCode: '',
      });
      showToast('Address saved');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save address');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    await apiRequest(`/api/account/addresses/${id}`, { method: 'DELETE' });
    await refreshUser();
    showToast('Address removed');
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 sm:px-6 py-12">
        <div className="bg-[#151B23] border border-white/10 rounded-2xl p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#F3F4F6]">Customer Account</h1>
            <p className="text-xs text-[#9CA3AF] mt-1">
              Sign in to save delivery addresses, persist your cart, and view order history.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 bg-[#0B0F14] border border-white/10 rounded-lg">
            {(['login', 'register', 'forgot'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setAuthTab(t);
                  setAuthError(null);
                  setAuthMessage(null);
                }}
                className={`py-2 rounded-md text-xs font-semibold transition-colors ${
                  authTab === t
                    ? 'bg-[#B6FF3B] text-[#0B0F14]'
                    : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
                }`}
              >
                {t === 'login' ? 'Sign In' : t === 'register' ? 'Register' : 'Reset'}
              </button>
            ))}
          </div>

          {authError && (
            <div className="bg-rose-950/50 border border-rose-500/40 rounded-lg p-3 text-xs text-rose-200">
              {authError}
            </div>
          )}
          {authMessage && (
            <div className="bg-[#0B0F14] border border-[#22D3EE]/40 rounded-lg p-3 text-xs text-[#22D3EE]">
              {authMessage}
            </div>
          )}

          <form onSubmit={handleAuth} className="space-y-4">
            {authTab === 'register' && (
              <>
                <div>
                  <label htmlFor="acc-name" className="block text-xs text-[#9CA3AF] mb-1">
                    Full Name
                  </label>
                  <input
                    id="acc-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-[#F3F4F6]"
                  />
                </div>
                <div>
                  <label htmlFor="acc-phone" className="block text-xs text-[#9CA3AF] mb-1">
                    Mobile Number
                  </label>
                  <input
                    id="acc-phone"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0300-1234567"
                    className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm font-mono-num text-[#F3F4F6]"
                  />
                </div>
              </>
            )}

            <div>
              <label htmlFor="acc-email" className="block text-xs text-[#9CA3AF] mb-1">
                Email Address
              </label>
              <input
                id="acc-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-[#F3F4F6]"
              />
            </div>

            {authTab !== 'forgot' && (
              <div>
                <label htmlFor="acc-pass" className="block text-xs text-[#9CA3AF] mb-1">
                  Password
                </label>
                <input
                  id="acc-pass"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-[#F3F4F6]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-sm font-semibold hover:bg-[#c8ff66] disabled:opacity-50"
            >
              {submitting
                ? 'Please wait...'
                : authTab === 'login'
                ? 'Sign In'
                : authTab === 'register'
                ? 'Create Account'
                : 'Send Reset Instructions'}
            </button>
          </form>

          <div className="pt-4 border-t border-white/10 text-center">
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="text-xs text-[#22D3EE] hover:underline"
            >
              Store Owner / Order Staff Sign In →
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#F3F4F6]">My Account</h1>
          <p className="text-sm text-[#9CA3AF] mt-1">
            {user.name} · {user.email} · {user.phone}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {(user.role === 'admin' || user.role === 'staff') && (
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="px-4 py-2 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-xs font-semibold"
            >
              Open Admin Dashboard
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-white/15 text-xs font-medium text-[#D1D5DB] hover:text-[#F3F4F6]"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Saved Addresses */}
        <section className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#F3F4F6] flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#22D3EE]" />
              <span>Saved Addresses</span>
            </h2>
            <button
              type="button"
              onClick={() => setShowAddAddress(!showAddAddress)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#B6FF3B] hover:underline"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Address</span>
            </button>
          </div>

          {showAddAddress && (
            <form
              onSubmit={handleAddAddress}
              className="bg-[#151B23] border border-white/10 rounded-xl p-4 space-y-3 text-sm"
            >
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Label (Home/Gym)"
                  value={addrForm.label}
                  onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                  className="bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-xs text-[#F3F4F6]"
                />
                <input
                  required
                  placeholder="Full Name"
                  value={addrForm.fullName}
                  onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                  className="bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-xs text-[#F3F4F6]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Phone (0300...)"
                  value={addrForm.phone}
                  onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                  className="bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-xs text-[#F3F4F6]"
                />
                <input
                  required
                  placeholder="City"
                  value={addrForm.city}
                  onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                  className="bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-xs text-[#F3F4F6]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Area / Sector"
                  value={addrForm.area}
                  onChange={(e) => setAddrForm({ ...addrForm, area: e.target.value })}
                  className="bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-xs text-[#F3F4F6]"
                />
                <input
                  required
                  placeholder="Postal Code"
                  value={addrForm.postalCode}
                  onChange={(e) => setAddrForm({ ...addrForm, postalCode: e.target.value })}
                  className="bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-xs text-[#F3F4F6]"
                />
              </div>
              <input
                required
                placeholder="House / Street Address"
                value={addrForm.streetAddress}
                onChange={(e) => setAddrForm({ ...addrForm, streetAddress: e.target.value })}
                className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-xs text-[#F3F4F6]"
              />
              <button
                type="submit"
                className="w-full py-2 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-xs font-semibold"
              >
                Save Address
              </button>
            </form>
          )}

          {user.addresses.length === 0 ? (
            <div className="bg-[#151B23] border border-white/10 rounded-xl p-5 text-xs text-[#9CA3AF]">
              No saved addresses yet. Add one for faster checkout.
            </div>
          ) : (
            <div className="space-y-3">
              {user.addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="bg-[#151B23] border border-white/10 rounded-xl p-4 flex items-start justify-between gap-3"
                >
                  <div className="text-xs space-y-1">
                    <p className="font-semibold text-[#F3F4F6]">
                      {addr.label} · {addr.fullName}
                    </p>
                    <p className="text-[#9CA3AF]">
                      {addr.streetAddress}, {addr.area}, {addr.city} ({addr.postalCode})
                    </p>
                    <p className="font-mono-num text-[#6B7280]">{addr.phone}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(addr.id)}
                    aria-label="Delete address"
                    className="text-[#6B7280] hover:text-rose-400 p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Order History */}
        <section className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#F3F4F6] flex items-center gap-2">
            <Package className="w-4 h-4 text-[#B6FF3B]" />
            <span>Order History</span>
          </h2>

          {ordersLoading ? (
            <div className="h-40 rounded-xl bg-[#151B23] animate-pulse" />
          ) : orders.length === 0 ? (
            <div className="bg-[#151B23] border border-white/10 rounded-xl p-8 text-center">
              <p className="text-sm text-[#9CA3AF]">You have not placed any orders yet.</p>
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="mt-4 px-4 py-2 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-xs font-semibold"
              >
                Start Shopping
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((ord) => (
                <div
                  key={ord.id}
                  className="bg-[#151B23] border border-white/10 rounded-xl p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono-num text-sm font-semibold text-[#B6FF3B]">
                        {ord.orderNumber}
                      </span>
                      <span className="text-xs text-[#9CA3AF] ml-2">
                        {formatDateShort(ord.createdAt)}
                      </span>
                    </div>
                    <div className="text-xs text-[#22D3EE] font-medium">
                      {ord.status} · {ord.paymentStatus}
                    </div>
                  </div>
                  <div className="text-xs text-[#D1D5DB] space-y-1">
                    {ord.items.map((i) => (
                      <div key={i.productId} className="flex justify-between">
                        <span>
                          {i.name} × {i.quantity}
                        </span>
                        <span className="font-mono-num">{formatPkr(i.lineTotalPkr)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs">
                    <span className="text-[#9CA3AF]">
                      {ord.courier ? `Courier: ${ord.courier} (${ord.trackingNumber || 'Pending'})` : ord.estimatedDeliveryRange}
                    </span>
                    <span className="font-mono-num font-semibold text-[#F3F4F6]">
                      Total: {formatPkr(ord.totalPkr)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
