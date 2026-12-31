import { getScriptProperty, SheetsAdapter, toBool, toStr } from '../repositories/sheetsAdapter';

interface GasHttpResponse {
  getResponseCode(): number;
  getContentText(): string;
}

declare const UrlFetchApp: {
  fetch(
    url: string,
    params?: { muteHttpExceptions?: boolean },
  ): GasHttpResponse;
};

declare const console: {
  error(...args: unknown[]): void;
};

const VALID_GOOGLE_ISSUERS = new Set([
  'https://accounts.google.com',
  'accounts.google.com',
]);

export interface VerifiedGoogleIdentity {
  email: string;
  sub: string;
  name: string;
  picture?: string;
}

export interface AllowedAppAccessDto {
  appId: string;
  appRole: string;
  scopeCareIds: string[];
}

export interface SessionUserDto {
  userId: string;
  personId: string;
  email: string;
  displayName: string;
  picture?: string;
  authProvider: string;
  isSystemAdmin: boolean;
  canExport: boolean;
  allowedApps: AllowedAppAccessDto[];
}

export interface AuthResult {
  ok: true;
  user: SessionUserDto;
}

export interface AuthErrorResult {
  ok: false;
  code: 'UNAUTHORIZED' | 'FORBIDDEN' | 'SYSTEM_UNAVAILABLE';
  message: string;
}

