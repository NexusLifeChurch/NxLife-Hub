import React, { useId } from 'react';

/**
 * Shared Clay 3D SVG Gradient Definitions.
 * 100% driven by CSS Custom Properties in `packages/design-system/src/tokens.css`
 * (zero hardcoded Hex values), matching the Nexus Soft 3D App Center icon suite.
 */
function ClayDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <linearGradient id={`${uid}-mint`} x1="18%" y1="10%" x2="84%" y2="92%">
        <stop offset="0%" style={{ stopColor: 'var(--clay-mint-hi)' }} />
        <stop offset="52%" style={{ stopColor: 'var(--clay-mint-mid)' }} />
        <stop offset="100%" style={{ stopColor: 'var(--clay-mint-lo)' }} />
      </linearGradient>

      <linearGradient id={`${uid}-teal`} x1="16%" y1="12%" x2="86%" y2="92%">
        <stop offset="0%" style={{ stopColor: 'var(--clay-teal-hi)' }} />
        <stop offset="54%" style={{ stopColor: 'var(--clay-teal-mid)' }} />
        <stop offset="100%" style={{ stopColor: 'var(--clay-teal-lo)' }} />
      </linearGradient>

      <linearGradient id={`${uid}-lav`} x1="18%" y1="10%" x2="85%" y2="90%">
        <stop offset="0%" style={{ stopColor: 'var(--clay-lav-hi)' }} />
        <stop offset="55%" style={{ stopColor: 'var(--clay-lav-mid)' }} />
        <stop offset="100%" style={{ stopColor: 'var(--clay-lav-lo)' }} />
      </linearGradient>

      <linearGradient id={`${uid}-slate`} x1="18%" y1="10%" x2="85%" y2="92%">
        <stop offset="0%" style={{ stopColor: 'var(--clay-slate-hi)' }} />
        <stop offset="56%" style={{ stopColor: 'var(--clay-slate-mid)' }} />
        <stop offset="100%" style={{ stopColor: 'var(--clay-slate-lo)' }} />
      </linearGradient>

      <linearGradient id={`${uid}-spec`} x1="25%" y1="0%" x2="75%" y2="100%">
        <stop offset="0%" style={{ stopColor: 'var(--clay-spec-bright)', stopOpacity: 0.72 }} />
        <stop offset="100%" style={{ stopColor: 'var(--clay-spec-bright)', stopOpacity: 0 }} />
      </linearGradient>
    </defs>
  );
}

/** Mode 1: จัดการแยกประเภท — 2x2 Clay 3D Category Tiles */
export function CategorizeClayIcon() {
  const uid = useId();
  return (
    <span className="nxl-mode-squircle" aria-hidden="true">
      <svg viewBox="0 0 32 32" width="24" height="24" focusable="false">
        <ClayDefs uid={uid} />
        {/* Top-left Mint tile */}
        <rect x="5" y="5" width="9.5" height="9.5" rx="3.4" fill={`url(#${uid}-mint)`} />
        <rect x="6.1" y="5.9" width="7" height="3.2" rx="1.6" fill={`url(#${uid}-spec)`} />
        {/* Top-right Dusty Lavender tile */}
        <rect x="17.5" y="5" width="9.5" height="9.5" rx="3.4" fill={`url(#${uid}-lav)`} />
        <rect x="18.6" y="5.9" width="7" height="3.2" rx="1.6" fill={`url(#${uid}-spec)`} />
        {/* Bottom-left Slate Blue Gray tile */}
        <rect x="5" y="17.5" width="9.5" height="9.5" rx="3.4" fill={`url(#${uid}-slate)`} />
        <rect x="6.1" y="18.4" width="7" height="3.2" rx="1.6" fill={`url(#${uid}-spec)`} />
        {/* Bottom-right Muted Teal tile */}
        <rect x="17.5" y="17.5" width="9.5" height="9.5" rx="3.4" fill={`url(#${uid}-teal)`} />
        <rect x="18.6" y="18.4" width="7" height="3.2" rx="1.6" fill={`url(#${uid}-spec)`} />
      </svg>
    </span>
  );
}

