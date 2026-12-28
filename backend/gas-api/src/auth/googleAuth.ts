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
  code: 'UNAUTHORIZED' | 'FORBIDDEN' | 'AUTH_CONFIG_ERROR';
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
      Detail_JSON: JSON.stringify(detail),
    });
  } catch {
    // Audit logging should not crash health/auth responses if sheet is temporarily unavailable
  }
}

/**
 * Verifies a Google OIDC ID Token via Google's official tokeninfo endpoint
 * and checks audience (`aud`) against Script Property `GOOGLE_OAUTH_CLIENT_ID`.
 */
export function verifyGoogleIdToken(
  idToken: string,
): { ok: true; identity: VerifiedGoogleIdentity } | AuthErrorResult {
  const expectedClientId = getScriptProperty('GOOGLE_OAUTH_CLIENT_ID');
  if (!expectedClientId) {
    return {
      ok: false,
      code: 'AUTH_CONFIG_ERROR',
      message: 'Missing Script Property: GOOGLE_OAUTH_CLIENT_ID',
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

  const claims = JSON.parse(response.getContentText()) as Record<string, string>;
  if (claims.aud !== expectedClientId) {
    return {
      ok: false,
      code: 'UNAUTHORIZED',
      message: 'Token ไม่ตรงกับ Google OAuth Client ID ของระบบ',
    };
  }

  if (claims.email_verified !== 'true' || !claims.email) {
    return {
      ok: false,
      code: 'UNAUTHORIZED',
      message: 'บัญชี Google นี้ยังไม่ได้ยืนยันอีเมล',
    };
  }

  const expSeconds = Number(claims.exp ?? '0');
  if (expSeconds > 0 && expSeconds * 1000 < Date.now()) {
    return {
      ok: false,
      code: 'UNAUTHORIZED',
      message: 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง',
    };
  }

  return {
    ok: true,
    identity: {
      email: claims.email.trim().toLowerCase(),
      sub: toStr(claims.sub),
      name: toStr(claims.name) || claims.email.split('@')[0],
      picture: toStr(claims.picture) || undefined,
    },
  };
}

/**
 * Tier-1 App Center Authentication:
 * 1) Verifies Google ID Token
 * 2) Checks Allowlist (`02_Sys_Users.Is_Active = TRUE`)
 * 3) Loads active App grants from `03_Sys_User_Apps`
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
  const userAppsRows = adapter.listRows<Record<string, unknown>>('CORE_SYSTEM', '03_Sys_User_Apps');
  const allowedApps: AllowedAppAccessDto[] = userAppsRows
    .filter((row) => toStr(row.User_ID) === userId && toBool(row.Is_Active))
    .map((row) => ({
      appId: toStr(row.App_ID),
      appRole: toStr(row.App_Role),
      scopeCareIds: toStr(row.Scope_Care_IDs)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    }));

  if (recordLoginTimestamp) {
    const nowIso = new Date().toISOString();
    const updates: Record<string, unknown> = {
      Last_Login_At: nowIso,
      Updated_At: nowIso,
    };
    if (!toStr(matched.Auth_Subject) && sub) {
      updates.Auth_Subject = sub;
    }
    adapter.updateFieldsByKey('CORE_SYSTEM', '02_Sys_Users', 'User_ID', userId, updates);
    writeAuditLog(adapter, userId, 'AUTH_LOGIN', '02_Sys_Users', userId, {
      provider: 'google',
      requestId,
    });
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
