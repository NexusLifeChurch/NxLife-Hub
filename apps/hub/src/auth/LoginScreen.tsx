import React, { useEffect, useRef, useState } from 'react';
import { ThemeToggle, type ThemeMode } from '@nxlife/shared-ui';
import { loadGoogleIdentityScript } from './googleSignIn';

export interface LoginScreenProps {
  clientId: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onCredential: (idToken: string) => void;
  logoUrl: string;
  errorMessage?: string | null;
  isVerifying?: boolean;
}

export function LoginScreen({
  clientId,
  theme,
  onToggleTheme,
  onCredential,
  logoUrl,
  errorMessage,
  isVerifying = false,
}: LoginScreenProps) {
  const buttonContainerRef = useRef<HTMLDivElement>(null);
  const [sdkError, setSdkError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!clientId) return;

    loadGoogleIdentityScript()
      .then(() => {
        if (cancelled || !buttonContainerRef.current || !window.google?.accounts?.id) return;
        buttonContainerRef.current.innerHTML = '';
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (resp) => {
            if (resp.credential) {
              onCredential(resp.credential);
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true,
        });
        window.google.accounts.id.renderButton(buttonContainerRef.current, {
          type: 'standard',
          theme: theme === 'dark' ? 'filled_black' : 'outline',
          size: 'large',
          text: 'signin_with',
          shape: 'pill',
          width: 280,
          locale: 'th',
        });
      })
      .catch((err) => {
        if (!cancelled) {
          setSdkError(err instanceof Error ? err.message : 'ไม่สามารถโหลดปุ่มเข้าสู่ระบบ Google ได้');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [clientId, theme, onCredential]);

  return (
    <div className="nxl-app-shell">
      <header className="nxl-hero-header" style={{ paddingBottom: 72 }}>
        <div className="nxl-hero-inner">
          <div className="nxl-hero-topbar">
            <div className="nxl-brand-pill" style={{ cursor: 'default' }}>
              <span className="nxl-brand-mark-frameless" aria-hidden="true">
                <img src={logoUrl} alt="" className="nxl-brand-icon-img" width={46} height={32} />
              </span>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontWeight: 700, fontSize: '1.08rem', lineHeight: 1.15 }}>NxLife-Hub</div>
                <div style={{ fontSize: '0.74rem', color: 'var(--hero-ink-muted)' }}>Nexus Life Church</div>
              </div>
            </div>
            <ThemeToggle theme={theme} variant="glass" onToggle={onToggleTheme} />
          </div>

          <div style={{ textAlign: 'center', paddingTop: 12 }}>
            <h1 style={{ margin: 0, fontSize: 'clamp(1.4rem, 3.6vw, 1.85rem)', letterSpacing: '-0.02em' }}>
              NxLife-Hub App Center
            </h1>
            <p style={{ margin: '6px 0 0', fontSize: '0.9rem', color: 'var(--hero-ink-muted)' }}>
              เข้าสู่ระบบด้วยบัญชี Google ที่ได้รับอนุญาตจากคริสตจักร
            </p>
          </div>
        </div>
      </header>

      <div className="nxl-hub-sheet">
        <main
          className="nxl-hub-body"
          style={{ alignItems: 'center', justifyContent: 'flex-start', paddingTop: 36 }}
        >
          <section
            className="nxl-card"
            style={{
              width: 'min(100%, 420px)',
              padding: '28px 24px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 18,
              textAlign: 'center',
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: '1.12rem' }}>เข้าสู่ระบบทีมงาน</h2>
              <p style={{ margin: '6px 0 0', fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
                ระบบจะตรวจสอบสิทธิ์จากบัญชี Google และแสดงเฉพาะแอปที่คุณได้รับอนุญาต
              </p>
            </div>

            {isVerifying ? (
              <div style={{ padding: '12px 0', color: 'var(--ink-secondary)', fontSize: '0.9rem' }}>
                กำลังตรวจสอบสิทธิ์กับระบบหลังบ้าน...
              </div>
            ) : (
              <div className="nxl-google-btn-clip">
                <div
                  ref={buttonContainerRef}
                  style={{ minHeight: 40, display: 'flex', justifyContent: 'center', alignItems: 'center' }}
                />
              </div>
            )}

            {(errorMessage || sdkError) && (
              <div
                role="alert"
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--status-error-bg)',
                  color: 'var(--status-error-fg)',
                  fontSize: '0.84rem',
                  lineHeight: 1.5,
                  textAlign: 'left',
                }}
              >
                {errorMessage || sdkError}
              </div>
            )}

            <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
              หากยังไม่มีสิทธิ์เข้าใช้งาน กรุณาแจ้งอีเมล Google ของคุณต่อผู้ดูแลระบบ
            </p>
          </section>
        </main>
      </div>
    </div>
  );
}