/** Mode 2: แจ้งเตือน/นัดหมาย — Clay 3D Bell & Lavender Sparkle Chime */
export function RemindersClayIcon() {
  const uid = useId();
  return (
    <span className="nxl-mode-squircle" aria-hidden="true">
      <svg viewBox="0 0 32 32" width="24" height="24" focusable="false">
        <ClayDefs uid={uid} />
        {/* Bell Clapper */}
        <circle cx="15" cy="25.2" r="2.7" fill={`url(#${uid}-slate)`} />
        {/* Plump Clay Bell Dome */}
        <path
          d="M15 6.2c-4.5 0-7.6 3.3-7.6 7.9v3.6c0 1.2-.6 2.3-1.6 3-.8.6-.4 1.9.6 1.9h17.2c1 0 1.4-1.3.6-1.9-1-.7-1.6-1.8-1.6-3v-3.6c0-4.6-3.1-7.9-7.6-7.9Z"
          fill={`url(#${uid}-mint)`}
        />
        {/* Specular Highlight */}
        <path
          d="M10.4 12.8c.2-2.7 2-4.6 4.4-4.8"
          fill="none"
          stroke="var(--clay-spec-bright)"
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity="0.72"
        />
        {/* 4-Point Lavender Sparkle (echoing visitors.png) */}
        <path
          d="M24.5 4.2c.35 1.7.85 2.2 2.55 2.55-1.7.35-2.2.85-2.55 2.55-.35-1.7-.85-2.2-2.55-2.55 1.7-.35 2.2-.85 2.55-2.55Z"
          fill={`url(#${uid}-lav)`}
        />
      </svg>
    </span>
  );
}

/** Mode 3: ดูภาพรวม — Clay 3D Ascending Pipeline Bars (echoing dashboard.png) */
export function OverviewClayIcon() {
  const uid = useId();
  return (
    <span className="nxl-mode-squircle" aria-hidden="true">
      <svg viewBox="0 0 32 32" width="24" height="24" focusable="false">
        <ClayDefs uid={uid} />
        {/* Bar 1: Soft Slate */}
        <rect x="5" y="16.5" width="5.8" height="10.5" rx="2.8" fill={`url(#${uid}-slate)`} />
        <rect x="5.9" y="17.4" width="4" height="2.8" rx="1.4" fill={`url(#${uid}-spec)`} />
        {/* Bar 2: Dusty Lavender */}
        <rect x="13.1" y="11.5" width="5.8" height="15.5" rx="2.8" fill={`url(#${uid}-lav)`} />
        <rect x="14" y="12.4" width="4" height="3.2" rx="1.4" fill={`url(#${uid}-spec)`} />
        {/* Bar 3: Glowing Mint/Teal */}
        <rect x="21.2" y="6" width="5.8" height="21" rx="2.8" fill={`url(#${uid}-mint)`} />
        <rect x="22.1" y="6.9" width="4" height="3.8" rx="1.4" fill={`url(#${uid}-spec)`} />
      </svg>
    </span>
  );
}

