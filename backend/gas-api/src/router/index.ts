import { ok, fail, type ApiResponse } from '../utils/response';

export interface ApiRequest {
  version?: string;
  action?: string;
  token?: string | null;
  payload?: Record<string, unknown>;
}

/**
 * Central Action Router (Phase 0 Boilerplate — aligned with BRD v1.0)
 * Domain modules register handlers here behind Google ID Token Auth + Allowlist
 * (`02_Sys_Users`) + RBAC + Scope middleware.
 */
export function routeRequest(req: ApiRequest, requestId: string): ApiResponse<unknown> {
  const version = req.version ?? 'v1';
  const action = req.action ?? '';

  if (version !== 'v1') {
    return fail('UNSUPPORTED_VERSION', `Unsupported API version: ${version}`, requestId);
  }

  switch (action) {
    case 'system.health':
      return ok(
        {
          service: 'nxlife-gas-api',
          version: 'v1',
          phase: 'phase-0-aligned-brd-v1',
          coreWorkbooks: ['CORE_SYSTEM', 'CORE_MEMBERS'],
          pluginWorkbooks: ['APP_VISITORS'],
          careHierarchy: 'GROUP -> CARE -> MEMBER_OR_VISITOR',
        },
        requestId,
      );

    case 'auth.session':
    case 'hub.launcher':
    case 'members.search':
    case 'members.create':
    case 'visitors.list':
    case 'visitors.convert':
    case 'care.groups':
    case 'events.checkin.public':
    case 'dashboard.summary':
      return fail(
        'NOT_IMPLEMENTED',
        `Action "${action}" is scheduled for Phase 1+ after Google OAuth & Core Sheets IDs are configured.`,
        requestId,
      );

    default:
      return fail('UNKNOWN_ACTION', `Unknown action: ${action}`, requestId);
  }
}
