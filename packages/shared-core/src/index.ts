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

export type SendStatus = 'NCF' | 'NCF-RTN' | 'OTH' | 'OTH-RTN';

export type SendEventType = 'SEND' | 'RETURN';

export type CareUnitType = 'GROUP' | 'CARE';

export type CareType = 'REGULAR' | 'KIDS' | 'INDY' | 'UNASSIGNED' | 'NONE';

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
  requiredPermission: string;
  sortOrder: number;
  status: AppStatus;
}

export interface SessionUser {
  userId: string;
  personId: string;
  email: string;
  displayName: string;
  authProvider: 'google' | string;
  roles: RoleCode[] | string[];
  permissions: string[];
  scopeLevel: ScopeLevel;
  scopeCareIds: string[];
  canExport: boolean;
}

/** Core Workbook Sheet Records (NxLife_Core_Members) */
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
  nxBkkStatus: 'Y' | 'N';
  churchAffiliation: string;
  sendStatus: SendStatus | '';
  email: string;
  phone: string;
  lineId: string;
  lineUserId: string;
  lineDisplayName: string;
  contactChannel: string;
  memberNote: string;
  pdpaConsentAt: string;
  pdpaConsentVersion: string;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
  deletedAt: string;
}

export interface FaithProfileRecord {
  trnId: string;
  personId: string;
  mId: string;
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
  leaderMId: string;
  careDescription: string;
  careStatus: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CareMemberRecord {
  careMemberId: string;
  careId: string;
  personId: string;
  mId: string;
  joinDate: string;
  leaveDate: string;
  memberRole: string;
  status: string;
  isActiveCare: boolean;
  updatedBy: string;
  updatedAt: string;
}

export interface SendHistoryRecord {
  sendId: string;
  personId: string;
  mId: string;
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

export interface LineProfileRecord {
  lineProfileId: string;
  personId: string;
  lineUserId: string;
  displayName: string;
  profilePicture: string;
  statusMessage: string;
  image: string;
  lineRegisterName: string;
  lastSyncedAt: string;
  updatedAt: string;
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

/** Approved Member Code Format: MYYMM-0000 (CE year, month 01-12, yearly reset sequence) */
export const MEMBER_CODE_REGEX = /^M(\d{2})(0[1-9]|1[0-2])-(\d{4})$/;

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
 * Checks whether a user session holds a required permission.
 */
export function hasPermission(user: SessionUser | null, permission: string): boolean {
  if (!user) return false;
  if (user.permissions.includes('*')) return true;
  return user.permissions.includes(permission);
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
    description: 'คัดกรองผู้เยี่ยมชมด้วย Person_ID ก่อนสมัครเป็นสมาชิก',
    iconEmoji: '🌱',
    accentVar: '--accent-positive',
    routePath: '/visitors',
    category: 'People',
    requiredPermission: 'visitors:read',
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
    requiredPermission: 'members:read',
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
    requiredPermission: 'care:read',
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
    requiredPermission: 'journey:read',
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
    requiredPermission: 'training:read',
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
    requiredPermission: 'events:read',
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
    requiredPermission: 'dashboard:read',
    sortOrder: 70,
    status: 'BETA',
  },
];
