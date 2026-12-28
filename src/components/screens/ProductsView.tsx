import { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Grid2X2,
  Heart,
  List,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import type { Hall, IndustryPublic, Product, ProductFilterOptions } from '../../shared/types';
import { MediaVisual } from '../ui/MediaVisual';
import { BottomSheet } from '../ui/MotionPrimitives';

export function ProductsView({ initialQuery = '' }: { initialQuery?: string }) {
  const { navigate, favorites, toggleFavorite } = useApp();
  const [halls, setHalls] = useState<Hall[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const [filters, setFilters] = useState<ProductFilterOptions>({
    search: initialQuery,
    hallId: 'all',
    verifiedOnly: false,
    material: '',
    grade: '',
    maxMoq: undefined,
    customizationOnly: false,
    sortBy: 'featured',
  });

  useEffect(() => {
    api.halls().then(setHalls).catch(() => undefined);
  }, []);

  useEffect(() => {
    setLoading(true);
    const t = window.setTimeout(() => {
      api
        .products(filters)
        .then(setProducts)
        .finally(() => setLoading(false));
    }, 150);
    return () => window.clearTimeout(t);
  }, [filters]);

  const activeFiltersCount = [
    filters.hallId && filters.hallId !== 'all',
    filters.verifiedOnly,
    filters.material,
    filters.grade,
    filters.maxMoq,
    filters.customizationOnly,
  ].filter(Boolean).length;

  const resetFilters = () =>
    setFilters({
      search: '',
      hallId: 'all',
      verifiedOnly: false,
      material: '',
      grade: '',
      maxMoq: undefined,
      customizationOnly: false,
      sortBy: 'featured',
    });

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-5 space-y-5">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
          Industrial Product Catalogue
        </h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
          Filter verified MSME products by hall, material, grade, and minimum order quantity.
        </p>
      </div>

      {/* Search + Sort + Filter Bar */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4.5 w-4.5 text-[#2563EB] dark:text-[#60A5FA]" />
          <input
            type="search"
            value={filters.search ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
            placeholder="Search coils, gears, frames, fabrics..."
            aria-label="Search industrial products"
            className="h-11 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#111C2E] pl-10 pr-4 text-sm focus:border-[#2563EB] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Sort products"
            value={filters.sortBy}
            onChange={(e) =>
              setFilters((f) => ({ ...f, sortBy: e.target.value as ProductFilterOptions['sortBy'] }))
            }
            className="h-11 rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#111C2E] px-3 text-xs font-medium cursor-pointer"
          >
            <option value="featured">Sort: Featured</option>
            <option value="views">Most Viewed</option>
            <option value="moq_asc">Lowest MOQ</option>
            <option value="price_asc">Lowest Price</option>
            <option value="newest">Newest</option>
          </select>

          <button
            type="button"
            onClick={() => setFilterSheetOpen(true)}
            className="flex h-11 items-center gap-2 rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#111C2E] px-3.5 text-xs font-semibold hover:border-[#2563EB] cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="h-4 w-4 text-[#2563EB]" />
            Filters{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ''}
          </button>

          <div className="hidden sm:flex rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#111C2E] p-1">
            <button
              type="button"
              aria-label="Grid layout"
              onClick={() => setLayout('grid')}
              className={`flex h-9 w-9 items-center justify-center rounded-lg cursor-pointer ${
                layout === 'grid' ? 'bg-[#2563EB] text-white' : 'text-[#64748B]'
              }`}
            >
              <Grid2X2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="List layout"
              onClick={() => setLayout('list')}
              className={`flex h-9 w-9 items-center justify-center rounded-lg cursor-pointer ${
                layout === 'list' ? 'bg-[#2563EB] text-white' : 'text-[#64748B]'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Category Filter Buttons */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setFilters((f) => ({ ...f, hallId: 'all' }))}
          className={`h-9 rounded-xl px-3.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            filters.hallId === 'all'
              ? 'bg-[#2563EB] text-white'
              : 'border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#111C2E] text-[#475569] dark:text-[#CBD5E1]'
          }`}
        >
          All Halls
        </button>
        {halls.map((h) => (
          <button
            key={h.id}
            type="button"
            onClick={() => setFilters((f) => ({ ...f, hallId: h.id }))}
            className={`h-9 rounded-xl px-3.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              filters.hallId === h.id
                ? 'bg-[#2563EB] text-white'
                : 'border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#111C2E] text-[#475569] dark:text-[#CBD5E1]'
            }`}
          >
            {h.shortName}
          </button>
        ))}
      </div>

      {/* Active Filter Summary */}
      {activeFiltersCount > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#64748B] dark:text-[#94A3B8]">Active filters:</span>
          {filters.verifiedOnly && (
            <button
              type="button"
              onClick={() => setFilters((f) => ({ ...f, verifiedOnly: false }))}
              className="inline-flex items-center gap-1 rounded-lg bg-[#EFF6FF] dark:bg-[#1E293B] px-2.5 py-1 font-medium text-[#2563EB] dark:text-[#60A5FA] cursor-pointer"
            >
              Verified only <X className="h-3 w-3" />
            </button>
          )}
          {filters.customizationOnly && (
            <button
              type="button"
              onClick={() => setFilters((f) => ({ ...f, customizationOnly: false }))}
              className="inline-flex items-center gap-1 rounded-lg bg-[#EFF6FF] dark:bg-[#1E293B] px-2.5 py-1 font-medium text-[#2563EB] dark:text-[#60A5FA] cursor-pointer"
            >
              Custom available <X className="h-3 w-3" />
            </button>
          )}
          {filters.maxMoq && (
            <button
              type="button"
              onClick={() => setFilters((f) => ({ ...f, maxMoq: undefined }))}
              className="inline-flex items-center gap-1 rounded-lg bg-[#EFF6FF] dark:bg-[#1E293B] px-2.5 py-1 font-medium text-[#2563EB] dark:text-[#60A5FA] cursor-pointer"
            >
              MOQ ≤ {filters.maxMoq} <X className="h-3 w-3" />
            </button>
          )}
          <button
            type="button"
            onClick={resetFilters}
            className="text-[#64748B] hover:text-[#DC2626] underline cursor-pointer ml-1"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-64 rounded-2xl bg-[#E2E8F0]/60 dark:bg-[#1E293B]/60 animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-12 text-center">
          <p className="font-display text-base font-semibold">No matching products found</p>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            Try broadening your search query or clearing active filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 h-10 rounded-xl bg-[#2563EB] px-5 text-xs font-semibold text-white cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : layout === 'grid' ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {products.map((p) => {
            const saved = favorites.products.includes(p.id);
            return (
              <article
                key={p.id}
                className="group overflow-hidden rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] flex flex-col"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden">
                  <button
                    type="button"
                    onClick={() => navigate({ view: 'product', entityId: p.id })}
                    className="h-full w-full block cursor-pointer"
                  >
                    <MediaVisual
                      imageKey={p.imageKey}
                      alt={p.name}
                      className="h-full w-full"
                      imgClassName="transition-transform duration-300 group-hover:scale-105"
                    />
                  </button>
                  <button
                    type="button"
                    aria-label={saved ? `Remove ${p.name}` : `Save ${p.name}`}
                    onClick={() => void toggleFavorite('product', p.id)}
                    className="absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-xl bg-white/90 dark:bg-[#0B1120]/85 cursor-pointer"
                  >
                    <Heart className={`h-4 w-4 ${saved ? 'fill-[#DC2626] text-[#DC2626]' : ''}`} />
                  </button>
                </div>
                <div className="p-3.5 flex flex-1 flex-col">
                  <p className="flex items-center gap-1 text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                    {p.industryVerified && <BadgeCheck className="h-3 w-3 shrink-0 text-[#2563EB]" />}
                    <span className="truncate">{p.industryName}</span>
                  </p>
                  <h2 className="mt-1 text-sm font-semibold line-clamp-2 leading-snug">{p.name}</h2>
                  <p className="mt-2 font-display text-sm font-bold text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
                    {p.priceLabel}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                    MOQ {p.moq} {p.unit} · {p.grade}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate({ view: 'product', entityId: p.id })}
                    className="mt-auto pt-3 text-left text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#2563EB] cursor-pointer"
                  >
                    View Product →
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] overflow-hidden">
          {products.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => navigate({ view: 'product', entityId: p.id })}
              className="flex w-full items-center gap-4 p-4 text-left hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/60 cursor-pointer"
            >
              <MediaVisual imageKey={p.imageKey} alt={p.name} className="h-16 w-20 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">{p.industryName} · {p.categoryName}</p>
                <h2 className="text-sm font-semibold truncate">{p.name}</h2>
                <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                  {p.material} · Grade {p.grade} · MOQ {p.moq} {p.unit}
                </p>
              </div>
              <p className="font-display text-sm font-bold text-[#2563EB] dark:text-[#60A5FA] tabular-nums whitespace-nowrap">
                {p.priceLabel}
              </p>
            </button>
          ))}
        </div>
      )}

      {/* Advanced Filter Bottom Sheet */}
      <BottomSheet
        open={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title="Advanced Product Filters"
        subtitle="Narrow results by verification status, material, grade, and MOQ"
      >
        <div className="space-y-4">
          <label className="flex items-center justify-between rounded-xl border border-[#E2E8F0] dark:border-[#334155] p-3.5 cursor-pointer">
            <span className="text-sm font-medium">Verified manufacturers only</span>
            <input
              type="checkbox"
              checked={Boolean(filters.verifiedOnly)}
              onChange={(e) => setFilters((f) => ({ ...f, verifiedOnly: e.target.checked }))}
              className="h-4.5 w-4.5 accent-[#2563EB]"
            />
          </label>
          <label className="flex items-center justify-between rounded-xl border border-[#E2E8F0] dark:border-[#334155] p-3.5 cursor-pointer">
            <span className="text-sm font-medium">Customization available</span>
            <input
              type="checkbox"
              checked={Boolean(filters.customizationOnly)}
              onChange={(e) => setFilters((f) => ({ ...f, customizationOnly: e.target.checked }))}
              className="h-4.5 w-4.5 accent-[#2563EB]"
            />
          </label>
          <div>
            <label htmlFor="flt-mat" className="block text-xs font-medium mb-1">Material contains</label>
            <input
              id="flt-mat"
              value={filters.material ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, material: e.target.value }))}
              placeholder="e.g. Steel, Aluminum, Cotton"
              className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="flt-grade" className="block text-xs font-medium mb-1">Grade contains</label>
            <input
              id="flt-grade"
              value={filters.grade ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, grade: e.target.value }))}
              placeholder="e.g. EN8, IS 513, T6"
              className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="flt-moq" className="block text-xs font-medium mb-1">Maximum MOQ</label>
            <input
              id="flt-moq"
              type="number"
              min="1"
              value={filters.maxMoq ?? ''}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  maxMoq: e.target.value ? Number(e.target.value) : undefined,
                }))
              }
              placeholder="e.g. 500"
              className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={resetFilters}
              className="h-11 flex-1 rounded-xl border border-[#E2E8F0] dark:border-[#334155] text-sm font-semibold cursor-pointer"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => setFilterSheetOpen(false)}
              className="h-11 flex-1 rounded-xl bg-[#2563EB] text-sm font-semibold text-white cursor-pointer"
            >
              Show {products.length} Results
            </button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}

export function ProductDetailView({ productId }: { productId: string }) {
  const { user, navigate, favorites, toggleFavorite, recordProductView, openAuthSheet, toast } = useApp();
  const [product, setProduct] = useState<Product | null>(null);
  const [industry, setIndustry] = useState<IndustryPublic | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [rfqOpen, setRfqOpen] = useState(false);

  useEffect(() => {
    setLoading(true);
    setActiveImgIdx(0);
    recordProductView(productId);
    api
      .productDetail(productId)
      .then((res) => {
        setProduct(res.product);
        setIndustry(res.industry);
        setRelated(res.related);
      })
      .finally(() => setLoading(false));
  }, [productId, recordProductView]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-6 space-y-4">
        <div className="h-80 rounded-3xl bg-[#E2E8F0]/60 dark:bg-[#1E293B]/60 animate-pulse" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <p className="font-semibold">Product not found.</p>
      </div>
    );
  }

  const saved = favorites.products.includes(product.id);
  const activeKey = product.galleryImageKeys[activeImgIdx] ?? product.imageKey;

  return (
    <div className="pb-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-5 space-y-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Gallery */}
          <div className="lg:col-span-6 space-y-3">
            <div className="overflow-hidden rounded-3xl border border-[#E2E8F0] dark:border-[#1E293B] aspect-[4/3]">
              <MediaVisual imageKey={activeKey} alt={product.name} priority className="h-full w-full" />
            </div>
            {product.galleryImageKeys.length > 1 && (
              <div className="flex gap-2.5">
                {product.galleryImageKeys.map((key, idx) => (
                  <button
                    key={`${key}-${idx}`}
                    type="button"
                    onClick={() => setActiveImgIdx(idx)}
                    className={`h-16 w-20 overflow-hidden rounded-xl border-2 cursor-pointer ${
                      idx === activeImgIdx
                        ? 'border-[#2563EB]'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <MediaVisual imageKey={key} alt={`View ${idx + 1}`} className="h-full w-full" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Summary & Specs */}
          <div className="lg:col-span-6 space-y-5">
            <div>
              <p className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
                {product.categoryName} · {product.subcategory}
              </p>
              <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight">
                {product.name}
              </h1>
              <p className="mt-3 font-display text-2xl font-bold text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
                {product.priceLabel}
              </p>
              <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                MOQ {product.moq} {product.unit} · {product.availability} · {product.views} views
              </p>
            </div>

            <p className="text-sm leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
              {product.description}
            </p>

            {/* Manufacturer Card */}
            {industry && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white"
                    style={{ backgroundColor: industry.logoAccent }}
                  >
                    {industry.logoInitials}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{industry.companyName}</p>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                      {industry.verified ? 'Verified · ' : ''}{industry.industrialArea}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate({ view: 'stall', entityId: industry.id })}
                  className="h-9 rounded-xl bg-[#EFF6FF] dark:bg-[#1E293B] px-3.5 text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] whitespace-nowrap cursor-pointer"
                >
                  Visit Stall
                </button>
              </div>
            )}

            {/* Technical Specification Table */}
            <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E]">
              <div className="border-b border-[#E2E8F0] dark:border-[#1E293B] px-4 py-3 text-sm font-semibold font-display">
                Technical Specifications
              </div>
              <dl className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B] text-sm">
                {[
                  { label: 'Material', value: product.material },
                  { label: 'Grade', value: product.grade },
                  { label: 'Dimensions', value: product.dimensions },
                  { label: 'Capacity', value: product.productionCapacity },
                  { label: 'Customization', value: product.customizationAvailable ? 'Available' : 'Standard Spec' },
                  ...product.specifications,
                ].map((spec) => (
                  <div key={spec.label} className="grid grid-cols-2 gap-3 px-4 py-2.5">
                    <dt className="text-[#64748B] dark:text-[#94A3B8]">{spec.label}</dt>
                    <dd className="font-medium text-right tabular-nums">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => void toggleFavorite('product', product.id)}
                className="flex h-11 items-center gap-2 rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#111C2E] px-4 text-sm font-semibold cursor-pointer"
              >
                <Heart className={`h-4 w-4 ${saved ? 'fill-[#DC2626] text-[#DC2626]' : ''}`} />
                {saved ? 'Saved' : 'Save'}
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(window.location.href).catch(() => undefined);
                  toast('Product link copied.', 'success');
                }}
                className="h-11 rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#111C2E] px-4 text-sm font-semibold cursor-pointer"
              >
                Share Product
              </button>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-display text-lg font-bold">Related Products in Hall</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {related.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => navigate({ view: 'product', entityId: r.id })}
                  className="overflow-hidden rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] text-left cursor-pointer"
                >
                  <MediaVisual imageKey={r.imageKey} alt={r.name} className="aspect-[4/3] w-full" />
                  <div className="p-3">
                    <p className="text-xs font-semibold line-clamp-1">{r.name}</p>
                    <p className="mt-1 text-xs font-bold text-[#2563EB] dark:text-[#60A5FA] tabular-nums">{r.priceLabel}</p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Sticky Bottom Bar */}
      {industry && (
        <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#E2E8F0] dark:border-[#1E293B] bg-white/95 dark:bg-[#111C2E]/95 backdrop-blur-md pb-safe">
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
            <button
              type="button"
              onClick={() => navigate({ view: 'stall', entityId: industry.id, stallTab: 'contact' })}
              className="flex h-11 flex-1 items-center justify-center rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B] text-sm font-semibold hover:border-[#2563EB] cursor-pointer"
            >
              View Contact
            </button>
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  openAuthSheet({ mode: 'login', reason: 'Sign in to submit an RFQ for this product.' });
                  return;
                }
                setRfqOpen(true);
              }}
              className="flex h-11 flex-1 items-center justify-center rounded-xl bg-[#2563EB] text-sm font-semibold text-white hover:bg-[#1D4ED8] cursor-pointer"
            >
              Request Quotation
            </button>
          </div>
        </div>
      )}

      {industry && (
        <BottomSheet
          open={rfqOpen}
          onClose={() => setRfqOpen(false)}
          title="Request Quotation"
          subtitle={product.name}
        >
          <ProductRfqInline
            industry={industry}
            product={product}
            onDone={() => {
              setRfqOpen(false);
              navigate({ view: 'enquiries', enquiriesTab: 'rfqs' });
            }}
          />
        </BottomSheet>
      )}
    </div>
  );
}

