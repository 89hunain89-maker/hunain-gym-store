import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Check,
  LogOut,
  Package,
  Plus,
  Shield,
  Tag,
  Truck,
  Users,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatDateShort, formatPkr } from '../lib/format';
import { useStore } from '../context/StoreContext';
import type {
  Coupon,
  DeliveryZoneRule,
  Order,
  OrderStatus,
  ParcelSize,
  Product,
  ProductCategory,
  SiteContent,
  SupportTicket,
  User,
} from '../types';

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Dispatched',
  'In Transit',
  'Delivered',
  'Cancelled',
  'Returned',
];

const CATEGORIES: ProductCategory[] = [
  'Dumbbells',
  'Barbells & Plates',
  'Benches & Racks',
  'Resistance',
  'Cardio',
  'Accessories',
  'Recovery & Mobility',
  'Home Gym',
];

const COURIERS = ['TCS', 'Leopards', 'Trax', 'M&P', 'Daewoo Freight'];

export function AdminDashboardPage() {
  const { user, setSession, logout, refreshStorefront, showToast } = useStore();

  // Admin auth status
  const [adminStatus, setAdminStatus] = useState<{ needsSetup: boolean; envPasscodeMode: boolean } | null>(null);
  const [setupForm, setSetupForm] = useState({ name: 'Store Owner', email: '', phone: '', password: '' });
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Dashboard Data
  const [tab, setTab] = useState<'overview' | 'orders' | 'products' | 'coupons' | 'settings' | 'support'>('overview');
  const [overview, setOverview] = useState<{
    metrics: {
      totalSalesPkr: number;
      totalOrders: number;
      pendingOrders: number;
      lowStockCount: number;
      openSupportTickets: number;
    };
    lowStockProducts: Product[];
    topSelling: { productId: string; name: string; sku: string; units: number; revenuePkr: number }[];
  } | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [deliveryRules, setDeliveryRules] = useState<DeliveryZoneRule[]>([]);
  const [siteContent, setSiteContent] = useState<SiteContent | null>(null);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [staffList, setStaffList] = useState<User[]>([]);

  // Order editing state
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [orderEditForm, setOrderEditForm] = useState({
    status: 'Pending' as OrderStatus,
    paymentStatus: 'Pending' as Order['paymentStatus'],
    courier: '',
    trackingNumber: '',
    dispatchDate: '',
  });

  // Product Add/Edit Modal
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [prodForm, setProdForm] = useState({
    name: '',
    sku: '',
    category: 'Dumbbells' as ProductCategory,
    brand: 'IronCore PK',
    productType: 'Fixed Dumbbells',
    description: '',
    pricePkr: '',
    compareAtPricePkr: '',
    stock: '10',
    weightKg: '10',
    dimensions: 'Standard parcel',
    parcelSize: 'medium' as ParcelSize,
    warranty: '1-year manufacturer warranty',
    deliveryRestrictions: 'COD available nationwide',
    imageUrl: '/src/assets/images/product_dumbbells_hex_1796560308114.jpg',
    isActive: true,
    isFeatured: false,
    isBestSeller: false,
    isNewArrival: true,
  });

  // Coupon Form
  const [couponForm, setCouponForm] = useState({
    code: '',
    type: 'percent' as 'percent' | 'flat',
    value: '10',
    minOrderPkr: '5000',
    usageLimit: '100',
    expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 90).toISOString().slice(0, 10),
  });

  // Staff Form
  const [staffForm, setStaffForm] = useState({ name: '', email: '', phone: '', password: '' });

  const isStaffOrAdmin = Boolean(user && (user.role === 'admin' || user.role === 'staff'));
  const isAdmin = Boolean(user && user.role === 'admin');

  useEffect(() => {
    apiRequest<{ needsSetup: boolean; envPasscodeMode: boolean }>('/api/auth/admin-status')
      .then(setAdminStatus)
      .catch(() => {});
  }, []);

  const loadDashboard = useCallback(async () => {
    if (!isStaffOrAdmin) return;
    try {
      const [ov, ord, tkt] = await Promise.all([
        apiRequest<typeof overview>('/api/admin/overview'),
        apiRequest<{ orders: Order[] }>('/api/admin/orders'),
        apiRequest<{ tickets: SupportTicket[] }>('/api/admin/support'),
      ]);
      setOverview(ov);
      setOrders(ord.orders);
      setTickets(tkt.tickets);

      if (isAdmin) {
        const [prd, cpn, del, stf, sf] = await Promise.all([
          apiRequest<{ products: Product[] }>('/api/admin/products'),
          apiRequest<{ coupons: Coupon[] }>('/api/admin/coupons'),
          apiRequest<{ deliveryRules: DeliveryZoneRule[] }>('/api/admin/delivery-rules'),
          apiRequest<{ staff: User[] }>('/api/admin/staff'),
          apiRequest<{ siteContent: SiteContent }>('/api/storefront'),
        ]);
        setProducts(prd.products);
        setCoupons(cpn.coupons);
        setDeliveryRules(del.deliveryRules);
        setStaffList(stf.staff);
        setSiteContent(sf.siteContent);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load dashboard data');
    }
  }, [isStaffOrAdmin, isAdmin, showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleFirstRunSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/admin-setup', {
        method: 'POST',
        body: JSON.stringify(setupForm),
      });
      await setSession(res.token, res.user);
      setAdminStatus({ needsSetup: false, envPasscodeMode: false });
      showToast('Store owner account created');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Setup failed');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      if (res.user.role !== 'admin' && res.user.role !== 'staff') {
        setAuthError('This account does not have store admin or staff permissions.');
        return;
      }
      await setSession(res.token, res.user);
      showToast('Signed in to Operations Dashboard');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid credentials');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handlePasscodeLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/admin-login', {
        method: 'POST',
        body: JSON.stringify({ passcode }),
      });
      await setSession(res.token, res.user);
      showToast('Signed in as Store Owner');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid passcode');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const openNewProductModal = () => {
    setEditingProductId(null);
    setProdForm({
      name: '',
      sku: '',
      category: 'Dumbbells',
      brand: 'IronCore PK',
      productType: 'Fixed Dumbbells',
      description: '',
      pricePkr: '',
      compareAtPricePkr: '',
      stock: '10',
      weightKg: '10',
      dimensions: 'Standard parcel',
      parcelSize: 'medium',
      warranty: '1-year manufacturer warranty',
      deliveryRestrictions: 'COD available nationwide',
      imageUrl: '/src/assets/images/product_dumbbells_hex_1796560308114.jpg',
      isActive: true,
      isFeatured: false,
      isBestSeller: false,
      isNewArrival: true,
    });
    setProductModalOpen(true);
  };

  const openEditProductModal = (p: Product) => {
    setEditingProductId(p.id);
    setProdForm({
      name: p.name,
      sku: p.sku,
      category: p.category,
      brand: p.brand,
      productType: p.productType,
      description: p.description,
      pricePkr: String(p.pricePkr),
      compareAtPricePkr: p.compareAtPricePkr ? String(p.compareAtPricePkr) : '',
      stock: String(p.stock),
      weightKg: String(p.weightKg),
      dimensions: p.dimensions,
      parcelSize: p.parcelSize,
      warranty: p.warranty,
      deliveryRestrictions: p.deliveryRestrictions,
      imageUrl: p.images[0] || '/src/assets/images/product_dumbbells_hex_1796560308114.jpg',
      isActive: p.isActive,
      isFeatured: p.isFeatured,
      isBestSeller: p.isBestSeller,
      isNewArrival: p.isNewArrival,
    });
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: prodForm.name,
      sku: prodForm.sku,
      category: prodForm.category,
      brand: prodForm.brand,
      productType: prodForm.productType,
      description: prodForm.description,
      pricePkr: Number(prodForm.pricePkr),
      compareAtPricePkr: prodForm.compareAtPricePkr ? Number(prodForm.compareAtPricePkr) : null,
      stock: Number(prodForm.stock),
      weightKg: Number(prodForm.weightKg),
      dimensions: prodForm.dimensions,
      parcelSize: prodForm.parcelSize,
      warranty: prodForm.warranty,
      deliveryRestrictions: prodForm.deliveryRestrictions,
      images: [prodForm.imageUrl],
      isActive: prodForm.isActive,
      isFeatured: prodForm.isFeatured,
      isBestSeller: prodForm.isBestSeller,
      isNewArrival: prodForm.isNewArrival,
    };
    try {
      if (editingProductId) {
        await apiRequest(`/api/admin/products/${editingProductId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        showToast('Product updated');
      } else {
        await apiRequest('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Product created');
      }
      setProductModalOpen(false);
      await Promise.all([loadDashboard(), refreshStorefront()]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save product');
    }
  };

  const handleQuickStockPrice = async (p: Product, priceDelta: number, stockDelta: number) => {
    await apiRequest(`/api/admin/products/${p.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        pricePkr: Math.max(100, p.pricePkr + priceDelta),
        stock: Math.max(0, p.stock + stockDelta),
      }),
    });
    await Promise.all([loadDashboard(), refreshStorefront()]);
    showToast(`Updated ${p.sku}`);
  };

  const handleToggleProductActive = async (p: Product) => {
    await apiRequest(`/api/admin/products/${p.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !p.isActive }),
    });
    await Promise.all([loadDashboard(), refreshStorefront()]);
    showToast(p.isActive ? 'Product archived' : 'Product restored');
  };

  const handleSaveOrderEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;
    await apiRequest(`/api/admin/orders/${editingOrder.id}`, {
      method: 'PATCH',
      body: JSON.stringify(orderEditForm),
    });
    setEditingOrder(null);
    await loadDashboard();
    showToast('Order fulfilment updated');
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/coupons', {
        method: 'POST',
        body: JSON.stringify({
          ...couponForm,
          value: Number(couponForm.value),
          minOrderPkr: Number(couponForm.minOrderPkr),
          usageLimit: Number(couponForm.usageLimit),
        }),
      });
      setCouponForm({ ...couponForm, code: '' });
      await Promise.all([loadDashboard(), refreshStorefront()]);
      showToast('Discount code created');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to create coupon');
    }
  };

  const handleSaveDeliveryAndContent = async () => {
    if (!siteContent) return;
    await Promise.all([
      apiRequest('/api/admin/delivery-rules', {
        method: 'PUT',
        body: JSON.stringify({ deliveryRules }),
      }),
      apiRequest('/api/admin/site-content', {
        method: 'PUT',
        body: JSON.stringify(siteContent),
      }),
    ]);
    await refreshStorefront();
    showToast('Store settings & delivery rules saved');
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/staff', {
        method: 'POST',
        body: JSON.stringify(staffForm),
      });
      setStaffForm({ name: '', email: '', phone: '', password: '' });
      await loadDashboard();
      showToast('Order staff account created');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create staff account');
    }
  };

  // Auth Gate Render
  if (!isStaffOrAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 sm:px-6 py-12">
        <div className="bg-[#151B23] border border-white/10 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-[#B6FF3B]" />
            <h1 className="font-display text-2xl font-bold text-[#F3F4F6]">
              {adminStatus?.needsSetup ? 'Claim Store Owner Access' : 'Admin & Staff Portal'}
            </h1>
          </div>

          {authError && (
            <div className="bg-rose-950/50 border border-rose-500/40 rounded-lg p-3 text-xs text-rose-200">
              {authError}
            </div>
          )}

          {adminStatus?.needsSetup ? (
            <form onSubmit={handleFirstRunSetup} className="space-y-4">
              <p className="text-xs text-[#9CA3AF] leading-relaxed">
                No store owner account has been configured yet. Create your primary admin credentials below to manage products, PKR prices, orders, and delivery rules.
              </p>
              <div>
                <label className="block text-xs text-[#9CA3AF] mb-1">Owner Name</label>
                <input
                  required
                  value={setupForm.name}
                  onChange={(e) => setSetupForm({ ...setupForm, name: e.target.value })}
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-[#F3F4F6]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#9CA3AF] mb-1">Admin Email</label>
                <input
                  required
                  type="email"
                  value={setupForm.email}
                  onChange={(e) => setSetupForm({ ...setupForm, email: e.target.value })}
                  placeholder="owner@neonfit.pk"
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-[#F3F4F6]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#9CA3AF] mb-1">Password (min 8 chars)</label>
                <input
                  required
                  type="password"
                  minLength={8}
                  value={setupForm.password}
                  onChange={(e) => setSetupForm({ ...setupForm, password: e.target.value })}
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-[#F3F4F6]"
                />
              </div>
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-3 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-sm font-semibold hover:bg-[#c8ff66]"
              >
                {authSubmitting ? 'Creating...' : 'Claim Store Owner Account'}
              </button>
            </form>
          ) : (
            <div className="space-y-6">
              {adminStatus?.envPasscodeMode && (
                <form onSubmit={handlePasscodeLogin} className="space-y-3 pb-5 border-b border-white/10">
                  <label className="block text-xs text-[#9CA3AF]">Owner Passcode</label>
                  <input
                    required
                    type="password"
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-[#F3F4F6]"
                  />
                  <button
                    type="submit"
                    disabled={authSubmitting}
                    className="w-full py-2.5 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-sm font-semibold"
                  >
                    Sign In with Passcode
                  </button>
                </form>
              )}

              <form onSubmit={handleAdminLogin} className="space-y-4">
                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1">Admin / Staff Email</label>
                  <input
                    required
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-[#F3F4F6]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1">Password</label>
                  <input
                    required
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-[#F3F4F6]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full py-3 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-sm font-semibold hover:bg-[#c8ff66]"
                >
                  {authSubmitting ? 'Signing in...' : 'Sign In to Dashboard'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-white/10">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F3F4F6]">
            Store Operations Dashboard
          </h1>
          <p className="text-xs text-[#9CA3AF] mt-1">
            Signed in as {user?.name} ({user?.role === 'admin' ? 'Store Owner' : 'Order Staff'})
          </p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-white/15 text-xs font-medium text-[#D1D5DB] hover:text-[#F3F4F6]"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'overview', label: 'Reports & Overview', show: true },
            { id: 'orders', label: 'Orders & Tracking', show: true },
            { id: 'products', label: 'Products & Pricing', show: isAdmin },
            { id: 'coupons', label: 'Discounts & Coupons', show: isAdmin },
            { id: 'settings', label: 'Delivery & Content', show: isAdmin },
            { id: 'support', label: 'Support & Staff', show: true },
          ] as const
        )
          .filter((t) => t.show)
          .map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                tab === t.id
                  ? 'bg-[#B6FF3B] text-[#0B0F14]'
                  : 'bg-[#151B23] text-[#D1D5DB] border border-white/10 hover:border-white/25'
              }`}
            >
              {t.label}
            </button>
          ))}
      </div>

      {/* TAB: OVERVIEW */}
      {tab === 'overview' && overview && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#151B23] border border-white/10 rounded-xl p-5">
              <p className="text-xs text-[#9CA3AF]">Confirmed &amp; Active Sales</p>
              <p className="font-mono-num text-2xl font-bold text-[#B6FF3B] mt-2">
                {formatPkr(overview.metrics.totalSalesPkr)}
              </p>
            </div>
            <div className="bg-[#151B23] border border-white/10 rounded-xl p-5">
              <p className="text-xs text-[#9CA3AF]">Total Orders</p>
              <p className="font-mono-num text-2xl font-bold text-[#F3F4F6] mt-2">
                {overview.metrics.totalOrders}
              </p>
              <p className="text-xs text-[#22D3EE] mt-1">
                {overview.metrics.pendingOrders} awaiting dispatch
              </p>
            </div>
            <div className="bg-[#151B23] border border-white/10 rounded-xl p-5">
              <p className="text-xs text-[#9CA3AF]">Low Stock Products (≤ 5)</p>
              <p className="font-mono-num text-2xl font-bold text-[#F3F4F6] mt-2">
                {overview.metrics.lowStockCount}
              </p>
            </div>
            <div className="bg-[#151B23] border border-white/10 rounded-xl p-5">
              <p className="text-xs text-[#9CA3AF]">Open Support Requests</p>
              <p className="font-mono-num text-2xl font-bold text-[#F3F4F6] mt-2">
                {overview.metrics.openSupportTickets}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-[#151B23] border border-white/10 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-semibold text-[#F3F4F6] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#B6FF3B]" />
                <span>Low-Stock Inventory Watch</span>
              </h2>
              {overview.lowStockProducts.length === 0 ? (
                <p className="text-xs text-[#9CA3AF]">All active products have healthy stock levels.</p>
              ) : (
                <div className="divide-y divide-white/10 text-xs">
                  {overview.lowStockProducts.map((p) => (
                    <div key={p.id} className="py-2.5 flex justify-between items-center">
                      <div>
                        <p className="text-[#F3F4F6] font-medium">{p.name}</p>
                        <p className="font-mono-num text-[#6B7280]">{p.sku}</p>
                      </div>
                      <span className="font-mono-num text-amber-300 font-semibold">
                        {p.stock} left
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-[#151B23] border border-white/10 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-semibold text-[#F3F4F6] flex items-center gap-2">
                <Package className="w-4 h-4 text-[#22D3EE]" />
                <span>Top-Selling Equipment</span>
              </h2>
              {overview.topSelling.length === 0 ? (
                <p className="text-xs text-[#9CA3AF]">
                  Top-selling items will appear here as customer orders are placed.
                </p>
              ) : (
                <div className="divide-y divide-white/10 text-xs">
                  {overview.topSelling.map((item) => (
                    <div key={item.productId} className="py-2.5 flex justify-between items-center">
                      <div>
                        <p className="text-[#F3F4F6] font-medium">{item.name}</p>
                        <p className="font-mono-num text-[#6B7280]">{item.units} units sold</p>
                      </div>
                      <span className="font-mono-num text-[#B6FF3B] font-semibold">
                        {formatPkr(item.revenuePkr)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB: ORDERS */}
      {tab === 'orders' && (
        <div className="bg-[#151B23] border border-white/10 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#F3F4F6]">Customer Orders ({orders.length})</h2>
          </div>
          {orders.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#9CA3AF]">No orders have been placed yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0B0F14] text-[#9CA3AF]">
                  <tr>
                    <th className="py-3 px-4">Order #</th>
                    <th className="py-3 px-4">Customer &amp; City</th>
                    <th className="py-3 px-4">Total (PKR)</th>
                    <th className="py-3 px-4">Payment</th>
                    <th className="py-3 px-4">Fulfilment Status</th>
                    <th className="py-3 px-4">Courier / Tracking</th>
                    <th className="py-3 px-4">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 text-[#D1D5DB]">
                  {orders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-[#1B222C]/50">
                      <td className="py-3 px-4 font-mono-num text-[#B6FF3B] font-semibold">
                        {ord.orderNumber}
                        <div className="text-[11px] text-[#6B7280] font-normal">
                          {formatDateShort(ord.createdAt)}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-[#F3F4F6] font-medium">{ord.customerName}</div>
                        <div className="text-[#9CA3AF]">
                          {ord.customerPhone} · {ord.shippingAddress.city}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono-num font-semibold text-[#F3F4F6]">
                        {formatPkr(ord.totalPkr)}
                      </td>
                      <td className="py-3 px-4">
                        <div>{ord.paymentMethod}</div>
                        <div className="text-[#22D3EE]">{ord.paymentStatus}</div>
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#F3F4F6]">{ord.status}</td>
                      <td className="py-3 px-4 font-mono-num text-[#9CA3AF]">
                        {ord.courier ? `${ord.courier} · ${ord.trackingNumber || 'No ID'}` : 'Unassigned'}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingOrder(ord);
                            setOrderEditForm({
                              status: ord.status,
                              paymentStatus: ord.paymentStatus,
                              courier: ord.courier || 'TCS',
                              trackingNumber: ord.trackingNumber || '',
                              dispatchDate: ord.dispatchDate || new Date().toISOString().slice(0, 10),
                            });
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#0B0F14] border border-white/15 text-xs font-medium text-[#F3F4F6] hover:border-[#B6FF3B]"
                        >
                          Update
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB: PRODUCTS */}
      {tab === 'products' && isAdmin && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-semibold text-[#F3F4F6]">
              Catalog Products ({products.length})
            </h2>
            <button
              type="button"
              onClick={openNewProductModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-xs font-semibold"
            >
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </button>
          </div>

          <div className="bg-[#151B23] border border-white/10 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0B0F14] text-[#9CA3AF]">
                  <tr>
                    <th className="py-3 px-4">SKU &amp; Product</th>
                    <th className="py-3 px-4">Category / Brand</th>
                    <th className="py-3 px-4">Price (PKR)</th>
                    <th className="py-3 px-4">Stock</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 text-[#D1D5DB]">
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#F3F4F6]">{p.name}</div>
                        <div className="font-mono-num text-[#6B7280]">{p.sku}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div>{p.category}</div>
                        <div className="text-[#9CA3AF]">{p.brand}</div>
                      </td>
                      <td className="py-3 px-4 font-mono-num">
                        <div className="text-[#B6FF3B] font-semibold">{formatPkr(p.pricePkr)}</div>
                        <div className="flex gap-1 mt-1">
                          <button
                            type="button"
                            onClick={() => handleQuickStockPrice(p, -500, 0)}
                            className="px-1.5 py-0.5 rounded bg-[#0B0F14] border border-white/10 text-[10px]"
                          >
                            -500
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickStockPrice(p, 500, 0)}
                            className="px-1.5 py-0.5 rounded bg-[#0B0F14] border border-white/10 text-[10px]"
                          >
                            +500
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono-num">
                        <div>{p.stock} units</div>
                        <div className="flex gap-1 mt-1">
                          <button
                            type="button"
                            onClick={() => handleQuickStockPrice(p, 0, -1)}
                            className="px-1.5 py-0.5 rounded bg-[#0B0F14] border border-white/10 text-[10px]"
                          >
                            -1
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickStockPrice(p, 0, 5)}
                            className="px-1.5 py-0.5 rounded bg-[#0B0F14] border border-white/10 text-[10px]"
                          >
                            +5
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={p.isActive ? 'text-[#22D3EE]' : 'text-[#6B7280]'}>
                          {p.isActive ? 'Active' : 'Archived'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditProductModal(p)}
                            className="px-2.5 py-1.5 rounded bg-[#0B0F14] border border-white/15 text-xs hover:border-[#B6FF3B]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleProductActive(p)}
                            title={p.isActive ? 'Archive' : 'Restore'}
                            className="p-1.5 rounded bg-[#0B0F14] border border-white/15 text-[#9CA3AF] hover:text-[#F3F4F6]"
                          >
                            <Archive className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: COUPONS */}
      {tab === 'coupons' && isAdmin && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateCoupon}
            className="lg:col-span-4 bg-[#151B23] border border-white/10 rounded-xl p-5 space-y-4 h-fit"
          >
            <h2 className="text-sm font-semibold text-[#F3F4F6] flex items-center gap-2">
              <Tag className="w-4 h-4 text-[#B6FF3B]" />
              <span>Create Discount Code</span>
            </h2>
            <div>
              <label className="block text-xs text-[#9CA3AF] mb-1">Code</label>
              <input
                required
                value={couponForm.code}
                onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
                placeholder="WINTER15"
                className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm font-mono-num uppercase text-[#F3F4F6]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#9CA3AF] mb-1">Type</label>
                <select
                  value={couponForm.type}
                  onChange={(e) =>
                    setCouponForm({ ...couponForm, type: e.target.value as 'percent' | 'flat' })
                  }
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm text-[#F3F4F6]"
                >
                  <option value="percent">Percent (%)</option>
                  <option value="flat">Flat (PKR)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#9CA3AF] mb-1">Value</label>
                <input
                  required
                  type="number"
                  value={couponForm.value}
                  onChange={(e) => setCouponForm({ ...couponForm, value: e.target.value })}
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm font-mono-num text-[#F3F4F6]"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#9CA3AF] mb-1">Min Order (PKR)</label>
                <input
                  type="number"
                  value={couponForm.minOrderPkr}
                  onChange={(e) => setCouponForm({ ...couponForm, minOrderPkr: e.target.value })}
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm font-mono-num text-[#F3F4F6]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#9CA3AF] mb-1">Usage Limit</label>
                <input
                  type="number"
                  value={couponForm.usageLimit}
                  onChange={(e) => setCouponForm({ ...couponForm, usageLimit: e.target.value })}
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm font-mono-num text-[#F3F4F6]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-[#9CA3AF] mb-1">Expiry Date</label>
              <input
                required
                type="date"
                value={couponForm.expiresAt}
                onChange={(e) => setCouponForm({ ...couponForm, expiresAt: e.target.value })}
                className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm font-mono-num text-[#F3F4F6]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-xs font-semibold"
            >
              Create Coupon
            </button>
          </form>

          <div className="lg:col-span-8 bg-[#151B23] border border-white/10 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#F3F4F6]">Active &amp; Scheduled Coupons</h2>
            <div className="divide-y divide-white/10 text-xs">
              {coupons.map((c) => (
                <div key={c.id} className="py-3 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="font-mono-num text-sm font-bold text-[#B6FF3B]">{c.code}</span>
                    <span className="text-[#D1D5DB] ml-2">
                      {c.type === 'percent' ? `${c.value}% off` : formatPkr(c.value) + ' off'}
                    </span>
                    <p className="text-[#9CA3AF] mt-0.5">
                      Min {formatPkr(c.minOrderPkr)} · Used {c.usedCount}/{c.usageLimit} · Expires {c.expiresAt}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/admin/coupons/${c.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ isActive: !c.isActive }),
                      });
                      await Promise.all([loadDashboard(), refreshStorefront()]);
                    }}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                      c.isActive
                        ? 'border-[#22D3EE] text-[#22D3EE]'
                        : 'border-white/15 text-[#6B7280]'
                    }`}
                  >
                    {c.isActive ? 'Active' : 'Disabled'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: DELIVERY & SITE CONTENT */}
      {tab === 'settings' && isAdmin && siteContent && (
        <div className="space-y-6">
          <div className="bg-[#151B23] border border-white/10 rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[#F3F4F6] flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#22D3EE]" />
              <span>Pakistan Delivery Zone Rules</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {deliveryRules.map((rule, idx) => (
                <div key={rule.id} className="bg-[#0B0F14] border border-white/10 rounded-xl p-4 space-y-3 text-xs">
                  <p className="font-semibold text-[#F3F4F6]">{rule.zoneName}</p>
                  <div>
                    <label className="block text-[#9CA3AF] mb-1">Base Fee (PKR)</label>
                    <input
                      type="number"
                      value={rule.baseFeePkr}
                      onChange={(e) => {
                        const next = [...deliveryRules];
                        next[idx] = { ...rule, baseFeePkr: Number(e.target.value) };
                        setDeliveryRules(next);
                      }}
                      className="w-full bg-[#151B23] border border-white/15 rounded-lg px-3 py-2 font-mono-num text-[#F3F4F6]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#9CA3AF] mb-1">Free Delivery Min (PKR)</label>
                    <input
                      type="number"
                      value={rule.freeDeliveryMinPkr}
                      onChange={(e) => {
                        const next = [...deliveryRules];
                        next[idx] = { ...rule, freeDeliveryMinPkr: Number(e.target.value) };
                        setDeliveryRules(next);
                      }}
                      className="w-full bg-[#151B23] border border-white/15 rounded-lg px-3 py-2 font-mono-num text-[#F3F4F6]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#9CA3AF] mb-1">COD Max Order (PKR)</label>
                    <input
                      type="number"
                      value={rule.codMaxOrderPkr}
                      onChange={(e) => {
                        const next = [...deliveryRules];
                        next[idx] = { ...rule, codMaxOrderPkr: Number(e.target.value) };
                        setDeliveryRules(next);
                      }}
                      className="w-full bg-[#151B23] border border-white/15 rounded-lg px-3 py-2 font-mono-num text-[#F3F4F6]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#151B23] border border-white/10 rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-[#F3F4F6]">Homepage Banners, Contact &amp; Policies</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-[#9CA3AF] mb-1">Hero Headline</label>
                <input
                  value={siteContent.heroHeadline}
                  onChange={(e) => setSiteContent({ ...siteContent, heroHeadline: e.target.value })}
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm text-[#F3F4F6]"
                />
              </div>
              <div>
                <label className="block text-[#9CA3AF] mb-1">Top Promo Banner Text</label>
                <input
                  value={siteContent.promoBannerText}
                  onChange={(e) => setSiteContent({ ...siteContent, promoBannerText: e.target.value })}
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm text-[#F3F4F6]"
                />
              </div>
              <div>
                <label className="block text-[#9CA3AF] mb-1">Support Phone</label>
                <input
                  value={siteContent.supportPhone}
                  onChange={(e) => setSiteContent({ ...siteContent, supportPhone: e.target.value })}
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm text-[#F3F4F6]"
                />
              </div>
              <div>
                <label className="block text-[#9CA3AF] mb-1">Support Email</label>
                <input
                  value={siteContent.supportEmail}
                  onChange={(e) => setSiteContent({ ...siteContent, supportEmail: e.target.value })}
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm text-[#F3F4F6]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-[#9CA3AF] mb-1">Return Policy Summary</label>
              <textarea
                rows={2}
                value={siteContent.returnPolicySummary}
                onChange={(e) => setSiteContent({ ...siteContent, returnPolicySummary: e.target.value })}
                className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-xs text-[#F3F4F6]"
              />
            </div>

            <button
              type="button"
              onClick={handleSaveDeliveryAndContent}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-xs font-semibold"
            >
              <Check className="w-4 h-4" />
              <span>Save Settings &amp; Delivery Rules</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB: SUPPORT & STAFF */}
      {tab === 'support' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-[#151B23] border border-white/10 rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#F3F4F6]">
              Customer Contact, Return &amp; Complaint Requests ({tickets.length})
            </h2>
            {tickets.length === 0 ? (
              <p className="text-xs text-[#9CA3AF]">No support tickets logged yet.</p>
            ) : (
              <div className="space-y-3">
                {tickets.map((t) => (
                  <div key={t.id} className="bg-[#0B0F14] border border-white/10 rounded-xl p-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#B6FF3B]">
                        {t.type} · {t.name} ({t.phone})
                      </span>
                      <select
                        value={t.status}
                        onChange={async (e) => {
                          await apiRequest(`/api/admin/support/${t.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ status: e.target.value }),
                          });
                          await loadDashboard();
                          showToast('Ticket status updated');
                        }}
                        className="bg-[#151B23] border border-white/15 rounded px-2 py-1 text-xs text-[#F3F4F6]"
                      >
                        <option value="Open">Open</option>
                        <option value="In Review">In Review</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </div>
                    {t.orderNumber && (
                      <p className="font-mono-num text-[#22D3EE]">Order: {t.orderNumber}</p>
                    )}
                    <p className="text-[#D1D5DB]">{t.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {isAdmin && (
            <div className="lg:col-span-5 bg-[#151B23] border border-white/10 rounded-xl p-5 space-y-4 h-fit">
              <h2 className="text-sm font-semibold text-[#F3F4F6] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#22D3EE]" />
                <span>Order Staff Accounts</span>
              </h2>
              <form onSubmit={handleCreateStaff} className="space-y-3 text-xs">
                <input
                  required
                  placeholder="Staff Name"
                  value={staffForm.name}
                  onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-[#F3F4F6]"
                />
                <input
                  required
                  type="email"
                  placeholder="Staff Email"
                  value={staffForm.email}
                  onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-[#F3F4F6]"
                />
                <input
                  required
                  type="password"
                  minLength={6}
                  placeholder="Password (min 6 chars)"
                  value={staffForm.password}
                  onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-[#F3F4F6]"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-lg bg-[#B6FF3B] text-[#0B0F14] font-semibold"
                >
                  Create Order Staff Account
                </button>
              </form>
              <div className="pt-3 border-t border-white/10 divide-y divide-white/10 text-xs">
                {staffList.map((s) => (
                  <div key={s.id} className="py-2 flex justify-between">
                    <span className="text-[#F3F4F6]">{s.name}</span>
                    <span className="text-[#9CA3AF]">
                      {s.email} ({s.role})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Order Edit Modal */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={handleSaveOrderEdit}
            className="bg-[#151B23] border border-white/15 rounded-2xl max-w-md w-full p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-bold text-[#F3F4F6]">
              Update Order {editingOrder.orderNumber}
            </h3>
            <div className="text-xs space-y-3">
              <div>
                <label className="block text-[#9CA3AF] mb-1">Fulfilment Status</label>
                <select
                  value={orderEditForm.status}
                  onChange={(e) =>
                    setOrderEditForm({ ...orderEditForm, status: e.target.value as OrderStatus })
                  }
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm text-[#F3F4F6]"
                >
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              {isAdmin && (
                <div>
                  <label className="block text-[#9CA3AF] mb-1">Payment Status</label>
                  <select
                    value={orderEditForm.paymentStatus}
                    onChange={(e) =>
                      setOrderEditForm({
                        ...orderEditForm,
                        paymentStatus: e.target.value as Order['paymentStatus'],
                      })
                    }
                    className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm text-[#F3F4F6]"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Paid">Paid</option>
                    <option value="Failed">Failed</option>
                    <option value="Refunded">Refunded</option>
                  </select>
                </div>
              )}
              <div>
                <label className="block text-[#9CA3AF] mb-1">Courier Partner</label>
                <select
                  value={orderEditForm.courier}
                  onChange={(e) => setOrderEditForm({ ...orderEditForm, courier: e.target.value })}
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm text-[#F3F4F6]"
                >
                  {COURIERS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[#9CA3AF] mb-1">Tracking Number</label>
                <input
                  value={orderEditForm.trackingNumber}
                  onChange={(e) =>
                    setOrderEditForm({ ...orderEditForm, trackingNumber: e.target.value })
                  }
                  placeholder="TCS-9940218"
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm font-mono-num text-[#F3F4F6]"
                />
              </div>
              <div>
                <label className="block text-[#9CA3AF] mb-1">Dispatch Date</label>
                <input
                  type="date"
                  value={orderEditForm.dispatchDate}
                  onChange={(e) =>
                    setOrderEditForm({ ...orderEditForm, dispatchDate: e.target.value })
                  }
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm font-mono-num text-[#F3F4F6]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="px-4 py-2 rounded-lg border border-white/15 text-xs text-[#D1D5DB]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-xs font-semibold"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add / Edit Product Modal */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto" role="dialog" aria-modal="true">
          <form
            onSubmit={handleSaveProduct}
            className="bg-[#151B23] border border-white/15 rounded-2xl max-w-2xl w-full p-6 space-y-4 my-8"
          >
            <h3 className="font-display text-lg font-bold text-[#F3F4F6]">
              {editingProductId ? 'Edit Product' : 'Add New Equipment'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[#9CA3AF] mb-1">Product Name *</label>
                <input
                  required
                  value={prodForm.name}
                  onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm text-[#F3F4F6]"
                />
              </div>
              <div>
                <label className="block text-[#9CA3AF] mb-1">SKU *</label>
                <input
                  required
                  value={prodForm.sku}
                  onChange={(e) => setProdForm({ ...prodForm, sku: e.target.value.toUpperCase() })}
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm font-mono-num text-[#F3F4F6]"
                />
              </div>
              <div>
                <label className="block text-[#9CA3AF] mb-1">Category</label>
                <select
                  value={prodForm.category}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, category: e.target.value as ProductCategory })
                  }
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm text-[#F3F4F6]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[#9CA3AF] mb-1">Brand *</label>
                <input
                  required
                  value={prodForm.brand}
                  onChange={(e) => setProdForm({ ...prodForm, brand: e.target.value })}
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm text-[#F3F4F6]"
                />
              </div>
              <div>
                <label className="block text-[#9CA3AF] mb-1">Selling Price (PKR) *</label>
                <input
                  required
                  type="number"
                  min={1}
                  value={prodForm.pricePkr}
                  onChange={(e) => setProdForm({ ...prodForm, pricePkr: e.target.value })}
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm font-mono-num text-[#F3F4F6]"
                />
              </div>
              <div>
                <label className="block text-[#9CA3AF] mb-1">Compare-at Price (Optional PKR)</label>
                <input
                  type="number"
                  min={0}
                  value={prodForm.compareAtPricePkr}
                  onChange={(e) => setProdForm({ ...prodForm, compareAtPricePkr: e.target.value })}
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm font-mono-num text-[#F3F4F6]"
                />
              </div>
              <div>
                <label className="block text-[#9CA3AF] mb-1">Stock Quantity *</label>
                <input
                  required
                  type="number"
                  min={0}
                  value={prodForm.stock}
                  onChange={(e) => setProdForm({ ...prodForm, stock: e.target.value })}
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm font-mono-num text-[#F3F4F6]"
                />
              </div>
              <div>
                <label className="block text-[#9CA3AF] mb-1">Parcel Size</label>
                <select
                  value={prodForm.parcelSize}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, parcelSize: e.target.value as ParcelSize })
                  }
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm text-[#F3F4F6]"
                >
                  <option value="small">Small</option>
                  <option value="medium">Medium</option>
                  <option value="heavy">Heavy Freight</option>
                </select>
              </div>
              <div>
                <label className="block text-[#9CA3AF] mb-1">Weight (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={prodForm.weightKg}
                  onChange={(e) => setProdForm({ ...prodForm, weightKg: e.target.value })}
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm font-mono-num text-[#F3F4F6]"
                />
              </div>
              <div>
                <label className="block text-[#9CA3AF] mb-1">Image URL</label>
                <input
                  value={prodForm.imageUrl}
                  onChange={(e) => setProdForm({ ...prodForm, imageUrl: e.target.value })}
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm text-[#F3F4F6]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-[#9CA3AF] mb-1">Description</label>
              <textarea
                rows={2}
                value={prodForm.description}
                onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
                className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-xs text-[#F3F4F6]"
              />
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-[#D1D5DB]">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={prodForm.isActive}
                  onChange={(e) => setProdForm({ ...prodForm, isActive: e.target.checked })}
                  className="accent-[#B6FF3B]"
                />
                <span>Active</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={prodForm.isFeatured}
                  onChange={(e) => setProdForm({ ...prodForm, isFeatured: e.target.checked })}
                  className="accent-[#B6FF3B]"
                />
                <span>Featured</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={prodForm.isBestSeller}
                  onChange={(e) => setProdForm({ ...prodForm, isBestSeller: e.target.checked })}
                  className="accent-[#B6FF3B]"
                />
                <span>Best Seller</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-white/15 text-xs text-[#D1D5DB]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-xs font-semibold"
              >
                {editingProductId ? 'Save Changes' : 'Create Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
