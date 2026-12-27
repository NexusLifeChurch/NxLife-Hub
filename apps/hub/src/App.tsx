import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_APP_REGISTRY,
  canAccessApp,
  formatMemberCode,
  type AppRegistryEntry,
  type SessionUser,
} from '@nxlife/shared-core';
import { EmptyState, ThemeToggle, type ThemeMode } from '@nxlife/shared-ui';
import { VisitorsApp } from '../../visitors/src';
import { MembersApp } from '../../members/src';
import { CareApp } from '../../care/src';
import { JourneyApp } from '../../journey/src';
import { TrainingApp } from '../../training/src';
import { EventsApp } from '../../events/src';
import { DashboardApp } from '../../dashboard/src';

const THEME_STORAGE_KEY = 'nxlife-theme';

const PREVIEW_ADMIN_USER: SessionUser = {
  userId: 'preview-admin',
  personId: '00000000-0000-4000-8000-000000000001',
  email: 'admin-preview@nxlife.local',
  displayName: 'Admin Preview',
  authProvider: 'google',
  isSystemAdmin: true,
  canExport: true,
  allowedApps: [],
};

/** Preview notification counts (replaced by live GAS API counts in Phase 1A+) */
const PREVIEW_BADGES: Partial<Record<AppRegistryEntry['appId'], number>> = {
  visitors: 3,
  care: 2,
};

/** Bundled Nexus Soft 3D icon assets under apps/hub/public/icons/ */
const CUSTOM_ICON_APPS = new Set<string>([
  'visitors',
  'members',
  'care',
  'journey',
  'training',
  'events',
  'dashboard',
]);

function getIconUrl(name: string): string {
  return `${import.meta.env.BASE_URL}icons/${name}.png`;
}

type DockTab = 'home' | 'search' | 'focus' | 'profile';

