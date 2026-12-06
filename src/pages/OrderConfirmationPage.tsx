import { CheckCircle2, Package, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatDateShort, formatPkr } from '../lib/format';
import type { Order } from '../types';

export function OrderConfirmationPage({
  order,
  orderNumber,
}: {
  order: Order | null;
  orderNumber: string;
}) {
  const { navigate } = useStore();

  if (!order) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <CheckCircle2 className="w-12 h-12 text-[#B6FF3B] mx-auto" />
        <h1 className="font-display text-3xl font-bold text-[#F3F4F6]">Order {orderNumber}</h1>
        <p className="text-sm text-[#9CA3AF]">
          Use your order number and mobile number on the tracking page to view full receipt and live courier status.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate(`/track?order=${encodeURIComponent(orderNumber)}`)}
            className="px-5 py-2.5 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-sm font-semibold"
          >
            Track Order
          </button>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="px-5 py-2.5 rounded-lg border border-white/15 text-sm text-[#F3F4F6]"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="bg-[#151B23] border border-white/10 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
          <div className="flex items-start gap-3.5">
            <CheckCircle2 className="w-8 h-8 text-[#B6FF3B] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs text-[#22D3EE] font-medium">Order Confirmed</p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F3F4F6] mt-0.5">
                Order #{order.orderNumber}
              </h1>
              <p className="text-xs text-[#9CA3AF] mt-1">
                Placed on {formatDateShort(order.createdAt)} · Estimated delivery: {order.estimatedDeliveryRange}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate(`/track?order=${encodeURIComponent(order.orderNumber)}`)}
            className="px-4 py-2.5 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-xs font-semibold whitespace-nowrap self-start sm:self-center"
          >
            Track Fulfilment
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
          <div className="bg-[#0B0F14] border border-white/10 rounded-xl p-4 space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#9CA3AF] mb-2">
              <Truck className="w-4 h-4 text-[#22D3EE]" />
              <span>Delivery Destination</span>
            </div>
            <p className="font-semibold text-[#F3F4F6]">{order.customerName}</p>
            <p className="font-mono-num text-xs text-[#D1D5DB]">{order.customerPhone}</p>
            <p className="text-xs text-[#9CA3AF] pt-1 leading-relaxed">
              {order.shippingAddress.streetAddress}, {order.shippingAddress.area},{' '}
              {order.shippingAddress.city} ({order.shippingAddress.postalCode})
            </p>
          </div>

          <div className="bg-[#0B0F14] border border-white/10 rounded-xl p-4 space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#9CA3AF] mb-2">
              <Package className="w-4 h-4 text-[#B6FF3B]" />
              <span>Payment &amp; Status</span>
            </div>
            <p className="text-sm text-[#F3F4F6]">
              Method:{' '}
              <span className="font-semibold">
                {order.paymentMethod === 'COD' ? 'Cash on Delivery (COD)' : 'Online Card Gateway'}
              </span>
            </p>
            <p className="text-xs text-[#D1D5DB]">
              Payment Status: <span className="text-[#22D3EE]">{order.paymentStatus}</span>
              {order.paymentGatewayRef?.cardBrand &&
                ` (${order.paymentGatewayRef.cardBrand} ···· ${order.paymentGatewayRef.last4})`}
            </p>
            <p className="text-xs text-[#D1D5DB]">
              Order Status: <span className="text-[#B6FF3B]">{order.status}</span>
            </p>
          </div>
        </div>

        <div className="border-t border-white/10 pt-5">
          <h2 className="text-sm font-semibold text-[#F3F4F6] mb-3">Items Ordered</h2>
          <div className="divide-y divide-white/10 text-sm">
            {order.items.map((item) => (
              <div key={item.productId} className="py-2.5 flex justify-between gap-4">
                <div>
                  <p className="text-[#F3F4F6]">{item.name}</p>
                  <p className="font-mono-num text-xs text-[#9CA3AF]">
                    {item.sku} · Qty {item.quantity} × {formatPkr(item.unitPricePkr)}
                  </p>
                </div>
                <span className="font-mono-num text-[#F3F4F6] shrink-0">
                  {formatPkr(item.lineTotalPkr)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-4 border-t border-white/10 space-y-1.5 text-sm">
            <div className="flex justify-between text-[#9CA3AF]">
              <span>Subtotal</span>
              <span className="font-mono-num text-[#F3F4F6]">{formatPkr(order.subtotalPkr)}</span>
            </div>
            {order.discountPkr > 0 && (
              <div className="flex justify-between text-[#22D3EE]">
                <span>Discount ({order.couponCode})</span>
                <span className="font-mono-num">-{formatPkr(order.discountPkr)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#9CA3AF]">
              <span>Delivery Fee</span>
              <span className="font-mono-num text-[#F3F4F6]">
                {order.deliveryFeePkr === 0 ? 'Free' : formatPkr(order.deliveryFeePkr)}
              </span>
            </div>
            <div className="flex justify-between font-bold text-base pt-2 border-t border-white/10">
              <span className="text-[#F3F4F6]">Total</span>
              <span className="font-mono-num text-[#B6FF3B]">{formatPkr(order.totalPkr)}</span>
            </div>
          </div>
        </div>

        <div className="pt-2 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="px-5 py-2.5 rounded-lg bg-[#1B222C] border border-white/15 text-sm font-medium text-[#F3F4F6] hover:border-[#B6FF3B]"
          >
            Continue Shopping
          </button>
          <button
            type="button"
            onClick={() => navigate('/contact')}
            className="px-5 py-2.5 rounded-lg text-sm text-[#9CA3AF] hover:text-[#F3F4F6]"
          >
            Need help with this order?
          </button>
        </div>
      </div>
    </div>
  );
}
