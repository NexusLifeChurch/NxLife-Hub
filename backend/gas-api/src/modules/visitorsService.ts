import { writeAuditLog, type SessionUserDto } from '../auth/googleAuth';
import { SheetsAdapter, toBool, toDateOnlyStr, toStr } from '../repositories/sheetsAdapter';
import { PersonResolver } from '../services/personResolver';
import {
  allocateBusinessCode,
  generateUuid,
  nowBangkokIso,
  todayBangkokDate,
} from '../services/sequenceService';
import { fail, ok, type ApiResponse } from '../utils/response';

const MEMBER_CODE_REGEX = /^M\d{2}(0[1-9]|1[0-2])-\d{4}$/;
const VISITOR_CODE_REGEX = /^V\d{2}(0[1-9]|1[0-2])-\d{4}$/;
const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const VISITOR_REFERENCE_CATEGORIES = new Set<string>([
  'Source_Code',
  'Age_Range',
  'Gender',
  'Location_Code',
  'Visitor_Interest',
  'Visitor_Status',
  'Faith_Status',
  'Church_Status',
  'Interaction_Type',
]);

const VALID_VISITOR_STATUSES = new Set<string>([
  'New',
  'Assigned',
  'In Progress',
  'Deciding',
  'Converted',
  'Closed',
]);

export type VisitorsAppRole = 'ADMIN' | 'FOLLOWER';

function getVisitorsRole(user: SessionUserDto): VisitorsAppRole {
  if (user.isSystemAdmin) return 'ADMIN';
  const grant = user.allowedApps.find((a) => a.appId === 'visitors');
  if (grant && grant.appRole.trim().toUpperCase() === 'ADMIN') return 'ADMIN';
  return 'FOLLOWER';
}

function canManageVisitorRow(
  user: SessionUserDto,
  role: VisitorsAppRole,
  row: Record<string, unknown>,
): boolean {
  if (role === 'ADMIN') return true;
  if (!user.personId) return false;
  return toStr(row.Follower_Person_ID) === user.personId;
}

function parseInterestArray(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((item) => toStr(item)).filter(Boolean);
  }
  const s = toStr(raw);
  if (!s) return [];
  if (s.startsWith('[')) {
    try {
      const parsed = JSON.parse(s) as unknown;
      if (Array.isArray(parsed)) {
        return parsed.map((item) => toStr(item)).filter(Boolean);
      }
    } catch {
      // Fallback to comma split
    }
  }
  return s
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function serializeInterestArray(raw: unknown): string {
  const arr = parseInterestArray(raw);
  return arr.length > 0 ? JSON.stringify(arr) : '[]';
}

function buildCareLookup(adapter: SheetsAdapter): {
  careNameById: Map<string, string>;
  cares: Array<{ careId: string; careName: string; careType: string }>;
} {
  const rows = adapter.listRows<Record<string, unknown>>('CORE_MEMBERS', '04_Care_Groups');
  const careNameById = new Map<string, string>();
  const cares: Array<{ careId: string; careName: string; careType: string }> = [];

  for (const row of rows) {
    const careId = toStr(row.Care_ID);
    const careName = toStr(row.Care_Name) || careId;
    if (!careId) continue;
    careNameById.set(careId, careName);

    if (toBool(row.Is_Active) && toStr(row.Unit_Type).toUpperCase() === 'CARE') {
      cares.push({
        careId,
        careName,
        careType: toStr(row.Care_Type) || 'REGULAR',
      });
    }
  }

  return { careNameById, cares };
}

function loadVisitorReferences(
  adapter: SheetsAdapter,
): Record<string, Array<{ code: string; nameTh: string; nameEn: string; sortOrder: number }>> {
  const rows = adapter.listRows<Record<string, unknown>>('CORE_SYSTEM', '06_Reference_Tables');
  const grouped: Record<
    string,
    Array<{ code: string; nameTh: string; nameEn: string; sortOrder: number }>
  > = {};

  for (const cat of VISITOR_REFERENCE_CATEGORIES) {
    grouped[cat] = [];
  }

  for (const row of rows) {
    if (!toBool(row.Is_Active)) continue;
    const category = toStr(row.Ref_Category);
    if (!VISITOR_REFERENCE_CATEGORIES.has(category)) continue;

    const code = toStr(row.Ref_Code);
    if (!code) continue;

    grouped[category].push({
      code,
      nameTh: toStr(row.Ref_Name_TH) || code,
      nameEn: toStr(row.Ref_Name_EN),
      sortOrder: Number(row.Sort_Order ?? 999),
    });
  }

  for (const cat of Object.keys(grouped)) {
    grouped[cat].sort((a, b) => a.sortOrder - b.sortOrder);
  }

  return grouped;
}