/** Mode 4: Assign — Clay 3D Person Bust & Assignment Badge (echoing visitors.png) */
export function AssignClayIcon() {
  const uid = useId();
  return (
    <span className="nxl-mode-squircle" aria-hidden="true">
      <svg viewBox="0 0 32 32" width="24" height="24" focusable="false">
        <ClayDefs uid={uid} />
        {/* Person Head */}
        <circle cx="13.5" cy="10.5" r="4.7" fill={`url(#${uid}-mint)`} />
        <ellipse cx="12.1" cy="8.8" rx="1.8" ry="1.1" fill={`url(#${uid}-spec)`} />
        {/* Person Shoulders */}
        <path
          d="M5.4 24.4c0-4.2 3.6-7.2 8.1-7.2s8.1 3 8.1 7.2c0 1.3-1 2.2-2.3 2.2H7.7c-1.3 0-2.3-.9-2.3-2.2Z"
          fill={`url(#${uid}-teal)`}
        />
        <path
          d="M8.5 20.3c1.3-1.2 3.1-1.8 5-1.8"
          fill="none"
          stroke="var(--clay-spec-bright)"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.6"
        />
        {/* Dusty Lavender Assign Plus Badge */}
        <circle cx="23.8" cy="10.2" r="4.6" fill={`url(#${uid}-lav)`} />
        <path
          d="M23.8 8.1v4.2M21.7 10.2h4.2"
          stroke="var(--nxl-deep-navy)"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

/** Mode 5: FollowUp — Clay 3D Kanban Board & Mint Check Pill */
export function FollowUpClayIcon() {
  const uid = useId();
  return (
    <span className="nxl-mode-squircle" aria-hidden="true">
      <svg viewBox="0 0 32 32" width="24" height="24" focusable="false">
        <ClayDefs uid={uid} />
        {/* Clay Board Tablet */}
        <rect x="5.5" y="5.5" width="21" height="21" rx="5.2" fill={`url(#${uid}-slate)`} />
        <rect x="7" y="6.7" width="18" height="3.5" rx="1.7" fill={`url(#${uid}-spec)`} />
        {/* Stage Pill 1 */}
        <rect x="9" y="11" width="14" height="3.6" rx="1.8" fill={`url(#${uid}-teal)`} />
        {/* Stage Pill 2 */}
        <rect x="9" y="16.8" width="9.5" height="3.6" rx="1.8" fill={`url(#${uid}-lav)`} />
        {/* Mint Progress Check Dot */}
        <circle cx="22.5" cy="21" r="4.8" fill={`url(#${uid}-mint)`} />
        <path
          d="m20.5 21 1.4 1.4 2.7-2.8"
          fill="none"
          stroke="var(--nxl-deep-navy)"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

/* ============================================================================
   Theme-Matched Rounded Vector Micro-Icons (Zero OS Emoji Color Clashes)
   ============================================================================ */

export function ChurchStatusIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 20 20"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      style={{ flexShrink: 0 }}
    >
      <path d="M10 2.5v3M8.5 4h3" />
      <path d="M4.5 9.2 10 5.5l5.5 3.7V17H4.5V9.2Z" />
      <path d="M8.2 17v-3.8a1.8 1.8 0 0 1 3.6 0V17" />
    </svg>
  );
}

export function SearchInputIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 20 20"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      style={{ flexShrink: 0 }}
    >
      <circle cx="9" cy="9" r="5.4" />
      <path d="m13.2 13.2 3.6 3.6" />
    </svg>
  );
}

export function NoteActionIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 20 20"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      style={{ flexShrink: 0 }}
    >
      <rect x="3.5" y="3" width="13" height="14" rx="2.6" />
      <path d="M7 7.5h6M7 10.8h6M7 14h3.8" />
    </svg>
  );
}

export function EditActionIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 20 20"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      style={{ flexShrink: 0 }}
    >
      <path d="M12.9 4.1a1.9 1.9 0 0 1 2.7 2.7L7.3 15.1 3.8 16l.9-3.5 8.2-8.4Z" />
    </svg>
  );
}

export function TrashActionIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 20 20"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      style={{ flexShrink: 0 }}
    >
      <path d="M3.8 5.6h12.4M7.6 5.6V4.1c0-.6.5-1.1 1.1-1.1h2.6c.6 0 1.1.5 1.1 1.1v1.5" />
      <path d="m5.4 5.6.8 10.1c.1.8.7 1.3 1.5 1.3h4.6c.8 0 1.4-.5 1.5-1.3l.8-10.1" />
    </svg>
  );
}

export function ReminderBandDot() {
  return (
    <span
      aria-hidden="true"
      style={{
        width: 8,
        height: 8,
        borderRadius: 'var(--radius-pill)',
        background: 'currentColor',
        display: 'inline-block',
        flexShrink: 0,
      }}
    />
  );
}
