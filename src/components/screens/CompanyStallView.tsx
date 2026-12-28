import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  BadgeCheck,
  FileText,
  Globe,
  Heart,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import type { IndustryPublic, Product, ProtectedContact } from '../../shared/types';
import { MediaVisual } from '../ui/MediaVisual';
import { BottomSheet } from '../ui/MotionPrimitives';

type StallTab = 'overview' | 'products' | 'gallery' | 'certifications' | 'contact';

export function CompanyStallView({
  industryId,
  initialTab = 'overview',
}: {
  industryId: string;
  initialTab?: StallTab;
}) {
  const {
    user,
    navigate,
    favorites,
    toggleFavorite,
    openAuthSheet,
    toast,
  } = useApp();

  const [industry, setIndustry] = useState<IndustryPublic | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<StallTab>(initialTab);
  const [revealedContact, setRevealedContact] = useState<ProtectedContact | null>(null);
  const [revealing, setRevealing] = useState(false);

  const [zoomKey, setZoomKey] = useState<string | null>(null);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [rfqOpen, setRfqOpen] = useState(false);

  // Clear revealed contact whenever user signs out
  useEffect(() => {
    if (!user) setRevealedContact(null);
  }, [user]);

  useEffect(() => {
    setLoading(true);
    setRevealedContact(null);
    api
      .industryDetail(industryId)
      .then((res) => {
        setIndustry(res.industry);
        setProducts(res.products);
      })
      .catch((err) => {
        toast(err instanceof Error ? err.message : 'Unable to load exhibition stall.', 'error');
      })
      .finally(() => setLoading(false));
  }, [industryId, toast]);

  const performContactReveal = useCallback(
    async (channel: 'reveal' | 'call' | 'email' | 'whatsapp' = 'reveal') => {
      setRevealing(true);
      try {
        const res = await api.revealContact(industryId, channel);
        setRevealedContact(res.contact);
        setTab('contact');
        if (channel === 'reveal') {
          toast('Verified manufacturer contact details unlocked.', 'success');
        }
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Failed to reveal contact.', 'error');
      } finally {
        setRevealing(false);
      }
    },
    [industryId, toast]
  );

  const handleViewContactClick = () => {
    if (!user) {
      openAuthSheet({
        mode: 'login',
        reason: 'Log in or register for free to reveal this manufacturer’s direct phone, email, and WhatsApp.',
        onSuccess: () => {
          void performContactReveal('reveal');
        },
      });
      return;
    }
    void performContactReveal('reveal');
  };

  const handleStartChat = async () => {
    if (!user) {
      openAuthSheet({
        mode: 'login',
        reason: 'Sign in to start a direct conversation with this manufacturer.',
      });
      return;
    }
    try {
      const conv = await api.ensureConversation(industryId);
      navigate({ view: 'messages', entityId: conv.id });
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not open chat.', 'error');
    }
  };

  const saved = favorites.industries.includes(industryId);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-6 space-y-4">
        <div className="h-64 rounded-3xl bg-[#E2E8F0]/60 dark:bg-[#1E293B]/60 animate-pulse" />
        <div className="h-12 w-full rounded-2xl bg-[#E2E8F0]/60 dark:bg-[#1E293B]/60 animate-pulse" />
        <div className="h-56 w-full rounded-2xl bg-[#E2E8F0]/60 dark:bg-[#1E293B]/60 animate-pulse" />
      </div>
    );
  }

  if (!industry) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <p className="text-base font-semibold">Digital exhibition stall not found.</p>
        <button
          type="button"
          onClick={() => navigate({ view: 'explore' })}
          className="mt-4 h-11 rounded-xl bg-[#2563EB] px-6 text-sm font-semibold text-white cursor-pointer"
        >
          Back to Halls
        </button>
      </div>
    );
  }

  const tabs: { id: StallTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'products', label: `Products (${products.length})` },
    { id: 'gallery', label: 'Gallery' },
    { id: 'certifications', label: 'Certifications' },
    { id: 'contact', label: 'Contact' },
  ];

  return (
    <div className="pb-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-4 space-y-5">
        <button
          type="button"
          onClick={() => navigate({ view: 'hall', entityId: industry.hallId })}
          className="hidden md:inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#2563EB] dark:text-[#94A3B8] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Hall {industry.hallCode}
        </button>

        {/* Expandable Company Header */}
        <section className="overflow-hidden rounded-3xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E]">
          <div className="relative h-44 sm:h-52 w-full overflow-hidden">
            <MediaVisual imageKey={industry.coverImageKey} alt={industry.companyName} priority className="h-full w-full" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120]/80 via-[#0F172A]/20 to-transparent" />
            <div className="absolute right-4 top-4 flex items-center gap-2">
              <button
                type="button"
                aria-label={saved ? 'Remove company from saved' : 'Save company'}
                onClick={() => void toggleFavorite('industry', industry.id)}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/90 dark:bg-[#0B1120]/85 backdrop-blur-xs text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
              >
                <Heart className={`h-4.5 w-4.5 ${saved ? 'fill-[#DC2626] text-[#DC2626]' : ''}`} />
              </button>
              <button
                type="button"
                aria-label="Share digital stall link"
                onClick={() => {
                  navigator.clipboard?.writeText(window.location.href).catch(() => undefined);
                  toast('Digital stall link copied.', 'success');
                }}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/90 dark:bg-[#0B1120]/85 backdrop-blur-xs text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
              >
                <Share2 className="h-4.5 w-4.5" />
              </button>
            </div>
          </div>

          <div className="p-5 sm:p-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-start gap-4">
              <div
                className="-mt-12 relative z-10 flex h-16 w-16 sm:h-20 sm:w-20 shrink-0 items-center justify-center rounded-2xl border-4 border-white dark:border-[#111C2E] text-xl font-bold text-white shadow-md"
                style={{ backgroundColor: industry.logoAccent }}
              >
                {industry.logoInitials}
              </div>
              <div className="min-w-0">
                <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                  {industry.companyName}
                </h1>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {industry.verified && (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                      <BadgeCheck className="h-3.5 w-3.5" />
                      Verified Manufacturer
                    </span>
                  )}
                  <span>·</span>
                  <span>Hall {industry.hallCode} ({industry.categoryName})</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {industry.industrialArea}, {industry.city}
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleStartChat()}
              className="flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B] px-4 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#2563EB] cursor-pointer whitespace-nowrap"
            >
              <MessageSquare className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA]" />
              Message Sales
            </button>
          </div>

          {/* Sticky Animated Tab Bar */}
          <div className="border-t border-[#E2E8F0] dark:border-[#1E293B] overflow-x-auto no-scrollbar">
            <div className="flex px-3 sm:px-5" role="tablist" aria-label="Company stall sections">
              {tabs.map((t) => {
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setTab(t.id)}
                    className={`relative px-3.5 py-3.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'text-[#2563EB] dark:text-[#60A5FA]'
                        : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                    }`}
                  >
                    {t.label}
                    {active && (
                      <motion.span
                        layoutId="stall-tab-line"
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute inset-x-2 bottom-0 h-0.5 bg-[#2563EB] dark:bg-[#3B82F6]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Tab Content */}
        {tab === 'overview' && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="lg:col-span-8 space-y-5">
              <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-5 sm:p-6">
                <h2 className="font-display text-lg font-semibold">Company Introduction</h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
                  {industry.description}
                </p>
                {industry.isDemoData && (
                  <p className="mt-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    Note: Fictional demonstration listing populated for exhibition preview.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: 'Established', value: String(industry.establishedYear) },
                  { label: 'Employees', value: industry.employeeRange },
                  { label: 'Capacity', value: industry.productionCapacity },
                  { label: 'Business Type', value: industry.businessType },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-4"
                  >
                    <p className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">{stat.label}</p>
                    <p className="mt-1 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-5 sm:p-6 space-y-4">
                <div>
                  <h3 className="font-display text-base font-semibold">Manufacturing Capabilities</h3>
                  <p className="mt-2 text-sm text-[#475569] dark:text-[#CBD5E1]">
                    {industry.capabilities.join(' · ')}
                  </p>
                </div>
                <div className="border-t border-[#E2E8F0] dark:border-[#1E293B] pt-4">
                  <h3 className="font-display text-base font-semibold">Export Markets</h3>
                  <p className="mt-2 text-sm text-[#475569] dark:text-[#CBD5E1]">
                    {industry.exportMarkets.join(' · ')}
                  </p>
                </div>
              </div>
            </div>

            {/* Location Schematic (OpenStreetMap-style vector plot preview) */}
            <aside className="lg:col-span-4 space-y-4">
              <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-5">
                <h3 className="font-display text-base font-semibold">Industrial Location</h3>
                <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {industry.industrialArea}, {industry.city}, {industry.state}
                </p>
                <div className="mt-3 overflow-hidden rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#EFF6FF] dark:bg-[#0F1E36] aspect-[4/3] relative">
                  <svg viewBox="0 0 320 220" className="h-full w-full" aria-label="Ludhiana Industrial Map">
                    <path d="M0 160 L320 120" stroke="#94A3B8" strokeWidth="6" opacity="0.35" />
                    <path d="M90 0 L150 220" stroke="#94A3B8" strokeWidth="4" opacity="0.35" />
                    <path d="M0 70 L320 95" stroke="#CBD5E1" strokeWidth="2.5" opacity="0.5" />
                    <circle cx="176" cy="112" r="26" fill="#2563EB" opacity="0.16" />
                    <circle cx="176" cy="112" r="9" fill="#2563EB" stroke="#FFFFFF" strokeWidth="3" />
                    <text x="16" y="28" fill="#64748B" fontSize="10" fontFamily="Plus Jakarta Sans">
                      Ludhiana Industrial Corridor (OpenStreetMap Ref)
                    </text>
                    <text x="16" y="202" fill="#2563EB" fontSize="10" fontFamily="JetBrains Mono">
                      {industry.coordinates.lat.toFixed(4)}° N, {industry.coordinates.lng.toFixed(4)}° E
                    </text>
                  </svg>
                </div>
                <p className="mt-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {revealedContact
                    ? revealedContact.detailedAddress
                    : 'Plot address and direct contact numbers unlock after free login.'}
                </p>
              </div>
            </aside>
          </div>
        )}

        {tab === 'products' && (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {products.map((p) => (
              <article
                key={p.id}
                className="overflow-hidden rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => navigate({ view: 'product', entityId: p.id })}
                  className="aspect-[4/3] w-full overflow-hidden cursor-pointer"
                >
                  <MediaVisual imageKey={p.imageKey} alt={p.name} className="h-full w-full" />
                </button>
                <div className="p-4 flex flex-1 flex-col">
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">{p.subcategory}</p>
                  <h3 className="mt-1 text-sm font-semibold line-clamp-2">{p.name}</h3>
                  <p className="mt-2 font-display text-sm font-bold text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
                    {p.priceLabel}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                    MOQ {p.moq} {p.unit} · {p.grade}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate({ view: 'product', entityId: p.id })}
                    className="mt-auto pt-3 text-left text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
                  >
                    View Specifications →
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        {tab === 'gallery' && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {industry.galleryImageKeys.map((key, idx) => (
              <button
                key={`${key}-${idx}`}
                type="button"
                onClick={() => setZoomKey(key)}
                className="group overflow-hidden rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] aspect-[4/3] cursor-pointer"
              >
                <MediaVisual
                  imageKey={key}
                  alt={`${industry.companyName} facility view ${idx + 1}`}
                  className="h-full w-full"
                  imgClassName="transition-transform duration-300 group-hover:scale-105"
                />
              </button>
            ))}
          </div>
        )}

        {tab === 'certifications' && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-5 space-y-3">
              <h3 className="font-display text-base font-semibold">Quality Standards</h3>
              <ul className="space-y-2.5">
                {industry.certifications.map((cert) => (
                  <li key={cert} className="flex items-center gap-2.5 text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                    <ShieldCheck className="h-4.5 w-4.5 text-[#16A34A] shrink-0" />
                    {cert}
                  </li>
                ))}
              </ul>
              <p className="pt-2 text-xs text-[#64748B] dark:text-[#94A3B8] font-mono">
                GSTIN: {industry.gstinMasked ?? 'Protected'} · Udyam: {industry.udyamMasked ?? 'Protected'}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-5 space-y-3">
              <h3 className="font-display text-base font-semibold">Brochures &amp; Catalogues</h3>
              {industry.brochures.length === 0 ? (
                <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">No public brochures uploaded yet.</p>
              ) : (
                industry.brochures.map((b) => (
                  <button
                    key={b.title}
                    type="button"
                    onClick={() => toast(`Requested catalogue: ${b.title}`, 'info')}
                    className="flex w-full items-center justify-between rounded-xl border border-[#E2E8F0] dark:border-[#334155] p-3.5 text-left hover:border-[#2563EB] cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <FileText className="h-5 w-5 text-[#2563EB] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{b.title}</p>
                        <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{b.format} · {b.sizeLabel}</p>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'contact' && (
          <section className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
            <div className="lg:col-span-7">
            {!revealedContact ? (
              <div className="rounded-3xl border border-[#2563EB]/25 bg-gradient-to-b from-[#EFF6FF] to-white dark:from-[#13233D] dark:to-[#111C2E] p-6 sm:p-8 shadow-sm">
                <div className="flex items-center gap-3">
                  <motion.div
                    initial={{ scale: 0.92 }}
                    animate={{ scale: 1 }}
                    className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2563EB] text-white"
                  >
                    <Lock className="h-5 w-5" />
                  </motion.div>
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      Protected Manufacturer Contact
                    </h2>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Verified server-side protection against bulk scraping
                    </p>
                  </div>
                </div>

                <div className="mt-6 space-y-2.5 rounded-2xl border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#0B1120] p-4 font-mono text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-[#64748B] dark:text-[#94A3B8]">Phone</span>
                    <span className="text-[#0F172A] dark:text-[#F8FAFC]">{industry.contactPreview.phone}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4 border-t border-[#E2E8F0] dark:border-[#1E293B] pt-2.5">
                    <span className="text-[#64748B] dark:text-[#94A3B8]">Email</span>
                    <span className="text-[#0F172A] dark:text-[#F8FAFC]">{industry.contactPreview.email}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4 border-t border-[#E2E8F0] dark:border-[#1E293B] pt-2.5">
                    <span className="text-[#64748B] dark:text-[#94A3B8]">WhatsApp</span>
                    <span className="text-[#0F172A] dark:text-[#F8FAFC]">{industry.contactPreview.whatsapp}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4 border-t border-[#E2E8F0] dark:border-[#1E293B] pt-2.5">
                    <span className="text-[#64748B] dark:text-[#94A3B8]">Representative</span>
                    <span className="text-[#0F172A] dark:text-[#F8FAFC]">{industry.contactPreview.representative}</span>
                  </div>
                </div>

                <p className="mt-5 text-sm text-[#475569] dark:text-[#CBD5E1]">
                  {user
                    ? 'Your account is authenticated. Unlock direct contact channels below (reveal event recorded for manufacturer lead insights).'
                    : 'Log in or register for free to connect directly with this manufacturer.'}
                </p>

                <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                  {user ? (
                    <button
                      type="button"
                      disabled={revealing}
                      onClick={() => void performContactReveal('reveal')}
                      className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60 cursor-pointer"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      {revealing ? 'Unlocking...' : 'Reveal Authorized Contact'}
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          openAuthSheet({
                            mode: 'login',
                            reason: 'Log in to reveal protected contact details for this manufacturer.',
                            onSuccess: () => void performContactReveal('reveal'),
                          })
                        }
                        className="flex h-12 flex-1 items-center justify-center rounded-xl bg-[#2563EB] px-5 text-sm font-semibold text-white hover:bg-[#1D4ED8] cursor-pointer"
                      >
                        Login to View Contact
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openAuthSheet({
                            mode: 'register',
                            reason: 'Register a free buyer account to reveal direct contacts.',
                            onSuccess: () => void performContactReveal('reveal'),
                          })
                        }
                        className="flex h-12 flex-1 items-center justify-center rounded-xl border border-[#2563EB] bg-white dark:bg-[#0B1120] px-5 text-sm font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:bg-[#EFF6FF] dark:hover:bg-[#1E293B] cursor-pointer"
                      >
                        Register for Free
                      </button>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-3xl border border-[#16A34A]/30 bg-white dark:bg-[#111C2E] p-6 sm:p-8 space-y-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#16A34A]/15 text-[#16A34A]">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-bold">Direct Contact Unlocked</h2>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Authorized for {user?.fullName} · Event recorded in manufacturer analytics
                    </p>
                  </div>
                </div>

                <div className="space-y-3 rounded-2xl bg-[#F8FAFC] dark:bg-[#0B1120] p-4 text-sm">
                  <div className="flex justify-between gap-4">
                    <span className="text-[#64748B] dark:text-[#94A3B8]">Representative</span>
                    <span className="font-semibold text-right">{revealedContact.representative}</span>
                  </div>
                  <div className="flex justify-between gap-4 border-t border-[#E2E8F0] dark:border-[#1E293B] pt-2.5">
                    <span className="text-[#64748B] dark:text-[#94A3B8]">Landline / Direct</span>
                    <span className="font-mono font-medium">{revealedContact.phone}</span>
                  </div>
                  <div className="flex justify-between gap-4 border-t border-[#E2E8F0] dark:border-[#1E293B] pt-2.5">
                    <span className="text-[#64748B] dark:text-[#94A3B8]">Mobile</span>
                    <span className="font-mono font-medium">{revealedContact.mobile}</span>
                  </div>
                  <div className="flex justify-between gap-4 border-t border-[#E2E8F0] dark:border-[#1E293B] pt-2.5">
                    <span className="text-[#64748B] dark:text-[#94A3B8]">Business Email</span>
                    <span className="font-mono font-medium break-all text-right">{revealedContact.email}</span>
                  </div>
                  <div className="flex justify-between gap-4 border-t border-[#E2E8F0] dark:border-[#1E293B] pt-2.5">
                    <span className="text-[#64748B] dark:text-[#94A3B8]">Factory Address</span>
                    <span className="text-right">{revealedContact.detailedAddress}</span>
                  </div>
                  {revealedContact.website && (
                    <div className="flex justify-between gap-4 border-t border-[#E2E8F0] dark:border-[#1E293B] pt-2.5">
                      <span className="text-[#64748B] dark:text-[#94A3B8]">Website</span>
                      <span className="inline-flex items-center gap-1 text-[#2563EB] dark:text-[#60A5FA]">
                        <Globe className="h-3.5 w-3.5" />
                        {revealedContact.website.replace(/^https?:\/\//, '')}
                      </span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <a
                    href={`tel:${revealedContact.mobile.replace(/\s+/g, '')}`}
                    onClick={() => void api.revealContact(industry.id, 'call').catch(() => undefined)}
                    className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#2563EB] text-sm font-semibold text-white hover:bg-[#1D4ED8]"
                  >
                    <Phone className="h-4 w-4" />
                    Call
                  </a>
                  <a
                    href={`mailto:${revealedContact.email}`}
                    onClick={() => void api.revealContact(industry.id, 'email').catch(() => undefined)}
                    className="flex h-11 items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B] text-sm font-semibold hover:border-[#2563EB]"
                  >
                    <Mail className="h-4 w-4" />
                    Email
                  </a>
                  <a
                    href={`https://wa.me/${revealedContact.whatsapp.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => void api.revealContact(industry.id, 'whatsapp').catch(() => undefined)}
                    className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#16A34A] text-sm font-semibold text-white hover:bg-[#15803D]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    WhatsApp
                  </a>
                </div>
              </div>
            )}
            </div>

            <aside className="lg:col-span-5 rounded-3xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-6 space-y-4">
              <div className="flex items-center gap-2.5 text-[#2563EB] dark:text-[#60A5FA]">
                <ShieldCheck className="h-5 w-5" />
                <h3 className="font-display text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Contact Security &amp; Privacy
                </h3>
              </div>
              <ul className="space-y-3 text-xs leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
                <li>
                  <strong className="text-[#0F172A] dark:text-[#F8FAFC]">Zero Public Leakage:</strong> Phone, mobile, WhatsApp, and email fields are stripped at the server before unauthenticated API responses leave Express.
                </li>
                <li>
                  <strong className="text-[#0F172A] dark:text-[#F8FAFC]">Rate-Limited &amp; Audited:</strong> Each reveal request checks your active session, enforces sliding-window rate limits, and deduplicates events within 24 hours.
                </li>
                <li>
                  <strong className="text-[#0F172A] dark:text-[#F8FAFC]">Instant Sign-Out Wipe:</strong> Protected contact details are held in component memory only and cleared immediately when you sign out.
                </li>
              </ul>
            </aside>
          </section>
        )}
      </div>

      {/* Sticky Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#E2E8F0] dark:border-[#1E293B] bg-white/95 dark:bg-[#111C2E]/95 backdrop-blur-md pb-safe">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3 sm:gap-3 sm:px-6">
          <button
            type="button"
            onClick={handleViewContactClick}
            className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B] px-3 text-xs sm:text-sm font-semibold hover:border-[#2563EB] cursor-pointer whitespace-nowrap"
          >
            {revealedContact ? <Phone className="h-4 w-4 text-[#16A34A]" /> : <Lock className="h-4 w-4 text-[#2563EB]" />}
            {revealedContact ? 'Contact Open' : 'View Contact'}
          </button>
          <button
            type="button"
            onClick={() => {
              if (!user) {
                openAuthSheet({ mode: 'login', reason: 'Sign in to send a business enquiry.' });
                return;
              }
              setEnquiryOpen(true);
            }}
            className="flex h-11 flex-1 items-center justify-center rounded-xl border border-[#2563EB] bg-[#EFF6FF] dark:bg-[#13233D] px-3 text-xs sm:text-sm font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:bg-[#DBEAFE] cursor-pointer whitespace-nowrap"
          >
            Send Enquiry
          </button>
          <button
            type="button"
            onClick={() => {
              if (!user) {
                openAuthSheet({ mode: 'login', reason: 'Sign in to submit a Request for Quotation (RFQ).' });
                return;
              }
              setRfqOpen(true);
            }}
            className="flex h-11 flex-1 items-center justify-center rounded-xl bg-[#2563EB] px-3 text-xs sm:text-sm font-semibold text-white hover:bg-[#1D4ED8] cursor-pointer whitespace-nowrap"
          >
            Request Quote
          </button>
        </div>
      </div>

      {/* Image Zoom Sheet */}
      <BottomSheet
        open={Boolean(zoomKey)}
        onClose={() => setZoomKey(null)}
        title={industry.companyName}
        subtitle="Facility & Infrastructure Preview"
        maxWidthClass="max-w-3xl"
      >
        {zoomKey && <MediaVisual imageKey={zoomKey} alt="Enlarged facility view" className="w-full rounded-2xl aspect-[16/10]" />}
      </BottomSheet>

      {/* Enquiry Bottom Sheet */}
      <EnquiryModal
        open={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        industry={industry}
        products={products}
      />

      {/* Direct RFQ Bottom Sheet */}
      <RfqModal
        open={rfqOpen}
        onClose={() => setRfqOpen(false)}
        industry={industry}
      />
    </div>
  );
}

export function EnquiryModal({
  open,
  onClose,
  industry,
  products,
  defaultProductId,
}: {
  open: boolean;
  onClose: () => void;
  industry: IndustryPublic;
  products: Product[];
  defaultProductId?: string;
}) {
  const { toast, navigate } = useApp();
  const [productId, setProductId] = useState(defaultProductId ?? products[0]?.id ?? '');
  const [quantity, setQuantity] = useState('500');
  const [unit, setUnit] = useState('units');
  const [deliveryLocation, setDeliveryLocation] = useState('');
  const [specifications, setSpecifications] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.createEnquiry({
        industryId: industry.id,
        productId: productId || undefined,
        quantity: Number(quantity),
        unit,
        deliveryLocation,
        specifications,
        message,
      });
      toast('Business enquiry submitted to manufacturer.', 'success');
      onClose();
      navigate({ view: 'enquiries', enquiriesTab: 'enquiries' });
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to send enquiry.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Send Business Enquiry"
      subtitle={`Direct to ${industry.companyName}`}
    >
      <form onSubmit={submit} className="space-y-3.5">
        {products.length > 0 && (
          <div>
            <label htmlFor="enq-prod" className="block text-xs font-medium mb-1">Product reference</label>
            <select
              id="enq-prod"
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="enq-qty" className="block text-xs font-medium mb-1">Quantity</label>
            <input
              id="enq-qty"
              type="number"
              required
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="enq-unit" className="block text-xs font-medium mb-1">Unit</label>
            <input
              id="enq-unit"
              required
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm"
            />
          </div>
        </div>
        <div>
          <label htmlFor="enq-loc" className="block text-xs font-medium mb-1">Delivery location</label>
          <input
            id="enq-loc"
            required
            placeholder="City, State"
            value={deliveryLocation}
            onChange={(e) => setDeliveryLocation(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm"
          />
        </div>
        <div>
          <label htmlFor="enq-spec" className="block text-xs font-medium mb-1">Technical specifications</label>
          <input
            id="enq-spec"
            required
            placeholder="Grade, thickness, coating, tolerance"
            value={specifications}
            onChange={(e) => setSpecifications(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm"
          />
        </div>
        <div>
          <label htmlFor="enq-msg" className="block text-xs font-medium mb-1">Message</label>
          <textarea
            id="enq-msg"
            rows={3}
            required
            placeholder="Share order timeline or customization requirements..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] p-3 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="h-12 w-full rounded-xl bg-[#2563EB] text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60 cursor-pointer"
        >
          {busy ? 'Sending...' : 'Submit Business Enquiry'}
        </button>
      </form>
    </BottomSheet>
  );
}

export function RfqModal({
  open,
  onClose,
  industry,
  defaultProductName = '',
}: {
  open: boolean;
  onClose: () => void;
  industry: IndustryPublic;
  defaultProductName?: string;
}) {
  const { toast, navigate } = useApp();
  const [rfqType, setRfqType] = useState<'direct' | 'open'>('direct');
  const [productName, setProductName] = useState(defaultProductName);
  const [quantity, setQuantity] = useState('100');
  const [unit, setUnit] = useState('units');
  const [deliveryDate, setDeliveryDate] = useState('2027-02-15');
  const [deliveryLocation, setDeliveryLocation] = useState('');
  const [specifications, setSpecifications] = useState('');
  const [targetPrice, setTargetPrice] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (defaultProductName) setProductName(defaultProductName);
  }, [defaultProductName]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.createRfq({
        type: rfqType,
        targetIndustryId: industry.id,
        hallId: industry.hallId,
        productName,
        quantity: Number(quantity),
        unit,
        expectedDeliveryDate: deliveryDate,
        deliveryLocation,
        specifications,
        targetPrice: targetPrice ? Number(targetPrice) : undefined,
      });
      toast('RFQ published. Competing supplier quotes remain private.', 'success');
      onClose();
      navigate({ view: 'enquiries', enquiriesTab: 'rfqs' });
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to submit RFQ.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Request for Quotation (RFQ)"
      subtitle="Submit a direct quote request or invite eligible hall manufacturers"
    >
      <form onSubmit={submit} className="space-y-3.5">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#F1F5F9] dark:bg-[#1E293B] p-1">
          <button
            type="button"
            onClick={() => setRfqType('direct')}
            className={`h-9 rounded-lg text-xs font-semibold cursor-pointer ${
              rfqType === 'direct' ? 'bg-white dark:bg-[#0F172A] shadow-xs text-[#2563EB]' : 'text-[#64748B]'
            }`}
          >
            Direct RFQ
          </button>
          <button
            type="button"
            onClick={() => setRfqType('open')}
            className={`h-9 rounded-lg text-xs font-semibold cursor-pointer ${
              rfqType === 'open' ? 'bg-white dark:bg-[#0F172A] shadow-xs text-[#2563EB]' : 'text-[#64748B]'
            }`}
          >
            Open RFQ (Hall {industry.hallCode})
          </button>
        </div>

        <div>
          <label htmlFor="rfq-prod" className="block text-xs font-medium mb-1">Product name</label>
          <input
            id="rfq-prod"
            required
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            placeholder="e.g. EN8 Bright Round Bar 32 mm"
            className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="rfq-qty" className="block text-xs font-medium mb-1">Quantity</label>
            <input
              id="rfq-qty"
              type="number"
              required
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="rfq-unit" className="block text-xs font-medium mb-1">Unit</label>
            <input
              id="rfq-unit"
              required
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="rfq-date" className="block text-xs font-medium mb-1">Expected delivery</label>
            <input
              id="rfq-date"
              type="date"
              required
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="rfq-target" className="block text-xs font-medium mb-1">Target price (INR, optional)</label>
            <input
              id="rfq-target"
              type="number"
              min="1"
              value={targetPrice}
              onChange={(e) => setTargetPrice(e.target.value)}
              placeholder="Optional"
              className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm"
            />
          </div>
        </div>
        <div>
          <label htmlFor="rfq-loc" className="block text-xs font-medium mb-1">Delivery location</label>
          <input
            id="rfq-loc"
            required
            placeholder="City, State"
            value={deliveryLocation}
            onChange={(e) => setDeliveryLocation(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm"
          />
        </div>
        <div>
          <label htmlFor="rfq-spec" className="block text-xs font-medium mb-1">Technical requirements</label>
          <textarea
            id="rfq-spec"
            rows={3}
            required
            placeholder="Material grade, testing certificate, tolerances..."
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
          {busy ? 'Submitting RFQ...' : 'Submit Quotation Request'}
        </button>
      </form>
    </BottomSheet>
  );
}