/**
 * Default-Deny Field Allowlist projection for `01_Visitors` (ADR-011 & ADR-013):
 * Never returns `Person_ID`, `Follower_Person_ID`, `Updated_By`, or unknown extra columns.
 * Resolves historical Follower name from `01_Members` even if no longer Active in `05_Leadership_Roles`.
 */
function projectVisitorView(
  row: Record<string, unknown>,
  resolver: PersonResolver,
  careNameById: Map<string, string>,
) {
  const personId = toStr(row.Person_ID);
  const followerPersonId = toStr(row.Follower_Person_ID);
  const followerMember = followerPersonId ? resolver.getMemberByPersonId(followerPersonId) : null;
  const convertedMember = personId ? resolver.getMemberByPersonId(personId) : null;
  const currentCareId = toStr(row.Current_Care_ID) || 'CARE_UNASSIGNED';

  return {
    vId: toStr(row.V_ID),
    vTimestamp: toStr(row.V_Timestamp),
    vSource: toStr(row.V_Source),
    vRef: toStr(row.V_Ref),
    vName: toStr(row.V_Name),
    vAge: toStr(row.V_Age),
    vGender: toStr(row.V_Gender),
    vLocation: toStr(row.V_Location),
    vInterest: parseInterestArray(row.V_Interest),
    tel: toStr(row.Tel),
    visitorLineId: toStr(row.Visitor_LINE_ID),
    email: toStr(row.Email),
    visitorStatus: toStr(row.Visitor_Status) || 'New',
    faithStatus: toStr(row.Faith_Status),
    churchStatus: toStr(row.Church_Status),
    currentCareId,
    currentCareName: careNameById.get(currentCareId) || currentCareId,
    followerMId: followerMember ? followerMember.mId : '',
    followerName: followerMember ? followerMember.displayName : '',
    convertedMId: convertedMember ? convertedMember.mId : '',
    vNextDate: toDateOnlyStr(row.V_Next_Date),
    vNote: toStr(row.V_Note),
    vEndNote: toStr(row.V_End_Note),
    vEndDate: toDateOnlyStr(row.V_End_Date),
    pdpaConsentAt: toStr(row.PDPA_Consent_At),
    updatedAt: toStr(row.Updated_At),
  };
}

function findVisitorRowByVId(
  adapter: SheetsAdapter,
  vIdInput: unknown,
): Record<string, unknown> | null {
  const targetVId = toStr(vIdInput).toUpperCase();
  if (!VISITOR_CODE_REGEX.test(targetVId)) return null;
  const rows = adapter.listRows<Record<string, unknown>>('APP_VISITORS', '01_Visitors');
  return rows.find((r) => toStr(r.V_ID).toUpperCase() === targetVId) ?? null;
}

function loadInteractionsForPerson(adapter: SheetsAdapter, personId: string) {
  if (!personId) return [];
  const rows = adapter.listRows<Record<string, unknown>>('CORE_MEMBERS', '08_Member_Interactions');
  return rows
    .filter((r) => toStr(r.Person_ID) === personId)
    .map((r) => ({
      trnId: toStr(r.TRN_ID),
      interactionDate: toStr(r.Interaction_Date),
      interactionType: toStr(r.Interaction_Type),
      noteContent: toStr(r.Note_Content),
      noteTag: toStr(r.Note_Tag),
      createdAt: toStr(r.Created_At),
    }))
    .sort((a, b) => (b.interactionDate || b.createdAt).localeCompare(a.interactionDate || a.createdAt));
}

