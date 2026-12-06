import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Minus, Plus, ShieldCheck, ShoppingBag, Truck, ZoomIn, X } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatPkr } from '../lib/format';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types';
import { EquipmentVisual } from '../components/EquipmentVisual';
import { ProductCard } from '../components/ProductCard';

export function ProductDetailPage({ productId }: { productId: string }) {
  const { navigate, addToCart } = useStore();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      setSelectedImage(0);
      setQuantity(1);
      try {
        const res = await apiRequest<{ product: Product; related: Product[] }>(
          `/api/products/${encodeURIComponent(productId)}`
        );
        if (active) {
          setProduct(res.product);
          setRelated(res.related);
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load product');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [productId]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 aspect-[4/3] rounded-2xl bg-[#151B23] animate-pulse" />
          <div className="lg:col-span-5 h-96 rounded-2xl bg-[#151B23] animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#F3F4F6]">Product unavailable</h1>
        <p className="text-sm text-[#9CA3AF] mt-2">{error || 'This item is no longer active.'}</p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-6 px-5 py-2.5 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-sm font-semibold"
        >
          Back to Shop
        </button>
      </div>
    );
  }

  const inStock = product.stock > 0;
  const images = product.images.length > 0 ? product.images : [''];
  const activeSrc = images[selectedImage] || images[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <button
        type="button"
        onClick={() => navigate('/shop')}
        className="inline-flex items-center gap-1.5 text-sm text-[#9CA3AF] hover:text-[#F3F4F6] mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Equipment</span>
      </button>

      {/* Contiguous Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left: Sticky Gallery */}
        <div className="lg:col-span-7 space-y-3 lg:sticky lg:top-24">
          <div className="relative aspect-[4/3] bg-[#151B23] border border-white/10 rounded-2xl overflow-hidden group">
            <EquipmentVisual
              src={activeSrc}
              alt={product.name}
              category={product.category}
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Zoom product image"
              className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0B0F14]/85 border border-white/15 text-xs font-medium text-[#F3F4F6] hover:border-[#B6FF3B] transition-colors"
            >
              <ZoomIn className="w-3.5 h-3.5" />
              <span>Inspect</span>
            </button>
          </div>

          {images.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImage(idx)}
                  className={`w-24 aspect-[4/3] rounded-lg overflow-hidden border transition-all shrink-0 ${
                    selectedImage === idx
                      ? 'border-[#B6FF3B]'
                      : 'border-white/10 opacity-70 hover:opacity-100'
                  }`}
                >
                  <EquipmentVisual src={img} alt={`${product.name} view ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Purchase & Spec Panel */}
        <div className="lg:col-span-5 bg-[#151B23] border border-white/10 rounded-2xl p-6 sm:p-8 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#9CA3AF]">
              <span>{product.category}</span>
              <span aria-hidden="true">·</span>
              <span>{product.brand}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">SKU {product.sku}</span>
            </div>

            <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#F3F4F6] leading-tight">
              {product.name}
            </h1>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="font-mono-num text-2xl font-bold text-[#B6FF3B]">
                {formatPkr(product.pricePkr)}
              </span>
              {product.compareAtPricePkr && product.compareAtPricePkr > product.pricePkr && (
                <span className="font-mono-num text-sm text-[#6B7280] line-through">
                  {formatPkr(product.compareAtPricePkr)}
                </span>
              )}
            </div>

            <p className="mt-2 text-xs font-medium">
              {inStock ? (
                <span className="text-[#22D3EE] inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5" />
                  In Stock ({product.stock} units ready to dispatch)
                </span>
              ) : (
                <span className="text-rose-400">Currently Out of Stock</span>
              )}
            </p>
          </div>

          <p className="text-sm text-[#D1D5DB] leading-relaxed">{product.description}</p>

          {/* Quantity & Add to Cart */}
          <div className="space-y-3 pt-2 border-t border-white/10">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-white/15 rounded-lg bg-[#0B0F14]">
                <button
                  type="button"
                  disabled={!inStock || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="px-3 py-2.5 text-[#D1D5DB] hover:text-[#F3F4F6] disabled:opacity-40"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-mono-num text-sm px-3 text-[#F3F4F6]">{quantity}</span>
                <button
                  type="button"
                  disabled={!inStock || quantity >= product.stock}
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  aria-label="Increase quantity"
                  className="px-3 py-2.5 text-[#D1D5DB] hover:text-[#F3F4F6] disabled:opacity-40"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={!inStock}
                onClick={() => addToCart(product.id, quantity, true)}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-sm font-semibold hover:bg-[#c8ff66] disabled:bg-[#1B222C] disabled:text-[#6B7280] disabled:cursor-not-allowed transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{inStock ? 'Add to Cart' : 'Out of Stock'}</span>
              </button>
            </div>

            {inStock && (
              <button
                type="button"
                onClick={() => {
                  addToCart(product.id, quantity, false);
                  navigate('/checkout');
                }}
                className="w-full py-2.5 rounded-lg border border-white/15 text-sm font-medium text-[#F3F4F6] hover:bg-[#1B222C] transition-colors"
              >
                Proceed Directly to Checkout
              </button>
            )}
          </div>

          {/* Delivery & Warranty Info */}
          <div className="space-y-3 pt-4 border-t border-white/10 text-xs text-[#9CA3AF]">
            <div className="flex items-start gap-2.5">
              <Truck className="w-4 h-4 text-[#22D3EE] shrink-0 mt-0.5" />
              <div>
                <p className="text-[#F3F4F6] font-medium">Delivery &amp; Freight Notes</p>
                <p className="mt-0.5 leading-relaxed">
                  {product.deliveryRestrictions}. Weight: {product.weightKg} kg · Dimensions: {product.dimensions}.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#B6FF3B] shrink-0 mt-0.5" />
              <div>
                <p className="text-[#F3F4F6] font-medium">Warranty &amp; Returns</p>
                <p className="mt-0.5 leading-relaxed">
                  {product.warranty}. Eligible for 7-day unused return/exchange under store policy.
                </p>
              </div>
            </div>
          </div>

          {/* Technical Specifications */}
          <div className="pt-4 border-t border-white/10">
            <h2 className="text-sm font-semibold text-[#F3F4F6] mb-3">Specifications</h2>
            <dl className="divide-y divide-white/10 text-xs">
              {Object.entries(product.specifications).map(([k, v]) => (
                <div key={k} className="py-2 flex justify-between gap-4">
                  <dt className="text-[#9CA3AF]">{k}</dt>
                  <dd className="text-[#F3F4F6] text-right font-medium">{v}</dd>
                </div>
              ))}
              <div className="py-2 flex justify-between gap-4">
                <dt className="text-[#9CA3AF]">Shipping Weight</dt>
                <dd className="font-mono-num text-[#F3F4F6] text-right">{product.weightKg} kg</dd>
              </div>
              <div className="py-2 flex justify-between gap-4">
                <dt className="text-[#9CA3AF]">Parcel Tier</dt>
                <dd className="text-[#F3F4F6] text-right capitalize">{product.parcelSize}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-16 pt-10 border-t border-white/10">
          <h2 className="font-display text-2xl font-bold text-[#F3F4F6] mb-6">
            Related Equipment
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Zoom Lightbox Modal */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoom view"
            className="absolute top-5 right-5 p-2.5 rounded-lg bg-[#151B23] text-[#F3F4F6] border border-white/15"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="max-w-4xl w-full aspect-[4/3] rounded-2xl overflow-hidden bg-[#151B23] border border-white/10" onClick={(e) => e.stopPropagation()}>
            <EquipmentVisual src={activeSrc} alt={product.name} className="w-full h-full object-contain" />
          </div>
        </div>
      )}
    </div>
  );
}
