import {
  authenticateSession,
  requireAppAccess,
  type SessionUserDto,
} from '../auth/googleAuth';
import { handleVisitorsAction } from '../modules/visitorsService';
import { getScriptProperty, SheetsAdapter, toStr } from '../repositories/sheetsAdapter';
import { ok, fail, type ApiResponse } from '../utils/response';

export interface ApiRequest {
  version?: string;
  action?: string;
  token?: string | null;
  payload?: Record<string, unknown>;
}

interface LauncherAppDto {
  appId: string;
  displayName: string;
  thaiName: string;
  description: string;
  iconEmoji: string;
  accentVar: string;
  routePath: string;
  category: string;
  sortOrder: number;
  status: string;
}

const APP_ACTION_PREFIX_MAP: Record<string, string> = {
  members: 'members',
  visitors: 'visitors',
  care: 'care',
  journey: 'journey',
  training: 'training',
  events: 'events',
  dashboard: 'dashboard',
};

function loadAllowedApps(adapter: SheetsAdapter, user: SessionUserDto): LauncherAppDto[] {
  const rows = adapter.listRows<Record<string, unknown>>('CORE_SYSTEM', '01_Sys_Apps');
  const grantedIds = new Set(user.allowedApps.map((a) => a.appId));

  return rows
    .map((row) => ({
      appId: toStr(row.App_ID),
      displayName: toStr(row.App_Name_EN) || toStr(row.Display_Name),
      thaiName: toStr(row.App_Name_TH) || toStr(row.Thai_Name),
      description: toStr(row.Description),
      iconEmoji: toStr(row.Icon_Emoji) || '✦',
      accentVar: toStr(row.Accent_Var) || '--accent-primary',
      routePath: toStr(row.Route_Path) || `/${toStr(row.App_ID)}`,
      category: toStr(row.Category) || 'Core',
      sortOrder: Number(row.Sort_Order ?? 99),
      status: toStr(row.Status) || 'ACTIVE',
    }))
    .filter((app) => {
      if (!app.appId || app.status === 'HIDDEN') return false;
      if (user.isSystemAdmin) return true;
      return grantedIds.has(app.appId);
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

/**
 * Central Action Router (Phase 1A — Google Sign-In + 2-Tier App Center Server-Side Guard)
 */
export function routeRequest(req: ApiRequest, requestId: string): ApiResponse<unknown> {
  const version = req.version ?? 'v1';
  const action = req.action ?? '';

  if (version !== 'v1') {
    return fail('UNSUPPORTED_VERSION', `Unsupported API version: ${version}`, requestId);
  }

  // Public health endpoint (never exposes secrets, property names, or Sheet IDs)
  if (action === 'system.health') {
    const isReady =
      Boolean(getScriptProperty('GOOGLE_OAUTH_CLIENT_ID')) &&
      Boolean(getScriptProperty('SHEET_ID_CORE_SYSTEM')) &&
      Boolean(getScriptProperty('SHEET_ID_CORE_MEMBERS')) &&
      Boolean(getScriptProperty('SHEET_ID_APP_VISITORS'));

    return ok(
      {
        service: 'nxlife-gas-api',
        version: 'v1',
        phase: 'phase-1a-app-center-auth',
        status: isReady ? 'READY' : 'NOT_CONFIGURED',
      },
      requestId,
    );
  }

  const adapter = new SheetsAdapter();

  // Tier-1 Authentication (Google OIDC ID Token + 02_Sys_Users Allowlist + 03_Sys_User_Apps)
  const recordLogin = action === 'auth.session' || action === 'hub.launcher';
  const auth = authenticateSession(req.token, adapter, requestId, recordLogin);
  if (!auth.ok) {
    return fail(auth.code, auth.message, requestId);
  }

  switch (action) {
    case 'auth.session':
      return ok({ user: auth.user }, requestId);

    case 'hub.launcher': {
      const apps = loadAllowedApps(adapter, auth.user);
      return ok({ user: auth.user, apps }, requestId);
    }

    default: {
      // Enforce Tier-1 App Center Guard on all domain module actions
      const prefix = action.split('.')[0];
      const requiredAppId = APP_ACTION_PREFIX_MAP[prefix];
      if (requiredAppId) {
        const guard = requireAppAccess(auth.user, requiredAppId, adapter, requestId);
        if (!guard.ok) {
          return fail(guard.code, guard.message, requestId);
        }

        if (requiredAppId === 'visitors') {
          return handleVisitorsAction(
            action,
            req.payload ?? {},
            auth.user,
            adapter,
            requestId,
          );
        }

        return fail(
          'NOT_IMPLEMENTED',
          `App "${requiredAppId}" access verified, but action "${action}" is scheduled for Phase 1B+.`,
          requestId,
        );
      }

      return fail('UNKNOWN_ACTION', `Unknown action: ${action}`, requestId);
    }
  }
}
