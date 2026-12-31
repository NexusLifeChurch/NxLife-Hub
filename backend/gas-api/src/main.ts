import { SchemaMismatchError } from './repositories/sheetsAdapter';
import { routeRequest, type ApiRequest } from './router';
import { fail } from './utils/response';

/**
 * Minimal ambient GAS declarations so `tsc --noEmit` stays strict without extra globals.
 */
declare const ContentService: {
  MimeType: { JSON: unknown };
  createTextOutput(content: string): { setMimeType(mime: unknown): unknown };
};

declare const console: {
  error(...args: unknown[]): void;
};

interface GasDoPostEvent {
  postData?: {
    contents?: string;
    length?: number;
  };
}

/** Maximum accepted request payload size: 100 KB (102,400 bytes) */
const MAX_PAYLOAD_BYTES = 100 * 1024;

function utf8ByteLength(str: string): number {
  let bytes = 0;
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code <= 0x7f) {
      bytes += 1;
    } else if (code <= 0x7ff) {
      bytes += 2;
    } else if (code >= 0xd800 && code <= 0xdbff) {
      // Surrogate pair (4 UTF-8 bytes)
      bytes += 4;
      i += 1;
    } else {
      bytes += 3;
    }
  }
  return bytes;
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
 * Enforces 100 KB payload limit and masks internal config/sheet errors from callers.
 */
export function doPost(e: GasDoPostEvent): unknown {
  const requestId = makeRequestId();
  const raw = e?.postData?.contents ?? '{}';

  if (typeof raw !== 'string' || utf8ByteLength(raw) > MAX_PAYLOAD_BYTES) {
    return jsonOutput(
      fail(
        'PAYLOAD_TOO_LARGE',
        'ขนาดข้อมูลคำขอเกินกว่าที่ระบบกำหนด (สูงสุด 100 KB)',
        requestId,
      ),
    );
  }

  let parsed: ApiRequest;
  try {
    const decoded = JSON.parse(raw) as unknown;
    if (!decoded || typeof decoded !== 'object' || Array.isArray(decoded)) {
      return jsonOutput(
        fail('INVALID_REQUEST', 'รูปแบบข้อมูลคำขอไม่ถูกต้อง', requestId),
      );
    }
    parsed = decoded as ApiRequest;
  } catch (err) {
    console.error(`[NxLifeApi] JSON parse error (${requestId}):`, err);
    return jsonOutput(
      fail('INVALID_REQUEST', 'รูปแบบข้อมูลคำขอไม่ถูกต้อง', requestId),
    );
  }

  try {
    return jsonOutput(routeRequest(parsed, requestId));
  } catch (err) {
    console.error(`[NxLifeApi] Unhandled backend error (${requestId}):`, err);
    if (err instanceof SchemaMismatchError) {
      return jsonOutput(
        fail(
          'SCHEMA_MISMATCH',
          'โครงสร้างตารางข้อมูลไม่ตรงกับที่ระบบรองรับ กรุณาติดต่อผู้ดูแลระบบ',
          requestId,
        ),
      );
    }
    return jsonOutput(
      fail(
        'SYSTEM_UNAVAILABLE',
        'ระบบไม่สามารถประมวลผลคำขอได้ในขณะนี้ กรุณาติดต่อผู้ดูแลระบบ',
        requestId,
      ),
    );
  }
}

export function doGet(): unknown {
  const requestId = makeRequestId();
  try {
    return jsonOutput(routeRequest({ version: 'v1', action: 'system.health' }, requestId));
  } catch (err) {
    console.error(`[NxLifeApi] Health check error (${requestId}):`, err);
    if (err instanceof SchemaMismatchError) {
      return jsonOutput(
        fail(
          'SCHEMA_MISMATCH',
          'โครงสร้างตารางข้อมูลไม่ตรงกับที่ระบบรองรับ กรุณาติดต่อผู้ดูแลระบบ',
          requestId,
        ),
      );
    }
    return jsonOutput(
      fail(
        'SYSTEM_UNAVAILABLE',
        'ระบบไม่สามารถประมวลผลคำขอได้ในขณะนี้ กรุณาติดต่อผู้ดูแลระบบ',
        requestId,
      ),
    );
  }
}
