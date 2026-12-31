/**
 * NxLife Shared Core — Approved BRD v1.0 Types, Identity Utilities (Person_ID + M_ID MYYMM-0000),
 * and App Registry Contract
 */

export type ScopeLevel = 'ALL' | 'GROUP' | 'CARE' | 'SELF';

export type AppStatus = 'ACTIVE' | 'BETA' | 'MAINTENANCE' | 'HIDDEN';

export type AppId =
  | 'hub'
  | 'visitors'
  | 'members'
  | 'care'
  | 'journey'
  | 'training'
  | 'events'
  | 'dashboard';

/** Approved BRD v1.0 Domain Enums */
export type NxLifeStatus = 'Friends' | 'Family' | 'Kids' | 'Bye';

export type VisitorStatus = 'New' | 'Assigned' | 'In Progress' | 'Deciding' | 'Converted' | 'Closed';

export type SendStatus = 'NCF' | 'NCF-RTN' | 'OTH' | 'OTH-RTN';

export type SendEventType = 'SEND' | 'RETURN';

export type CareUnitType = 'GROUP' | 'CARE';

export type CareType = 'REGULAR' | 'KIDS' | 'INDY' | 'UNASSIGNED' | 'NONE';

export type CareEventType = 'JOIN' | 'TRANSFER' | 'REMOVE' | 'ROLE_CHANGE';

export type LeadershipLevel = 'Mentor' | 'CL' | 'GL' | 'Pastor';

export type RoleCode =
  | 'ADMIN'
  | 'PASTOR'
  | 'GL'
  | 'CL'
  | 'REGISTRAR'
  | 'TEAM_TRAINING'
  | 'TEAM_VISITORS'
  | 'TEAM_EVENTS';

export interface AppRegistryEntry {
  appId: AppId | string;
  displayName: string;
  thaiName: string;
  description: string;
  iconEmoji: string;
  accentVar: '--accent-primary' | '--accent-positive' | '--accent-soft' | '--status-info-fg';
  routePath: string;
  category: 'Core' | 'People' | 'Growth' | 'Operations' | 'Insights';
  sortOrder: number;
  status: AppStatus;
}

export interface AllowedAppAccess {
  appId: string;
  /** Optional per-app role owned by each App (e.g. ADMIN / FOLLOWER / CL / TEAM_TRAINING) */
  appRole: string;
  /** Optional care scope used only by apps that restrict care access */
  scopeCareIds: string[];
}

export interface SessionUser {
  userId: string;
  personId: string;
  email: string;
  displayName: string;
  picture?: string;
  authProvider: 'google' | string;
  isSystemAdmin: boolean;
  canExport: boolean;
  allowedApps: AllowedAppAccess[];
}

/** Core Workbook 1 Sheet Records (NxLife_Core_System — 6 Sheets) */
export interface SysUserRecord {
  userId: string;
  personId: string;
  email: string;
  displayName: string;
  authProvider: 'google' | string;
  authSubject: string;
  isSystemAdmin: boolean;
  canExport: boolean;
  isActive: boolean;
  lastLoginAt: string;
  createdAt: string;
  updatedAt: string;
}

