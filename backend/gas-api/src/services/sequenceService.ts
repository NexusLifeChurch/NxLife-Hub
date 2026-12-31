import { SheetsAdapter, toStr } from '../repositories/sheetsAdapter';
import { formatMemberCode, formatVisitorCode, getSequenceKey } from '../utils/memberCode';

declare const LockService:
  | {
      getScriptLock(): {
        waitLock(timeoutInMillis: number): void;
        releaseLock(): void;
      };
    }
  | undefined;

declare const Utilities:
  | {
      getUuid(): string;
    }
  | undefined;

/**
 * Generates a standard UUIDv4 (uses GAS native `Utilities.getUuid()` when available,
 * with a pure-JS fallback for Node VM unit tests).
 */
export function generateUuid(): string {
  if (typeof Utilities !== 'undefined' && Utilities && typeof Utilities.getUuid === 'function') {
    return Utilities.getUuid();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = Math.floor(Math.random() * 16);
    const v = ch === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Formats an ISO-8601 timestamp in Asia/Bangkok (+07:00) or standard UTC ISO string.
 */
export function nowBangkokIso(date: Date = new Date()): string {
  const bangkokMs = date.getTime() + 7 * 60 * 60 * 1000;
  return new Date(bangkokMs).toISOString().replace('Z', '+07:00');
}

export function todayBangkokDate(date: Date = new Date()): string {
  return nowBangkokIso(date).slice(0, 10);
}

/**
 * Atomically increments `04_Sys_Sequences` (`MEM_YYYY` / `VIS_YYYY`) inside `LockService.getScriptLock()`
 * to allocate a duplicate-free `MYYMM-0000` or `VYYMM-0000` code (ADR-005 / ADR-012).
 */
export function allocateBusinessCode(
  adapter: SheetsAdapter,
  prefix: 'MEM' | 'VIS',
  date: Date = new Date(),
): string {
  const lock =
    typeof LockService !== 'undefined' && LockService
      ? LockService.getScriptLock()
      : null;

  if (lock) {
    lock.waitLock(15000);
  }

  try {
    // Compute year & month in Asia/Bangkok (+07:00)
    const bkkIso = nowBangkokIso(date);
    const yearCE = Number(bkkIso.slice(0, 4));
    const month = Number(bkkIso.slice(5, 7));
    const seqKey = getSequenceKey(prefix, yearCE);

    const rows = adapter.listRows<Record<string, unknown>>(
      'CORE_SYSTEM',
      '04_Sys_Sequences',
      { includeDeleted: true },
    );
    const existing = rows.find((r) => toStr(r.Sequence_Key) === seqKey);
    let nextVal = 1;

    if (existing) {
      const currentVal = Number(existing.Current_Value ?? 0);
      nextVal = (Number.isFinite(currentVal) && currentVal >= 0 ? currentVal : 0) + 1;
      adapter.updateFieldsByKey('CORE_SYSTEM', '04_Sys_Sequences', 'Sequence_Key', seqKey, {
        Current_Value: nextVal,
        Updated_At: bkkIso,
      });
    } else {
      adapter.appendRow('CORE_SYSTEM', '04_Sys_Sequences', {
        Sequence_Key: seqKey,
        Current_Value: 1,
        Updated_At: bkkIso,
      });
    }

    return prefix === 'MEM'
      ? formatMemberCode(yearCE, month, nextVal)
      : formatVisitorCode(yearCE, month, nextVal);
  } finally {
    if (lock) {
      lock.releaseLock();
    }
  }
}
