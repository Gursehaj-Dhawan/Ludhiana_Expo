import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Heart,
  MapPin,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import type {
  Hall,
  IndustrialEvent,
  IndustryPublic,
  PlatformStats,
  Product,
} from '../../shared/types';
import { MediaVisual } from '../ui/MediaVisual';
import { AnimatedCounter } from '../ui/MotionPrimitives';

const HERO_SLIDES = [
  {
    key: 'hero',
    kicker: 'Ludhiana, Punjab · Open 24×7 All Year',
    title: 'Industry Without Boundaries.',
    subtitle: 'Discover verified MSME manufacturers, inspect catalogues, and request direct factory quotations anytime.',
  },
  {
    key: 'steel',
    kicker: 'Hall A · Steel & Metal Cluster',
    title: 'Precision Coils & Alloy Bars.',
    subtitle: 'Connect directly with ISO-certified steel processors and bright bar units in Focal Point and GT Road.',
  },
  {
    key: 'bicycle',
    kicker: 'Hall B · Bicycle & E-Cycle Hub',
    title: 'Engineered for Global Cycling.',
    subtitle: 'Source hydroformed frames, CNC sprockets, and sealed hubs built for domestic and export markets.',
  },
];

export function HomeView() {
  const {
    navigate,
    favorites,
    toggleFavorite,
    recentlyViewedProducts,
    selectedLocation,
    setSelectedLocation,
    toast,
  } = useApp();

  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [halls, setHalls] = useState<Hall[]>([]);
  const [featuredIndustries, setFeaturedIndustries] = useState<IndustryPublic[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [events, setEvents] = useState<IndustrialEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [slideIdx, setSlideIdx] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [suggestions, setSuggestions] = useState<{
    popular: string[];
    products: { id: string; name: string; categoryName: string }[];
    industries: { id: string; companyName: string; industrialArea: string }[];
  }>({ popular: [], products: [], industries: [] });
  const searchWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      api.stats(),
      api.halls(),
      api.industries({ featured: true }),
      api.products({ sortBy: 'featured' }),
      api.events(),
    ])
      .then(([s, h, ind, prod, ev]) => {
        if (!active) return;
        setStats(s);
        setHalls(h);
        setFeaturedIndustries(ind);
        setAllProducts(prod);
        setFeaturedProducts(prod.slice(0, 8));
        setEvents(ev);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load exhibition data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Auto-advance hero banner gently
  useEffect(() => {
    const id = window.setInterval(() => {
      setSlideIdx((i) => (i + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => window.clearInterval(id);
  }, []);

  // Live debounced search suggestions
  useEffect(() => {
    const timer = window.setTimeout(() => {
      api
        .suggestions(searchQuery)
        .then(setSuggestions)
        .catch(() => undefined);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  // Close suggestions dropdown on outside click
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchFocused(false);
    navigate({ view: 'products', query: searchQuery.trim() });
  };

  const recentItems = recentlyViewedProducts
    .map((id) => allProducts.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));

  const hero = HERO_SLIDES[slideIdx];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-4 sm:pt-6 space-y-10 sm:space-y-12">
      {/* Location + Global Search Bar */}
      <section className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div ref={searchWrapRef} className="relative flex-1 max-w-3xl">
          <form onSubmit={submitSearch} className="relative flex items-center">
            <Search className="pointer-events-none absolute left-4 h-4.5 w-4.5 text-[#2563EB] dark:text-[#60A5FA]" />
            <input
              type="search"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products, factories, halls..."
              aria-label="Search products, manufacturers, industries"
              className="h-12 w-full rounded-2xl border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#111C2E] pl-11 pr-14 text-sm text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] shadow-xs focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                className="absolute right-12 flex h-9 w-9 items-center justify-center rounded-lg text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              aria-label="Open product filters"
              onClick={() => navigate({ view: 'products', query: searchQuery.trim() })}
              className="absolute right-1.5 flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF6FF] dark:bg-[#1E293B] text-[#2563EB] dark:text-[#60A5FA] hover:bg-[#DBEAFE] dark:hover:bg-[#334155] transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>
          </form>

          <AnimatePresence>
            {searchFocused &&
              (suggestions.popular.length > 0 ||
                suggestions.products.length > 0 ||
                suggestions.industries.length > 0) && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.14 }}
                  className="absolute left-0 right-0 top-14 z-30 rounded-2xl border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#111C2E] shadow-xl p-3 space-y-2"
                >
                  {suggestions.popular.length > 0 && (
                    <div>
                      <p className="px-2 pb-1.5 text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                        Popular searches
                      </p>
                      <div className="flex flex-wrap gap-1.5 px-1">
                        {suggestions.popular.map((term) => (
                          <button
                            key={term}
                            type="button"
                            onClick={() => {
                              setSearchQuery(term);
                              setSearchFocused(false);
                              navigate({ view: 'products', query: term });
                            }}
                            className="rounded-lg bg-[#F1F5F9] dark:bg-[#1E293B] px-2.5 py-1.5 text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#EFF6FF] hover:text-[#2563EB] dark:hover:bg-[#334155] cursor-pointer"
                          >
                            {term}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {suggestions.products.length > 0 && (
                    <div>
                      <p className="px-2 pb-1 text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                        Products
                      </p>
                      {suggestions.products.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setSearchFocused(false);
                            navigate({ view: 'product', entityId: p.id });
                          }}
                          className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] cursor-pointer"
                        >
                          <span className="font-medium truncate">{p.name}</span>
                          <span className="ml-3 text-xs text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap">
                            {p.categoryName}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                  {suggestions.industries.length > 0 && (
                    <div>
                      <p className="px-2 pb-1 text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                        Manufacturers
                      </p>
                      {suggestions.industries.map((i) => (
                        <button
                          key={i.id}
                          type="button"
                          onClick={() => {
                            setSearchFocused(false);
                            navigate({ view: 'stall', entityId: i.id });
                          }}
                          className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B] cursor-pointer"
                        >
                          <span className="font-medium truncate">{i.companyName}</span>
                          <span className="ml-3 text-xs text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap">
                            {i.industrialArea}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
          </AnimatePresence>
        </div>

        <label className="flex items-center gap-2 text-xs font-medium text-[#64748B] dark:text-[#94A3B8] shrink-0">
          <MapPin className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA]" />
          <span className="sr-only">Selected location</span>
          <select
            value={selectedLocation}
            onChange={(e) => {
              setSelectedLocation(e.target.value);
              toast(`Exhibition hub set to ${e.target.value}`, 'info');
            }}
            className="h-10 rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#111C2E] px-3 text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#2563EB] focus:outline-none cursor-pointer"
          >
            <option>Ludhiana, Punjab</option>
            <option>Focal Point Cluster</option>
            <option>Gill Road Industrial Belt</option>
            <option>GT Road Estate</option>
          </select>
        </label>
      </section>

      {error && (
        <div className="rounded-2xl border border-[#DC2626]/30 bg-[#FEF2F2] dark:bg-[#450A0A]/40 p-4 text-sm text-[#DC2626] dark:text-[#FCA5A5]">
          {error}
        </div>
      )}

      {/* Hero Banner Carousel */}
      <section className="relative overflow-hidden rounded-3xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#0F172A] min-h-[300px] sm:min-h-[380px] flex items-end">
        <AnimatePresence mode="wait">
          <motion.div
            key={hero.key}
            initial={{ opacity: 0.4, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0.4 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0"
          >
            <MediaVisual imageKey={hero.key} alt={hero.title} priority className="h-full w-full" />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#0B1120]/95 via-[#0F172A]/75 to-[#0F172A]/35 sm:via-[#0F172A]/55 sm:to-[#2563EB]/20"
              aria-hidden="true"
            />
          </motion.div>
        </AnimatePresence>

        <div className="relative z-10 flex w-full flex-col gap-5 p-5 sm:p-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#BAE6FD]">{hero.kicker}</p>
            <h1 className="mt-2 font-display text-2xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12]">
              {hero.title}
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-[#E2E8F0] leading-relaxed max-w-xl">
              {hero.subtitle}
            </p>
            <div className="mt-5 flex flex-row items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => navigate({ view: 'explore' })}
                className="flex h-11 items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 sm:px-5 text-xs sm:text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap cursor-pointer"
              >
                Explore Halls
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate({ view: 'register_industry' })}
                className="flex h-11 items-center rounded-xl border border-white/35 bg-white/10 backdrop-blur-md px-4 sm:px-5 text-xs sm:text-sm font-semibold text-white hover:bg-white/20 transition-colors whitespace-nowrap cursor-pointer"
              >
                Register Industry
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start lg:self-end">
            <button
              type="button"
              aria-label="Previous banner"
              onClick={() => setSlideIdx((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/25 bg-black/30 text-white hover:bg-black/50 backdrop-blur-xs cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1.5 px-1">
              {HERO_SLIDES.map((s, i) => (
                <button
                  key={s.key}
                  type="button"
                  aria-label={`Banner ${i + 1}`}
                  onClick={() => setSlideIdx(i)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    i === slideIdx ? 'w-6 bg-white' : 'w-1.5 bg-white/40'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              aria-label="Next banner"
              onClick={() => setSlideIdx((i) => (i + 1) % HERO_SLIDES.length)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/25 bg-black/30 text-white hover:bg-black/50 backdrop-blur-xs cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Platform Statistics (real live backend counts) */}
      <section aria-label="Platform statistics" className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {[
          { label: 'Registered Industries', value: stats?.registeredIndustries ?? 0, sub: 'Approved stalls' },
          { label: 'Verified Manufacturers', value: stats?.verifiedManufacturers ?? 0, sub: 'Audit cleared' },
          { label: 'Listed Products', value: stats?.listedProducts ?? 0, sub: 'Published SKUs' },
          { label: 'Exhibition Halls', value: stats?.exhibitionCategories ?? 0, sub: 'Halls A through J' },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-4 sm:p-5"
          >
            <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">{item.label}</p>
            <p className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {loading ? '—' : <AnimatedCounter value={item.value} />}
            </p>
            <p className="mt-1 text-[11px] text-[#2563EB] dark:text-[#60A5FA]">{item.sub}</p>
          </div>
        ))}
      </section>

      {/* Industrial Categories / Halls A–J */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
              Industrial Exhibition Halls
            </h2>
            <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
              Browse ten core Ludhiana manufacturing sectors · Open 24×7
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate({ view: 'explore' })}
            className="text-sm font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline whitespace-nowrap cursor-pointer"
          >
            View all halls
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 sm:gap-4">
          {(loading ? Array.from({ length: 5 }) : halls).map((hall, idx) =>
            loading ? (
              <div
                key={idx}
                className="h-44 rounded-2xl bg-[#E2E8F0]/60 dark:bg-[#1E293B]/60 animate-pulse"
              />
            ) : (
              <button
                key={(hall as Hall).id}
                type="button"
                onClick={() => navigate({ view: 'hall', entityId: (hall as Hall).id })}
                className="group overflow-hidden rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] text-left transition-all hover:border-[#2563EB]/60 hover:shadow-md cursor-pointer flex flex-col"
              >
                <div className="aspect-[4/3] w-full overflow-hidden">
                  <MediaVisual
                    imageKey={(hall as Hall).imageKey}
                    alt={(hall as Hall).shortName}
                    className="h-full w-full"
                    imgClassName="transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-3 flex flex-col gap-0.5 flex-1">
                  <p className="text-[11px] font-medium text-[#2563EB] dark:text-[#60A5FA]">
                    Hall {(hall as Hall).code}
                  </p>
                  <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] leading-snug truncate">
                    {(hall as Hall).shortName}
                  </p>
                  <p className="mt-auto pt-1 text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                    {(hall as Hall).manufacturerCount} exhibitors · {(hall as Hall).productCount} items
                  </p>
                </div>
              </button>
            )
          )}
        </div>
      </section>

      {/* Featured Industries Horizontal Rail */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
              Featured Industries
            </h2>
            <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
              Verified Ludhiana stalls · Demo listings clearly labeled
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate({ view: 'explore' })}
            className="text-sm font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline whitespace-nowrap cursor-pointer"
          >
            Browse directory
          </button>
        </div>

        <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2 lg:grid lg:grid-cols-4 lg:overflow-visible">
          {featuredIndustries.map((ind) => (
            <article
              key={ind.id}
              className="w-[280px] shrink-0 lg:w-auto overflow-hidden rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] flex flex-col"
            >
              <div className="relative aspect-[16/9] w-full overflow-hidden">
                <MediaVisual imageKey={ind.coverImageKey} alt={ind.companyName} className="h-full w-full" />
              </div>
              <div className="p-4 flex flex-1 flex-col">
                <div className="flex items-start gap-3">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white"
                    style={{ backgroundColor: ind.logoAccent }}
                    aria-hidden="true"
                  >
                    {ind.logoInitials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] leading-snug line-clamp-1">
                      {ind.companyName}
                    </h3>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {ind.verified && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#2563EB] dark:text-[#60A5FA]" />}
                      <span className="truncate">{ind.verified ? 'Verified' : 'Approved'} · Hall {ind.hallCode}</span>
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-xs text-[#64748B] dark:text-[#94A3B8] line-clamp-2">
                  {ind.tagline}
                </p>
                <p className="mt-2 text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                  {ind.industrialArea} · {ind.productCount} products
                </p>
                <button
                  type="button"
                  onClick={() => navigate({ view: 'stall', entityId: ind.id })}
                  className="mt-4 h-10 w-full rounded-xl bg-[#EFF6FF] dark:bg-[#1E293B] text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:bg-[#2563EB] hover:text-white dark:hover:bg-[#3B82F6] dark:hover:text-white transition-colors cursor-pointer"
                >
                  Visit Stall
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Featured Products Grid */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
              Featured Products
            </h2>
            <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
              Ready-to-source components and machinery
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate({ view: 'products' })}
            className="text-sm font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline whitespace-nowrap cursor-pointer"
          >
            All products
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {featuredProducts.map((p) => {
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
                    aria-label={`View ${p.name}`}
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
                    aria-label={saved ? `Remove ${p.name} from saved` : `Save ${p.name}`}
                    onClick={() => void toggleFavorite('product', p.id)}
                    className="absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-xl bg-white/90 dark:bg-[#0B1120]/85 backdrop-blur-xs text-[#0F172A] dark:text-[#F8FAFC] shadow-xs hover:scale-105 transition-transform cursor-pointer"
                  >
                    <Heart
                      className={`h-4 w-4 ${saved ? 'fill-[#DC2626] text-[#DC2626]' : ''}`}
                    />
                  </button>
                </div>
                <div className="p-3.5 flex flex-1 flex-col">
                  <p className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8] truncate">
                    {p.industryName}
                  </p>
                  <h3 className="mt-1 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] leading-snug line-clamp-2">
                    {p.name}
                  </h3>
                  <p className="mt-2 font-display text-sm font-bold text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
                    {p.priceLabel}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                    MOQ {p.moq} {p.unit} · {p.availability}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate({ view: 'product', entityId: p.id })}
                    className="mt-auto pt-3 text-left text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#2563EB] dark:hover:text-[#60A5FA] cursor-pointer"
                  >
                    View Product →
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Industrial Events */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
            Upcoming Industrial Events
          </h2>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            Exhibitions, compliance webinars, and sector launches
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-5 flex flex-col"
            >
              <p className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
                {ev.type} · {ev.dateLabel}
              </p>
              <h3 className="mt-2 font-display text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                {ev.title}
              </h3>
              <p className="mt-2 text-sm text-[#64748B] dark:text-[#94A3B8] flex-1">
                {ev.description}
              </p>
              <p className="mt-4 flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                <Calendar className="h-3.5 w-3.5 shrink-0" />
                {ev.venue}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Recently Viewed Products */}
      {recentItems.length > 0 && (
        <section className="space-y-4 pb-2">
          <h2 className="font-display text-lg font-bold tracking-tight">Recently Viewed</h2>
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
            {recentItems.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => navigate({ view: 'product', entityId: p.id })}
                className="flex w-64 shrink-0 items-center gap-3 rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-2.5 text-left hover:border-[#2563EB] cursor-pointer"
              >
                <MediaVisual imageKey={p.imageKey} alt={p.name} className="h-14 w-14 shrink-0 rounded-xl" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{p.name}</p>
                  <p className="mt-0.5 text-[11px] text-[#2563EB] dark:text-[#60A5FA] tabular-nums">{p.priceLabel}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
