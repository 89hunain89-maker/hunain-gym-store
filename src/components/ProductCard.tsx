import { ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPkr } from '../lib/format';
import type { Product } from '../types';
import { EquipmentVisual } from './EquipmentVisual';

interface ProductCardProps {
  product: Product;
  layout?: 'grid' | 'list';
}

export function ProductCard({ product, layout = 'grid' }: ProductCardProps) {
  const { navigate, addToCart } = useStore();
  const inStock = product.stock > 0;
  const lowStock = inStock && product.stock <= 5;
  const stockText = !inStock
    ? 'Out of Stock'
    : lowStock
    ? `Only ${product.stock} left`
    : 'In Stock';

  if (layout === 'list') {
    return (
      <article className="bg-[#151B23] border border-white/10 rounded-xl p-4 flex flex-col sm:flex-row gap-5 hover:border-white/20 transition-colors">
        <a
          href={`/product/${product.id}`}
          onClick={(e) => {
            e.preventDefault();
            navigate(`/product/${product.id}`);
          }}
          className="sm:w-56 aspect-[4/3] rounded-lg overflow-hidden bg-[#0B0F14] shrink-0 block"
        >
          <EquipmentVisual
            src={product.images[0]}
            alt={product.name}
            category={product.category}
            className="w-full h-full object-cover transition-transform duration-200 hover:scale-[1.03]"
          />
        </a>
        <div className="flex-1 flex flex-col justify-between min-w-0">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#9CA3AF]">
              <span>{product.category}</span>
              <span aria-hidden="true">·</span>
              <span>{product.brand}</span>
              <span aria-hidden="true">·</span>
              <span className={inStock ? 'text-[#22D3EE]' : 'text-rose-400'}>{stockText}</span>
            </div>
            <h3 className="mt-1.5 text-lg font-semibold text-[#F3F4F6] leading-snug">
              <a
                href={`/product/${product.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(`/product/${product.id}`);
                }}
                className="hover:text-[#B6FF3B] transition-colors"
              >
                {product.name}
              </a>
            </h3>
            <p className="mt-2 text-sm text-[#9CA3AF] line-clamp-2">{product.description}</p>
          </div>
          <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono-num text-base font-semibold text-[#F3F4F6]">
                {formatPkr(product.pricePkr)}
              </span>
              {product.compareAtPricePkr && product.compareAtPricePkr > product.pricePkr && (
                <span className="font-mono-num text-xs text-[#6B7280] line-through">
                  {formatPkr(product.compareAtPricePkr)}
                </span>
              )}
            </div>
            <button
              type="button"
              disabled={!inStock}
              onClick={() => addToCart(product.id, 1, true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-[#B6FF3B] text-[#0B0F14] hover:bg-[#c8ff66] disabled:bg-[#1B222C] disabled:text-[#6B7280] disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{inStock ? 'Add to Cart' : 'Sold Out'}</span>
            </button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group bg-[#151B23] border border-white/10 rounded-xl overflow-hidden flex flex-col hover:border-white/20 hover:-translate-y-0.5 transition-all duration-200">
      <a
        href={`/product/${product.id}`}
        onClick={(e) => {
          e.preventDefault();
          navigate(`/product/${product.id}`);
        }}
        className="aspect-[4/3] bg-[#0B0F14] overflow-hidden block relative"
      >
        <EquipmentVisual
          src={product.images[0]}
          alt={product.name}
          category={product.category}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </a>

      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-[#9CA3AF] truncate">
            <span>{product.category}</span>
            <span aria-hidden="true">·</span>
            <span className={inStock ? 'text-[#22D3EE]' : 'text-rose-400'}>{stockText}</span>
          </div>

          <h3 className="mt-1.5 text-[15px] font-semibold text-[#F3F4F6] leading-snug line-clamp-2">
            <a
              href={`/product/${product.id}`}
              onClick={(e) => {
                e.preventDefault();
                navigate(`/product/${product.id}`);
              }}
              className="hover:text-[#B6FF3B] transition-colors"
            >
              {product.name}
            </a>
          </h3>
        </div>

        <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="font-mono-num text-[15px] font-semibold text-[#F3F4F6] truncate">
              {formatPkr(product.pricePkr)}
            </div>
            {product.compareAtPricePkr && product.compareAtPricePkr > product.pricePkr && (
              <div className="font-mono-num text-xs text-[#6B7280] line-through">
                {formatPkr(product.compareAtPricePkr)}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={!inStock}
            onClick={() => addToCart(product.id, 1, true)}
            aria-label={`Add ${product.name} to cart`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#1B222C] text-[#F3F4F6] border border-white/10 hover:bg-[#B6FF3B] hover:text-[#0B0F14] hover:border-[#B6FF3B] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{inStock ? 'Add to Cart' : 'Sold Out'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