function ProductRfqInline({
  industry,
  product,
  onDone,
}: {
  industry: IndustryPublic;
  product: Product;
  onDone: () => void;
}) {
  const { toast } = useApp();
  const [quantity, setQuantity] = useState(String(product.moq));
  const [deliveryLocation, setDeliveryLocation] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('2027-02-10');
  const [specifications, setSpecifications] = useState(`${product.material} · ${product.grade}`);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.createRfq({
        type: 'direct',
        targetIndustryId: industry.id,
        hallId: industry.hallId,
        productName: product.name,
        quantity: Number(quantity),
        unit: product.unit,
        expectedDeliveryDate: deliveryDate,
        deliveryLocation,
        specifications,
      });
      toast('Direct RFQ sent to manufacturer.', 'success');
      onDone();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to send RFQ.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3.5">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="prfq-qty" className="block text-xs font-medium mb-1">Quantity ({product.unit})</label>
          <input
            id="prfq-qty"
            type="number"
            required
            min="1"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm"
          />
        </div>
        <div>
          <label htmlFor="prfq-date" className="block text-xs font-medium mb-1">Needed by</label>
          <input
            id="prfq-date"
            type="date"
            required
            value={deliveryDate}
            onChange={(e) => setDeliveryDate(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm"
          />
        </div>
      </div>
      <div>
        <label htmlFor="prfq-loc" className="block text-xs font-medium mb-1">Delivery location</label>
        <input
          id="prfq-loc"
          required
          placeholder="City, State"
          value={deliveryLocation}
          onChange={(e) => setDeliveryLocation(e.target.value)}
          className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm"
        />
      </div>
      <div>
        <label htmlFor="prfq-spec" className="block text-xs font-medium mb-1">Specifications</label>
        <textarea
          id="prfq-spec"
          rows={3}
          required
          value={specifications}
          onChange={(e) => setSpecifications(e.target.value)}
          className="w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] p-3 text-sm"
        />
      </div>
      <button
        type="submit"
        disabled={busy}
        className="h-12 w-full rounded-xl bg-[#2563EB] text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60 cursor-pointer"
      >
        {busy ? 'Sending...' : 'Submit Direct RFQ'}
      </button>
    </form>
  );
}
