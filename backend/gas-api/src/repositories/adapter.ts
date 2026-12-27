/**
 * Swappable Data Repository Contract
 * Phase 1 uses SheetsAdapter backed by:
 *  - CORE_SYSTEM  (NxLife_Core_System — 8 sheets)
 *  - CORE_MEMBERS (NxLife_Core_Members — 9 sheets incl. API-restricted 03_Faith_Profile & 09_Line_Profiles)
 *  - APP_VISITORS (NxLife_App_Visitors — 1 sheet: 01_Visitors)
 * Future Plug-in App workbooks (Events, Growth, Care Updates) extend WorkbookKey when designed.
 */
export interface QueryOptions {
  includeDeleted?: boolean;
  limit?: number;
}

export interface DataAdapter {
  listRows<T extends Record<string, unknown>>(
    workbookKey: WorkbookKey,
    sheetName: string,
    options?: QueryOptions,
  ): T[];
  appendRow<T extends Record<string, unknown>>(
    workbookKey: WorkbookKey,
    sheetName: string,
    row: T,
  ): T;
}

export type WorkbookKey = 'CORE_SYSTEM' | 'CORE_MEMBERS' | 'APP_VISITORS';