function readInitialTheme(): ThemeMode {
  const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function readHashRoute(): string {
  const raw = window.location.hash.replace(/^#/, '');
  return raw.startsWith('/') ? raw : '/';
}

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);
  const [route, setRoute] = useState<string>(readHashRoute);
  const [search, setSearch] = useState('');
  const [activeDock, setActiveDock] = useState<DockTab>('home');
  const [showProfileCard, setShowProfileCard] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const focusSectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    const onHashChange = () => setRoute(readHashRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (path: string) => {
    window.location.hash = path;
    if (path === '/') {
      setActiveDock('home');
      setShowProfileCard(false);
    }
  };

  const allowedApps = useMemo<AppRegistryEntry[]>(() => {
    const q = search.trim().toLowerCase();
    return DEFAULT_APP_REGISTRY.filter((app) => {
      if (app.status === 'HIDDEN') return false;
      if (!canAccessApp(PREVIEW_ADMIN_USER, app.appId)) return false;
      if (!q) return true;
      return (
        app.displayName.toLowerCase().includes(q) ||
        app.thaiName.toLowerCase().includes(q) ||
        app.description.toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q)
      );
    }).sort((a, b) => a.sortOrder - b.sortOrder);
  }, [search]);

  const sampleMemberCode = formatMemberCode(2022, 4, 14);
  const isHome = route === '/' || !['/visitors', '/members', '/care', '/journey', '/training', '/events', '/dashboard'].includes(route);

  const handleDockAction = (tab: DockTab) => {
    setActiveDock(tab);
    if (tab === 'home') {
      setShowProfileCard(false);
      setSearch('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (tab === 'search') {
      setShowProfileCard(false);
      searchInputRef.current?.focus();
      searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (tab === 'focus') {
      setShowProfileCard(false);
      focusSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (tab === 'profile') {
      setShowProfileCard((prev) => !prev);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const renderSubApp = () => {
    switch (route) {
      case '/visitors':
        return <VisitorsApp onBack={() => navigate('/')} />;
      case '/members':
        return <MembersApp onBack={() => navigate('/')} />;
      case '/care':
        return <CareApp onBack={() => navigate('/')} />;
      case '/journey':
        return <JourneyApp onBack={() => navigate('/')} />;
      case '/training':
        return <TrainingApp onBack={() => navigate('/')} />;
      case '/events':
        return <EventsApp onBack={() => navigate('/')} />;
      case '/dashboard':
        return <DashboardApp onBack={() => navigate('/')} />;
      default:
        return null;
    }
  };

  if (!isHome) {
    return (
      <div className="nxl-app-shell">
        <header
          className="nxl-glass"
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 20,
            borderLeft: 0,
            borderRight: 0,
            borderTop: 0,
          }}
        >
          <div
            className="nxl-container"
            style={{
              minHeight: 66,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              paddingTop: 'max(8px, env(safe-area-inset-top, 0px))',
              paddingBottom: 8,
            }}
          >
            <button
              type="button"
              onClick={() => navigate('/')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                background: 'transparent',
                border: 0,
                padding: 0,
                cursor: 'pointer',
                color: 'var(--ink-primary)',
                minBlockSize: 'var(--target-size)',
              }}
            >
              <span
                className="nxl-brand-mark"
                style={{ width: 38, height: 38, borderRadius: 11 }}
                aria-hidden="true"
              >
                <img src={getIconUrl('hub')} alt="" className="nxl-brand-icon-img" width={38} height={38} />
              </span>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontWeight: 700, fontSize: '0.96rem', lineHeight: 1.1 }}>NxLife-Hub</div>
                <div style={{ fontSize: '0.74rem', color: 'var(--ink-secondary)' }}>กลับหน้า App Center</div>
              </div>
            </button>

            <ThemeToggle theme={theme} onToggle={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))} />
          </div>
        </header>

        <main className="nxl-container" style={{ flex: 1, paddingTop: 'var(--space-6)', paddingBottom: 'var(--space-8)' }}>
          {renderSubApp()}
        </main>
      </div>
    );
  }

  return (
    <div className="nxl-app-shell">
      {/* Curved Deep Navy Soft 3D Hero Header (Mobile-First) */}
      <header className="nxl-hero-header">
        <div className="nxl-hero-inner">
          <div className="nxl-hero-topbar">
            <button
              type="button"
              className="nxl-brand-pill"
              onClick={() => handleDockAction('home')}
              aria-label="NxLife-Hub App Center หน้าหลัก"
            >
              <span className="nxl-brand-mark" aria-hidden="true">
                <img src={getIconUrl('hub')} alt="" className="nxl-brand-icon-img" width={44} height={44} />
              </span>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontWeight: 700, fontSize: '1.02rem', lineHeight: 1.15 }}>NxLife-Hub</div>
                <div style={{ fontSize: '0.74rem', color: 'var(--hero-ink-muted)' }}>Nexus Life Church</div>
              </div>
            </button>

            <div className="nxl-hero-actions">
              <ThemeToggle theme={theme} onToggle={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))} />
              <button
                type="button"
                className="nxl-hero-avatar"
                onClick={() => setShowProfileCard((prev) => !prev)}
                aria-label="เปิดข้อมูลบัญชีผู้ใช้"
                aria-expanded={showProfileCard}
              >
                AP
              </button>
            </div>
          </div>

          <div className="nxl-hero-greeting">
            <div>
              <h1 style={{ margin: 0, fontSize: 'clamp(1.32rem, 3.2vw, 1.75rem)', letterSpacing: '-0.02em' }}>
                สวัสดี, {PREVIEW_ADMIN_USER.displayName}
              </h1>
              <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: 'var(--hero-ink-muted)' }}>
                เลือกแอปพลิเคชันที่ได้รับสิทธิ์จาก NxLife-Hub App Center
              </p>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span className="nxl-hero-chip">System Admin</span>
              <span className="nxl-hero-chip">Preview · No Live PII</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="nxl-hub-body">
        {/* Floating Frosted Glass Search Pill */}
        <div className="nxl-glass nxl-floating-search" role="search">
          <span aria-hidden="true" style={{ fontSize: '1rem', color: 'var(--ink-secondary)', paddingLeft: 4 }}>
            🔍
          </span>
          <input
            ref={searchInputRef}
            type="search"
            className="nxl-floating-search-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาแอป เช่น Visitors, Members, Care..."
            aria-label="ค้นหาแอปพลิเคชัน"
          />
          {search && (
            <button
              type="button"
              className="nxl-btn"
              onClick={() => setSearch('')}
              style={{ padding: '6px 12px', fontSize: '0.78rem' }}
            >
              ล้าง
            </button>
          )}
        </div>

        {/* Toggleable Profile & Session Summary Card (Never exposes Person_ID) */}
        {showProfileCard && (
          <section className="nxl-card" style={{ padding: '18px 20px', display: 'grid', gap: 8 }} aria-label="ข้อมูลบัญชีผู้ใช้">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>{PREVIEW_ADMIN_USER.displayName}</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>{PREVIEW_ADMIN_USER.email}</div>
              </div>
              <span className="nxl-badge nxl-badge--success">Google Auth Ready</span>
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              มาตรฐานรหัสสมาชิก: <code>{sampleMemberCode}</code> · สิทธิ์เปิดใช้งาน {allowedApps.length} แอป
            </div>
          </section>
        )}

        {/* Mobile-First Squircle App Launcher Grid */}
        <section className="nxl-launcher-wrap" aria-label="รายการแอปพลิเคชัน">
          <div className="nxl-section-head">
            <h2 style={{ margin: 0, fontSize: '1.05rem', letterSpacing: '-0.01em' }}>
              App Launcher
            </h2>
            <span className="nxl-badge nxl-badge--info">{allowedApps.length} แอปที่ใช้งานได้</span>
          </div>

          {allowedApps.length > 0 ? (
            <div className="nxl-launcher-grid">
              {allowedApps.map((app) => {
                const badgeCount = PREVIEW_BADGES[app.appId];
                return (
                  <button
                    key={app.appId}
                    type="button"
                    className="nxl-launcher-item"
                    onClick={() => navigate(app.routePath)}
                    aria-label={`${app.displayName} — ${app.thaiName}`}
                  >
                    <span className="nxl-launcher-squircle-wrap">
                      <span className="nxl-launcher-squircle" aria-hidden="true">
                        {CUSTOM_ICON_APPS.has(app.appId) ? (
                          <img
                            src={getIconUrl(app.appId)}
                            alt=""
                            className="nxl-launcher-icon-img"
                            width={84}
                            height={84}
                            loading="eager"
                          />
                        ) : (
                          <span
                            className="nxl-launcher-squircle-glow"
                            style={{ background: `var(${app.accentVar})` }}
                          >
                            {app.iconEmoji}
                          </span>
                        )}
                      </span>
                      {badgeCount ? (
                        <span className="nxl-launcher-badge" aria-label={`แจ้งเตือน ${badgeCount} รายการ`}>
                          {badgeCount}
                        </span>
                      ) : null}
                    </span>

                    <div>
                      <div className="nxl-launcher-name">{app.displayName}</div>
                      <div className="nxl-launcher-sub">{app.thaiName}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <EmptyState
              title="ไม่พบแอปที่ตรงกับคำค้นหา"
              description={`ไม่พบแอปสำหรับคำว่า "${search}" ลองล้างคำค้นหาเพื่อดูแอปทั้งหมดที่คุณมีสิทธิ์`}
              actionLabel="แสดงแอปทั้งหมด"
              onAction={() => setSearch('')}
            />
          )}
        </section>

        {/* Quick Focus Section (Inspired by Reference #1) */}
        <section ref={focusSectionRef} aria-label="งานที่ต้องติดตามวันนี้">
          <div className="nxl-section-head">
            <h2 style={{ margin: 0, fontSize: '1.05rem', letterSpacing: '-0.01em' }}>
              งานที่ต้องติดตาม (Quick Focus)
            </h2>
            <span className="nxl-badge nxl-badge--warning">ตัวอย่าง Phase 0</span>
          </div>

          <div className="nxl-focus-list">
            <button type="button" className="nxl-focus-row" onClick={() => navigate('/visitors')}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, minInlineSize: 0 }}>
                <div className="nxl-focus-date" aria-hidden="true">
                  <span style={{ fontSize: '0.68rem', color: 'var(--ink-secondary)', fontWeight: 600 }}>NEW</span>
                  <strong style={{ fontSize: '1rem', color: 'var(--status-info-fg)' }}>3</strong>
                </div>
                <div style={{ minInlineSize: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>ผู้เยี่ยมชมใหม่รอ Assign ผู้ติดตาม</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)', marginTop: 2 }}>
                    Visitors Pipeline · สถานะ New → Assigned
                  </div>
                </div>
              </div>
              <span aria-hidden="true" style={{ color: 'var(--ink-muted)', fontSize: '1.1rem' }}>
                ›
              </span>
            </button>

            <button type="button" className="nxl-focus-row" onClick={() => navigate('/events')}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, minInlineSize: 0 }}>
                <div className="nxl-focus-date" aria-hidden="true">
                  <span style={{ fontSize: '0.68rem', color: 'var(--ink-secondary)', fontWeight: 600 }}>SUN</span>
                  <strong style={{ fontSize: '1rem', color: 'var(--status-success-fg)' }}>10:00</strong>
                </div>
                <div style={{ minInlineSize: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>Sunday Service Check-in (LINE LIFF / QR)</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)', marginTop: 2 }}>
                    Events · เตรียมเชื่อมต่อระบบเช็กชื่อใน Phase 2
                  </div>
                </div>
              </div>
              <span aria-hidden="true" style={{ color: 'var(--ink-muted)', fontSize: '1.1rem' }}>
                ›
              </span>
            </button>
          </div>
        </section>
      </main>

      {/* Desktop Footer */}
      <footer
        className="nxl-desktop-footer"
        style={{
          padding: '16px 0 28px',
          textAlign: 'center',
          fontSize: '0.8rem',
          color: 'var(--ink-muted)',
        }}
      >
        NxLife Digital Platform · Nexus Soft 3D Design System · Hybrid Mobile-First App Center
      </footer>

      {/* Mobile Frosted Glass Bottom Dock */}
      <nav className="nxl-glass nxl-bottom-dock" aria-label="เมนูหลักบนมือถือ">
        <button
          type="button"
          className="nxl-dock-btn"
          aria-current={activeDock === 'home' ? 'page' : undefined}
          onClick={() => handleDockAction('home')}
        >
          <span aria-hidden="true" style={{ fontSize: '1.15rem' }}>🏠</span>
          <span>หน้าหลัก</span>
        </button>

        <button
          type="button"
          className="nxl-dock-btn"
          aria-current={activeDock === 'search' ? 'page' : undefined}
          onClick={() => handleDockAction('search')}
        >
          <span aria-hidden="true" style={{ fontSize: '1.15rem' }}>🔍</span>
          <span>ค้นหา</span>
        </button>

        <button
          type="button"
          className="nxl-dock-btn"
          aria-current={activeDock === 'focus' ? 'page' : undefined}
          onClick={() => handleDockAction('focus')}
        >
          <span aria-hidden="true" style={{ fontSize: '1.15rem' }}>🔔</span>
          <span>ติดตาม</span>
        </button>

        <button
          type="button"
          className="nxl-dock-btn"
          aria-current={activeDock === 'profile' ? 'page' : undefined}
          onClick={() => handleDockAction('profile')}
        >
          <span aria-hidden="true" style={{ fontSize: '1.15rem' }}>👤</span>
          <span>บัญชี</span>
        </button>
      </nav>
    </div>
  );
}
