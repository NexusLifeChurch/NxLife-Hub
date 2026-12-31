import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_APP_REGISTRY,
  canAccessApp,
  formatMemberCode,
  type AppRegistryEntry,
  type SessionUser,
} from '@nxlife/shared-core';
import { createGasApiClient } from '@nxlife/api-client';
import { EmptyState, ErrorState, LoadingState, ThemeToggle, type ThemeMode } from '@nxlife/shared-ui';
import { VisitorsApp } from '../../visitors/src';
import { MembersApp } from '../../members/src';
import { CareApp } from '../../care/src';
import { JourneyApp } from '../../journey/src';
import { TrainingApp } from '../../training/src';
import { EventsApp } from '../../events/src';
import { DashboardApp } from '../../dashboard/src';
import {
  clearStoredIdToken,
  readStoredIdToken,
  storeIdToken,
} from './auth/googleSignIn';
import { LoginScreen } from './auth/LoginScreen';

const THEME_STORAGE_KEY = 'nxlife-theme';

const GAS_API_URL = (import.meta.env.VITE_GAS_API_URL ?? '').trim();
const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '').trim();
const USE_MOCK_DATA =
  (import.meta.env.VITE_USE_MOCK_DATA ?? '').trim().toLowerCase() === 'true' ||
  !GAS_API_URL ||
  !GOOGLE_CLIENT_ID;

