import React, { useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_APP_REGISTRY,
  formatMemberCode,
  hasPermission,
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
  displayName: 'Phase 0 Preview Admin',
  authProvider: 'google',
  roles: ['ADMIN'],
  permissions: ['*'],
  scopeLevel: 'ALL',
  scopeCareIds: [],
  canExport: true,
};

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
  };

  const allowedApps = useMemo<AppRegistryEntry[]>(() => {
    const q = search.trim().toLowerCase();
    return DEFAULT_APP_REGISTRY.filter((app) => {
      if (app.status === 'HIDDEN') return false;
      if (!hasPermission(PREVIEW_ADMIN_USER, app.requiredPermission)) return false;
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

  const renderActiveRoute = () => {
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
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
            {/* Welcome & Quick Stats Hero */}
            <section
              className="nxl-card"
              style={{
                padding: '28px',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '20px',
              }}
            >
              <div style={{ maxWidth: 640 }}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                  <span className="nxl-badge nxl-badge--success">Phase 0 Ready</span>
                  <span className="nxl-badge nxl-badge--info">One Platform · One Identity</span>
                  <span className="nxl-badge nxl-badge--warning">Preview Mode (No Live PII)</span>
                </div>
                <h1 style={{ margin: 0, fontSize: 'clamp(1.5rem, 3vw, 2rem)', letterSpacing: '-0.02em' }}>
                  NxLife Digital Platform
                </h1>
                <p style={{ margin: '8px 0 0', color: 'var(--ink-secondary)', lineHeight: 1.6 }}>
                  ศูนย์กลางระบบนิเวศดิจิทัลสำหรับ <strong>Nexus Life Church</strong> — เชื่อมโยงทั้ง 8 แอปพลิเคชันด้วย
                  ตัวตนเดียว (<code>Person_ID</code> + <code>{sampleMemberCode}</code>) และฐานข้อมูลกลางแบบมีเจ้าของข้อมูลชัดเจน
                </p>
              </div>

              <div
                style={{
                  minWidth: 220,
                  padding: '16px 20px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--surface-recessed)',
                  boxShadow: 'var(--shadow-inset)',
                  display: 'grid',
                  gap: 6,
                }}
              >
                <span style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>Architecture Baseline</span>
                <strong style={{ fontSize: '0.95rem' }}>3 Groups → Multiple Cares</strong>
                <span style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                  GitHub Pages + GAS API + 2 Core Workbooks
                </span>
              </div>
            </section>

            {/* Search Filter */}
            <section style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, fontSize: '1.15rem' }}>App Launcher ({allowedApps.length})</h2>
              <div style={{ width: 'min(100%, 320px)' }}>
                <input
                  type="search"
                  className="nxl-input"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="ค้นหาแอป เช่น Care, Members, กิจกรรม..."
                  aria-label="ค้นหาแอปพลิเคชัน"
                />
              </div>
            </section>

            {/* Plug-and-Play Metadata-Driven App Grid */}
            {allowedApps.length > 0 ? (
              <section className="nxl-grid-apps" aria-label="รายการแอปพลิเคชัน">
                {allowedApps.map((app) => (
                  <button
                    key={app.appId}
                    type="button"
                    className="nxl-card nxl-card--interactive nxl-app-tile"
                    onClick={() => navigate(app.routePath)}
                    style={{ textAlign: 'left', cursor: 'pointer', width: '100%' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                      <div
                        className="nxl-clay-icon"
                        style={{ background: `var(${app.accentVar})` }}
                        aria-hidden="true"
                      >
                        {app.iconEmoji}
                      </div>
                      <span className="nxl-badge nxl-badge--info">{app.category}</span>
                    </div>

                    <div>
                      <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--ink-primary)' }}>
                        {app.displayName}
                      </div>
                      <div style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)', marginTop: 2 }}>
                        {app.thaiName}
                      </div>
                    </div>

                    <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-muted)', lineHeight: 1.5 }}>
                      {app.description}
                    </p>
                  </button>
                ))}
              </section>
            ) : (
              <EmptyState
                title="ไม่พบแอปที่ตรงกับคำค้นหา"
                description={`ไม่พบแอปสำหรับคำว่า "${search}" ลองล้างคำค้นหาเพื่อดูแอปทั้งหมดที่คุณมีสิทธิ์`}
                actionLabel="แสดงแอปทั้งหมด"
                onAction={() => setSearch('')}
              />
            )}
          </div>
        );
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Glassmorphism Sticky Header */}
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
            height: 70,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <button
            type="button"
            onClick={() => navigate('/')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              background: 'transparent',
              border: 0,
              padding: 0,
              cursor: 'pointer',
              color: 'var(--ink-primary)',
            }}
          >
            <span
              className="nxl-clay-icon"
              style={{ width: 40, height: 40, borderRadius: 14, background: 'var(--accent-primary)', fontSize: '1.1rem' }}
              aria-hidden="true"
            >
              ✦
            </span>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontWeight: 700, fontSize: '1rem', lineHeight: 1.1 }}>NxLife-Hub</div>
              <div style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)' }}>Nexus Life Church</div>
            </div>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ThemeToggle theme={theme} onToggle={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))} />
          </div>
        </div>
      </header>

      <main className="nxl-container" style={{ flex: 1, paddingTop: 'var(--space-6)', paddingBottom: 'var(--space-8)' }}>
        {renderActiveRoute()}
      </main>

      <footer
        style={{
          padding: '18px 0 28px',
          textAlign: 'center',
          fontSize: '0.82rem',
          color: 'var(--ink-muted)',
        }}
      >
        NxLife Digital Platform · Nexus Soft 3D Design System · Phase 0 Foundation
      </footer>
    </div>
  );
}