export function writeAuditLog(
  adapter: SheetsAdapter,
  actorUserId: string,
  action: string,
  targetSheet: string,
  targetId: string,
  detail: Record<string, unknown>,
): void {
  try {
    adapter.appendRow('CORE_SYSTEM', '05_Sys_Audit_Logs', {
      Log_ID: `LOG_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      Timestamp: new Date().toISOString(),
      Actor_User_ID: actorUserId,
      Action: action,
      Target_Sheet: targetSheet,
      Target_ID: targetId,
      Result: action === 'AUTH_DENIED' ? 'DENIED' : 'SUCCESS',
      Detail_JSON: JSON.stringify(detail),
    });
  } catch (err) {
    console.error('[NxLifeApi] Audit log write failed:', err);
  }
}

/**
 * Verifies a Google OIDC ID Token via Google's official tokeninfo endpoint
 * and validates issuer (`iss`), audience (`aud`), subject (`sub`), `email_verified`, and `exp`.
 */
export function verifyGoogleIdToken(
  idToken: string,
): { ok: true; identity: VerifiedGoogleIdentity } | AuthErrorResult {
  const expectedClientId = getScriptProperty('GOOGLE_OAUTH_CLIENT_ID');
  if (!expectedClientId) {
    console.error('[NxLifeApi] Missing required OAuth client configuration in Script Properties.');
    return {
      ok: false,
      code: 'SYSTEM_UNAVAILABLE',
      message: 'ระบบยังไม่พร้อมใช้งาน กรุณาติดต่อผู้ดูแลระบบ',
    };
  }

  const trimmed = (idToken ?? '').trim();
  if (!trimmed) {
    return {
      ok: false,
      code: 'UNAUTHORIZED',
      message: 'กรุณาเข้าสู่ระบบด้วยบัญชี Google ก่อนใช้งาน',
    };
  }

  const url = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(trimmed)}`;
  const response = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  if (response.getResponseCode() !== 200) {
    return {
      ok: false,
      code: 'UNAUTHORIZED',
      message: 'Token เข้าสู่ระบบไม่ถูกต้องหรือหมดอายุ กรุณาเข้าสู่ระบบใหม่',
    };
  }

  let claims: Record<string, string>;
  try {
    claims = JSON.parse(response.getContentText()) as Record<string, string>;
  } catch {
    return {
      ok: false,
      code: 'UNAUTHORIZED',
      message: 'ไม่สามารถยืนยันตัวตนได้ กรุณาเข้าสู่ระบบใหม่อีกครั้ง',
    };
  }

  const issuer = toStr(claims.iss);
  if (!VALID_GOOGLE_ISSUERS.has(issuer)) {
    return {
      ok: false,
      code: 'UNAUTHORIZED',
      message: 'Token ไม่ได้ออกโดยผู้ให้บริการที่ได้รับอนุญาต',
    };
  }

  if (toStr(claims.aud) !== expectedClientId) {
    return {
      ok: false,
      code: 'UNAUTHORIZED',
      message: 'Token เข้าสู่ระบบไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่',
    };
  }

  const sub = toStr(claims.sub);
  if (!sub) {
    return {
      ok: false,
      code: 'UNAUTHORIZED',
      message: 'ไม่พบรหัสยืนยันตัวตนจากบัญชี Google กรุณาเข้าสู่ระบบใหม่',
    };
  }

  if (claims.email_verified !== 'true' || !toStr(claims.email)) {
    return {
      ok: false,
      code: 'UNAUTHORIZED',
      message: 'บัญชี Google นี้ยังไม่ได้ยืนยันอีเมล',
    };
  }

  const expSeconds = Number(claims.exp ?? '0');
  if (!Number.isFinite(expSeconds) || expSeconds <= 0 || expSeconds * 1000 < Date.now()) {
    return {
      ok: false,
      code: 'UNAUTHORIZED',
      message: 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง',
    };
  }

  const normalizedEmail = toStr(claims.email).toLowerCase();
  return {
    ok: true,
    identity: {
      email: normalizedEmail,
      sub,
      name: toStr(claims.name) || normalizedEmail.split('@')[0],
      picture: toStr(claims.picture) || undefined,
    },
  };
}

/**
 * Tier-1 App Center Authentication:
 * 1) Verifies Google ID Token (`iss`, `aud`, `sub`, `email_verified`, `exp`)
 * 2) Checks Allowlist (`02_Sys_Users.Is_Active = TRUE`)
 * 3) Verifies `Auth_Subject` (`sub`) on every login (binds cleanly on first login when empty)
 * 4) Loads active App grants from `03_Sys_User_Apps`
 */
export function authenticateSession(
  token: string | null | undefined,
  adapter: SheetsAdapter,
  requestId: string,
  recordLoginTimestamp = false,
): AuthResult | AuthErrorResult {
  const verified = verifyGoogleIdToken(token ?? '');
  if (!verified.ok) return verified;

  const { email, sub, name, picture } = verified.identity;
  const sysUsers = adapter.listRows<Record<string, unknown>>('CORE_SYSTEM', '02_Sys_Users');
  const matched = sysUsers.find((u) => toStr(u.Email).toLowerCase() === email);

  if (!matched || !toBool(matched.Is_Active)) {
    writeAuditLog(adapter, 'ANONYMOUS', 'AUTH_DENIED', '02_Sys_Users', email, {
      reason: matched ? 'USER_INACTIVE' : 'EMAIL_NOT_IN_ALLOWLIST',
      requestId,
    });
    return {
      ok: false,
      code: 'FORBIDDEN',
      message: `บัญชี ${email} ยังไม่ได้รับอนุญาตให้เข้าใช้งาน NxLife-Hub App Center กรุณาติดต่อผู้ดูแลระบบ`,
    };
  }

  const userId = toStr(matched.User_ID);
  const existingSubject = toStr(matched.Auth_Subject);

  // Enforce Auth_Subject (`sub`) consistency if already bound
  if (existingSubject && existingSubject !== sub) {
    writeAuditLog(adapter, userId || 'ANONYMOUS', 'AUTH_DENIED', '02_Sys_Users', userId || email, {
      reason: 'AUTH_SUBJECT_MISMATCH',
      requestId,
    });
    return {
      ok: false,
      code: 'FORBIDDEN',
      message: 'ข้อมูลยืนยันตัวตนของบัญชีนี้ไม่ตรงกับที่ลงทะเบียนไว้ กรุณาติดต่อผู้ดูแลระบบ',
    };
  }

  const userAppsRows = adapter.listRows<Record<string, unknown>>('CORE_SYSTEM', '03_Sys_User_Apps');
  const parseScopeCareIds = (raw: unknown): string[] => {
    const s = toStr(raw);
    if (!s) return [];
    if (s.startsWith('[')) {
      try {
        const parsed = JSON.parse(s) as unknown;
        if (Array.isArray(parsed)) {
          return parsed.map((item) => toStr(item)).filter(Boolean);
        }
      } catch {
        // Fallback to comma-separated parsing
      }
    }
    return s
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  };
  const allowedApps: AllowedAppAccessDto[] = userAppsRows
    .filter((row) => toStr(row.User_ID) === userId && toBool(row.Is_Active))
    .map((row) => ({
      appId: toStr(row.App_ID),
      appRole: toStr(row.App_Role),
      scopeCareIds: parseScopeCareIds(row.Scope_Care_IDs),
    }));

  // First-time binding (existing account with empty Auth_Subject) and/or login timestamp update
  const shouldBindSubject = !existingSubject;
  if (shouldBindSubject || recordLoginTimestamp) {
    const nowIso = new Date().toISOString();
    const updates: Record<string, unknown> = {
      Updated_At: nowIso,
    };
    if (shouldBindSubject) {
      updates.Auth_Subject = sub;
    }
    if (recordLoginTimestamp) {
      updates.Last_Login_At = nowIso;
    }
    adapter.updateFieldsByKey('CORE_SYSTEM', '02_Sys_Users', 'User_ID', userId, updates);
    if (recordLoginTimestamp) {
      writeAuditLog(adapter, userId, 'AUTH_LOGIN', '02_Sys_Users', userId, {
        provider: 'google',
        subjectBound: shouldBindSubject,
        requestId,
      });
    }
  }

  return {
    ok: true,
    user: {
      userId,
      personId: toStr(matched.Person_ID),
      email,
      displayName: toStr(matched.Display_Name) || name,
      picture,
      authProvider: toStr(matched.Auth_Provider) || 'google',
      isSystemAdmin: toBool(matched.Is_System_Admin),
      canExport: toBool(matched.Can_Export),
      allowedApps,
    },
  };
}

/**
 * Tier-1 App Center Authorization Guard:
 * Prevents direct URL / API bypass for any app the user is not granted in `03_Sys_User_Apps`.
 */
export function requireAppAccess(
  user: SessionUserDto,
  appId: string,
  adapter: SheetsAdapter,
  requestId: string,
): { ok: true } | AuthErrorResult {
  if (user.isSystemAdmin) return { ok: true };
  const hasGrant = user.allowedApps.some((a) => a.appId === appId);
  if (hasGrant) return { ok: true };

  writeAuditLog(adapter, user.userId, 'AUTH_DENIED', '03_Sys_User_Apps', user.userId, {
    appId,
    reason: 'APP_NOT_GRANTED',
    requestId,
  });

  return {
    ok: false,
    code: 'FORBIDDEN',
    message: `บัญชีของคุณไม่มีสิทธิ์เปิดใช้งานแอป "${appId}"`,
  };
}