export function handleVisitorsAction(
  action: string,
  payload: Record<string, unknown>,
  user: SessionUserDto,
  adapter: SheetsAdapter,
  requestId: string,
): ApiResponse<unknown> {
  const role = getVisitorsRole(user);
  const resolver = new PersonResolver(adapter);
  const { careNameById, cares } = buildCareLookup(adapter);

  // 1. Bootstrap / List Visitors
  if (action === 'visitors.bootstrap' || action === 'visitors.list') {
    const allRows = adapter.listRows<Record<string, unknown>>('APP_VISITORS', '01_Visitors');
    const scopedRows = allRows.filter((row) => canManageVisitorRow(user, role, row));
    const visitors = scopedRows
      .map((row) => projectVisitorView(row, resolver, careNameById))
      .sort((a, b) => (b.vTimestamp || b.updatedAt).localeCompare(a.vTimestamp || a.updatedAt));

    const followers = resolver.listActiveFollowers().map((f) => ({
      followerMId: f.followerMId,
      displayName: f.displayName,
      nickname: f.nickname,
      roleLevel: f.roleLevel,
    }));

    const references = loadVisitorReferences(adapter);

    return ok(
      {
        viewerRole: role,
        visitors,
        followers,
        cares,
        references,
      },
      requestId,
    );
  }

  // 2. Get Visitor Detail + Follow-up Interaction History (`08_Member_Interactions`)
  if (action === 'visitors.getByVisitorId') {
    const row = findVisitorRowByVId(adapter, payload.vId);
    if (!row) {
      return fail('NOT_FOUND', 'ไม่พบข้อมูลผู้เยี่ยมชมตามรหัส V_ID ที่ระบุ', requestId);
    }
    if (!canManageVisitorRow(user, role, row)) {
      writeAuditLog(adapter, user.userId, 'AUTH_DENIED', '01_Visitors', toStr(row.Person_ID), {
        vId: toStr(row.V_ID),
        reason: 'FOLLOWER_SCOPE_DENIED',
        requestId,
      });
      return fail('FORBIDDEN', 'คุณไม่มีสิทธิ์ดูข้อมูลผู้เยี่ยมชมรายนี้', requestId);
    }

    const personId = toStr(row.Person_ID);
    return ok(
      {
        visitor: projectVisitorView(row, resolver, careNameById),
        interactions: loadInteractionsForPerson(adapter, personId),
      },
      requestId,
    );
  }

  // 3. Create New Visitor (`ADMIN` only in internal app)
  if (action === 'visitors.create') {
    if (role !== 'ADMIN') {
      writeAuditLog(adapter, user.userId, 'AUTH_DENIED', '01_Visitors', user.userId, {
        action,
        reason: 'ADMIN_ROLE_REQUIRED',
        requestId,
      });
      return fail('FORBIDDEN', 'เฉพาะผู้ดูแล (ADMIN) เท่านั้นที่สามารถเพิ่มผู้เยี่ยมชมใหม่ในระบบหลังบ้านได้', requestId);
    }

    const vName = toStr(payload.vName);
    if (!vName) {
      return fail('VALIDATION_ERROR', 'กรุณาระบุชื่อผู้เยี่ยมชม (V_Name)', requestId);
    }

    const todayStr = todayBangkokDate();
    let followerPersonId = '';
    let initialStatus = 'New';
    let initialNextDate = '';
    const followerMIdInput = toStr(payload.followerMId).toUpperCase();
    if (followerMIdInput) {
      const activeFollowers = resolver.listActiveFollowers();
      const matchedFollower = activeFollowers.find((f) => f.followerMId === followerMIdInput);
      if (!matchedFollower) {
        return fail(
          'VALIDATION_ERROR',
          `รหัสผู้ติดตาม ${followerMIdInput} ไม่ได้เป็น Follower ที่เปิดใช้งานอยู่ใน 05_Leadership_Roles`,
          requestId,
        );
      }
      followerPersonId = matchedFollower.personId;
      initialStatus = 'Assigned';
      // State Machine Rule 2: Default V_Next_Date to the Assign date
      initialNextDate = todayStr;
    }

    const nowIso = nowBangkokIso();
    const personId = generateUuid();
    const vId = allocateBusinessCode(adapter, 'VIS');
    const careId = toStr(payload.currentCareId) || 'CARE_UNASSIGNED';
    const pdpaConsented = payload.pdpaConsented !== false;

    const newRow: Record<string, unknown> = {
      Person_ID: personId,
      V_ID: vId,
      V_Timestamp: nowIso,
      V_Source: toStr(payload.vSource),
      V_Ref: toStr(payload.vRef),
      V_Name: vName,
      V_Age: toStr(payload.vAge),
      V_Gender: toStr(payload.vGender) || 'U',
      V_Location: toStr(payload.vLocation),
      V_Interest: serializeInterestArray(payload.vInterest),
      Tel: toStr(payload.tel),
      Visitor_LINE_ID: toStr(payload.visitorLineId),
      Email: toStr(payload.email),
      Visitor_Status: initialStatus,
      Faith_Status: toStr(payload.faithStatus),
      Church_Status: toStr(payload.churchStatus),
      Current_Care_ID: careNameById.has(careId) ? careId : 'CARE_UNASSIGNED',
      Follower_Person_ID: followerPersonId,
      V_Next_Date: initialNextDate,
      V_Note: toStr(payload.vNote),
      V_End_Note: '',
      V_End_Date: '',
      PDPA_Consent_At: pdpaConsented ? nowIso : '',
      PDPA_Consent_Version: pdpaConsented ? 'v1.0' : '',
      Created_At: nowIso,
      Updated_At: nowIso,
      Updated_By: user.userId,
      Deleted_At: '',
    };

    adapter.appendRow('APP_VISITORS', '01_Visitors', newRow);
    writeAuditLog(adapter, user.userId, 'VISITOR_CREATE', '01_Visitors', personId, {
      vId,
      initialStatus,
      followerMId: followerMIdInput || undefined,
      requestId,
    });

    return ok({ visitor: projectVisitorView(newRow, resolver, careNameById) }, requestId);
  }

  // 4. Admin Assign / Change Follower (`New -> Assigned`, defaults `V_Next_Date` to assign date)
  if (action === 'visitors.assignFollower') {
    if (role !== 'ADMIN') {
      writeAuditLog(adapter, user.userId, 'AUTH_DENIED', '01_Visitors', user.userId, {
        action,
        reason: 'ADMIN_ROLE_REQUIRED',
        requestId,
      });
      return fail('FORBIDDEN', 'เฉพาะผู้ดูแล (ADMIN) เท่านั้นที่สามารถมอบหมายผู้ติดตามได้', requestId);
    }

    const row = findVisitorRowByVId(adapter, payload.vId);
    if (!row) {
      return fail('NOT_FOUND', 'ไม่พบข้อมูลผู้เยี่ยมชมตามรหัส V_ID ที่ระบุ', requestId);
    }

    const currentStatus = toStr(row.Visitor_Status) || 'New';
    if (currentStatus === 'Converted' || currentStatus === 'Closed') {
      return fail(
        'VALIDATION_ERROR',
        `ไม่สามารถเปลี่ยนผู้ติดตามได้เนื่องจากงานจบแล้ว (${currentStatus})`,
        requestId,
      );
    }

    const followerMId = toStr(payload.followerMId).toUpperCase();
    const activeFollowers = resolver.listActiveFollowers();
    const matchedFollower = activeFollowers.find((f) => f.followerMId === followerMId);
    if (!matchedFollower) {
      return fail(
        'VALIDATION_ERROR',
        'กรุณาเลือกผู้ติดตามที่มีสถานะ Active FOLLOWER ในตารางผู้นำ (05_Leadership_Roles)',
        requestId,
      );
    }

    const nextStatus = currentStatus === 'New' ? 'Assigned' : currentStatus;
    const todayStr = todayBangkokDate();
    const requestedNextDate = toDateOnlyStr(payload.vNextDate);
    const existingNextDate = toDateOnlyStr(row.V_Next_Date);
    // Rule 2: Default V_Next_Date to assign date when assigning
    const nextDate =
      requestedNextDate && DATE_ONLY_REGEX.test(requestedNextDate)
        ? requestedNextDate
        : existingNextDate || todayStr;

    const nowIso = nowBangkokIso();
    const updates: Record<string, unknown> = {
      Follower_Person_ID: matchedFollower.personId,
      Visitor_Status: nextStatus,
      V_Next_Date: nextDate,
      Updated_At: nowIso,
      Updated_By: user.userId,
    };
    if (payload.vNote !== undefined) {
      updates.V_Note = toStr(payload.vNote);
    }

    const vId = toStr(row.V_ID);
    adapter.updateFieldsByKey('APP_VISITORS', '01_Visitors', 'V_ID', vId, updates);
    writeAuditLog(adapter, user.userId, 'VISITOR_ASSIGN', '01_Visitors', toStr(row.Person_ID), {
      vId,
      followerMId,
      nextStatus,
      vNextDate: nextDate,
      requestId,
    });

    const updatedRow = { ...row, ...updates };
    return ok({ visitor: projectVisitorView(updatedRow, resolver, careNameById) }, requestId);
  }

  // 5. Quick Note Edit (`visitors.updateNote` — updates `V_Note` directly)
  if (action === 'visitors.updateNote') {
    const row = findVisitorRowByVId(adapter, payload.vId);
    if (!row) {
      return fail('NOT_FOUND', 'ไม่พบข้อมูลผู้เยี่ยมชมตามรหัส V_ID ที่ระบุ', requestId);
    }
    if (!canManageVisitorRow(user, role, row)) {
      writeAuditLog(adapter, user.userId, 'AUTH_DENIED', '01_Visitors', toStr(row.Person_ID), {
        vId: toStr(row.V_ID),
        reason: 'FOLLOWER_SCOPE_DENIED',
        requestId,
      });
      return fail('FORBIDDEN', 'คุณไม่มีสิทธิ์แก้ไขบันทึกของผู้เยี่ยมชมรายนี้', requestId);
    }

    const nowIso = nowBangkokIso();
    const vId = toStr(row.V_ID);
    const updates: Record<string, unknown> = {
      V_Note: toStr(payload.vNote),
      Updated_At: nowIso,
      Updated_By: user.userId,
    };
    adapter.updateFieldsByKey('APP_VISITORS', '01_Visitors', 'V_ID', vId, updates);

    const updatedRow = { ...row, ...updates };
    return ok({ visitor: projectVisitorView(updatedRow, resolver, careNameById) }, requestId);
  }

  // 6. Full Edit / Status Update (`visitors.updateStatus` & `visitors.update` — enforces 6-Stage State Machine)
  if (action === 'visitors.updateStatus' || action === 'visitors.update') {
    const row = findVisitorRowByVId(adapter, payload.vId);
    if (!row) {
      return fail('NOT_FOUND', 'ไม่พบข้อมูลผู้เยี่ยมชมตามรหัส V_ID ที่ระบุ', requestId);
    }
    if (!canManageVisitorRow(user, role, row)) {
      writeAuditLog(adapter, user.userId, 'AUTH_DENIED', '01_Visitors', toStr(row.Person_ID), {
        vId: toStr(row.V_ID),
        reason: 'FOLLOWER_SCOPE_DENIED',
        requestId,
      });
      return fail('FORBIDDEN', 'คุณไม่มีสิทธิ์แก้ไขข้อมูลผู้เยี่ยมชมรายนี้', requestId);
    }

    const currentStatus = toStr(row.Visitor_Status) || 'New';
    const targetStatus = toStr(payload.visitorStatus) || currentStatus;
    if (!VALID_VISITOR_STATUSES.has(targetStatus)) {
      return fail('VALIDATION_ERROR', `สถานะไม่ถูกต้อง: ${targetStatus}`, requestId);
    }

    // Resolve Follower (Admin may change Follower to an active FOLLOWER, while preserving historical non-active Follower if unchanged!)
    let effectiveFollowerPersonId = toStr(row.Follower_Person_ID);
    const existingFollowerMember = effectiveFollowerPersonId
      ? resolver.getMemberByPersonId(effectiveFollowerPersonId)
      : null;

    if (role === 'ADMIN' && payload.followerMId !== undefined) {
      const requestedFollowerMId = toStr(payload.followerMId).toUpperCase();
      if (!requestedFollowerMId) {
        if (targetStatus !== 'New') {
          return fail(
            'VALIDATION_ERROR',
            'สถานะตั้งแต่ Assigned เป็นต้นไป จำเป็นต้องมีผู้ติดตาม (Follower) ห้ามปล่อยว่าง',
            requestId,
          );
        }
        effectiveFollowerPersonId = '';
      } else if (existingFollowerMember && existingFollowerMember.mId === requestedFollowerMId) {
        // Unchanged historical follower — preserve even if no longer Active in 05_Leadership_Roles!
      } else {
        const activeFollowers = resolver.listActiveFollowers();
        const matched = activeFollowers.find((f) => f.followerMId === requestedFollowerMId);
        if (!matched) {
          return fail(
            'VALIDATION_ERROR',
            `ผู้ติดตาม ${requestedFollowerMId} ไม่ได้เป็น Active FOLLOWER ใน 05_Leadership_Roles`,
            requestId,
          );
        }
        effectiveFollowerPersonId = matched.personId;
      }
    }

    // State Machine Rule 1 & 2: Cannot leave `New` (or enter any non-New status) without a Follower!
    if (targetStatus === 'New') {
      if (effectiveFollowerPersonId) {
        return fail(
          'VALIDATION_ERROR',
          'เคสที่มีผู้ติดตามแล้วไม่สามารถตั้งสถานะกลับเป็น New ได้ (ใช้สถานะ Assigned แทน)',
          requestId,
        );
      }
    } else if (!effectiveFollowerPersonId) {
      return fail(
        'VALIDATION_ERROR',
        'ห้ามข้ามจากสถานะ New ไปสถานะอื่นหากยังไม่มีผู้ติดตาม (กรุณา Assign Follower ก่อน)',
        requestId,
      );
    }

    const todayStr = todayBangkokDate();
    const nowIso = nowBangkokIso();
    const updates: Record<string, unknown> = {
      Visitor_Status: targetStatus,
      Follower_Person_ID: effectiveFollowerPersonId,
      Updated_At: nowIso,
      Updated_By: user.userId,
    };

    // Strict separation between V_Next_Date (Active states) and V_End_Date (Terminal states)!
    if (targetStatus === 'Assigned') {
      const candidateNext =
        payload.vNextDate !== undefined
          ? toDateOnlyStr(payload.vNextDate)
          : toDateOnlyStr(row.V_Next_Date) || todayStr;
      updates.V_Next_Date = candidateNext || todayStr;
    } else if (targetStatus === 'In Progress') {
      const nextDate = toDateOnlyStr(payload.vNextDate ?? row.V_Next_Date);
      if (!nextDate || !DATE_ONLY_REGEX.test(nextDate)) {
        return fail(
          'VALIDATION_ERROR',
          'สถานะ In Progress (กำลังติดตามผล) จำเป็นต้องระบุวันนัดหมายครั้งต่อไป (V_Next_Date)',
          requestId,
        );
      }
      updates.V_Next_Date = nextDate;
    } else if (targetStatus === 'Deciding') {
      // Rule 4: Optional V_Next_Date on Deciding — preserve if provided/existing, allow explicit empty string
      if (payload.vNextDate !== undefined) {
        const nextDate = toDateOnlyStr(payload.vNextDate);
        if (nextDate && !DATE_ONLY_REGEX.test(nextDate)) {
          return fail('VALIDATION_ERROR', 'รูปแบบวันนัดหมาย (V_Next_Date) ต้องเป็น YYYY-MM-DD', requestId);
        }
        updates.V_Next_Date = nextDate;
      }
    } else if (targetStatus === 'Converted') {
      // Rule 5: Converted requires confirmed M_ID in 01_Members sharing Person_ID + V_End_Date (NEVER overwrite V_Next_Date!)
      const existingMember = resolver.getMemberByPersonId(toStr(row.Person_ID));
      const confirmedMId = toStr(payload.confirmedMId || existingMember?.mId).toUpperCase();
      if (!MEMBER_CODE_REGEX.test(confirmedMId)) {
        return fail(
          'VALIDATION_ERROR',
          'สถานะ Converted ต้องยืนยันด้วยรหัสสมาชิก (M_ID) รูปแบบ MYYMM-0000',
          requestId,
        );
      }
      const matchedMember = resolver.getMemberByMId(confirmedMId);
      if (!matchedMember) {
        return fail(
          'VALIDATION_ERROR',
          `ไม่พบรหัสสมาชิก ${confirmedMId} ใน 01_Members กรุณาขึ้นทะเบียนสมาชิกก่อนยืนยันสถานะ Converted`,
          requestId,
        );
      }
      if (matchedMember.personId !== toStr(row.Person_ID)) {
        return fail(
          'VALIDATION_ERROR',
          `รหัสสมาชิก ${confirmedMId} ผูกอยู่กับบุคคลอื่นในระบบ (ต้องใช้ Person_ID เดียวกัน)`,
          requestId,
        );
      }
      const endDate = toDateOnlyStr(payload.vEndDate) || toDateOnlyStr(row.V_End_Date) || todayStr;
      if (!DATE_ONLY_REGEX.test(endDate)) {
        return fail('VALIDATION_ERROR', 'รูปแบบวันที่จบงาน (V_End_Date) ต้องเป็น YYYY-MM-DD', requestId);
      }
      updates.V_End_Date = endDate;

      if (payload.appendSummaryToMemberNote) {
        const interests = parseInterestArray(payload.vInterest ?? row.V_Interest).join(', ');
        const noteText = toStr(payload.vNote ?? row.V_Note);
        const summaryLine = `[Converted จาก ${toStr(row.V_ID)} เมื่อ ${endDate}] ชื่อเดิม: ${toStr(
          payload.vName ?? row.V_Name,
        )}${interests ? ` | ความสนใจ: ${interests}` : ''}${
          noteText ? ` | สรุปติดตาม: ${noteText}` : ''
        }`;
        const combinedNote = matchedMember.memberNote
          ? `${matchedMember.memberNote}\n${summaryLine}`
          : summaryLine;
        adapter.updateFieldsByKey('CORE_MEMBERS', '01_Members', 'M_ID', confirmedMId, {
          Member_Note: combinedNote,
          Updated_At: nowIso,
          Updated_By: user.userId,
        });
      }
    } else if (targetStatus === 'Closed') {
      // Rule 6: Closed requires V_End_Note + V_End_Date (NEVER overwrite V_Next_Date!)
      const endNote = toStr(payload.vEndNote ?? row.V_End_Note);
      if (!endNote) {
        return fail(
          'VALIDATION_ERROR',
          'สถานะ Closed (พอแค่นี้) จำเป็นต้องระบุเหตุผลใน V_End_Note',
          requestId,
        );
      }
      const endDate = toDateOnlyStr(payload.vEndDate) || toDateOnlyStr(row.V_End_Date) || todayStr;
      if (!DATE_ONLY_REGEX.test(endDate)) {
        return fail('VALIDATION_ERROR', 'รูปแบบวันที่จบงาน (V_End_Date) ต้องเป็น YYYY-MM-DD', requestId);
      }
      updates.V_End_Note = endNote;
      updates.V_End_Date = endDate;
    }

    // Default-Deny Writable Field Allowlist (ADR-013)
    if (payload.vName !== undefined) {
      const nextName = toStr(payload.vName);
      if (!nextName) {
        return fail('VALIDATION_ERROR', 'ชื่อผู้เยี่ยมชม (V_Name) ห้ามว่าง', requestId);
      }
      updates.V_Name = nextName;
    }
    if (payload.vSource !== undefined) updates.V_Source = toStr(payload.vSource);
    if (payload.vRef !== undefined) updates.V_Ref = toStr(payload.vRef);
    if (payload.vNote !== undefined) updates.V_Note = toStr(payload.vNote);
    if (payload.tel !== undefined) updates.Tel = toStr(payload.tel);
    if (payload.visitorLineId !== undefined) updates.Visitor_LINE_ID = toStr(payload.visitorLineId);
    if (payload.email !== undefined) updates.Email = toStr(payload.email);
    if (payload.vAge !== undefined) updates.V_Age = toStr(payload.vAge);
    if (payload.vGender !== undefined) updates.V_Gender = toStr(payload.vGender);
    if (payload.vLocation !== undefined) updates.V_Location = toStr(payload.vLocation);
    if (payload.vInterest !== undefined) {
      updates.V_Interest = serializeInterestArray(payload.vInterest);
    }
    if (payload.faithStatus !== undefined) updates.Faith_Status = toStr(payload.faithStatus);
    if (payload.churchStatus !== undefined) updates.Church_Status = toStr(payload.churchStatus);
    if (role === 'ADMIN' && payload.currentCareId !== undefined) {
      const requestedCare = toStr(payload.currentCareId);
      if (careNameById.has(requestedCare)) {
        updates.Current_Care_ID = requestedCare;
      }
    }

    const vId = toStr(row.V_ID);
    adapter.updateFieldsByKey('APP_VISITORS', '01_Visitors', 'V_ID', vId, updates);
    writeAuditLog(adapter, user.userId, 'VISITOR_UPDATE', '01_Visitors', toStr(row.Person_ID), {
      vId,
      targetStatus,
      requestId,
    });

    const updatedRow = { ...row, ...updates };
    return ok({ visitor: projectVisitorView(updatedRow, resolver, careNameById) }, requestId);
  }

  // 7. Add Per-Call Follow-up Interaction (`08_Member_Interactions` linked by `Person_ID`)
  if (action === 'visitors.addInteraction') {
    const row = findVisitorRowByVId(adapter, payload.vId);
    if (!row) {
      return fail('NOT_FOUND', 'ไม่พบข้อมูลผู้เยี่ยมชมตามรหัส V_ID ที่ระบุ', requestId);
    }
    if (!canManageVisitorRow(user, role, row)) {
      writeAuditLog(adapter, user.userId, 'AUTH_DENIED', '08_Member_Interactions', toStr(row.Person_ID), {
        vId: toStr(row.V_ID),
        reason: 'FOLLOWER_SCOPE_DENIED',
        requestId,
      });
      return fail('FORBIDDEN', 'คุณไม่มีสิทธิ์บันทึกการติดตามสำหรับผู้เยี่ยมชมรายนี้', requestId);
    }

    const interactionType = toStr(payload.interactionType) || 'CALL';
    const noteContent = toStr(payload.noteContent);
    if (!noteContent) {
      return fail('VALIDATION_ERROR', 'กรุณากรอกรายละเอียดการพูดคุย/ติดตามผล', requestId);
    }

    const nowIso = nowBangkokIso();
    const personId = toStr(row.Person_ID);
    const vId = toStr(row.V_ID);
    const trnId = `INT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const interactionDate = toStr(payload.interactionDate) || nowIso;
    const noteTag = toStr(payload.noteTag) || 'Visitor';

    adapter.appendRow('CORE_MEMBERS', '08_Member_Interactions', {
      TRN_ID: trnId,
      Person_ID: personId,
      Interaction_Date: interactionDate,
      Interaction_Type: interactionType,
      Note_Content: noteContent,
      Note_Tag: noteTag,
      Attachment_Drive_ID: '',
      Created_By: user.userId,
      Created_At: nowIso,
      Updated_By: user.userId,
      Updated_At: nowIso,
      Deleted_At: '',
    });

    const visitorUpdates: Record<string, unknown> = {
      Updated_At: nowIso,
      Updated_By: user.userId,
    };
    if (payload.updateLatestNote !== false) {
      visitorUpdates.V_Note = noteContent;
    }
    const nextDate = toDateOnlyStr(payload.vNextDate);
    if (nextDate && DATE_ONLY_REGEX.test(nextDate)) {
      visitorUpdates.V_Next_Date = nextDate;
    }
    adapter.updateFieldsByKey('APP_VISITORS', '01_Visitors', 'V_ID', vId, visitorUpdates);

    writeAuditLog(adapter, user.userId, 'VISITOR_INTERACTION', '08_Member_Interactions', personId, {
      vId,
      trnId,
      interactionType,
      requestId,
    });

    const updatedRow = { ...row, ...visitorUpdates };
    return ok(
      {
        visitor: projectVisitorView(updatedRow, resolver, careNameById),
        interactions: loadInteractionsForPerson(adapter, personId),
      },
      requestId,
    );
  }

  // 8. Dedicated Convert Visitor -> Member (`Converted` — NEVER overwrites `V_Next_Date`, blocks `New` without Follower)
  if (action === 'visitors.convert') {
    return handleVisitorsAction(
      'visitors.update',
      {
        ...payload,
        visitorStatus: 'Converted',
      },
      user,
      adapter,
      requestId,
    );
  }

  // 9. Dedicated Close Visitor (`Closed` — NEVER overwrites `V_Next_Date`, blocks `New` without Follower)
  if (action === 'visitors.close') {
    return handleVisitorsAction(
      'visitors.update',
      {
        ...payload,
        visitorStatus: 'Closed',
      },
      user,
      adapter,
      requestId,
    );
  }

  // 10. Soft Delete Visitor (`Deleted_At` — ADMIN only, no ADMIN_PIN)
  if (action === 'visitors.delete') {
    if (role !== 'ADMIN') {
      writeAuditLog(adapter, user.userId, 'AUTH_DENIED', '01_Visitors', user.userId, {
        action,
        vId: toStr(payload.vId),
        reason: 'ADMIN_ROLE_REQUIRED',
        requestId,
      });
      return fail('FORBIDDEN', 'เฉพาะผู้ดูแล (ADMIN) เท่านั้นที่สามารถลบรายการผู้เยี่ยมชมได้', requestId);
    }

    const row = findVisitorRowByVId(adapter, payload.vId);
    if (!row) {
      return fail('NOT_FOUND', 'ไม่พบข้อมูลผู้เยี่ยมชมตามรหัส V_ID ที่ระบุ', requestId);
    }

    const nowIso = nowBangkokIso();
    const vId = toStr(row.V_ID);
    adapter.updateFieldsByKey('APP_VISITORS', '01_Visitors', 'V_ID', vId, {
      Deleted_At: nowIso,
      Updated_At: nowIso,
      Updated_By: user.userId,
    });

    writeAuditLog(adapter, user.userId, 'VISITOR_DELETE', '01_Visitors', toStr(row.Person_ID), {
      vId,
      softDelete: true,
      requestId,
    });

    return ok({ deletedVId: vId, deletedAt: nowIso }, requestId);
  }

  return fail('UNKNOWN_ACTION', `ไม่พบคำสั่งในระบบ Visitors: ${action}`, requestId);
}
