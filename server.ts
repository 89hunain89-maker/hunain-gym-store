import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  extractAuth,
  hashPassword,
  requireAdmin,
  requireAuth,
  requireOrderStaff,
  signSessionToken,
  timingSafeCompareString,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';
import { getDb, persistDb, type StoreDatabase } from './server/db.ts';
import type {
  CartItem,
  Coupon,
  DeliveryZoneRule,
  Order,
  OrderStatus,
  ParcelSize,
  PaymentMethod,
  Product,
  ProductCategory,
  QuoteBreakdown,
  QuoteItem,
  SiteContent,
  SupportTicket,
} from './src/types.ts';

const VALID_CATEGORIES: ProductCategory[] = [
  'Dumbbells',
  'Barbells & Plates',
  'Benches & Racks',
  'Resistance',
  'Cardio',
  'Accessories',
  'Recovery & Mobility',
  'Home Gym',
];

const VALID_ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Dispatched',
  'In Transit',
  'Delivered',
  'Cancelled',
  'Returned',
];

function findDeliveryRule(rules: DeliveryZoneRule[], cityInput: string): DeliveryZoneRule {
  const normalized = cityInput.trim().toLowerCase();
  for (const rule of rules) {
    if (rule.cities.some((c) => c.toLowerCase() === normalized)) {
      return rule;
    }
  }
  return rules[rules.length - 1];
}

function parcelRank(size: ParcelSize): number {
  if (size === 'heavy') return 3;
  if (size === 'medium') return 2;
  return 1;
}

function calculateQuote(
  db: StoreDatabase,
  rawItems: CartItem[],
  cityInput: string,
  couponCodeInput?: string
): QuoteBreakdown {
  const warnings: string[] = [];
  const items: QuoteItem[] = [];
  let subtotalPkr = 0;
  let totalWeightKg = 0;
  let maxParcelSize: ParcelSize = 'small';

  for (const entry of rawItems) {
    if (!entry || typeof entry.productId !== 'string' || typeof entry.quantity !== 'number') {
      continue;
    }
    const requestedQty = Math.floor(entry.quantity);
    if (requestedQty <= 0) continue;

    const product = db.products.find((p) => p.id === entry.productId);
    if (!product || !product.isActive) {
      warnings.push(`One item in your cart is currently unavailable and was excluded.`);
      continue;
    }
    if (product.stock <= 0) {
      warnings.push(`${product.name} is out of stock and cannot be checked out.`);
      continue;
    }

    const finalQty = Math.min(requestedQty, product.stock);
    if (finalQty < requestedQty) {
      warnings.push(`${product.name} quantity adjusted to available stock (${product.stock}).`);
    }

    const lineTotal = product.pricePkr * finalQty;
    subtotalPkr += lineTotal;
    totalWeightKg += product.weightKg * finalQty;
    if (parcelRank(product.parcelSize) > parcelRank(maxParcelSize)) {
      maxParcelSize = product.parcelSize;
    }

    items.push({
      productId: product.id,
      sku: product.sku,
      name: product.name,
      image: product.images[0] || '',
      unitPricePkr: product.pricePkr,
      quantity: finalQty,
      lineTotalPkr: lineTotal,
      availableStock: product.stock,
      parcelSize: product.parcelSize,
      weightKg: product.weightKg,
      stockAdjusted: finalQty < requestedQty,
    });
  }

  let discountPkr = 0;
  let appliedCouponCode: string | null = null;
  let couponError: string | null = null;
  const cleanCode = couponCodeInput?.trim().toUpperCase();

  if (cleanCode) {
    const coupon = db.coupons.find((c) => c.code.toUpperCase() === cleanCode);
    const today = new Date().toISOString().slice(0, 10);
    if (!coupon || !coupon.isActive) {
      couponError = 'Discount code is invalid or inactive.';
    } else if (coupon.expiresAt < today) {
      couponError = 'This discount code has expired.';
    } else if (coupon.usedCount >= coupon.usageLimit) {
      couponError = 'This discount code has reached its usage limit.';
    } else if (subtotalPkr < coupon.minOrderPkr) {
      couponError = `Minimum order of PKR ${coupon.minOrderPkr.toLocaleString()} required for ${coupon.code}.`;
    } else {
      let eligibleSubtotal = subtotalPkr;
      if (coupon.eligibleCategories && coupon.eligibleCategories.length > 0) {
        eligibleSubtotal = items.reduce((acc, item) => {
          const prod = db.products.find((p) => p.id === item.productId);
          return prod && coupon.eligibleCategories!.includes(prod.category)
            ? acc + item.lineTotalPkr
            : acc;
        }, 0);
      }
      if (eligibleSubtotal <= 0) {
        couponError = `No items in your cart qualify for ${coupon.code}.`;
      } else {
        if (coupon.type === 'percent') {
          discountPkr = Math.round((eligibleSubtotal * coupon.value) / 100);
          if (coupon.maxDiscountPkr) {
            discountPkr = Math.min(discountPkr, coupon.maxDiscountPkr);
          }
        } else {
          discountPkr = Math.min(coupon.value, eligibleSubtotal);
        }
        appliedCouponCode = coupon.code;
      }
    }
  }

  const rule = findDeliveryRule(db.deliveryRules, cityInput || 'Lahore');
  const netAfterDiscount = Math.max(0, subtotalPkr - discountPkr);

  let deliveryFeePkr = 0;
  let freeDeliveryApplied = false;

  if (items.length > 0) {
    if (netAfterDiscount >= rule.freeDeliveryMinPkr && maxParcelSize !== 'heavy') {
      deliveryFeePkr = 0;
      freeDeliveryApplied = true;
    } else {
      const extraKg = Math.max(0, Math.ceil(totalWeightKg - 10));
      deliveryFeePkr =
        rule.baseFeePkr +
        extraKg * rule.perKgOver10FeePkr +
        (maxParcelSize === 'heavy' ? rule.heavyFreightSurchargePkr : 0);
    }
  }

  const totalPkr = netAfterDiscount + deliveryFeePkr;

  let codAvailable = rule.codSupported;
  let codRestrictionReason: string | null = null;
  if (!rule.codSupported) {
    codRestrictionReason = `Cash on Delivery is not available for ${cityInput || 'this destination'}. Please pay via card.`;
  } else if (maxParcelSize === 'heavy' && !rule.codAllowedForHeavy) {
    codAvailable = false;
    codRestrictionReason = `Heavy freight items (racks/treadmills) to ${cityInput || 'this region'} require online card payment.`;
  } else if (totalPkr > rule.codMaxOrderPkr) {
    codAvailable = false;
    codRestrictionReason = `Orders above PKR ${rule.codMaxOrderPkr.toLocaleString()} in ${rule.zoneName} require online card payment.`;
  }

  return {
    items,
    subtotalPkr,
    discountPkr,
    appliedCouponCode,
    couponError,
    deliveryFeePkr,
    freeDeliveryApplied,
    totalPkr,
    totalWeightKg: Number(totalWeightKg.toFixed(1)),
    maxParcelSize,
    estimatedDeliveryRange: rule.estimatedDays,
    codAvailable,
    codRestrictionReason,
    warnings,
  };
}

