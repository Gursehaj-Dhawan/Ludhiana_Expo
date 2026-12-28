import { useEffect, useState } from 'react';
import { ArrowLeft, BadgeCheck, Grid2X2, List, MapPin, Search } from 'lucide-react';
import { api } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import type { Hall, IndustryPublic } from '../../shared/types';
import { MediaVisual } from '../ui/MediaVisual';

export function ExploreView() {
  const { navigate } = useApp();
  const [halls, setHalls] = useState<Hall[]>([]);
  const [search, setSearch] = useState('');
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .halls()
      .then(setHalls)
      .finally(() => setLoading(false));
  }, []);

  const filtered = halls.filter((h) =>
    `${h.code} ${h.name} ${h.description}`.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-5 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">
            2D Digital Exhibition · Ludhiana Industrial Clusters
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Exhibition Halls A – J
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            Enter any sector hall to explore approved manufacturers and digital stalls.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#64748B]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter halls..."
              aria-label="Filter exhibition halls"
              className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#111C2E] pl-9 pr-3 text-sm focus:border-[#2563EB] focus:outline-none"
            />
          </div>
          <div className="flex rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#111C2E] p-1">
            <button
              type="button"
              aria-label="Grid view"
              onClick={() => setLayout('grid')}
              className={`flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer ${
                layout === 'grid'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              <Grid2X2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="List view"
              onClick={() => setLayout('list')}
              className={`flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer ${
                layout === 'list'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-64 rounded-2xl bg-[#E2E8F0]/60 dark:bg-[#1E293B]/60 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-10 text-center text-sm text-[#64748B] dark:text-[#94A3B8]">
          No halls match “{search}”.
        </div>
      ) : layout === 'grid' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((hall) => (
            <article
              key={hall.id}
              className="group overflow-hidden rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] flex flex-col"
            >
              <div className="aspect-[16/9] w-full overflow-hidden">
                <MediaVisual
                  imageKey={hall.imageKey}
                  alt={hall.name}
                  className="h-full w-full"
                  imgClassName="transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="p-5 flex flex-1 flex-col">
                <p className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
                  Hall {hall.code} · {hall.manufacturerCount} manufacturers · {hall.productCount} products
                </p>
                <h2 className="mt-1.5 font-display text-lg font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  {hall.shortName}
                </h2>
                <p className="mt-1.5 text-sm text-[#64748B] dark:text-[#94A3B8] flex-1">
                  {hall.description}
                </p>
                <button
                  type="button"
                  onClick={() => navigate({ view: 'hall', entityId: hall.id })}
                  className="mt-5 h-11 w-full rounded-xl bg-[#2563EB] text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors cursor-pointer"
                >
                  Explore Hall {hall.code}
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B] rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] overflow-hidden">
          {filtered.map((hall) => (
            <button
              key={hall.id}
              type="button"
              onClick={() => navigate({ view: 'hall', entityId: hall.id })}
              className="flex w-full items-center gap-4 p-4 text-left hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]/60 transition-colors cursor-pointer"
            >
              <MediaVisual imageKey={hall.imageKey} alt={hall.shortName} className="h-16 w-24 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">Hall {hall.code}</p>
                <h2 className="font-display text-base font-semibold truncate">{hall.shortName}</h2>
                <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8] line-clamp-1">{hall.description}</p>
              </div>
              <div className="hidden sm:block text-right text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums whitespace-nowrap">
                <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{hall.manufacturerCount} exhibitors</p>
                <p>{hall.productCount} products</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function HallDetailView({ hallId }: { hallId: string }) {
  const { navigate } = useApp();
  const [hall, setHall] = useState<Hall | null>(null);
  const [industries, setIndustries] = useState<IndustryPublic[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([api.halls(), api.industries({ hallId })])
      .then(([allHalls, inds]) => {
        setHall(allHalls.find((h) => h.id === hallId) ?? null);
        setIndustries(inds);
      })
      .finally(() => setLoading(false));
  }, [hallId]);

  const filtered = industries.filter((ind) =>
    `${ind.companyName} ${ind.tagline} ${ind.industrialArea}`
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-5 space-y-6">
      <button
        type="button"
        onClick={() => navigate({ view: 'explore' })}
        className="hidden md:inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#2563EB] dark:text-[#94A3B8] cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        All Exhibition Halls
      </button>

      {hall && (
        <section className="relative overflow-hidden rounded-3xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#0F172A] min-h-[200px] flex items-end">
          <MediaVisual imageKey={hall.imageKey} alt={hall.name} className="absolute inset-0 h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120]/90 via-[#0F172A]/50 to-transparent" />
          <div className="relative z-10 p-6 sm:p-8 max-w-3xl">
            <p className="text-xs font-medium text-[#BAE6FD]">
              Hall {hall.code} · {hall.manufacturerCount} Approved Exhibitors · {hall.productCount} Products
            </p>
            <h1 className="mt-1.5 font-display text-2xl sm:text-4xl font-bold text-white">{hall.shortName}</h1>
            <p className="mt-2 text-sm text-[#E2E8F0]">{hall.description}</p>
          </div>
        </section>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-display text-lg font-bold">Approved Exhibitors</h2>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#64748B]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search inside hall..."
            aria-label="Search manufacturers in hall"
            className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#111C2E] pl-9 pr-3 text-sm focus:border-[#2563EB] focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-56 rounded-2xl bg-[#E2E8F0]/60 dark:bg-[#1E293B]/60 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-10 text-center text-sm text-[#64748B] dark:text-[#94A3B8]">
          No approved manufacturers found in this hall yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((ind) => (
            <article
              key={ind.id}
              className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-5 flex flex-col"
            >
              <div className="flex items-start gap-3">
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white"
                  style={{ backgroundColor: ind.logoAccent }}
                >
                  {ind.logoInitials}
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-base font-semibold truncate">{ind.companyName}</h3>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {ind.verified && <BadgeCheck className="h-3.5 w-3.5 text-[#2563EB] dark:text-[#60A5FA]" />}
                    {ind.verified ? 'Verified Manufacturer' : 'Approved Exhibitor'} · Est. {ind.establishedYear}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-sm text-[#64748B] dark:text-[#94A3B8] flex-1">{ind.tagline}</p>
              <p className="mt-3 flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                <MapPin className="h-3.5 w-3.5 text-[#2563EB] dark:text-[#60A5FA]" />
                {ind.industrialArea} · {ind.productCount} products
              </p>
              <button
                type="button"
                onClick={() => navigate({ view: 'stall', entityId: ind.id })}
                className="mt-4 h-11 w-full rounded-xl bg-[#2563EB] text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors cursor-pointer"
              >
                Visit Digital Stall
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
