import { useState } from 'react';
import {
  ARCHITECTURE_LAYERS,
  DEVELOPMENT_ROADMAP,
  FOLDER_STRUCTURE,
  NAV_FLOW_NODES,
  POSTGRES_SCHEMA_SQL,
} from '../../lib/blueprintData';

type BlueprintTab = 'architecture' | 'schema' | 'er' | 'navigation' | 'design' | 'structure' | 'roadmap';

const LIGHT_SWATCHES = [
  { name: 'Electric Blue', hex: '#2563EB' },
  { name: 'Cyan Accent', hex: '#06B6D4' },
  { name: 'Arctic White', hex: '#F8FAFC' },
  { name: 'Deep Slate', hex: '#0F172A' },
  { name: 'Success', hex: '#16A34A' },
  { name: 'Warning', hex: '#F59E0B' },
  { name: 'Error', hex: '#DC2626' },
];

export function BlueprintView() {
  const [tab, setTab] = useState<BlueprintTab>('architecture');

  const tabs: { id: BlueprintTab; label: string }[] = [
    { id: 'architecture', label: 'Architecture' },
    { id: 'er', label: 'ER Diagram' },
    { id: 'schema', label: 'PostgreSQL Schema' },
    { id: 'navigation', label: 'Navigation Flow' },
    { id: 'design', label: 'Design System' },
    { id: 'structure', label: 'Folder Tree' },
    { id: 'roadmap', label: '10-Phase Roadmap' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-5 space-y-6">
      <div>
        <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">
          Production Engineering Blueprint · Flutter + Django + PostgreSQL
        </p>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight">
          System Architecture &amp; Deliverables
        </h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8] max-w-3xl">
          This interactive preview runs as a React + Express full-stack web application in this sandbox, paired with the complete Flutter mobile &amp; Python Django technical specification requested below.
        </p>
      </div>

      <div className="flex gap-1.5 overflow-x-auto no-scrollbar border-b border-[#E2E8F0] dark:border-[#1E293B] pb-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`h-9 rounded-xl px-4 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              tab === t.id
                ? 'bg-[#2563EB] text-white'
                : 'border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#111C2E] text-[#475569] dark:text-[#CBD5E1]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'architecture' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {ARCHITECTURE_LAYERS.map((l, i) => (
            <div key={l.layer} className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-6 space-y-2">
              <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">0{i + 1}. Layer</p>
              <h2 className="font-display text-lg font-bold">{l.layer}</h2>
              <p className="font-mono text-xs text-[#475569] dark:text-[#94A3B8]">{l.target}</p>
              <p className="pt-1 text-sm text-[#64748B] dark:text-[#CBD5E1] leading-relaxed">{l.notes}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'er' && (
        <div className="rounded-3xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-5 overflow-x-auto">
          <h2 className="font-display text-base font-semibold mb-4">Core Entity-Relationship Diagram</h2>
          <svg viewBox="0 0 920 460" className="w-full min-w-[720px]" aria-label="LudhianaExpo ER Diagram">
            <defs>
              <marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                <path d="M0,0 L8,4 L0,8 Z" fill="#2563EB" />
              </marker>
            </defs>
            {/* Relations */}
            <path d="M190,85 L270,85" stroke="#2563EB" strokeWidth="2" markerEnd="url(#arrow)" />
            <path d="M460,85 L540,85" stroke="#2563EB" strokeWidth="2" markerEnd="url(#arrow)" />
            <path d="M365,140 L365,205" stroke="#06B6D4" strokeWidth="2" strokeDasharray="6 4" markerEnd="url(#arrow)" />
            <path d="M460,115 L540,245" stroke="#2563EB" strokeWidth="2" markerEnd="url(#arrow)" />
            <path d="M730,252 L755,252" stroke="#2563EB" strokeWidth="2" />
            <path d="M105,140 L105,380 L270,380" stroke="#06B6D4" strokeWidth="2" fill="none" markerEnd="url(#arrow)" />
            <path d="M460,380 L540,380" stroke="#2563EB" strokeWidth="2" markerEnd="url(#arrow)" />

            {/* Entities */}
            {[
              { x: 20, y: 35, w: 170, h: 105, title: 'users', fields: ['PK id (UUID)', 'email (UNIQUE)', 'role (ENUM)', 'password_hash'] },
              { x: 270, y: 35, w: 190, h: 105, title: 'industry_profiles', fields: ['PK id (UUID)', 'FK hall_id', 'FK owner_user_id', 'verification_status'] },
              { x: 540, y: 35, w: 190, h: 105, title: 'exhibition_halls', fields: ['PK id (UUID)', 'code (A..J)', 'name', 'sort_order'] },
              { x: 260, y: 205, w: 210, h: 100, title: 'industry_protected_contacts', fields: ['PK/FK industry_id', 'phone / whatsapp', 'business_email', 'gstin / udyam (LOCKED)'] },
              { x: 540, y: 205, w: 190, h: 95, title: 'products', fields: ['PK id (UUID)', 'FK industry_id', 'moq / unit_price', 'is_published'] },
              { x: 270, y: 340, w: 190, h: 88, title: 'rfqs', fields: ['PK id (UUID)', 'FK buyer_user_id', 'rfq_type (direct/open)'] },
              { x: 540, y: 340, w: 190, h: 88, title: 'quotations', fields: ['PK id (UUID)', 'FK rfq_id / industry_id', 'total_price / status'] },
              { x: 755, y: 205, w: 150, h: 95, title: 'contact_reveals', fields: ['PK id (UUID)', 'FK buyer_user_id', 'FK industry_id', 'channel / time'] },
            ].map((e) => (
              <g key={e.title}>
                <rect x={e.x} y={e.y} width={e.w} height={e.h} rx="12" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
                <rect x={e.x} y={e.y} width={e.w} height="28" rx="12" fill="#2563EB" />
                <rect x={e.x} y={e.y + 16} width={e.w} height="12" fill="#2563EB" />
                <text x={e.x + 12} y={e.y + 19} fill="#FFFFFF" fontSize="11" fontWeight="600" fontFamily="JetBrains Mono">
                  {e.title}
                </text>
                {e.fields.map((f, idx) => (
                  <text key={f} x={e.x + 12} y={e.y + 46 + idx * 15} fill="#0F172A" fontSize="10" fontFamily="JetBrains Mono">
                    {f}
                  </text>
                ))}
              </g>
            ))}
          </svg>
        </div>
      )}

      {tab === 'schema' && (
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#0B1120] p-5 overflow-x-auto">
          <pre className="font-mono text-xs leading-relaxed text-[#E2E8F0]">{POSTGRES_SCHEMA_SQL}</pre>
        </div>
      )}

      {tab === 'navigation' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {NAV_FLOW_NODES.map((g) => (
            <div key={g.group} className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-5 space-y-3">
              <h2 className="font-display text-sm font-bold text-[#2563EB] dark:text-[#60A5FA]">{g.group}</h2>
              <ul className="space-y-2">
                {g.screens.map((s) => (
                  <li key={s} className="rounded-xl bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#334155] px-3 py-2 text-xs font-medium">
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {tab === 'design' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {LIGHT_SWATCHES.map((s) => (
              <div key={s.name} className="overflow-hidden rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E]">
                <div className="h-16" style={{ backgroundColor: s.hex }} />
                <div className="p-3">
                  <p className="text-xs font-semibold">{s.name}</p>
                  <p className="font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8]">{s.hex}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-6 space-y-2">
            <h2 className="font-display text-xl font-bold">Sora — Display Heading Hierarchy</h2>
            <p className="text-sm text-[#475569] dark:text-[#CBD5E1]">
              Plus Jakarta Sans handles high-legibility mobile body copy across Arctic White (#F8FAFC) and Deep Night (#0B1120) themes, while JetBrains Mono aligns tabular IDs, GSTIN codes, and SQL schemas.
            </p>
          </div>
        </div>
      )}

      {tab === 'structure' && (
        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#0B1120] p-5 overflow-x-auto">
          <pre className="font-mono text-xs leading-relaxed text-[#E2E8F0]">{FOLDER_STRUCTURE}</pre>
        </div>
      )}

      {tab === 'roadmap' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {DEVELOPMENT_ROADMAP.map((item) => (
            <div key={item.phase} className="rounded-2xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] p-5">
              <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                {item.phase} · {item.status}
              </p>
              <h2 className="mt-1 font-display text-base font-semibold">{item.title}</h2>
              <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">{item.detail}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