function sanitizeUser(user: StoreDatabase['users'][number]) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    createdAt: user.createdAt,
    addresses: user.addresses,
  };
}

function normalizePhone(phone: string): string {
  return phone.replace(/[\s\-()]/g, '');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));
  app.use(extractAuth);

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public Storefront Bootstrap
  app.get('/api/storefront', async (_req, res) => {
    const db = await getDb();
    const activeProducts = db.products.filter((p) => p.isActive);
    const brands = Array.from(new Set(activeProducts.map((p) => p.brand))).sort();
    const productTypes = Array.from(new Set(activeProducts.map((p) => p.productType))).sort();
    const cities = Array.from(
      new Set(db.deliveryRules.flatMap((r) => r.cities).filter((c) => c !== 'Other City'))
    ).sort();

    res.json({
      siteContent: db.siteContent,
      categories: VALID_CATEGORIES,
      brands,
      productTypes,
      cities,
      deliveryRules: db.deliveryRules,
      featured: activeProducts.filter((p) => p.isFeatured),
      bestSellers: activeProducts.filter((p) => p.isBestSeller),
      newArrivals: activeProducts.filter((p) => p.isNewArrival),
      deals: activeProducts.filter((p) => p.compareAtPricePkr && p.compareAtPricePkr > p.pricePkr),
      activeCoupons: db.coupons
        .filter((c) => c.isActive && c.usedCount < c.usageLimit)
        .map((c) => ({
          code: c.code,
          type: c.type,
          value: c.value,
          minOrderPkr: c.minOrderPkr,
          expiresAt: c.expiresAt,
        })),
    });
  });

  // Product Catalog Search & Filter
  app.get('/api/products', async (req, res) => {
    const db = await getDb();
    const q = String(req.query.q || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim();
    const brand = String(req.query.brand || '').trim();
    const productType = String(req.query.productType || '').trim();
    const availability = String(req.query.availability || '').trim();
    const dealsOnly = req.query.deals === 'true';
    const minPrice = Number(req.query.minPrice || 0);
    const maxPrice = Number(req.query.maxPrice || 0);
    const sort = String(req.query.sort || 'featured');
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(48, Math.max(1, Number(req.query.limit || 12)));

    let list = db.products.filter((p) => p.isActive);

    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.productType.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }
    if (category && category !== 'All') {
      list = list.filter((p) => p.category === category);
    }
    if (brand && brand !== 'All') {
      list = list.filter((p) => p.brand === brand);
    }
    if (productType && productType !== 'All') {
      list = list.filter((p) => p.productType === productType);
    }
    if (availability === 'in_stock') {
      list = list.filter((p) => p.stock > 0);
    } else if (availability === 'out_of_stock') {
      list = list.filter((p) => p.stock === 0);
    }
    if (dealsOnly) {
      list = list.filter((p) => p.compareAtPricePkr && p.compareAtPricePkr > p.pricePkr);
    }
    if (minPrice > 0) {
      list = list.filter((p) => p.pricePkr >= minPrice);
    }
    if (maxPrice > 0) {
      list = list.filter((p) => p.pricePkr <= maxPrice);
    }

    if (sort === 'price_asc') {
      list.sort((a, b) => a.pricePkr - b.pricePkr);
    } else if (sort === 'price_desc') {
      list.sort((a, b) => b.pricePkr - a.pricePkr);
    } else if (sort === 'newest') {
      list.sort((a, b) => (b.isNewArrival ? 1 : 0) - (a.isNewArrival ? 1 : 0) || b.createdAt.localeCompare(a.createdAt));
    } else {
      list.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0) || (b.isBestSeller ? 1 : 0) - (a.isBestSeller ? 1 : 0));
    }

    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const offset = (page - 1) * limit;
    const paginated = list.slice(offset, offset + limit);

    res.json({
      products: paginated,
      total,
      page,
      totalPages,
    });
  });

  // Single Product Detail + Related
  app.get('/api/products/:id', async (req, res) => {
    const db = await getDb();
    const product = db.products.find((p) => p.id === req.params.id && p.isActive);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const related = db.products
      .filter((p) => p.isActive && p.id !== product.id && p.category === product.category)
      .slice(0, 4);
    res.json({ product, related });
  });

  // Server-Side Cart / Checkout Quote Calculation
  app.post('/api/cart/quote', async (req, res) => {
    const db = await getDb();
    const items = Array.isArray(req.body?.items) ? (req.body.items as CartItem[]) : [];
    const city = typeof req.body?.city === 'string' ? req.body.city : 'Lahore';
    const couponCode = typeof req.body?.couponCode === 'string' ? req.body.couponCode : undefined;
    const quote = calculateQuote(db, items, city, couponCode);
    res.json(quote);
  });

  // Auth: Admin Setup Status
  app.get('/api/auth/admin-status', async (_req, res) => {
    const db = await getDb();
    const envPasscodeSet = Boolean(process.env.ADMIN_PASSCODE?.trim());
    const hasAdminAccount = db.users.some((u) => u.role === 'admin');
    res.json({
      needsSetup: !envPasscodeSet && !hasAdminAccount,
      envPasscodeMode: envPasscodeSet,
    });
  });

  // Auth: One-Time First-Run Admin Setup (when ADMIN_PASSCODE env is unset and no admin exists)
  app.post('/api/auth/admin-setup', async (req, res) => {
    const db = await getDb();
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      res.status(403).json({ error: 'Admin passcode is managed via server environment.' });
      return;
    }
    if (db.users.some((u) => u.role === 'admin')) {
      res.status(409).json({ error: 'Store owner account has already been claimed.' });
      return;
    }

    const name = String(req.body?.name || 'Store Owner').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const phone = String(req.body?.phone || '').trim();

    if (!email || !email.includes('@') || password.length < 8) {
      res.status(400).json({ error: 'Provide a valid email and a password of at least 8 characters.' });
      return;
    }
    if (db.users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const newAdmin = {
      id: `usr-${crypto.randomUUID()}`,
      name,
      email,
      phone: phone || '03000000000',
      role: 'admin' as const,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
      addresses: [],
    };
    db.users.push(newAdmin);
    await persistDb(db);

    const token = signSessionToken({
      userId: newAdmin.id,
      email: newAdmin.email,
      name: newAdmin.name,
      role: 'admin',
    });
    res.status(201).json({ token, user: sanitizeUser(newAdmin) });
  });

  // Auth: Admin Passcode Login (if ADMIN_PASSCODE env is configured)
  app.post('/api/auth/admin-login', async (req, res) => {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    const passcode = String(req.body?.passcode || '');
    if (!envPasscode) {
      res.status(400).json({ error: 'Passcode login is not configured; sign in with your admin email and password.' });
      return;
    }
    if (!timingSafeCompareString(passcode, envPasscode)) {
      res.status(401).json({ error: 'Invalid admin passcode.' });
      return;
    }
    const token = signSessionToken({
      userId: 'env-admin',
      email: 'owner@neonfit.pk',
      name: 'Store Owner',
      role: 'admin',
    });
    res.json({
      token,
      user: {
        id: 'env-admin',
        name: 'Store Owner',
        email: 'owner@neonfit.pk',
        phone: '',
        role: 'admin',
        createdAt: new Date().toISOString(),
        addresses: [],
      },
    });
  });

  // Customer Registration
  app.post('/api/auth/register', async (req, res) => {
    const db = await getDb();
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const phone = String(req.body?.phone || '').trim();
    const password = String(req.body?.password || '');

    if (!name || !email.includes('@') || !phone || password.length < 6) {
      res.status(400).json({ error: 'Name, valid email, mobile number, and 6+ character password are required.' });
      return;
    }
    if (db.users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const user = {
      id: `usr-${crypto.randomUUID()}`,
      name,
      email,
      phone,
      role: 'customer' as const,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
      addresses: [],
    };
    db.users.push(user);
    await persistDb(db);

    const token = signSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: 'customer',
    });
    res.status(201).json({ token, user: sanitizeUser(user) });
  });

  // Unified Email/Password Login (Customer, Staff, or Admin)
  app.post('/api/auth/login', async (req, res) => {
    const db = await getDb();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    const user = db.users.find((u) => u.email === email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });
    res.json({ token, user: sanitizeUser(user) });
  });

  // Forgot Password Request (Safe non-enumerating response)
  app.post('/api/auth/forgot-password', async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email || !email.includes('@')) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    res.json({
      message:
        'If an account matches this email, password reset instructions have been queued via configured support channels.',
    });
  });

  // Current Authenticated User
  app.get('/api/auth/me', requireAuth, async (req: AuthenticatedRequest, res) => {
    const db = await getDb();
    if (req.auth!.userId === 'env-admin') {
      res.json({
        user: {
          id: 'env-admin',
          name: 'Store Owner',
          email: 'owner@neonfit.pk',
          phone: db.siteContent.supportPhone,
          role: 'admin',
          createdAt: new Date().toISOString(),
          addresses: [],
        },
      });
      return;
    }
    const user = db.users.find((u) => u.id === req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({ user: sanitizeUser(user) });
  });

  // Persist Cart for Signed-In User
  app.get('/api/account/cart', requireAuth, async (req: AuthenticatedRequest, res) => {
    const db = await getDb();
    res.json({ items: db.carts[req.auth!.userId] || [] });
  });

  app.put('/api/account/cart', requireAuth, async (req: AuthenticatedRequest, res) => {
    const db = await getDb();
    const rawItems = Array.isArray(req.body?.items) ? (req.body.items as CartItem[]) : [];
    const cleanItems: CartItem[] = [];
    for (const item of rawItems) {
      if (item && typeof item.productId === 'string' && typeof item.quantity === 'number' && item.quantity > 0) {
        const prod = db.products.find((p) => p.id === item.productId && p.isActive);
        if (prod && prod.stock > 0) {
          cleanItems.push({
            productId: prod.id,
            quantity: Math.min(Math.floor(item.quantity), prod.stock),
          });
        }
      }
    }
    db.carts[req.auth!.userId] = cleanItems;
    await persistDb(db);
    res.json({ items: cleanItems });
  });

  // Customer Saved Addresses
  app.post('/api/account/addresses', requireAuth, async (req: AuthenticatedRequest, res) => {
    const db = await getDb();
    const user = db.users.find((u) => u.id === req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User profile not found.' });
      return;
    }
    const label = String(req.body?.label || 'Home').trim();
    const fullName = String(req.body?.fullName || '').trim();
    const phone = String(req.body?.phone || '').trim();
    const city = String(req.body?.city || '').trim();
    const area = String(req.body?.area || '').trim();
    const streetAddress = String(req.body?.streetAddress || '').trim();
    const landmark = String(req.body?.landmark || '').trim();
    const postalCode = String(req.body?.postalCode || '').trim();

    if (!fullName || !phone || !city || !area || !streetAddress || !postalCode) {
      res.status(400).json({ error: 'All required address fields must be provided.' });
      return;
    }

    const address = {
      id: `addr-${crypto.randomUUID()}`,
      label,
      fullName,
      phone,
      city,
      area,
      streetAddress,
      landmark,
      postalCode,
    };
    user.addresses.push(address);
    await persistDb(db);
    res.status(201).json({ addresses: user.addresses });
  });

  app.delete('/api/account/addresses/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    const db = await getDb();
    const user = db.users.find((u) => u.id === req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User profile not found.' });
      return;
    }
    user.addresses = user.addresses.filter((a) => a.id !== req.params.id);
    await persistDb(db);
    res.json({ addresses: user.addresses });
  });

  // Customer Order History
  app.get('/api/account/orders', requireAuth, async (req: AuthenticatedRequest, res) => {
    const db = await getDb();
    const orders = db.orders
      .filter((o) => o.userId === req.auth!.userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ orders });
  });

  // Checkout & Order Creation (Server-side totals, stock check, idempotent)
  app.post('/api/orders', async (req: AuthenticatedRequest, res) => {
    const db = await getDb();
    const idempotencyKey = String(req.body?.idempotencyKey || '').trim() || crypto.randomUUID();

    // Idempotent duplicate check
    const existing = db.orders.find((o) => o.idempotencyKey === idempotencyKey);
    if (existing) {
      res.json({
        order: existing,
        gatewaySessionId: existing.paymentGatewayRef?.sessionId || null,
      });
      return;
    }

    const customerName = String(req.body?.customerName || '').trim();
    const customerPhone = String(req.body?.customerPhone || '').trim();
    const customerEmail = req.body?.customerEmail ? String(req.body.customerEmail).trim() : undefined;
    const city = String(req.body?.city || '').trim();
    const area = String(req.body?.area || '').trim();
    const streetAddress = String(req.body?.streetAddress || '').trim();
    const landmark = req.body?.landmark ? String(req.body.landmark).trim() : undefined;
    const postalCode = String(req.body?.postalCode || '').trim();
    const paymentMethod = req.body?.paymentMethod as PaymentMethod;
    const couponCode = typeof req.body?.couponCode === 'string' ? req.body.couponCode : undefined;
    const rawItems = Array.isArray(req.body?.items) ? (req.body.items as CartItem[]) : [];

    // Reject any raw card payload sent to store order endpoint
    if (req.body?.cardNumber || req.body?.cvv || req.body?.pin || req.body?.pan) {
      res.status(400).json({
        error: 'Raw card details must never be transmitted to or stored by the store server.',
      });
      return;
    }

    if (!customerName || !customerPhone || !city || !area || !streetAddress || !postalCode) {
      res.status(400).json({ error: 'Please complete all required delivery address and contact fields.' });
      return;
    }
    if (!/^(\+92|0)?3[0-9]{9}$/.test(normalizePhone(customerPhone)) && normalizePhone(customerPhone).length < 10) {
      res.status(400).json({ error: 'Enter a valid Pakistani mobile number (e.g. 0300-1234567).' });
      return;
    }
    if (paymentMethod !== 'COD' && paymentMethod !== 'CARD_GATEWAY') {
      res.status(400).json({ error: 'Select a valid payment method (Cash on Delivery or Online Card Payment).' });
      return;
    }
    if (rawItems.length === 0) {
      res.status(400).json({ error: 'Your cart is empty.' });
      return;
    }

    const quote = calculateQuote(db, rawItems, city, couponCode);
    if (quote.items.length === 0) {
      res.status(400).json({ error: 'No active in-stock items remain in your cart.' });
      return;
    }
    if (quote.warnings.some((w) => w.includes('adjusted') || w.includes('out of stock') || w.includes('unavailable'))) {
      res.status(409).json({
        error: 'Cart stock or availability changed. Please review updated cart quantities.',
        quote,
      });
      return;
    }
    if (paymentMethod === 'COD' && !quote.codAvailable) {
      res.status(400).json({
        error: quote.codRestrictionReason || 'Cash on Delivery is unavailable for this order.',
      });
      return;
    }

    const now = new Date().toISOString();
    const orderNumber = `NF-2026-${db.orderSequence++}`;
    const gatewaySessionId = paymentMethod === 'CARD_GATEWAY' ? `gw_${crypto.randomUUID()}` : undefined;

    // For COD: confirm order and deduct stock immediately
    // For CARD_GATEWAY: create Pending order and wait for hosted gateway confirmation before deducting stock
    const deductNow = paymentMethod === 'COD';
    if (deductNow) {
      for (const item of quote.items) {
        const prod = db.products.find((p) => p.id === item.productId);
        if (prod) {
          prod.stock = Math.max(0, prod.stock - item.quantity);
        }
      }
      if (quote.appliedCouponCode) {
        const coupon = db.coupons.find((c) => c.code === quote.appliedCouponCode);
        if (coupon) coupon.usedCount += 1;
      }
    }

    const order: Order = {
      id: `ord-${crypto.randomUUID()}`,
      orderNumber,
      idempotencyKey,
      userId: req.auth?.userId || null,
      customerName,
      customerPhone,
      customerEmail,
      shippingAddress: {
        city,
        area,
        streetAddress,
        landmark,
        postalCode,
      },
      items: quote.items.map((i) => ({
        productId: i.productId,
        sku: i.sku,
        name: i.name,
        image: i.image,
        unitPricePkr: i.unitPricePkr,
        quantity: i.quantity,
        lineTotalPkr: i.lineTotalPkr,
      })),
      subtotalPkr: quote.subtotalPkr,
      discountPkr: quote.discountPkr,
      couponCode: quote.appliedCouponCode,
      deliveryFeePkr: quote.deliveryFeePkr,
      totalPkr: quote.totalPkr,
      paymentMethod,
      paymentStatus: 'Pending',
      paymentGatewayRef: gatewaySessionId ? { sessionId: gatewaySessionId } : undefined,
      status: paymentMethod === 'COD' ? 'Confirmed' : 'Pending',
      estimatedDeliveryRange: quote.estimatedDeliveryRange,
      stockDeducted: deductNow,
      createdAt: now,
      updatedAt: now,
    };

    db.orders.push(order);
    if (req.auth?.userId && paymentMethod === 'COD') {
      db.carts[req.auth.userId] = [];
    }
    await persistDb(db);

    res.status(201).json({
      order,
      gatewaySessionId: gatewaySessionId || null,
    });
  });

  // Hosted / Tokenized Gateway Confirmation (Never accepts or stores raw card/CVV/PIN)
  app.post('/api/payments/gateway-confirm', async (req: AuthenticatedRequest, res) => {
    const db = await getDb();
    if (req.body?.cardNumber || req.body?.cvv || req.body?.pin || req.body?.pan) {
      res.status(400).json({ error: 'Raw card details are prohibited on store servers.' });
      return;
    }

    const orderId = String(req.body?.orderId || '').trim();
    const sessionId = String(req.body?.sessionId || '').trim();
    const outcome = req.body?.outcome === 'failed' ? 'failed' : 'paid';
    const cardBrand = String(req.body?.cardBrand || 'Visa').slice(0, 24);
    const last4 = String(req.body?.last4 || '4242').replace(/\D/g, '').slice(-4) || '4242';

    const order = db.orders.find((o) => o.id === orderId);
    if (!order || order.paymentMethod !== 'CARD_GATEWAY') {
      res.status(404).json({ error: 'Gateway payment order not found.' });
      return;
    }
    if (order.paymentGatewayRef?.sessionId !== sessionId) {
      res.status(403).json({ error: 'Invalid payment gateway session reference.' });
      return;
    }
    if (order.paymentStatus === 'Paid') {
      res.json({ order });
      return;
    }

    if (outcome === 'failed') {
      order.paymentStatus = 'Failed';
      order.paymentGatewayRef = {
        ...order.paymentGatewayRef,
        cardBrand,
        last4,
        failureReason: 'Issuer declined authorization. You may safely retry payment without duplicating your order.',
      };
      order.updatedAt = new Date().toISOString();
      await persistDb(db);
      res.status(402).json({ error: order.paymentGatewayRef.failureReason, order });
      return;
    }

    // Verify stock before finalizing paid order
    for (const item of order.items) {
      const prod = db.products.find((p) => p.id === item.productId && p.isActive);
      if (!prod || prod.stock < item.quantity) {
        res.status(409).json({
          error: `Insufficient stock for ${item.name} to finalize payment.`,
        });
        return;
      }
    }

    if (!order.stockDeducted) {
      for (const item of order.items) {
        const prod = db.products.find((p) => p.id === item.productId);
        if (prod) {
          prod.stock = Math.max(0, prod.stock - item.quantity);
        }
      }
      if (order.couponCode) {
        const coupon = db.coupons.find((c) => c.code === order.couponCode);
        if (coupon) coupon.usedCount += 1;
      }
      order.stockDeducted = true;
    }

    order.paymentStatus = 'Paid';
    order.status = 'Confirmed';
    order.paymentGatewayRef = {
      ...order.paymentGatewayRef,
      cardBrand,
      last4,
      authorizedAt: new Date().toISOString(),
      failureReason: undefined,
    };
    order.updatedAt = new Date().toISOString();

    if (order.userId) {
      db.carts[order.userId] = [];
    }
    await persistDb(db);
    res.json({ order });
  });

  // Public Order Tracking by Order Number + Phone
  app.get('/api/orders/track', async (req, res) => {
    const db = await getDb();
    const orderNumber = String(req.query.orderNumber || '').trim().toUpperCase();
    const phone = normalizePhone(String(req.query.phone || '').trim());

    if (!orderNumber || !phone) {
      res.status(400).json({ error: 'Enter both your Order Number and Mobile Number.' });
      return;
    }

    const order = db.orders.find(
      (o) =>
        o.orderNumber.toUpperCase() === orderNumber &&
        normalizePhone(o.customerPhone).slice(-10) === phone.slice(-10)
    );

    if (!order) {
      res.status(404).json({ error: 'No matching order found. Verify your Order Number and mobile number.' });
      return;
    }

    res.json({ order });
  });

  // Support / Contact / Return Request
  app.post('/api/support', async (req, res) => {
    const db = await getDb();
    const type =
      req.body?.type === 'Return' || req.body?.type === 'Complaint' ? req.body.type : 'Contact';
    const name = String(req.body?.name || '').trim();
    const phone = String(req.body?.phone || '').trim();
    const email = req.body?.email ? String(req.body.email).trim() : undefined;
    const orderNumber = req.body?.orderNumber ? String(req.body.orderNumber).trim().toUpperCase() : undefined;
    const message = String(req.body?.message || '').trim();

    if (!name || !phone || !message) {
      res.status(400).json({ error: 'Name, mobile number, and message are required.' });
      return;
    }

    const ticket: SupportTicket = {
      id: `tkt-${crypto.randomUUID()}`,
      type,
      name,
      phone,
      email,
      orderNumber,
      message,
      status: 'Open',
      createdAt: new Date().toISOString(),
    };
    db.supportTickets.unshift(ticket);
    await persistDb(db);
    res.status(201).json({ ticket });
  });

  // ========================
  // ADMIN & STAFF ROUTES
  // ========================

  app.get('/api/admin/overview', requireOrderStaff, async (_req, res) => {
    const db = await getDb();
    const validOrders = db.orders.filter((o) => o.status !== 'Cancelled' && o.status !== 'Returned');
    const totalSalesPkr = validOrders.reduce((acc, o) => acc + o.totalPkr, 0);
    const lowStockProducts = db.products.filter((p) => p.isActive && p.stock <= 5);

    const salesByProduct = new Map<string, { productId: string; name: string; sku: string; units: number; revenuePkr: number }>();
    for (const order of validOrders) {
      for (const item of order.items) {
        const cur = salesByProduct.get(item.productId) || {
          productId: item.productId,
          name: item.name,
          sku: item.sku,
          units: 0,
          revenuePkr: 0,
        };
        cur.units += item.quantity;
        cur.revenuePkr += item.lineTotalPkr;
        salesByProduct.set(item.productId, cur);
      }
    }
    const topSelling = Array.from(salesByProduct.values())
      .sort((a, b) => b.units - a.units)
      .slice(0, 6);

    res.json({
      metrics: {
        totalSalesPkr,
        totalOrders: db.orders.length,
        pendingOrders: db.orders.filter((o) => o.status === 'Pending' || o.status === 'Confirmed' || o.status === 'Processing').length,
        lowStockCount: lowStockProducts.length,
        openSupportTickets: db.supportTickets.filter((t) => t.status !== 'Resolved').length,
      },
      lowStockProducts,
      topSelling,
    });
  });

  app.get('/api/admin/products', requireAdmin, async (_req, res) => {
    const db = await getDb();
    res.json({ products: db.products });
  });

  app.post('/api/admin/products', requireAdmin, async (req, res) => {
    const db = await getDb();
    const body = req.body || {};
    const name = String(body.name || '').trim();
    const sku = String(body.sku || '').trim().toUpperCase();
    const category = body.category as ProductCategory;
    const brand = String(body.brand || '').trim();
    const pricePkr = Number(body.pricePkr);
    const stock = Number(body.stock);

    if (!name || !sku || !VALID_CATEGORIES.includes(category) || !brand || isNaN(pricePkr) || pricePkr <= 0 || isNaN(stock) || stock < 0) {
      res.status(400).json({ error: 'Provide valid product name, SKU, category, brand, PKR price, and stock.' });
      return;
    }

    const newProduct: Product = {
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      name,
      sku,
      category,
      brand,
      productType: String(body.productType || category).trim(),
      description: String(body.description || '').trim(),
      specifications: typeof body.specifications === 'object' && body.specifications ? body.specifications : {},
      images: Array.isArray(body.images) && body.images.length > 0 ? body.images : ['/src/assets/images/product_dumbbells_hex_1796560308114.jpg'],
      pricePkr: Math.round(pricePkr),
      compareAtPricePkr: body.compareAtPricePkr ? Math.round(Number(body.compareAtPricePkr)) : undefined,
      stock: Math.floor(stock),
      weightKg: Number(body.weightKg || 5),
      dimensions: String(body.dimensions || 'Standard parcel').trim(),
      parcelSize: body.parcelSize === 'heavy' || body.parcelSize === 'medium' ? body.parcelSize : 'small',
      warranty: String(body.warranty || '1-year manufacturer warranty').trim(),
      deliveryRestrictions: String(body.deliveryRestrictions || 'Nationwide courier eligible').trim(),
      isActive: body.isActive !== false,
      isFeatured: Boolean(body.isFeatured),
      isBestSeller: Boolean(body.isBestSeller),
      isNewArrival: Boolean(body.isNewArrival),
      createdAt: new Date().toISOString(),
    };

    db.products.unshift(newProduct);
    await persistDb(db);
    res.status(201).json({ product: newProduct });
  });

  app.patch('/api/admin/products/:id', requireAdmin, async (req, res) => {
    const db = await getDb();
    const product = db.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const body = req.body || {};
    if (typeof body.name === 'string' && body.name.trim()) product.name = body.name.trim();
    if (typeof body.sku === 'string' && body.sku.trim()) product.sku = body.sku.trim().toUpperCase();
    if (VALID_CATEGORIES.includes(body.category)) product.category = body.category;
    if (typeof body.brand === 'string' && body.brand.trim()) product.brand = body.brand.trim();
    if (typeof body.productType === 'string' && body.productType.trim()) product.productType = body.productType.trim();
    if (typeof body.description === 'string') product.description = body.description.trim();
    if (typeof body.pricePkr === 'number' && body.pricePkr > 0) product.pricePkr = Math.round(body.pricePkr);
    if (body.compareAtPricePkr === null || body.compareAtPricePkr === 0) {
      delete product.compareAtPricePkr;
    } else if (typeof body.compareAtPricePkr === 'number' && body.compareAtPricePkr > 0) {
      product.compareAtPricePkr = Math.round(body.compareAtPricePkr);
    }
    if (typeof body.stock === 'number' && body.stock >= 0) product.stock = Math.floor(body.stock);
    if (typeof body.weightKg === 'number' && body.weightKg > 0) product.weightKg = body.weightKg;
    if (typeof body.dimensions === 'string') product.dimensions = body.dimensions;
    if (body.parcelSize === 'small' || body.parcelSize === 'medium' || body.parcelSize === 'heavy') {
      product.parcelSize = body.parcelSize;
    }
    if (typeof body.warranty === 'string') product.warranty = body.warranty;
    if (typeof body.deliveryRestrictions === 'string') product.deliveryRestrictions = body.deliveryRestrictions;
    if (Array.isArray(body.images) && body.images.length > 0) product.images = body.images;
    if (typeof body.isActive === 'boolean') product.isActive = body.isActive;
    if (typeof body.isFeatured === 'boolean') product.isFeatured = body.isFeatured;
    if (typeof body.isBestSeller === 'boolean') product.isBestSeller = body.isBestSeller;
    if (typeof body.isNewArrival === 'boolean') product.isNewArrival = body.isNewArrival;

    await persistDb(db);
    res.json({ product });
  });

  app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
    const db = await getDb();
    const product = db.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    // Archive cleanly so historical order records keep referential integrity
    product.isActive = false;
    await persistDb(db);
    res.json({ ok: true, product });
  });

  app.get('/api/admin/orders', requireOrderStaff, async (req: AuthenticatedRequest, res) => {
    const db = await getDb();
    let orders = [...db.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (req.auth!.role === 'staff') {
      // Order staff see orders assigned to them or unassigned orders
      orders = orders.filter((o) => !o.assignedStaffId || o.assignedStaffId === req.auth!.userId);
    }
    res.json({ orders });
  });

  app.patch('/api/admin/orders/:id', requireOrderStaff, async (req: AuthenticatedRequest, res) => {
    const db = await getDb();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const body = req.body || {};
    if (body.status && VALID_ORDER_STATUSES.includes(body.status)) {
      const prevStatus = order.status;
      order.status = body.status;

      // Restore stock if order transitions to Cancelled or Returned and stock was deducted
      if ((body.status === 'Cancelled' || body.status === 'Returned') && order.stockDeducted) {
        for (const item of order.items) {
          const prod = db.products.find((p) => p.id === item.productId);
          if (prod) prod.stock += item.quantity;
        }
        order.stockDeducted = false;
      } else if (
        prevStatus === 'Cancelled' &&
        body.status !== 'Cancelled' &&
        body.status !== 'Returned' &&
        !order.stockDeducted
      ) {
        for (const item of order.items) {
          const prod = db.products.find((p) => p.id === item.productId);
          if (prod) prod.stock = Math.max(0, prod.stock - item.quantity);
        }
        order.stockDeducted = true;
      }
    }

    if (req.auth!.role === 'admin' && (body.paymentStatus === 'Pending' || body.paymentStatus === 'Paid' || body.paymentStatus === 'Failed' || body.paymentStatus === 'Refunded')) {
      order.paymentStatus = body.paymentStatus;
    }
    if (typeof body.courier === 'string') order.courier = body.courier.trim();
    if (typeof body.trackingNumber === 'string') order.trackingNumber = body.trackingNumber.trim();
    if (typeof body.dispatchDate === 'string') order.dispatchDate = body.dispatchDate.trim();
    if (req.auth!.role === 'admin' && typeof body.assignedStaffId === 'string') {
      order.assignedStaffId = body.assignedStaffId || undefined;
    }

    order.updatedAt = new Date().toISOString();
    await persistDb(db);
    res.json({ order });
  });

  app.get('/api/admin/coupons', requireAdmin, async (_req, res) => {
    const db = await getDb();
    res.json({ coupons: db.coupons });
  });

  app.post('/api/admin/coupons', requireAdmin, async (req, res) => {
    const db = await getDb();
    const body = req.body || {};
    const code = String(body.code || '').trim().toUpperCase();
    const type = body.type === 'flat' ? 'flat' : 'percent';
    const value = Number(body.value);
    const minOrderPkr = Number(body.minOrderPkr || 0);
    const usageLimit = Number(body.usageLimit || 100);
    const expiresAt = String(body.expiresAt || '').trim();

    if (!code || isNaN(value) || value <= 0 || !expiresAt) {
      res.status(400).json({ error: 'Valid coupon code, discount value, and expiry date are required.' });
      return;
    }
    if (db.coupons.some((c) => c.code === code)) {
      res.status(409).json({ error: 'Coupon code already exists.' });
      return;
    }

    const coupon: Coupon = {
      id: `coup-${crypto.randomUUID().slice(0, 8)}`,
      code,
      type,
      value: Math.round(value),
      minOrderPkr: Math.max(0, Math.round(minOrderPkr)),
      maxDiscountPkr: body.maxDiscountPkr ? Math.round(Number(body.maxDiscountPkr)) : undefined,
      expiresAt,
      usageLimit: Math.max(1, Math.floor(usageLimit)),
      usedCount: 0,
      isActive: true,
    };
    db.coupons.unshift(coupon);
    await persistDb(db);
    res.status(201).json({ coupon });
  });

  app.patch('/api/admin/coupons/:id', requireAdmin, async (req, res) => {
    const db = await getDb();
    const coupon = db.coupons.find((c) => c.id === req.params.id);
    if (!coupon) {
      res.status(404).json({ error: 'Coupon not found.' });
      return;
    }
    if (typeof req.body?.isActive === 'boolean') coupon.isActive = req.body.isActive;
    if (typeof req.body?.usageLimit === 'number') coupon.usageLimit = Math.max(1, Math.floor(req.body.usageLimit));
    if (typeof req.body?.expiresAt === 'string') coupon.expiresAt = req.body.expiresAt;
    await persistDb(db);
    res.json({ coupon });
  });

  app.get('/api/admin/delivery-rules', requireAdmin, async (_req, res) => {
    const db = await getDb();
    res.json({ deliveryRules: db.deliveryRules });
  });

  app.put('/api/admin/delivery-rules', requireAdmin, async (req, res) => {
    const db = await getDb();
    if (!Array.isArray(req.body?.deliveryRules)) {
      res.status(400).json({ error: 'Invalid delivery rules payload.' });
      return;
    }
    db.deliveryRules = req.body.deliveryRules;
    await persistDb(db);
    res.json({ deliveryRules: db.deliveryRules });
  });

  app.put('/api/admin/site-content', requireAdmin, async (req, res) => {
    const db = await getDb();
    const body = req.body || {};
    const next: SiteContent = {
      ...db.siteContent,
      ...body,
    };
    db.siteContent = next;
    await persistDb(db);
    res.json({ siteContent: db.siteContent });
  });

  app.get('/api/admin/support', requireOrderStaff, async (_req, res) => {
    const db = await getDb();
    res.json({ tickets: db.supportTickets });
  });

  app.patch('/api/admin/support/:id', requireOrderStaff, async (req, res) => {
    const db = await getDb();
    const ticket = db.supportTickets.find((t) => t.id === req.params.id);
    if (!ticket) {
      res.status(404).json({ error: 'Support ticket not found.' });
      return;
    }
    if (req.body?.status === 'Open' || req.body?.status === 'In Review' || req.body?.status === 'Resolved') {
      ticket.status = req.body.status;
    }
    if (typeof req.body?.adminNote === 'string') {
      ticket.adminNote = req.body.adminNote.trim();
    }
    await persistDb(db);
    res.json({ ticket });
  });

  app.get('/api/admin/staff', requireAdmin, async (_req, res) => {
    const db = await getDb();
    res.json({
      staff: db.users.filter((u) => u.role === 'staff' || u.role === 'admin').map(sanitizeUser),
    });
  });

  app.post('/api/admin/staff', requireAdmin, async (req, res) => {
    const db = await getDb();
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const phone = String(req.body?.phone || '').trim();
    const password = String(req.body?.password || '');

    if (!name || !email.includes('@') || password.length < 6) {
      res.status(400).json({ error: 'Staff name, valid email, and 6+ character password required.' });
      return;
    }
    if (db.users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const staffMember = {
      id: `usr-${crypto.randomUUID()}`,
      name,
      email,
      phone: phone || '03000000000',
      role: 'staff' as const,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
      addresses: [],
    };
    db.users.push(staffMember);
    await persistDb(db);
    res.status(201).json({ staff: sanitizeUser(staffMember) });
  });

  // Vite Dev Middleware or Static Production Build
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`NeonFit Store server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
