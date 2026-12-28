import type { DataAdapter, QueryOptions, WorkbookKey } from './adapter';

/**
 * Minimal ambient Google Apps Script declarations for SpreadsheetApp & PropertiesService.
 */
interface GasRange {
  getValues(): unknown[][];
  setValue(value: unknown): void;
}

interface GasSheet {
  getLastRow(): number;
  getLastColumn(): number;
  getRange(row: number, col: number, numRows?: number, numCols?: number): GasRange;
  appendRow(rowContents: unknown[]): void;
}

interface GasSpreadsheet {
  getSheetByName(name: string): GasSheet | null;
}

declare const SpreadsheetApp: {
  openById(id: string): GasSpreadsheet;
};

declare const PropertiesService: {
  getScriptProperties(): {
    getProperty(key: string): string | null;
  };
};

const WORKBOOK_PROPERTY_KEYS: Record<WorkbookKey, string> = {
  CORE_SYSTEM: 'SHEET_ID_CORE_SYSTEM',
  CORE_MEMBERS: 'SHEET_ID_CORE_MEMBERS',
  APP_VISITORS: 'SHEET_ID_APP_VISITORS',
};

export function getScriptProperty(key: string): string {
  const val = PropertiesService.getScriptProperties().getProperty(key);
  return (val ?? '').trim();
}

export function toBool(value: unknown): boolean {
  if (typeof value === 'boolean') return value;
  const s = String(value ?? '')
    .trim()
    .toUpperCase();
  return s === 'TRUE' || s === 'Y' || s === 'YES' || s === '1';
}

export function toStr(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return value.toISOString();
  return String(value).trim();
}

export class SheetsAdapter implements DataAdapter {
  private readonly workbookCache = new Map<WorkbookKey, GasSpreadsheet>();

  private openSheet(workbookKey: WorkbookKey, sheetName: string): GasSheet {
    let ss = this.workbookCache.get(workbookKey);
    if (!ss) {
      const propKey = WORKBOOK_PROPERTY_KEYS[workbookKey];
      const spreadsheetId = getScriptProperty(propKey);
      if (!spreadsheetId) {
        throw new Error(`Missing Script Property: ${propKey}`);
      }
      ss = SpreadsheetApp.openById(spreadsheetId);
      this.workbookCache.set(workbookKey, ss);
    }

    const sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      throw new Error(`Sheet "${sheetName}" not found in workbook ${workbookKey}`);
    }
    return sheet;
  }

  listRows<T extends Record<string, unknown>>(
    workbookKey: WorkbookKey,
    sheetName: string,
    options?: QueryOptions,
  ): T[] {
    const sheet = this.openSheet(workbookKey, sheetName);
    const lastRow = sheet.getLastRow();
    const lastCol = sheet.getLastColumn();
    if (lastRow < 2 || lastCol < 1) return [];

    const values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
    const headers = values[0].map((h) => toStr(h));
    const includeDeleted = options?.includeDeleted ?? false;
    const limit = options?.limit;

    const results: T[] = [];
    for (let i = 1; i < values.length; i++) {
      const rowValues = values[i];
      // Skip completely empty rows
      const hasData = rowValues.some((cell) => toStr(cell) !== '');
      if (!hasData) continue;

      const record: Record<string, unknown> = {};
      for (let c = 0; c < headers.length; c++) {
        const key = headers[c];
        if (!key) continue;
        record[key] = rowValues[c];
      }

      if (!includeDeleted && toStr(record.Deleted_At) !== '') {
        continue;
      }

      results.push(record as T);
      if (limit !== undefined && results.length >= limit) break;
    }

    return results;
  }

  appendRow<T extends Record<string, unknown>>(
    workbookKey: WorkbookKey,
    sheetName: string,
    row: T,
  ): T {
    const sheet = this.openSheet(workbookKey, sheetName);
    const lastCol = sheet.getLastColumn();
    if (lastCol < 1) {
      throw new Error(`Sheet "${sheetName}" has no header row`);
    }

    const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map((h) => toStr(h));
    const rowArray = headers.map((header) => (header in row ? row[header] : ''));
    sheet.appendRow(rowArray);
    return row;
  }

  updateFieldsByKey(
    workbookKey: WorkbookKey,
    sheetName: string,
    keyColumn: string,
    keyValue: string,
    updates: Record<string, unknown>,
  ): boolean {
    const sheet = this.openSheet(workbookKey, sheetName);
    const lastRow = sheet.getLastRow();
    const lastCol = sheet.getLastColumn();
    if (lastRow < 2 || lastCol < 1) return false;

    const values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
    const headers = values[0].map((h) => toStr(h));
    const keyIdx = headers.indexOf(keyColumn);
    if (keyIdx < 0) return false;

    for (let r = 1; r < values.length; r++) {
      if (toStr(values[r][keyIdx]) === keyValue) {
        const sheetRowNum = r + 1;
        for (const [colName, colVal] of Object.entries(updates)) {
          const colIdx = headers.indexOf(colName);
          if (colIdx >= 0) {
            sheet.getRange(sheetRowNum, colIdx + 1).setValue(colVal);
          }
        }
        return true;
      }
    }
    return false;
  }
}
