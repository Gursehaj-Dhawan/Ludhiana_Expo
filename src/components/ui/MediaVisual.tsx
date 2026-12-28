import { useState } from 'react';
import { getGeneratedImageUrl } from '../../lib/assets';

interface MediaVisualProps {
  imageKey: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
}

const SCHEMATIC_META: Record<
  string,
  { label: string; sub: string; accent: string; secondary: string; glyph: 'agri' | 'fasteners' | 'electrical' | 'polymer' | 'packaging' }
> = {
  agri: {
    label: 'Agricultural Systems',
    sub: 'Hall F · Tillage & Harvest',
    accent: '#16A34A',
    secondary: '#06B6D4',
    glyph: 'agri',
  },
  fasteners: {
    label: 'Fasteners & Tools',
    sub: 'Hall G · DIN 10.9 & 12.9',
    accent: '#2563EB',
    secondary: '#64748B',
    glyph: 'fasteners',
  },
  electrical: {
    label: 'Switchgear & Controls',
    sub: 'Hall H · CPRI Panels',
    accent: '#2563EB',
    secondary: '#06B6D4',
    glyph: 'electrical',
  },
  polymer: {
    label: 'Polymers & Elastomers',
    sub: 'Hall I · Precision Molding',
    accent: '#0891B2',
    secondary: '#3B82F6',
    glyph: 'polymer',
  },
  packaging: {
    label: 'Export Packaging',
    sub: 'Hall J · 7-Ply Kraft',
    accent: '#475569',
    secondary: '#2563EB',
    glyph: 'packaging',
  },
};

function SchematicArt({ imageKey, label, sub }: { imageKey: string; label?: string; sub?: string }) {
  const meta = SCHEMATIC_META[imageKey] ?? {
    label: label ?? 'Industrial Showcase',
    sub: sub ?? 'LudhianaExpo',
    accent: '#2563EB',
    secondary: '#06B6D4',
    glyph: 'fasteners' as const,
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-gradient-to-br from-[#EFF6FF] via-[#F8FAFC] to-[#E0F2FE] dark:from-[#0F1E36] dark:via-[#111C2E] dark:to-[#0C2A3A] flex flex-col justify-between p-4">
      <svg
        className="absolute inset-0 h-full w-full opacity-25 dark:opacity-20"
        viewBox="0 0 320 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <pattern id={`grid-${imageKey}`} width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke={meta.accent} strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="320" height="220" fill={`url(#grid-${imageKey})`} />
        {meta.glyph === 'agri' && (
          <g stroke={meta.accent} strokeWidth="2.5" strokeLinecap="round">
            <circle cx="215" cy="115" r="56" strokeDasharray="10 6" />
            <circle cx="215" cy="115" r="24" />
            <path d="M120 155H275M155 155L175 110H255" />
          </g>
        )}
        {meta.glyph === 'fasteners' && (
          <g stroke={meta.accent} strokeWidth="2.5">
            <polygon points="215,52 268,82 268,142 215,172 162,142 162,82" />
            <circle cx="215" cy="112" r="24" />
            <line x1="115" y1="88" x2="145" y2="88" />
            <line x1="115" y1="112" x2="145" y2="112" />
            <line x1="115" y1="136" x2="145" y2="136" />
          </g>
        )}
        {meta.glyph === 'electrical' && (
          <g stroke={meta.accent} strokeWidth="2.5" strokeLinejoin="round">
            <rect x="165" y="45" width="95" height="130" rx="6" />
            <path d="M218 72L194 114H218L206 148L234 104H210L218 72Z" stroke={meta.secondary} />
          </g>
        )}
        {meta.glyph === 'polymer' && (
          <g stroke={meta.accent} strokeWidth="2.5">
            <circle cx="212" cy="110" r="54" />
            <circle cx="212" cy="110" r="34" stroke={meta.secondary} />
            <circle cx="212" cy="110" r="14" />
          </g>
        )}
        {meta.glyph === 'packaging' && (
          <g stroke={meta.accent} strokeWidth="2.5" strokeLinejoin="round">
            <polygon points="215,48 272,80 272,146 215,178 158,146 158,80" />
            <path d="M158 80L215 112L272 80M215 112V178" />
          </g>
        )}
      </svg>
      <div className="relative z-10 mt-auto">
        <p className="text-[11px] font-medium text-[#2563EB] dark:text-[#60A5FA]">{meta.sub}</p>
        <p className="font-display text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
          {meta.label}
        </p>
      </div>
    </div>
  );
}

export function MediaVisual({
  imageKey,
  alt,
  className = '',
  imgClassName = '',
  priority = false,
}: MediaVisualProps) {
  const [failed, setFailed] = useState(false);
  const src = getGeneratedImageUrl(imageKey);

  if (!src || failed) {
    return (
      <div className={`overflow-hidden ${className}`}>
        <SchematicArt imageKey={imageKey} label={alt} />
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-[#EFF6FF] dark:bg-[#111C2E] ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={priority ? 'eager' : 'lazy'}
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${imgClassName}`}
      />
    </div>
  );
}
