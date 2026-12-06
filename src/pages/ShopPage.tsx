import { useEffect, useState } from 'react';
import { LayoutGrid, List, Search, SlidersHorizontal, X } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types';
import { ProductCard } from '../components/ProductCard';

interface ShopPageProps {
  initialDealsOnly?: boolean;
  showCategoriesHeader?: boolean;
}

export function ShopPage({ initialDealsOnly = false, showCategoriesHeader = false }: ShopPageProps) {
  const { route, storefront, navigate } = useStore();

  const params = new URLSearchParams(route.split('?')[1] || '');
  const urlCategory = params.get('category') || 'All';
  const urlQ = params.get('q') || '';

  const [q, setQ] = useState(urlQ);
  const [category, setCategory] = useState(urlCategory);
  const [brand, setBrand] = useState('All');
  const [productType, setProductType] = useState('All');
  const [availability, setAvailability] = useState('all');
  const [dealsOnly, setDealsOnly] = useState(initialDealsOnly);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('featured');
  const [page, setPage] = useState(1);
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setCategory(urlCategory);
    setQ(urlQ);
    setDealsOnly(initialDealsOnly);
    setPage(1);
  }, [urlCategory, urlQ, initialDealsOnly]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const sp = new URLSearchParams();
        if (q.trim()) sp.set('q', q.trim());
        if (category !== 'All') sp.set('category', category);
        if (brand !== 'All') sp.set('brand', brand);
        if (productType !== 'All') sp.set('productType', productType);
        if (availability !== 'all') sp.set('availability', availability);
        if (dealsOnly) sp.set('deals', 'true');
        if (minPrice) sp.set('minPrice', minPrice);
        if (maxPrice) sp.set('maxPrice', maxPrice);
        sp.set('sort', sort);
        sp.set('page', String(page));
        sp.set('limit', '12');

        const data = await apiRequest<{
          products: Product[];
          total: number;
          page: number;
          totalPages: number;
        }>(`/api/products?${sp.toString()}`);

        if (active) {
          setProducts(data.products);
          setTotal(data.total);
          setTotalPages(data.totalPages);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [q, category, brand, productType, availability, dealsOnly, minPrice, maxPrice, sort, page]);

  const resetFilters = () => {
    setQ('');
    setCategory('All');
    setBrand('All');
    setProductType('All');
    setAvailability('all');
    setDealsOnly(initialDealsOnly);
    setMinPrice('');
    setMaxPrice('');
    setSort('featured');
    setPage(1);
    if (route.includes('?')) navigate('/shop');
  };

  const categories = ['All', ...(storefront?.categories || [])];
  const brands = ['All', ...(storefront?.brands || [])];
  const productTypes = ['All', ...(storefront?.productTypes || [])];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#F3F4F6]">
            {initialDealsOnly
              ? 'Deals & Markdowns'
              : showCategoriesHeader
              ? 'All Equipment Categories'
              : category !== 'All'
              ? category
              : 'Shop Equipment'}
          </h1>
          <p className="text-sm text-[#9CA3AF] mt-1">
            {total} {total === 1 ? 'item' : 'items'} available with transparent PKR pricing and nationwide courier options.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search product, SKU, brand..."
              className="w-full bg-[#151B23] border border-white/15 rounded-lg pl-9 pr-3 py-2 text-sm text-[#F3F4F6] placeholder-[#6B7280]"
            />
          </div>

          <select
            aria-label="Sort products"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="bg-[#151B23] border border-white/15 rounded-lg px-3 py-2 text-sm text-[#F3F4F6]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Sort: Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>

          <div className="inline-flex items-center bg-[#151B23] border border-white/15 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setLayout('grid')}
              aria-label="Grid view"
              className={`p-1.5 rounded-md ${
                layout === 'grid' ? 'bg-[#B6FF3B] text-[#0B0F14]' : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setLayout('list')}
              aria-label="List view"
              className={`p-1.5 rounded-md ${
                layout === 'list' ? 'bg-[#B6FF3B] text-[#0B0F14]' : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setFiltersOpen(!filtersOpen)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#151B23] border border-white/15 text-sm text-[#F3F4F6]"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filters</span>
          </button>
        </div>
      </div>

      {/* Category Quick Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto py-4 border-b border-white/10">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setCategory(cat);
              setPage(1);
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              category === cat
                ? 'bg-[#B6FF3B] text-[#0B0F14] font-semibold'
                : 'bg-[#151B23] text-[#D1D5DB] border border-white/10 hover:border-white/25'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Filter Sidebar */}
        <aside
          className={`lg:col-span-3 space-y-6 ${
            filtersOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="bg-[#151B23] border border-white/10 rounded-xl p-5 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#F3F4F6]">Filter Hardware</h2>
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs text-[#22D3EE] hover:underline"
              >
                Reset all
              </button>
            </div>

            <div>
              <label htmlFor="filter-brand" className="block text-xs text-[#9CA3AF] mb-1.5">
                Brand
              </label>
              <select
                id="filter-brand"
                value={brand}
                onChange={(e) => {
                  setBrand(e.target.value);
                  setPage(1);
                }}
                className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm text-[#F3F4F6]"
              >
                {brands.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-type" className="block text-xs text-[#9CA3AF] mb-1.5">
                Product Type
              </label>
              <select
                id="filter-type"
                value={productType}
                onChange={(e) => {
                  setProductType(e.target.value);
                  setPage(1);
                }}
                className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm text-[#F3F4F6]"
              >
                {productTypes.map((pt) => (
                  <option key={pt} value={pt}>
                    {pt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-avail" className="block text-xs text-[#9CA3AF] mb-1.5">
                Availability
              </label>
              <select
                id="filter-avail"
                value={availability}
                onChange={(e) => {
                  setAvailability(e.target.value);
                  setPage(1);
                }}
                className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3 py-2 text-sm text-[#F3F4F6]"
              >
                <option value="all">All items</option>
                <option value="in_stock">In stock only</option>
                <option value="out_of_stock">Out of stock</option>
              </select>
            </div>

            <div>
              <span className="block text-xs text-[#9CA3AF] mb-1.5">Price Range (PKR)</span>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  placeholder="Min PKR"
                  value={minPrice}
                  onChange={(e) => {
                    setMinPrice(e.target.value);
                    setPage(1);
                  }}
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-2.5 py-2 text-xs font-mono-num text-[#F3F4F6]"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Max PKR"
                  value={maxPrice}
                  onChange={(e) => {
                    setMaxPrice(e.target.value);
                    setPage(1);
                  }}
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-2.5 py-2 text-xs font-mono-num text-[#F3F4F6]"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-[#D1D5DB] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={dealsOnly}
                onChange={(e) => {
                  setDealsOnly(e.target.checked);
                  setPage(1);
                }}
                className="rounded border-white/20 bg-[#0B0F14] accent-[#B6FF3B]"
              />
              <span>On sale / discounted only</span>
            </label>
          </div>
        </aside>

        {/* Product Grid / List */}
        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-80 rounded-xl bg-[#151B23] border border-white/10 animate-pulse" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-[#151B23] border border-white/10 rounded-xl p-10 text-center">
              <p className="text-base font-semibold text-[#F3F4F6]">No equipment matched these filters</p>
              <p className="text-sm text-[#9CA3AF] mt-1">
                Try clearing your search keyword or widening the PKR price range.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-sm font-semibold"
              >
                <X className="w-4 h-4" />
                <span>Clear Filters</span>
              </button>
            </div>
          ) : (
            <>
              <div
                className={
                  layout === 'grid'
                    ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'
                    : 'space-y-4'
                }
              >
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} layout={layout} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-5">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-4 py-2 rounded-lg bg-[#151B23] border border-white/15 text-sm text-[#F3F4F6] disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="font-mono-num text-xs text-[#9CA3AF]">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-4 py-2 rounded-lg bg-[#151B23] border border-white/15 text-sm text-[#F3F4F6] disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
