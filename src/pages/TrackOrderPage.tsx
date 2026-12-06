import React, { useState } from 'react';
import { Search, Truck } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatDateShort, formatPkr } from '../lib/format';
import { useStore } from '../context/StoreContext';
import type { Order, OrderStatus } from '../types';

const FLOW_STEPS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Dispatched',
  'In Transit',
  'Delivered',
];

export function TrackOrderPage() {
  const { route } = useStore();
  const params = new URLSearchParams(route.split('?')[1] || '');
  const [orderNumber, setOrderNumber] = useState(params.get('order') || '');
  const [phone, setPhone] = useState('');
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setOrder(null);
    try {
      const res = await apiRequest<{ order: Order }>(
        `/api/orders/track?orderNumber=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(phone)}`
      );
      setOrder(res.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to locate order.');
    } finally {
      setLoading(false);
    }
  };

  const stepIndex = order ? FLOW_STEPS.indexOf(order.status) : -1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#F3F4F6]">Track Your Order</h1>
        <p className="text-sm text-[#9CA3AF] mt-1">
          Enter your NeonFit Order Number and the mobile number used at checkout to check courier status.
        </p>
      </div>

      <form
        onSubmit={handleTrack}
        className="bg-[#151B23] border border-white/10 rounded-xl p-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end"
      >
        <div className="sm:col-span-5">
          <label htmlFor="trk-num" className="block text-xs text-[#9CA3AF] mb-1.5">
            Order Number
          </label>
          <input
            id="trk-num"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
            placeholder="NF-2026-1001"
            className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm font-mono-num uppercase text-[#F3F4F6]"
          />
        </div>
        <div className="sm:col-span-4">
          <label htmlFor="trk-phone" className="block text-xs text-[#9CA3AF] mb-1.5">
            Mobile Number
          </label>
          <input
            id="trk-phone"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="0300-1234567"
            className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm font-mono-num text-[#F3F4F6]"
          />
        </div>
        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-sm font-semibold hover:bg-[#c8ff66] disabled:opacity-50 inline-flex items-center justify-center gap-2"
          >
            <Search className="w-4 h-4" />
            <span>{loading ? 'Checking...' : 'Track'}</span>
          </button>
        </div>
      </form>

      {error && (
        <div className="bg-rose-950/50 border border-rose-500/40 rounded-xl p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {order && (
        <div className="bg-[#151B23] border border-white/10 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
            <div>
              <p className="font-mono-num text-xs text-[#22D3EE]">{order.orderNumber}</p>
              <h2 className="font-display text-2xl font-bold text-[#F3F4F6] mt-0.5">
                Status: {order.status}
              </h2>
              <p className="text-xs text-[#9CA3AF] mt-1">
                Placed {formatDateShort(order.createdAt)} · Estimated delivery {order.estimatedDeliveryRange}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-[#9CA3AF]">Order Total</p>
              <p className="font-mono-num text-lg font-bold text-[#B6FF3B]">
                {formatPkr(order.totalPkr)}
              </p>
            </div>
          </div>

          {order.status === 'Cancelled' || order.status === 'Returned' ? (
            <div className="bg-[#0B0F14] border border-rose-500/30 rounded-xl p-4 text-sm text-rose-200">
              This order is marked as <span className="font-semibold">{order.status}</span>.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
              {FLOW_STEPS.map((st, idx) => {
                const done = idx <= stepIndex;
                return (
                  <div
                    key={st}
                    className={`rounded-lg p-3 border text-center ${
                      done
                        ? 'border-[#B6FF3B] bg-[#0B0F14] text-[#F3F4F6]'
                        : 'border-white/10 bg-[#0B0F14]/40 text-[#6B7280]'
                    }`}
                  >
                    <div className="font-mono-num text-[11px] mb-1">0{idx + 1}</div>
                    <div className="text-xs font-semibold">{st}</div>
                  </div>
                );
              })}
            </div>
          )}

          {(order.courier || order.trackingNumber || order.dispatchDate) && (
            <div className="bg-[#0B0F14] border border-white/10 rounded-xl p-4 flex flex-wrap items-center gap-6 text-sm">
              <div className="flex items-center gap-2 text-[#22D3EE]">
                <Truck className="w-4 h-4" />
                <span className="font-medium">Courier Details</span>
              </div>
              {order.courier && (
                <span className="text-[#D1D5DB]">
                  Partner: <strong className="text-[#F3F4F6]">{order.courier}</strong>
                </span>
              )}
              {order.trackingNumber && (
                <span className="font-mono-num text-[#D1D5DB]">
                  Tracking: <strong className="text-[#B6FF3B]">{order.trackingNumber}</strong>
                </span>
              )}
              {order.dispatchDate && (
                <span className="text-[#D1D5DB]">Dispatched: {order.dispatchDate}</span>
              )}
            </div>
          )}

          <div className="divide-y divide-white/10 text-sm">
            {order.items.map((item) => (
              <div key={item.productId} className="py-2.5 flex justify-between">
                <span className="text-[#D1D5DB]">
                  {item.name} × {item.quantity}
                </span>
                <span className="font-mono-num text-[#F3F4F6]">{formatPkr(item.lineTotalPkr)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