const PREVIEW_ADMIN_USER: SessionUser = {
  userId: 'preview-admin',
  personId: '00000000-0000-4000-8000-000000000001',
  email: 'admin-preview@nxlife.local',
  displayName: 'Nexus Team',
  authProvider: 'google',
  isSystemAdmin: true,
  canExport: true,
  allowedApps: [],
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

const SUB_APP_ROUTES: Record<string, string> = {
  '/visitors': 'visitors',
  '/members': 'members',
  '/care': 'care',
  '/journey': 'journey',
  '/training': 'training',
  '/events': 'events',
  '/dashboard': 'dashboard',
};

function getIconUrl(name: string): string {
  return `${import.meta.env.BASE_URL}icons/${name}.png`;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NX';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const DEFAULT_APP_BY_ID = new Map(DEFAULT_APP_REGISTRY.map((entry) => [entry.appId, entry]));

/**
 * Keeps live values from `01_Sys_Apps` as primary source of truth,
 * filling only empty metadata fields from `DEFAULT_APP_REGISTRY`.
 */
function enrichAppEntry(app: AppRegistryEntry): AppRegistryEntry {
  const fallback = DEFAULT_APP_BY_ID.get(app.appId);
  if (!fallback) return app;
  return {
    ...app,
    displayName: app.displayName || fallback.displayName,
    thaiName: app.thaiName || fallback.thaiName,
    description: app.description || fallback.description,
    category: app.category || fallback.category,
    iconEmoji: app.iconEmoji || fallback.iconEmoji,
    accentVar: app.accentVar || fallback.accentVar,
    routePath: app.routePath || fallback.routePath,
    status: app.status || fallback.status,
  };
}

function getStatusBadgeClass(status: string): string {
  if (status === 'ACTIVE') return 'nxl-badge nxl-badge--success';
  if (status === 'BETA') return 'nxl-badge nxl-badge--warning';
  if (status === 'MAINTENANCE') return 'nxl-badge nxl-badge--error';
  return 'nxl-badge nxl-badge--info';
}

type DockTab = 'home' | 'search' | 'profile';

interface HubLauncherResponse {
  user: SessionUser;
  apps: AppRegistryEntry[];
}

function readInitialTheme(): ThemeMode {
  const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  return 'light';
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

  // Live Google Auth + GAS Launcher State (Phase 1A)
  const [idToken, setIdToken] = useState<string | null>(() => (USE_MOCK_DATA ? null : readStoredIdToken()));
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(USE_MOCK_DATA ? PREVIEW_ADMIN_USER : null);
  const [registryApps, setRegistryApps] = useState<AppRegistryEntry[]>(USE_MOCK_DATA ? DEFAULT_APP_REGISTRY : []);
  const [isLoadingSession, setIsLoadingSession] = useState<boolean>(!USE_MOCK_DATA && Boolean(readStoredIdToken()));
  const [authError, setAuthError] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const apiClient = useMemo(
    () =>
      createGasApiClient({
        baseUrl: GAS_API_URL,
        getToken: () => idToken ?? readStoredIdToken(),
      }),
    [idToken],
  );

  const fetchLiveSession = useCallback(
    async (tokenToVerify: string) => {
      setIsLoadingSession(true);
      setAuthError(null);
      const client = createGasApiClient({
        baseUrl: GAS_API_URL,
        getToken: () => tokenToVerify,
      });

      const res = await client.call<HubLauncherResponse>('hub.launcher');
      if (res.success && res.data) {
        setSessionUser(res.data.user);
        setRegistryApps(res.data.apps);
        setIsLoadingSession(false);
        return;
      }

      const code = res.error?.code ?? 'UNKNOWN';
      if (code === 'UNAUTHORIZED') {
        clearStoredIdToken();
        setIdToken(null);
      }
      setSessionUser(null);
      setRegistryApps([]);
      setAuthError(res.error?.message ?? 'ไม่สามารถตรวจสอบสิทธิ์เข้าใช้งานได้');
      setIsLoadingSession(false);
    },
    [],
  );

  useEffect(() => {
    if (!USE_MOCK_DATA && idToken) {
      void fetchLiveSession(idToken);
    }
  }, [idToken, fetchLiveSession]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    const onHashChange = () => setRoute(readHashRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleGoogleCredential = useCallback((credential: string) => {
    storeIdToken(credential);
    setIdToken(credential);
  }, []);

  const handleSignOut = useCallback(() => {
    clearStoredIdToken();
    setIdToken(null);
    setSessionUser(null);
    setRegistryApps([]);
    setAuthError(null);
    setShowProfileCard(false);
    window.location.hash = '/';
  }, []);

  const navigate = (path: string) => {
    window.location.hash = path;
    if (path === '/') {
      setActiveDock('home');
      setShowProfileCard(false);
    }
  };

  const activeUser = USE_MOCK_DATA ? PREVIEW_ADMIN_USER : sessionUser;

  const allowedApps = useMemo<AppRegistryEntry[]>(() => {
    if (!activeUser) return [];
    const q = search.trim().toLowerCase();
    return registryApps
      .map(enrichAppEntry)
      .filter((app) => {
        if (app.status === 'HIDDEN') return false;
        if (!canAccessApp(activeUser, app.appId)) return false;
        if (!q) return true;
        return (
          app.displayName.toLowerCase().includes(q) ||
          app.thaiName.toLowerCase().includes(q) ||
          app.description.toLowerCase().includes(q) ||
          app.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [activeUser, registryApps, search]);

  // Live Mode Gate: Show Login Screen or Loading State until verified
  if (!USE_MOCK_DATA) {
    if (!idToken || (!sessionUser && !isLoadingSession)) {
      return (
        <LoginScreen
          clientId={GOOGLE_CLIENT_ID}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
          onCredential={handleGoogleCredential}
          logoUrl={getIconUrl('hub-mark')}
          errorMessage={authError}
          isVerifying={isLoadingSession}
        />
      );
    }

    if (isLoadingSession || !sessionUser) {
      return (
        <div className="nxl-app-shell">
          <main className="nxl-container" style={{ paddingTop: 64 }}>
            <LoadingState label="กำลังตรวจสอบสิทธิ์และโหลด NxLife-Hub App Center..." />
          </main>
        </div>
      );
    }
  }

  const currentUser = activeUser ?? PREVIEW_ADMIN_USER;
  const sampleMemberCode = formatMemberCode(2022, 4, 14);
  const currentAppId = SUB_APP_ROUTES[route];
  const isHome = !currentAppId;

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
    if (tab === 'profile') {
      setShowProfileCard((prev) => !prev);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const renderSubApp = () => {
    if (currentAppId && !canAccessApp(currentUser, currentAppId)) {
      return (
        <ErrorState
          message={`ไม่มีสิทธิ์เข้าใช้งานแอปนี้: บัญชี ${currentUser.email} ไม่ได้รับอนุญาตให้เปิดใช้งานแอป "${currentAppId}"`}
          onRetry={() => navigate('/')}
        />
      );
    }

    switch (route) {
      case '/visitors':
        return (
          <VisitorsApp
            onBack={() => navigate('/')}
            apiClient={apiClient}
            useMockData={USE_MOCK_DATA}
            onUnauthorized={handleSignOut}
          />
        );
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
    const sidebarApps = registryApps
      .map(enrichAppEntry)
      .filter((app) => app.status !== 'HIDDEN' && canAccessApp(currentUser, app.appId))
      .sort((a, b) => a.sortOrder - b.sortOrder);

    return (
      <div className="nxl-subapp-layout">
        {/* Desktop Deep Navy Sidebar (--sidebar-bg) */}
        <aside className="nxl-subapp-sidebar" aria-label="แถบนำทางหลัก NxLife-Hub">
          <button
            type="button"
            className="nxl-brand-pill"
            onClick={() => navigate('/')}
            aria-label="กลับหน้า NxLife-Hub App Center"
          >
            <span className="nxl-brand-mark-frameless" aria-hidden="true">
              <img src={getIconUrl('hub-mark')} alt="" className="nxl-brand-icon-img" width={42} height={30} />
            </span>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontWeight: 700, fontSize: '1rem', lineHeight: 1.15 }}>NxLife-Hub</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--hero-ink-muted)' }}>กลับหน้า App Center</div>
            </div>
          </button>

          <nav className="nxl-subapp-nav" aria-label="แอปพลิเคชันที่ได้รับอนุญาต">
            <span className="nxl-subapp-nav-label">Applications</span>
            {sidebarApps.map((app) => {
              const isActive = app.appId === currentAppId;
              return (
                <button
                  key={app.appId}
                  type="button"
                  className="nxl-subapp-nav-item"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => navigate(app.routePath)}
                >
                  <span className="nxl-subapp-nav-icon" aria-hidden="true">
                    {CUSTOM_ICON_APPS.has(app.appId) ? (
                      <img
                        src={getIconUrl(app.appId)}
                        alt=""
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <span style={{ fontSize: '0.9rem' }}>{app.iconEmoji}</span>
                    )}
                  </span>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {app.displayName}
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="nxl-subapp-sidebar-footer">
            <div style={{ fontSize: '0.78rem', color: 'var(--hero-ink-muted)', lineHeight: 1.35 }}>
              <div style={{ fontWeight: 700, color: 'var(--hero-ink)' }}>{currentUser.displayName}</div>
              <div style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{currentUser.email}</div>
            </div>
            <ThemeToggle
              theme={theme}
              variant="glass"
              onToggle={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
            />
          </div>
        </aside>

        {/* Mobile/Tablet Deep Navy Sticky Frosted Header */}
        <header className="nxl-subapp-mobile-bar">
          <div
            className="nxl-container"
            style={{
              minHeight: 62,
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
              className="nxl-brand-pill"
              onClick={() => navigate('/')}
            >
              <span className="nxl-brand-mark-frameless" aria-hidden="true">
                <img src={getIconUrl('hub-mark')} alt="" className="nxl-brand-icon-img" width={40} height={28} />
              </span>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', lineHeight: 1.1 }}>NxLife-Hub</div>
                <div style={{ fontSize: '0.73rem', color: 'var(--hero-ink-muted)' }}>กลับหน้า App Center</div>
              </div>
            </button>

            <ThemeToggle
              theme={theme}
              variant="glass"
              onToggle={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
            />
          </div>
        </header>

        {/* Mist Blue Gray Soft 3D Workspace (--surface-canvas) */}
        <main className="nxl-subapp-main">{renderSubApp()}</main>
      </div>
    );
  }

  return (
    <div className="nxl-app-shell">
      {/* Deep Navy Backdrop Header (Light Sheet overlaps upward on top of this) */}
      <header className="nxl-hero-header">
        <div className="nxl-hero-inner">
          <div className="nxl-hero-topbar">
            <button
              type="button"
              className="nxl-brand-pill"
              onClick={() => handleDockAction('home')}
              aria-label="NxLife-Hub App Center หน้าหลัก"
            >
              <span className="nxl-brand-mark-frameless" aria-hidden="true">
                <img src={getIconUrl('hub-mark')} alt="" className="nxl-brand-icon-img" width={46} height={32} />
              </span>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontWeight: 700, fontSize: '1.08rem', lineHeight: 1.15, letterSpacing: '-0.01em' }}>
                  NxLife-Hub
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--hero-ink-muted)' }}>Nexus Life Church</div>
              </div>
            </button>

            <div className="nxl-hero-actions">
              <ThemeToggle
                theme={theme}
                variant="glass"
                onToggle={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              />
              <button
                type="button"
                className="nxl-hero-avatar"
                onClick={() => setShowProfileCard((prev) => !prev)}
                aria-label="เปิดข้อมูลบัญชีผู้ใช้"
                aria-expanded={showProfileCard}
                style={{ overflow: 'hidden', padding: 0 }}
              >
                {currentUser.picture ? (
                  <img
                    src={currentUser.picture}
                    alt={currentUser.displayName}
                    referrerPolicy="no-referrer"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  getInitials(currentUser.displayName)
                )}
              </button>
            </div>
          </div>

          <div>
            <h1 style={{ margin: 0, fontSize: 'clamp(1.3rem, 3.2vw, 1.7rem)', letterSpacing: '-0.02em' }}>
              สวัสดี, {currentUser.displayName}
            </h1>
            <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: 'var(--hero-ink-muted)' }}>
              App Center · ศูนย์รวมแอปพลิเคชัน Nexus Life Church
            </p>
          </div>
        </div>
      </header>

      {/* Overlapping Light Mist Sheet on top of Deep Navy Header */}
      <div className="nxl-hub-sheet">
        <main className="nxl-hub-body">
          {/* Clean Soft 3D Search Bar */}
          <div className="nxl-floating-search" role="search">
            <span aria-hidden="true" style={{ fontSize: '0.98rem', color: 'var(--ink-secondary)', paddingLeft: 2 }}>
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
            <section className="nxl-card" style={{ padding: '18px 20px', display: 'grid', gap: 10 }} aria-label="ข้อมูลบัญชีผู้ใช้">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>{currentUser.displayName}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>{currentUser.email}</div>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  {currentUser.isSystemAdmin && <span className="nxl-badge nxl-badge--info">System Admin</span>}
                  {!USE_MOCK_DATA && (
                    <button
                      type="button"
                      className="nxl-btn"
                      onClick={handleSignOut}
                      style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                    >
                      ออกจากระบบ
                    </button>
                  )}
                </div>
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                {USE_MOCK_DATA
                  ? `โหมดตัวอย่าง (ยังไม่ต่อ Google Auth) · รหัสสมาชิกมาตรฐาน: ${sampleMemberCode}`
                  : `เชื่อมต่อผ่าน Google Sign-In + GAS Auth Guard · สิทธิ์เปิดใช้งาน ${allowedApps.length} แอป`}
              </div>
            </section>
          )}

          {/* Premium Soft 3D / Glassmorphism App Cards */}
          <section className="nxl-launcher-wrap" aria-label="รายการแอปพลิเคชัน">
            <div className="nxl-section-head">
              <h2 style={{ margin: 0, fontSize: '1.05rem', letterSpacing: '-0.01em' }}>Apps</h2>
              <span style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', fontWeight: 600 }}>
                {allowedApps.length} แอป
              </span>
            </div>

            {allowedApps.length > 0 ? (
              <div className="nxl-launcher-grid">
                {allowedApps.map((app) => (
                  <button
                    key={app.appId}
                    type="button"
                    className="nxl-app-card"
                    onClick={() => navigate(app.routePath)}
                    aria-label={`${app.displayName} — ${app.thaiName}`}
                  >
                    <div className="nxl-app-card-top">
                      <span className="nxl-launcher-squircle-wrap">
                        <span className="nxl-launcher-squircle" aria-hidden="true">
                          {CUSTOM_ICON_APPS.has(app.appId) ? (
                            <img
                              src={getIconUrl(app.appId)}
                              alt=""
                              className="nxl-launcher-icon-img"
                              width={60}
                              height={60}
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
                      </span>

                      <div className="nxl-app-card-badges">
                        <span className={getStatusBadgeClass(app.status)}>{app.status}</span>
                        <span className="nxl-category-pill">{app.category}</span>
                      </div>
                    </div>

                    <div className="nxl-app-card-body">
                      <div className="nxl-app-card-title">{app.displayName}</div>
                      {app.thaiName && <div className="nxl-app-card-subtitle">{app.thaiName}</div>}
                      {app.description && <p className="nxl-app-card-desc">{app.description}</p>}
                    </div>
                  </button>
                ))}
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
          NxLife Digital Platform · Nexus Life Church
        </footer>
      </div>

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
