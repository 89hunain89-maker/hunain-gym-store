export type UserRole = 'customer' | 'admin' | 'staff';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Dispatched'
  | 'In Transit'
  | 'Delivered'
  | 'Cancelled'
  | 'Returned';

export type PaymentMethod = 'COD' | 'CARD_GATEWAY';

export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded';

export type ParcelSize = 'small' | 'medium' | 'heavy';

export type ProductCategory =
  | 'Dumbbells'
  | 'Barbells & Plates'
  | 'Benches & Racks'
  | 'Resistance'
  | 'Cardio'
  | 'Accessories'
  | 'Recovery & Mobility'
  | 'Home Gym';

export interface Product {
  id: string;
  name: string;
  sku: string;
  category: ProductCategory;
  brand: string;
  productType: string;
  description: string;
  specifications: Record<string, string>;
  images: string[];
  pricePkr: number;
  compareAtPricePkr?: number;
  stock: number;
  weightKg: number;
  dimensions: string;
  parcelSize: ParcelSize;
  warranty: string;
  deliveryRestrictions: string;
  isActive: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface QuoteItem {
  productId: string;
  sku: string;
  name: string;
  image: string;
  unitPricePkr: number;
  quantity: number;
  lineTotalPkr: number;
  availableStock: number;
  parcelSize: ParcelSize;
  weightKg: number;
  priceChanged?: boolean;
  stockAdjusted?: boolean;
}

export interface QuoteBreakdown {
  items: QuoteItem[];
  subtotalPkr: number;
  discountPkr: number;
  appliedCouponCode: string | null;
  couponError: string | null;
  deliveryFeePkr: number;
  freeDeliveryApplied: boolean;
  totalPkr: number;
  totalWeightKg: number;
  maxParcelSize: ParcelSize;
  estimatedDeliveryRange: string;
  codAvailable: boolean;
  codRestrictionReason: string | null;
  warnings: string[];
}

export interface Address {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  city: string;
  area: string;
  streetAddress: string;
  landmark?: string;
  postalCode: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  createdAt: string;
  addresses: Address[];
}

export interface OrderItem {
  productId: string;
  sku: string;
  name: string;
  image: string;
  unitPricePkr: number;
  quantity: number;
  lineTotalPkr: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  idempotencyKey: string;
  userId: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  shippingAddress: {
    city: string;
    area: string;
    streetAddress: string;
    landmark?: string;
    postalCode: string;
  };
  items: OrderItem[];
  subtotalPkr: number;
  discountPkr: number;
  couponCode: string | null;
  deliveryFeePkr: number;
  totalPkr: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentGatewayRef?: {
    sessionId: string;
    cardBrand?: string;
    last4?: string;
    authorizedAt?: string;
    failureReason?: string;
  };
  status: OrderStatus;
  courier?: string;
  trackingNumber?: string;
  dispatchDate?: string;
  estimatedDeliveryRange: string;
  assignedStaffId?: string;
  stockDeducted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percent' | 'flat';
  value: number;
  minOrderPkr: number;
  maxDiscountPkr?: number;
  expiresAt: string;
  usageLimit: number;
  usedCount: number;
  eligibleCategories?: ProductCategory[];
  isActive: boolean;
}

export interface DeliveryZoneRule {
  id: string;
  zoneName: string;
  cities: string[];
  baseFeePkr: number;
  perKgOver10FeePkr: number;
  heavyFreightSurchargePkr: number;
  freeDeliveryMinPkr: number;
  estimatedDays: string;
  codSupported: boolean;
  codMaxOrderPkr: number;
  codAllowedForHeavy: boolean;
}

export interface SiteContent {
  storeName: string;
  heroEyebrow: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroImage: string;
  promoBannerText: string;
  promoBannerActive: boolean;
  supportPhone: string;
  supportEmail: string;
  warehouseAddress: string;
  supportHours: string;
  shippingPolicySummary: string;
  returnPolicySummary: string;
  warrantyPolicySummary: string;
  privacyPolicySummary: string;
}

export interface SupportTicket {
  id: string;
  type: 'Contact' | 'Return' | 'Complaint';
  name: string;
  phone: string;
  email?: string;
  orderNumber?: string;
  message: string;
  status: 'Open' | 'In Review' | 'Resolved';
  adminNote?: string;
  createdAt: string;
}
