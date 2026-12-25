import { routeRequest, type ApiRequest } from './router';
import { fail } from './utils/response';

/**
 * Minimal ambient GAS declarations so `tsc --noEmit` stays strict without extra globals.
 */
declare const ContentService: {
  MimeType: { JSON: unknown };
  createTextOutput(content: string): { setMimeType(mime: unknown): unknown };
};

interface GasDoPostEvent {
  postData?: {
    contents?: string;
  };
}

function jsonOutput(payload: unknown): unknown {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

function makeRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Primary JSON API entrypoint (POST text/plain to avoid CORS preflight).
 */
export function doPost(e: GasDoPostEvent): unknown {
  const requestId = makeRequestId();
  try {
    const raw = e?.postData?.contents ?? '{}';
    const parsed = JSON.parse(raw) as ApiRequest;
    return jsonOutput(routeRequest(parsed, requestId));
  } catch (err) {
    return jsonOutput(
      fail(
        'INVALID_REQUEST',
        err instanceof Error ? err.message : 'Unable to parse JSON request body',
        requestId,
      ),
    );
  }
}

export function doGet(): unknown {
  const requestId = makeRequestId();
  return jsonOutput(routeRequest({ version: 'v1', action: 'system.health' }, requestId));
}