/** Replaces the former 3 RBAC tables: controls App Center access per user */
export interface SysUserAppRecord {
  trnId: string;
  userId: string;
  appId: string;
  appRole: string;
  scopeCareIds: string[];
  isActive: boolean;
  assignedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface SysSequenceRecord {
  sequenceKey: string;
  currentValue: number;
  updatedAt: string;
}

export interface SysAuditLogRecord {
  logId: string;
  timestamp: string;
  actorUserId: string;
  action: string;
  targetSheet: string;
  /** Internal ID (Person_ID / User_ID / TRN_ID); put human-readable M_ID in detailJson */
  targetId: string;
  result: 'SUCCESS' | 'DENIED' | 'ERROR';
  detailJson: string;
}

export interface ReferenceItemRecord {
  refId: string;
  refCategory: string;
  refCode: string;
  refNameTh: string;
  refNameEn: string;
  sortOrder: number;
  isActive: boolean;
}

/** Core Workbook 2 Sheet Records (NxLife_Core_Members) */
export interface MemberRecord {
  personId: string;
  mId: string;
  firstName: string;
  lastName: string;
  nickname: string;
  gender: string;
  birthDate: string;
  profileImageFileId: string;
  sourceCode: string;
  sourceDetail: string;
  nxLifeStatus: NxLifeStatus;
  currentCareId: string;
  nxBkkStatus: 'Y' | 'N';
  churchCode: string;
  churchAffiliation: string;
  sendStatus: SendStatus | '';
  email: string;
  phone: string;
  memberNote: string;
  pdpaConsentAt: string;
  pdpaConsentVersion: string;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
  deletedAt: string;
}

export interface AddressRecord {
  trnId: string;
  personId: string;
  addressType: string;
  addressLine: string;
  subdistrict: string;
  district: string;
  provinceCode: string;
  postalCode: string;
  countryCode: string;
  contactPhone: string;
  isCurrent: boolean;
  createdAt: string;
  updatedAt: string;
  updatedBy: string;
  deletedAt: string;
}

export interface FaithProfileRecord {
  trnId: string;
  personId: string;
  mentorPersonId: string;
  believePeriod: string;
  baptismPeriod: string;
  oldChurchName: string;
  interest: string;
  faithNote: string;
  updatedAt: string;
  updatedBy: string;
}

export interface CareGroupRecord {
  careId: string;
  unitType: CareUnitType;
  careType: CareType;
  parentCare: string;
  careName: string;
  leaderPersonId: string;
  careDescription: string;
  careStatus: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  updatedBy: string;
}

export interface LeadershipRoleRecord {
  trnId: string;
  personId: string;
  roleType: string;
  roleLevel: LeadershipLevel;
  startDate: string;
  endDate: string;
  isActive: boolean;
  roleNote: string;
  updatedAt: string;
  updatedBy: string;
}

export interface CareHistoryRecord {
  trnId: string;
  personId: string;
  eventType: CareEventType;
  fromCareId: string;
  toCareId: string;
  effectiveDate: string;
  memberRole: string;
  reason: string;
  createdBy: string;
  createdAt: string;
}

export interface SendHistoryRecord {
  trnId: string;
  personId: string;
  eventType: SendEventType;
  eventDate: string;
  sendStatusCode: SendStatus;
  gotoChurch: string;
  resultNxLifeStatus: Extract<NxLifeStatus, 'Friends' | 'Bye' | 'Family'>;
  memo: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface MemberInteractionRecord {
  trnId: string;
  personId: string;
  interactionDate: string;
  interactionType: string;
  noteContent: string;
  noteTag: string;
  attachmentDriveId: string;
  createdBy: string;
  createdAt: string;
  updatedBy: string;
  updatedAt: string;
  deletedAt: string;
}

export interface LineProfileRecord {
  personId: string;
  lineUserId: string;
  displayName: string;
  profilePicture: string;
  statusMessage: string;
  lineRegisterName: string;
  lastSyncedAt: string;
  updatedAt: string;
}

/** Plug-in Workbook #1 Sheet Record (NxLife_App_Visitors -> 01_Visitors) */
export interface VisitorRecord {
  personId: string;
  vId: string;
  vTimestamp: string;
  vSource: string;
  vRef: string;
  vName: string;
  vAge: string;
  vGender: string;
  vLocation: string;
  vInterest: string[];
  tel: string;
  visitorLineId: string;
  email: string;
  visitorStatus: VisitorStatus;
  faithStatus: string;
  churchStatus: string;
  currentCareId: string;
  followerPersonId: string;
  vNextDate: string;
  vNote: string;
  vEndNote: string;
  vEndDate: string;
  pdpaConsentAt: string;
  pdpaConsentVersion: string;
  createdAt: string;
  updatedAt: string;
  updatedBy: string;
  deletedAt: string;
}

/** ADR-011 DTOs: Normal UI shows M_ID / V_ID (hides Person_ID); Admin/Dev views may inspect Person_ID */
export interface ResolvedPersonView {
  mId: string | null;
  vId: string | null;
  isVisitor: boolean;
  displayName: string;
  nickname: string;
  nxLifeStatus: NxLifeStatus | null;
  currentCareId: string;
}

export interface AdminPersonView extends ResolvedPersonView {
  personId: string;
}

/** Phase 1B — Visitors App User-Facing DTOs (ADR-011 & ADR-012 & ADR-013 Default-Deny Allowlist) */
export interface ReferenceOptionDto {
  code: string;
  nameTh: string;
  nameEn: string;
  sortOrder: number;
}

export interface VisitorFollowerOption {
  /** Official Member ID (MYYMM-0000) of the active Follower — never exposes Person_ID */
  followerMId: string;
  displayName: string;
  nickname: string;
  roleLevel: string;
}

export interface VisitorCareOption {
  careId: string;
  careName: string;
  careType: string;
}

export interface VisitorInteractionDto {
  trnId: string;
  interactionDate: string;
  interactionType: string;
  noteContent: string;
  noteTag: string;
  createdAt: string;
}

export interface VisitorViewDto {
  /** Official Visitor ID (VYYMM-0000) — primary visible identifier */
  vId: string;
  vTimestamp: string;
  vSource: string;
  vRef: string;
  vName: string;
  vAge: string;
  vGender: string;
  vLocation: string;
  vInterest: string[];
  tel: string;
  visitorLineId: string;
  email: string;
  visitorStatus: VisitorStatus;
  faithStatus: string;
  churchStatus: string;
  currentCareId: string;
  currentCareName: string;
  followerMId: string;
  followerName: string;
  /** Non-empty when Person_ID exists in 01_Members (confirms Converted status) */
  convertedMId: string;
  vNextDate: string;
  vNote: string;
  vEndNote: string;
  vEndDate: string;
  pdpaConsentAt: string;
  updatedAt: string;
}

export interface VisitorsBootstrapResponse {
  viewerRole: 'ADMIN' | 'FOLLOWER';
  visitors: VisitorViewDto[];
  followers: VisitorFollowerOption[];
  cares: VisitorCareOption[];
  references: Record<string, ReferenceOptionDto[]>;
}

export interface VisitorDetailResponse {
  visitor: VisitorViewDto;
  interactions: VisitorInteractionDto[];
}

export interface CreateVisitorInput {
  vName: string;
  vSource?: string;
  vRef?: string;
  vAge?: string;
  vGender?: string;
  vLocation?: string;
  vInterest?: string[];
  tel?: string;
  visitorLineId?: string;
  email?: string;
  faithStatus?: string;
  churchStatus?: string;
  currentCareId?: string;
  followerMId?: string;
  vNote?: string;
  pdpaConsented?: boolean;
}

export interface AssignFollowerInput {
  vId: string;
  followerMId: string;
  vNextDate?: string;
  vNote?: string;
}

export interface UpdateVisitorFollowUpInput {
  vId: string;
  vName?: string;
  vSource?: string;
  vRef?: string;
  visitorStatus: VisitorStatus;
  followerMId?: string;
  vNextDate?: string;
  vNote?: string;
  vEndNote?: string;
  vEndDate?: string;
  confirmedMId?: string;
  appendSummaryToMemberNote?: boolean;
  tel?: string;
  visitorLineId?: string;
  email?: string;
  vAge?: string;
  vGender?: string;
  vLocation?: string;
  vInterest?: string[];
  faithStatus?: string;
  churchStatus?: string;
  currentCareId?: string;
}

export interface UpdateVisitorNoteInput {
  vId: string;
  vNote: string;
}

export interface DeleteVisitorInput {
  vId: string;
}

export interface AddVisitorInteractionInput {
  vId: string;
  interactionType: string;
  noteContent: string;
  noteTag?: string;
  interactionDate?: string;
  updateLatestNote?: boolean;
  vNextDate?: string;
}

export interface ConvertVisitorInput {
  vId: string;
  confirmedMId: string;
  vEndDate?: string;
  appendSummaryToMemberNote?: boolean;
}

export interface CloseVisitorInput {
  vId: string;
  vEndNote: string;
  vEndDate?: string;
}

export interface ApiError {
  code: string;
  message: string;
  details?: unknown;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  error: ApiError | null;
  meta: {
    requestId: string;
    timestamp: string;
  };
}

/** Approved Code Formats: MYYMM-0000 & VYYMM-0000 (CE year, month 01-12, yearly reset sequence) */
export const MEMBER_CODE_REGEX = /^M(\d{2})(0[1-9]|1[0-2])-(\d{4})$/;
export const VISITOR_CODE_REGEX = /^V(\d{2})(0[1-9]|1[0-2])-(\d{4})$/;

/**
 * Formats a Member Code according to BRD v1.0 / ADR-005: MYYMM-0000
 * Example: formatMemberCode(2022, 4, 14) => "M2204-0014"
 */
export function formatMemberCode(yearCE: number, month: number, yearlySequence: number): string {
  const yy = String(yearCE).slice(-2).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  const seq = String(yearlySequence).padStart(4, '0');
  return `M${yy}${mm}-${seq}`;
}

export function isValidMemberCode(code: string): boolean {
  return MEMBER_CODE_REGEX.test(code.trim().toUpperCase());
}

/**
 * Formats a Visitor Code according to ADR-012: VYYMM-0000
 * Example: formatVisitorCode(2026, 12, 1) => "V2612-0001"
 */
export function formatVisitorCode(yearCE: number, month: number, yearlySequence: number): string {
  const yy = String(yearCE).slice(-2).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  const seq = String(yearlySequence).padStart(4, '0');
  return `V${yy}${mm}-${seq}`;
}

export function isValidVisitorCode(code: string): boolean {
  return VISITOR_CODE_REGEX.test(code.trim().toUpperCase());
}

/**
 * Returns the user's App Center access entry for a given appId (or null if denied).
 */
export function getAppAccess(user: SessionUser | null, appId: string): AllowedAppAccess | null {
  if (!user) return null;
  if (user.isSystemAdmin) {
    return { appId, appRole: 'ADMIN', scopeCareIds: [] };
  }
  return user.allowedApps.find((entry) => entry.appId === appId) ?? null;
}

/**
 * Checks whether a user can open a given app from NxLife-Hub App Center.
 */
export function canAccessApp(user: SessionUser | null, appId: string): boolean {
  return getAppAccess(user, appId) !== null;
}

/**
 * Default App Registry (used as Phase 0 seed / mock fallback before GAS API is live).
 * Adding a future app only requires adding a row to `01_Sys_Apps` + its module.
 */
export const DEFAULT_APP_REGISTRY: AppRegistryEntry[] = [
  {
    appId: 'visitors',
    displayName: 'Visitors',
    thaiName: 'ผู้เยี่ยมชม',
    description: 'คัดกรองและติดตามผู้เยี่ยมชมก่อนสมัครเป็นสมาชิก',
    iconEmoji: '🌱',
    accentVar: '--accent-positive',
    routePath: '/visitors',
    category: 'People',
    sortOrder: 10,
    status: 'BETA',
  },
  {
    appId: 'members',
    displayName: 'Members',
    thaiName: 'ทะเบียนสมาชิก',
    description: 'ประวัติส่วนตัว รหัส MYYMM-0000 ความเชื่อ และการส่งออก (Send/Return)',
    iconEmoji: '🪪',
    accentVar: '--accent-primary',
    routePath: '/members',
    category: 'People',
    sortOrder: 20,
    status: 'BETA',
  },
  {
    appId: 'care',
    displayName: 'Care',
    thaiName: 'ดูแลอภิบาล',
    description: 'โครงสร้าง 3 Groups -> หลาย Care -> Members & Visitors',
    iconEmoji: '🤍',
    accentVar: '--accent-soft',
    routePath: '/care',
    category: 'People',
    sortOrder: 30,
    status: 'BETA',
  },
  {
    appId: 'journey',
    displayName: 'Journey',
    thaiName: 'เติบโตพระคัมภีร์',
    description: 'ติดตามความเติบโตด้านพระคัมภีร์และบทเรียน',
    iconEmoji: '📖',
    accentVar: '--accent-positive',
    routePath: '/journey',
    category: 'Growth',
    sortOrder: 40,
    status: 'BETA',
  },
  {
    appId: 'training',
    displayName: 'Training',
    thaiName: 'อบรมและหลักสูตร',
    description: 'จัดการหลักสูตรและการขึ้นทะเบียนผู้มีสิทธิ์เรียน (Team Training)',
    iconEmoji: '🎓',
    accentVar: '--status-info-fg',
    routePath: '/training',
    category: 'Growth',
    sortOrder: 50,
    status: 'BETA',
  },
  {
    appId: 'events',
    displayName: 'Events',
    thaiName: 'กิจกรรมและเช็กอิน',
    description: 'เช็กอินออนไลน์ Zoom ผ่าน LINE LIFF และออนไซต์ Scan QR',
    iconEmoji: '📅',
    accentVar: '--accent-primary',
    routePath: '/events',
    category: 'Operations',
    sortOrder: 60,
    status: 'BETA',
  },
  {
    appId: 'dashboard',
    displayName: 'Dashboard',
    thaiName: 'ภาพรวมบริหาร',
    description: 'ตัวชี้วัดและสถิติภาพรวมสำหรับผู้บริหาร (Aggregate)',
    iconEmoji: '📊',
    accentVar: '--accent-soft',
    routePath: '/dashboard',
    category: 'Insights',
    sortOrder: 70,
    status: 'BETA',
  },
];
