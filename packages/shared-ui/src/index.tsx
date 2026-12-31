import React from 'react';

export type ThemeMode = 'light' | 'dark';

export interface ThemeToggleProps {
  theme: ThemeMode;
  onToggle: () => void;
  variant?: 'default' | 'glass';
}

export function ThemeToggle({ theme, onToggle, variant = 'default' }: ThemeToggleProps) {
  const isDark = theme === 'dark';
  const btnClass = variant === 'glass' ? 'nxl-btn nxl-btn--glass' : 'nxl-btn';
  return (
    <button
      type="button"
      className={btnClass}
      onClick={onToggle}
      aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      title={isDark ? 'สลับเป็น Light Mode' : 'สลับเป็น Dark Mode'}
    >
      <span aria-hidden="true">{isDark ? '☀️' : '🌙'}</span>
      <span>{isDark ? 'Light' : 'Dark'}</span>
    </button>
  );
}

export function LoadingState({ label = 'กำลังโหลดข้อมูล...' }: { label?: string }) {
  return (
    <div className="nxl-card" style={{ padding: '24px' }} role="status" aria-live="polite">
      <div className="nxl-skeleton" style={{ height: 22, width: '40%', marginBottom: 14 }} />
      <div className="nxl-skeleton" style={{ height: 14, width: '85%', marginBottom: 10 }} />
      <div className="nxl-skeleton" style={{ height: 14, width: '65%' }} />
      <p style={{ margin: '14px 0 0', fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>{label}</p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="nxl-card nxl-state-box">
      <div style={{ fontSize: '2.2rem' }} aria-hidden="true">🫧</div>
      <h3 style={{ margin: 0 }}>{title}</h3>
      <p style={{ margin: 0, color: 'var(--ink-secondary)', maxWidth: 420 }}>{description}</p>
      {actionLabel && onAction ? (
        <button type="button" className="nxl-btn nxl-btn--primary" onClick={onAction}>
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      className="nxl-card nxl-state-box"
      style={{ borderColor: 'var(--status-error-fg)' }}
      role="alert"
    >
      <span className="nxl-badge nxl-badge--error">Error</span>
      <p style={{ margin: 0, color: 'var(--ink-primary)' }}>{message}</p>
      {onRetry ? (
        <button type="button" className="nxl-btn" onClick={onRetry}>
          ลองใหม่อีกครั้ง
        </button>
      ) : null}
    </div>
  );
}

export function SuccessBanner({ message }: { message: string }) {
  return (
    <div
      style={{
        padding: '12px 16px',
        borderRadius: 'var(--radius-md)',
        background: 'var(--status-success-bg)',
        color: 'var(--status-success-fg)',
        fontWeight: 600,
        fontSize: '0.9rem',
      }}
      role="status"
    >
      {message}
    </div>
  );
}

export function AppPlaceholderPage({
  icon,
  title,
  thaiTitle,
  description,
  phase,
  highlights,
  onBack,
}: {
  icon: string;
  title: string;
  thaiTitle: string;
  description: string;
  phase: string;
  highlights: string[];
  onBack: () => void;
}) {
  return (
    <section className="nxl-card" style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div className="nxl-clay-icon" style={{ background: 'var(--surface-recessed)' }} aria-hidden="true">
            {icon}
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.35rem' }}>{title}</h2>
            <p style={{ margin: '2px 0 0', color: 'var(--ink-secondary)', fontSize: '0.92rem' }}>{thaiTitle}</p>
          </div>
        </div>
        <span className="nxl-badge nxl-badge--info">{phase}</span>
      </div>

      <p style={{ margin: 0, color: 'var(--ink-secondary)', lineHeight: 1.6 }}>{description}</p>

      <div style={{ display: 'grid', gap: 10 }}>
        {highlights.map((item) => (
          <div
            key={item}
            style={{
              padding: '12px 16px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--surface-recessed)',
              color: 'var(--ink-primary)',
              fontSize: '0.9rem',
            }}
          >
            {item}
          </div>
        ))}
      </div>

      <div>
        <button type="button" className="nxl-btn" onClick={onBack}>
          ← กลับหน้า NxLife-Hub
        </button>
      </div>
    </section>
  );
}
