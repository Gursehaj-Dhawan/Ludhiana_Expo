import React, { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Plus,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import type {
  AuditLog,
  AuthUser,
  ContactRevealEvent,
  Enquiry,
  IndustryAdminView,
  ManufacturerAnalytics,
  Product,
  Rfq,
} from '../../shared/types';
import { BottomSheet } from '../ui/MotionPrimitives';

export function BuyerDashboardView() {
  const { user, favorites, navigate, openAuthSheet } = useApp();
  const [reveals, setReveals] = useState<ContactRevealEvent[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [rfqs, setRfqs] = useState<Rfq[]>([]);

  useEffect(() => {
    if (!user) return;
    Promise.all([api.contactHistory(), api.enquiries(), api.rfqs()])
      .then(([c, e, r]) => {
        setReveals(c);
        setEnquiries(e);
        setRfqs(r);
      })
      .catch(() => undefined);
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold">Buyer Dashboard</h1>
        <p className="text-sm text-[#64748B]">Sign in to review your saved items, contact reveal history, and RFQs.</p>
        <button
          type="button"
          onClick={() => openAuthSheet({ mode: 'login' })}
          className="h-11 rounded-xl bg-[#2563EB] px-6 text-sm font-semibold text-white cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-5 space-y-6">
      <div>
        <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">Buyer Workspace</p>
        <h1 className="mt-1 font-display text-2xl font-bold">Welcome, {user.fullName}</h1>
        <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
          {user.companyName ?? user.businessType} · {user.city}, {user.state}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Saved Products', value: favorites.products.length },
          { label: 'Saved Industries', value: favorites.industries.length },
          { label: 'Active RFQs', value: rfqs.length },
          { label: 'Contact Reveals', value: reveals.length },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-4"
          >
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{kpi.label}</p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums">{kpi.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold">Contact Reveal History</h2>
            <button
              type="button"
              onClick={() => navigate({ view: 'explore' })}
              className="text-xs font-semibold text-[#2563EB] cursor-pointer"
            >
              Explore more
            </button>
          </div>
          {reveals.length === 0 ? (
            <p className="text-sm text-[#64748B]">No manufacturer contacts revealed yet.</p>
          ) : (
            <ul className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
              {reveals.slice(0, 6).map((ev) => (
                <li key={ev.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <button
                    type="button"
                    onClick={() => navigate({ view: 'stall', entityId: ev.industryId })}
                    className="font-medium hover:text-[#2563EB] truncate cursor-pointer"
                  >
                    {ev.industryName}
                  </button>
                  <span className="text-xs text-[#64748B] tabular-nums whitespace-nowrap">
                    {ev.channelClicked ?? 'reveal'} · {new Date(ev.createdAt).toLocaleDateString('en-IN')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold">Recent Enquiries</h2>
            <button
              type="button"
              onClick={() => navigate({ view: 'enquiries', enquiriesTab: 'enquiries' })}
              className="text-xs font-semibold text-[#2563EB] cursor-pointer"
            >
              Open inbox
            </button>
          </div>
          {enquiries.length === 0 ? (
            <p className="text-sm text-[#64748B]">No enquiries sent yet.</p>
          ) : (
            <ul className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
              {enquiries.slice(0, 5).map((e) => (
                <li key={e.id} className="py-2.5">
                  <p className="text-sm font-medium truncate">{e.productName ?? e.industryName}</p>
                  <p className="text-xs text-[#64748B] tabular-nums">
                    {e.industryName} · {e.status.replace('_', ' ')}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

export function ManufacturerDashboardView() {
  const { user, toast, navigate } = useApp();
  const [analytics, setAnalytics] = useState<ManufacturerAnalytics | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [addOpen, setAddOpen] = useState(false);

  const reload = () => {
    if (!user || (user.role !== 'manufacturer' && user.role !== 'admin')) return;
    Promise.all([api.mfgAnalytics(), api.mfgProducts()])
      .then(([a, p]) => {
        setAnalytics(a);
        setProducts(p);
      })
      .catch((err) => toast(err instanceof Error ? err.message : 'Unable to load dashboard.', 'error'));
  };

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  if (!user || (user.role !== 'manufacturer' && user.role !== 'admin')) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold">Manufacturer Studio</h1>
        <p className="text-sm text-[#64748B]">
          Register an exhibition stall or sign in with a manufacturer account to manage products and view analytics.
        </p>
        <button
          type="button"
          onClick={() => navigate({ view: 'register_industry' })}
          className="h-11 rounded-xl bg-[#2563EB] px-6 text-sm font-semibold text-white cursor-pointer"
        >
          Register Industry Stall
        </button>
      </div>
    );
  }

  const togglePublish = async (p: Product) => {
    await api.updateMfgProduct(p.id, { published: !p.published });
    toast(p.published ? 'Product unpublished from public catalogue.' : 'Product published live.', 'success');
    reload();
  };

  const deleteProduct = async (p: Product) => {
    await api.deleteMfgProduct(p.id);
    toast('Product deleted.', 'info');
    reload();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-5 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">Manufacturer Studio</p>
          <h1 className="mt-1 font-display text-2xl font-bold">{user.companyName ?? 'Digital Stall Workspace'}</h1>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => navigate({ view: 'enquiries', enquiriesTab: 'rfqs' })}
            className="h-10 rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#111C2E] px-4 text-xs font-semibold cursor-pointer"
          >
            View RFQs
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="flex h-10 items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 text-xs font-semibold text-white hover:bg-[#1D4ED8] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      {analytics && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {[
            { label: 'Profile Views', value: analytics.totalProfileViews },
            { label: 'Unique Visitors', value: analytics.uniqueVisitors },
            { label: 'Product Views', value: analytics.productViews },
            { label: 'Contact Reveals', value: analytics.contactReveals },
            { label: 'Enquiries', value: analytics.enquiriesReceived },
            { label: 'Quotes Sent', value: analytics.quotationsSubmitted },
          ].map((k) => (
            <div
              key={k.label}
              className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-4"
            >
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">{k.label}</p>
              <p className="mt-1 font-display text-xl font-bold tabular-nums">{k.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Recharts Analytics */}
      {analytics && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <section className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-5">
            <h2 className="font-display text-base font-semibold">Weekly Stall Views Trend</h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mb-4">
              Electric blue engagement series (tracked events)
            </p>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.dailySeries}>
                  <defs>
                    <linearGradient id="lxBlue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.5} />
                  <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="views" stroke="#2563EB" strokeWidth={2.5} fill="url(#lxBlue)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-5">
            <h2 className="font-display text-base font-semibold">Contact Reveals vs. Enquiries</h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mb-4">
              Reveals are tracked as potential leads, distinct from confirmed enquiries
            </p>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.dailySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.5} />
                  <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip />
                  <Bar dataKey="reveals" name="Contact Reveals" fill="#06B6D4" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="enquiries" name="Enquiries" fill="#2563EB" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}

      {/* Product Management */}
      <section className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] overflow-hidden">
        <div className="border-b border-[#E2E8F0] dark:border-[#1E293B] px-5 py-4 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold">Product Management ({products.length})</h2>
        </div>
        <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
          {products.map((p) => (
            <div key={p.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{p.name}</p>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                  {p.priceLabel} · MOQ {p.moq} {p.unit} · {p.views} views · {p.published ? 'Published' : 'Unpublished'}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void togglePublish(p)}
                  className="flex h-9 items-center gap-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#334155] px-3 text-xs font-medium cursor-pointer"
                >
                  {p.published ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {p.published ? 'Unpublish' : 'Publish'}
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${p.name}`}
                  onClick={() => void deleteProduct(p)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-[#DC2626] hover:bg-[#FEF2F2] dark:hover:bg-[#450A0A]/40 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <BottomSheet
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add New Product Listing"
        subtitle="Published products appear immediately inside your digital stall and marketplace"
      >
        <AddProductForm
          onDone={() => {
            setAddOpen(false);
            reload();
          }}
        />
      </BottomSheet>
    </div>
  );
}

function AddProductForm({ onDone }: { onDone: () => void }) {
  const { toast } = useApp();
  const [name, setName] = useState('');
  const [subcategory, setSubcategory] = useState('Precision Parts');
  const [priceLabel, setPriceLabel] = useState('₹950 / unit');
  const [moq, setMoq] = useState('100');
  const [unit, setUnit] = useState('pcs');
  const [material, setMaterial] = useState('Carbon Steel');
  const [grade, setGrade] = useState('EN8');
  const [dimensions, setDimensions] = useState('Custom Spec');
  const [productionCapacity, setProductionCapacity] = useState('5,000 pcs / month');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.createMfgProduct({
        name,
        subcategory,
        priceLabel,
        moq: Number(moq),
        unit,
        material,
        grade,
        dimensions,
        productionCapacity,
        description,
        published: true,
      });
      toast('Product added and published live.', 'success');
      onDone();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to create product.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <label htmlFor="np-name" className="block text-xs font-medium mb-1">Product name</label>
        <input id="np-name" required value={name} onChange={(e) => setName(e.target.value)} className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="np-sub" className="block text-xs font-medium mb-1">Subcategory</label>
          <input id="np-sub" required value={subcategory} onChange={(e) => setSubcategory(e.target.value)} className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm" />
        </div>
        <div>
          <label htmlFor="np-price" className="block text-xs font-medium mb-1">Price label</label>
          <input id="np-price" required value={priceLabel} onChange={(e) => setPriceLabel(e.target.value)} className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="np-moq" className="block text-xs font-medium mb-1">MOQ</label>
          <input id="np-moq" type="number" required min="1" value={moq} onChange={(e) => setMoq(e.target.value)} className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm" />
        </div>
        <div>
          <label htmlFor="np-unit" className="block text-xs font-medium mb-1">Unit</label>
          <input id="np-unit" required value={unit} onChange={(e) => setUnit(e.target.value)} className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="np-mat" className="block text-xs font-medium mb-1">Material</label>
          <input id="np-mat" required value={material} onChange={(e) => setMaterial(e.target.value)} className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm" />
        </div>
        <div>
          <label htmlFor="np-grade" className="block text-xs font-medium mb-1">Grade</label>
          <input id="np-grade" required value={grade} onChange={(e) => setGrade(e.target.value)} className="h-10 w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] px-3 text-sm" />
        </div>
      </div>
      <div>
        <label htmlFor="np-desc" className="block text-xs font-medium mb-1">Description</label>
        <textarea id="np-desc" required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1120] p-3 text-sm" />
      </div>
      <button type="submit" disabled={busy} className="h-11 w-full rounded-xl bg-[#2563EB] text-sm font-semibold text-white cursor-pointer">
        {busy ? 'Publishing...' : 'Publish Product'}
      </button>
    </form>
  );
}

export function AdminDashboardView() {
  const { user, toast } = useApp();
  const [industries, setIndustries] = useState<IndustryAdminView[]>([]);
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = () => {
    if (!user || user.role !== 'admin') return;
    setLoading(true);
    api
      .adminOverview()
      .then((res) => {
        setIndustries(res.industries);
        setUsers(res.users);
        setAuditLogs(res.auditLogs);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center space-y-3">
        <ShieldCheck className="mx-auto h-10 w-10 text-[#2563EB]" />
        <h1 className="font-display text-2xl font-bold">Administrator Access Required</h1>
        <p className="text-sm text-[#64748B]">Sign in with the Admin demo account to review pending verifications and audit logs.</p>
      </div>
    );
  }

  const pending = industries.filter(
    (i) => i.verificationStatus === 'pending_verification' || i.verificationStatus === 'under_review'
  );

  const review = async (id: string, status: 'approved' | 'rejected') => {
    await api.adminReviewIndustry(id, status);
    toast(
      status === 'approved'
        ? 'Manufacturer approved and published inside Exhibition Hall.'
        : 'Verification request rejected.',
      status === 'approved' ? 'success' : 'info'
    );
    reload();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-5 space-y-6">
      <div>
        <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">Administration Workspace</p>
        <h1 className="mt-1 font-display text-2xl font-bold">Verification &amp; Platform Controls</h1>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-4">
          <p className="text-xs text-[#64748B]">Pending Reviews</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#F59E0B] tabular-nums">{pending.length}</p>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-4">
          <p className="text-xs text-[#64748B]">Approved Stalls</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#16A34A] tabular-nums">
            {industries.filter((i) => i.verificationStatus === 'approved').length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-4">
          <p className="text-xs text-[#64748B]">Registered Accounts</p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums">{users.length}</p>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-4">
          <p className="text-xs text-[#64748B]">Audit Events</p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums">{auditLogs.length}</p>
        </div>
      </div>

      <section className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-5 space-y-4">
        <h2 className="font-display text-base font-semibold">Pending Manufacturer Verification Queue</h2>
        {loading ? (
          <p className="text-sm text-[#64748B]">Loading...</p>
        ) : pending.length === 0 ? (
          <p className="text-sm text-[#64748B]">All verification requests are reviewed.</p>
        ) : (
          <div className="space-y-3">
            {pending.map((ind) => (
              <div
                key={ind.id}
                className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] dark:border-[#334155] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{ind.companyName}</p>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    Hall {ind.hallCode} ({ind.categoryName}) · {ind.industrialArea} · Status: {ind.verificationStatus.replace('_', ' ')}
                  </p>
                  <p className="mt-1 text-xs font-mono text-[#475569] dark:text-[#CBD5E1]">
                    GSTIN: {ind.gstin ?? 'Not provided'} · Udyam: {ind.udyamNumber ?? 'Not provided'}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void review(ind.id, 'approved')}
                    className="flex h-10 items-center gap-1.5 rounded-xl bg-[#16A34A] px-4 text-xs font-semibold text-white cursor-pointer"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => void review(ind.id, 'rejected')}
                    className="flex h-10 items-center gap-1.5 rounded-xl border border-[#DC2626]/40 px-4 text-xs font-semibold text-[#DC2626] cursor-pointer"
                  >
                    <XCircle className="h-4 w-4" />
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-5 space-y-3">
        <h2 className="font-display text-base font-semibold">Recent Audit Logs</h2>
        <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
          {auditLogs.slice(0, 10).map((log) => (
            <div key={log.id} className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:justify-between text-xs">
              <div>
                <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{log.actorName}</span>{' '}
                <span className="text-[#64748B] dark:text-[#94A3B8]">— {log.action} · {log.target}</span>
              </div>
              <span className="font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                {new Date(log.createdAt).toLocaleString('en-IN')}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
