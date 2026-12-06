import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, setAuthToken } from '../lib/api';
import type {
  CartItem,
  DeliveryZoneRule,
  Product,
  ProductCategory,
  QuoteBreakdown,
  SiteContent,
  User,
} from '../types';

export interface ActiveCouponHint {
  code: string;
  type: 'percent' | 'flat';
  value: number;
  minOrderPkr: number;
  expiresAt: string;
}

export interface StorefrontPayload {
  siteContent: SiteContent;
  categories: ProductCategory[];
  brands: string[];
  productTypes: string[];
  cities: string[];
  deliveryRules: DeliveryZoneRule[];
  featured: Product[];
  bestSellers: Product[];
  newArrivals: Product[];
  deals: Product[];
  activeCoupons: ActiveCouponHint[];
}

interface StoreContextValue {
  route: string;
  navigate: (to: string) => void;
  storefront: StorefrontPayload | null;
  loadingStorefront: boolean;
  refreshStorefront: () => Promise<void>;
  user: User | null;
  setSession: (token: string, user: User) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  cart: CartItem[];
  cartCount: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  selectedCity: string;
  setSelectedCity: (city: string) => void;
  couponCode: string;
  setCouponCode: (code: string) => void;
  quote: QuoteBreakdown | null;
  quoteLoading: boolean;
  refreshQuote: (items?: CartItem[], city?: string, code?: string) => Promise<QuoteBreakdown | null>;
  addToCart: (productId: string, quantity?: number, openDrawer?: boolean) => void;
  updateCartQty: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
}

const GUEST_CART_KEY = 'neonfit_guest_cart_v1';

const StoreContext = createContext<StoreContextValue | null>(null);

function readGuestCart(): CartItem[] {
  try {
    const raw = sessionStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGuestCart(items: CartItem[]) {
  try {
    sessionStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<string>(() => window.location.pathname + window.location.search);
  const [storefront, setStorefront] = useState<StorefrontPayload | null>(null);
  const [loadingStorefront, setLoadingStorefront] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [cart, setCart] = useState<CartItem[]>(() => readGuestCart());
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedCity, setSelectedCity] = useState('Lahore');
  const [couponCode, setCouponCode] = useState('');
  const [quote, setQuote] = useState<QuoteBreakdown | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const navigate = useCallback((to: string) => {
    if (to === window.location.pathname + window.location.search) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.history.pushState({}, '', to);
    setRoute(to);
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const refreshStorefront = useCallback(async () => {
    try {
      const data = await apiRequest<StorefrontPayload>('/api/storefront');
      setStorefront(data);
    } finally {
      setLoadingStorefront(false);
    }
  }, []);

  useEffect(() => {
    refreshStorefront();
  }, [refreshStorefront]);

  const persistCart = useCallback(
    async (nextCart: CartItem[], activeUser: User | null) => {
      if (activeUser && activeUser.role === 'customer') {
        try {
          await apiRequest<{ items: CartItem[] }>('/api/account/cart', {
            method: 'PUT',
            body: JSON.stringify({ items: nextCart }),
          });
        } catch {
          // fallback silently if token expired
        }
      } else {
        writeGuestCart(nextCart);
      }
    },
    []
  );

  const setSession = useCallback(
    async (token: string, nextUser: User) => {
      setAuthToken(token);
      setUser(nextUser);
      if (nextUser.role === 'customer') {
        try {
          const remote = await apiRequest<{ items: CartItem[] }>('/api/account/cart');
          const guest = readGuestCart();
          const mergedMap = new Map<string, number>();
          for (const item of remote.items) mergedMap.set(item.productId, item.quantity);
          for (const item of guest) {
            mergedMap.set(item.productId, (mergedMap.get(item.productId) || 0) + item.quantity);
          }
          const merged = Array.from(mergedMap.entries()).map(([productId, quantity]) => ({
            productId,
            quantity,
          }));
          setCart(merged);
          writeGuestCart([]);
          await apiRequest('/api/account/cart', {
            method: 'PUT',
            body: JSON.stringify({ items: merged }),
          });
        } catch {
          // keep current cart
        }
      }
    },
    []
  );

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    setCart([]);
    writeGuestCart([]);
    showToast('Signed out');
  }, [showToast]);

  const refreshUser = useCallback(async () => {
    try {
      const res = await apiRequest<{ user: User }>('/api/auth/me');
      setUser(res.user);
    } catch {
      // ignore
    }
  }, []);

  const refreshQuote = useCallback(
    async (itemsArg?: CartItem[], cityArg?: string, codeArg?: string): Promise<QuoteBreakdown | null> => {
      const targetItems = itemsArg ?? cart;
      const targetCity = cityArg ?? selectedCity;
      const targetCode = codeArg ?? couponCode;

      if (targetItems.length === 0) {
        const emptyQuote: QuoteBreakdown = {
          items: [],
          subtotalPkr: 0,
          discountPkr: 0,
          appliedCouponCode: null,
          couponError: null,
          deliveryFeePkr: 0,
          freeDeliveryApplied: false,
          totalPkr: 0,
          totalWeightKg: 0,
          maxParcelSize: 'small',
          estimatedDeliveryRange: '2–4 business days',
          codAvailable: true,
          codRestrictionReason: null,
          warnings: [],
        };
        setQuote(emptyQuote);
        return emptyQuote;
      }

      setQuoteLoading(true);
      try {
        const res = await apiRequest<QuoteBreakdown>('/api/cart/quote', {
          method: 'POST',
          body: JSON.stringify({
            items: targetItems,
            city: targetCity,
            couponCode: targetCode,
          }),
        });
        setQuote(res);
        return res;
      } catch {
        return null;
      } finally {
        setQuoteLoading(false);
      }
    },
    [cart, selectedCity, couponCode]
  );

  useEffect(() => {
    refreshQuote(cart, selectedCity, couponCode);
  }, [cart, selectedCity, couponCode, refreshQuote]);

  const addToCart = useCallback(
    (productId: string, quantity = 1, openDrawer = true) => {
      setCart((prev) => {
        const existing = prev.find((i) => i.productId === productId);
        const next = existing
          ? prev.map((i) =>
              i.productId === productId ? { ...i, quantity: i.quantity + quantity } : i
            )
          : [...prev, { productId, quantity }];
        void persistCart(next, user);
        return next;
      });
      if (openDrawer) setCartOpen(true);
      showToast('Added to cart');
    },
    [persistCart, user, showToast]
  );

  const updateCartQty = useCallback(
    (productId: string, quantity: number) => {
      setCart((prev) => {
        const next =
          quantity <= 0
            ? prev.filter((i) => i.productId !== productId)
            : prev.map((i) => (i.productId === productId ? { ...i, quantity } : i));
        void persistCart(next, user);
        return next;
      });
    },
    [persistCart, user]
  );

  const removeFromCart = useCallback(
    (productId: string) => {
      setCart((prev) => {
        const next = prev.filter((i) => i.productId !== productId);
        void persistCart(next, user);
        return next;
      });
    },
    [persistCart, user]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    setCouponCode('');
    void persistCart([], user);
  }, [persistCart, user]);

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        route,
        navigate,
        storefront,
        loadingStorefront,
        refreshStorefront,
        user,
        setSession,
        logout,
        refreshUser,
        cart,
        cartCount,
        cartOpen,
        setCartOpen,
        selectedCity,
        setSelectedCity,
        couponCode,
        setCouponCode,
        quote,
        quoteLoading,
        refreshQuote,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        toastMessage,
        showToast,
        searchOpen,
        setSearchOpen,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
