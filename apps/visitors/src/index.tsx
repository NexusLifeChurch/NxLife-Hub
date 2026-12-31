import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  formatVisitorCode,
  type AddVisitorInteractionInput,
  type ApiResponse,
  type AssignFollowerInput,
  type CreateVisitorInput,
  type DeleteVisitorInput,
  type ReferenceOptionDto,
  type UpdateVisitorFollowUpInput,
  type UpdateVisitorNoteInput,
  type VisitorCareOption,
  type VisitorDetailResponse,
  type VisitorFollowerOption,
  type VisitorInteractionDto,
  type VisitorStatus,
  type VisitorViewDto,
  type VisitorsBootstrapResponse,
} from '@nxlife/shared-core';
import { EmptyState, ErrorState, LoadingState, SuccessBanner } from '@nxlife/shared-ui';
import { VisitorCard, getVisitorStatusLabel } from './VisitorCard';
import {
  AssignClayIcon,
  CategorizeClayIcon,
  ChurchStatusIcon,
  FollowUpClayIcon,
  OverviewClayIcon,
  ReminderBandDot,
  RemindersClayIcon,
  SearchInputIcon,
} from './VisitorsIcons';
import {
  ChurchStatusDirectoryModal,
  CreateVisitorModal,
  DeleteVisitorModal,
  EditVisitorModal,
  NoteVisitorModal,
} from './VisitorsModals';
import { MOCK_INTERACTIONS_BY_VID, MOCK_VISITORS_BOOTSTRAP } from './mockData';

export interface GasApiCaller {
  call<TResponse, TPayload = Record<string, unknown>>(
    action: string,
    payload?: TPayload,
  ): Promise<ApiResponse<TResponse>>;
}

export interface VisitorsAppProps {
  onBack: () => void;
  apiClient?: GasApiCaller;
  useMockData?: boolean;
  onUnauthorized?: () => void;
}

type DatePreset =
  | 'ALL'
  | 'THIS_YEAR'
  | '3M'
  | '1M'
  | '30D'
  | '15D'
  | '7D'
  | 'TODAY'
  | 'CUSTOM';

type SortField = 'V_Timestamp' | 'V_Name' | 'V_Next_Date' | 'V_End_Date';
type SortDirection = 'DESC' | 'ASC';
type WorkMode = 'CATEGORIZE' | 'REMINDERS' | 'OVERVIEW' | 'ASSIGN' | 'FOLLOWUP';
type CategorizeDimension = 'ALL' | 'Church_Status' | 'V_Age' | 'V_Gender' | 'V_Source';

const FOLLOWUP_KANBAN_COLUMNS: VisitorStatus[] = [
  'Assigned',
  'In Progress',
  'Deciding',
  'Converted',
  'Closed',
];

const ALL_STATUSES: VisitorStatus[] = [
  'New',
  'Assigned',
  'In Progress',
  'Deciding',
  'Converted',
  'Closed',
];

function getTodayBangkok(): string {
  const bkkMs = Date.now() + 7 * 60 * 60 * 1000;
  return new Date(bkkMs).toISOString().slice(0, 10);
}

function shiftDateDays(yyyyMmDd: string, deltaDays: number): string {
  const [y, m, d] = yyyyMmDd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

/** Scales a bar width cleanly into [5%, 90%] so small counts stay visible and labels never clip */
function computeScaledBarPercent(count: number, maxCount: number): number {
  if (count <= 0 || maxCount <= 0) return 5;
  return Math.round(5 + (count / maxCount) * 85);
}

export function VisitorsApp({
  onBack,
  apiClient,
  useMockData = true,
  onUnauthorized,
}: VisitorsAppProps) {
  const ctrlId = useId();
  const todayStr = useMemo(getTodayBangkok, []);

  // Core Data State
  const [viewerRole, setViewerRole] = useState<'ADMIN' | 'FOLLOWER'>('ADMIN');
  const [visitors, setVisitors] = useState<VisitorViewDto[]>([]);
  const [followers, setFollowers] = useState<VisitorFollowerOption[]>([]);
  const [cares, setCares] = useState<VisitorCareOption[]>([]);
  const [references, setReferences] = useState<Record<string, ReferenceOptionDto[]>>({});
  const [mockInteractions, setMockInteractions] = useState<Record<string, VisitorInteractionDto[]>>(
    MOCK_INTERACTIONS_BY_VID,
  );

  // Page Feedback States
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // =========================================================================
  // Part 1: Filters & Sort State (Default Date Range = 30D)
  // =========================================================================
  const [datePreset, setDatePreset] = useState<DatePreset>('30D');
  const [customStartDate, setCustomStartDate] = useState<string>(() => shiftDateDays(todayStr, -30));
  const [customEndDate, setCustomEndDate] = useState<string>(todayStr);
  const [sourceFilter, setSourceFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [followerFilter, setFollowerFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortField, setSortField] = useState<SortField>('V_Timestamp');
  const [sortDir, setSortDir] = useState<SortDirection>('DESC');

  // =========================================================================
  // Part 2: Work Mode Tabs State (5 Modes)
  // =========================================================================
  const [workMode, setWorkMode] = useState<WorkMode>('FOLLOWUP');
  const [catDimension, setCatDimension] = useState<CategorizeDimension>('ALL');
  const [selectedCatBucket, setSelectedCatBucket] = useState<string>('ALL');

  // Native <dialog> Refs
  const createDialogRef = useRef<HTMLDialogElement>(null);
  const editDialogRef = useRef<HTMLDialogElement>(null);
  const noteDialogRef = useRef<HTMLDialogElement>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);
  const churchDirDialogRef = useRef<HTMLDialogElement>(null);

  // Active Target Visitor for Modals
  const [activeVisitor, setActiveVisitor] = useState<VisitorViewDto | null>(null);
  const [activeInteractions, setActiveInteractions] = useState<VisitorInteractionDto[]>([]);
  const [isLoadingInteractions, setIsLoadingInteractions] = useState(false);

  const refLabel = useCallback(
    (category: string, code: string): string => {
      if (!code) return 'ไม่ระบุ';
      const found = (references[category] ?? []).find((r) => r.code === code);
      return found ? found.nameTh : code;
    },
    [references],
  );

  const loadBootstrap = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);

    if (useMockData || !apiClient) {
      setViewerRole(MOCK_VISITORS_BOOTSTRAP.viewerRole);
      setVisitors(MOCK_VISITORS_BOOTSTRAP.visitors);
      setFollowers(MOCK_VISITORS_BOOTSTRAP.followers);
      setCares(MOCK_VISITORS_BOOTSTRAP.cares);
      setReferences(MOCK_VISITORS_BOOTSTRAP.references);
      setIsLoading(false);
      return;
    }

    const res = await apiClient.call<VisitorsBootstrapResponse>('visitors.bootstrap');
    if (!res.success || !res.data) {
      if (res.error?.code === 'UNAUTHORIZED' && onUnauthorized) {
        onUnauthorized();
        return;
      }
      setLoadError(res.error?.message ?? 'ไม่สามารถโหลดข้อมูลระบบ Visitors ได้');
      setIsLoading(false);
      return;
    }

    setViewerRole(res.data.viewerRole);
    setVisitors(res.data.visitors);
    setFollowers(res.data.followers);
    setCares(res.data.cares);
    setReferences(res.data.references);
    if (res.data.viewerRole !== 'ADMIN' && workMode === 'ASSIGN') {
      setWorkMode('FOLLOWUP');
    }
    setIsLoading(false);
  }, [apiClient, onUnauthorized, useMockData, workMode]);

  useEffect(() => {
    void loadBootstrap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiClient, useMockData]);

  useEffect(() => {
    if (!successMsg) return;
    const timer = window.setTimeout(() => setSuccessMsg(null), 4500);
    return () => window.clearTimeout(timer);
  }, [successMsg]);

  const handleResetFilters = () => {
    setDatePreset('30D');
    setCustomStartDate(shiftDateDays(todayStr, -30));
    setCustomEndDate(todayStr);
    setSourceFilter('ALL');
    setStatusFilter('ALL');
    setFollowerFilter('ALL');
    setSearchQuery('');
    setSortField('V_Timestamp');
    setSortDir('DESC');
  };

  // Distinct Follower Filter Options (Active + Historical)
  const followerFilterOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const f of followers) {
      map.set(f.followerMId, `${f.displayName} (${f.followerMId})`);
    }
    for (const v of visitors) {
      if (v.followerMId && !map.has(v.followerMId)) {
        map.set(v.followerMId, `${v.followerName || v.followerMId} (${v.followerMId} · เดิม)`);
      }
    }
    return Array.from(map.entries()).map(([mId, label]) => ({ mId, label }));
  }, [followers, visitors]);

  // Date range check on V_Timestamp
  const matchesDateFilter = useCallback(
    (vTimestamp: string): boolean => {
      if (datePreset === 'ALL') return true;
      const dateStr = (vTimestamp || '').slice(0, 10);
      if (!dateStr) return true;

      if (datePreset === 'TODAY') return dateStr === todayStr;
      if (datePreset === '7D') return dateStr >= shiftDateDays(todayStr, -7) && dateStr <= todayStr;
      if (datePreset === '15D') return dateStr >= shiftDateDays(todayStr, -15) && dateStr <= todayStr;
      if (datePreset === '30D' || datePreset === '1M') {
        return dateStr >= shiftDateDays(todayStr, -30) && dateStr <= todayStr;
      }
      if (datePreset === '3M') return dateStr >= shiftDateDays(todayStr, -90) && dateStr <= todayStr;
      if (datePreset === 'THIS_YEAR') return dateStr.slice(0, 4) === todayStr.slice(0, 4);
      if (datePreset === 'CUSTOM') {
        if (customStartDate && dateStr < customStartDate) return false;
        if (customEndDate && dateStr > customEndDate) return false;
        return true;
      }
      return true;
    },
    [customEndDate, customStartDate, datePreset, todayStr],
  );

  // Filtered + Sorted list for Modes 1, 3, 4, 5
  const filteredAndSortedVisitors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = visitors.filter((v) => {
      if (!matchesDateFilter(v.vTimestamp)) return false;
      if (sourceFilter !== 'ALL' && v.vSource !== sourceFilter) return false;
      if (statusFilter !== 'ALL' && v.visitorStatus !== statusFilter) return false;
      if (followerFilter === 'UNASSIGNED' && v.followerMId !== '') return false;
      if (
        followerFilter !== 'ALL' &&
        followerFilter !== 'UNASSIGNED' &&
        v.followerMId !== followerFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        v.vId.toLowerCase().includes(q) ||
        v.vName.toLowerCase().includes(q) ||
        v.tel.toLowerCase().includes(q) ||
        v.visitorLineId.toLowerCase().includes(q) ||
        v.vRef.toLowerCase().includes(q) ||
        v.followerName.toLowerCase().includes(q) ||
        v.followerMId.toLowerCase().includes(q) ||
        v.convertedMId.toLowerCase().includes(q)
      );
    });

    const dirMultiplier = sortDir === 'ASC' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      let valA = '';
      let valB = '';
      if (sortField === 'V_Timestamp') {
        valA = a.vTimestamp || '';
        valB = b.vTimestamp || '';
      } else if (sortField === 'V_Name') {
        return a.vName.localeCompare(b.vName, 'th') * dirMultiplier;
      } else if (sortField === 'V_Next_Date') {
        valA = a.vNextDate || (sortDir === 'ASC' ? '9999-99-99' : '');
        valB = b.vNextDate || (sortDir === 'ASC' ? '9999-99-99' : '');
      } else if (sortField === 'V_End_Date') {
        valA = a.vEndDate || (sortDir === 'ASC' ? '9999-99-99' : '');
        valB = b.vEndDate || (sortDir === 'ASC' ? '9999-99-99' : '');
      }
      return valA.localeCompare(valB) * dirMultiplier;
    });
  }, [
    followerFilter,
    matchesDateFilter,
    searchQuery,
    sortDir,
    sortField,
    sourceFilter,
    statusFilter,
    visitors,
  ]);

  // =========================================================================
  // Mode 2: Independent Reminders / Todo (NEVER bound to 30D date filter!)
  // Includes ONLY Assigned, In Progress, Deciding with V_Next_Date, sorted ASC
  // =========================================================================
  const independentReminders = useMemo(() => {
    const activeStatuses = new Set<VisitorStatus>(['Assigned', 'In Progress', 'Deciding']);
    const list = visitors
      .filter((v) => activeStatuses.has(v.visitorStatus) && Boolean(v.vNextDate))
      .sort((a, b) => a.vNextDate.localeCompare(b.vNextDate));

    return {
      all: list,
      overdue: list.filter((v) => v.vNextDate < todayStr),
      today: list.filter((v) => v.vNextDate === todayStr),
      upcoming: list.filter((v) => v.vNextDate > todayStr),
    };
  }, [todayStr, visitors]);

  // Rule 1: `New` visitors only appear in Assign mode (exclude `New` from Categorize & FollowUp)
  const nonNewFilteredVisitors = useMemo(
    () => filteredAndSortedVisitors.filter((v) => v.visitorStatus !== 'New'),
    [filteredAndSortedVisitors],
  );

  const newPendingAssignCount = useMemo(
    () => visitors.filter((v) => v.visitorStatus === 'New').length,
    [visitors],
  );

  // Mode 1: Categorized Buckets
  const categorizeBuckets = useMemo(() => {
    if (catDimension === 'ALL') return [];
    const map = new Map<string, number>();
    for (const v of nonNewFilteredVisitors) {
      let code = '';
      if (catDimension === 'Church_Status') code = v.churchStatus;
      else if (catDimension === 'V_Age') code = v.vAge;
      else if (catDimension === 'V_Gender') code = v.vGender;
      else if (catDimension === 'V_Source') code = v.vSource;
      const key = code || '__UNSPECIFIED__';
      map.set(key, (map.get(key) ?? 0) + 1);
    }

    const refCat =
      catDimension === 'Church_Status'
        ? 'Church_Status'
        : catDimension === 'V_Age'
          ? 'Age_Range'
          : catDimension === 'V_Gender'
            ? 'Gender'
            : 'Source_Code';

    return Array.from(map.entries()).map(([key, count]) => ({
      key,
      label: key === '__UNSPECIFIED__' ? 'ไม่ระบุ' : refLabel(refCat, key),
      count,
    }));
  }, [catDimension, nonNewFilteredVisitors, refLabel]);

  useEffect(() => {
    setSelectedCatBucket('ALL');
  }, [catDimension]);

  const categorizedVisitors = useMemo(() => {
    if (catDimension === 'ALL' || selectedCatBucket === 'ALL') {
      return nonNewFilteredVisitors;
    }
    return nonNewFilteredVisitors.filter((v) => {
      const raw =
        catDimension === 'Church_Status'
          ? v.churchStatus
          : catDimension === 'V_Age'
            ? v.vAge
            : catDimension === 'V_Gender'
              ? v.vGender
              : v.vSource;
      return (raw || '__UNSPECIFIED__') === selectedCatBucket;
    });
  }, [catDimension, nonNewFilteredVisitors, selectedCatBucket]);

  // =========================================================================
  // CRUD & Workflow Handlers (Live GAS API + Interactive Local Preview)
  // =========================================================================
  const upsertVisitor = (updated: VisitorViewDto) => {
    setVisitors((prev) => {
      const exists = prev.some((item) => item.vId === updated.vId);
      if (!exists) return [updated, ...prev];
      return prev.map((item) => (item.vId === updated.vId ? updated : item));
    });
    setActiveVisitor((curr) => (curr && curr.vId === updated.vId ? updated : curr));
  };

  const openNoteModal = async (v: VisitorViewDto) => {
    setActiveVisitor(v);
    noteDialogRef.current?.showModal();

    if (useMockData || !apiClient) {
      setActiveInteractions(mockInteractions[v.vId] ?? []);
      return;
    }

    setIsLoadingInteractions(true);
    const res = await apiClient.call<VisitorDetailResponse, { vId: string }>(
      'visitors.getByVisitorId',
      { vId: v.vId },
    );
    setIsLoadingInteractions(false);
    if (res.success && res.data) {
      upsertVisitor(res.data.visitor);
      setActiveInteractions(res.data.interactions);
    }
  };

  const openEditModal = (v: VisitorViewDto) => {
    setActiveVisitor(v);
    editDialogRef.current?.showModal();
  };

  const openDeleteModal = (v: VisitorViewDto) => {
    if (viewerRole !== 'ADMIN') return;
    setActiveVisitor(v);
    deleteDialogRef.current?.showModal();
  };

  const handleCreateVisitor = async (input: CreateVisitorInput): Promise<string | null> => {
    if (useMockData || !apiClient) {
      const now = new Date();
      const mockVId = formatVisitorCode(now.getFullYear(), now.getMonth() + 1, visitors.length + 10);
      const matchedFol = followers.find((f) => f.followerMId === input.followerMId);
      const matchedCare = cares.find((c) => c.careId === input.currentCareId);
      const created: VisitorViewDto = {
        vId: mockVId,
        vTimestamp: now.toISOString(),
        vSource: input.vSource ?? '',
        vRef: input.vRef ?? '',
        vName: input.vName.trim(),
        vAge: input.vAge ?? '',
        vGender: input.vGender ?? 'U',
        vLocation: input.vLocation ?? '',
        vInterest: input.vInterest ?? [],
        tel: input.tel ?? '',
        visitorLineId: input.visitorLineId ?? '',
        email: input.email ?? '',
        visitorStatus: matchedFol ? 'Assigned' : 'New',
        faithStatus: input.faithStatus ?? '',
        churchStatus: input.churchStatus ?? '',
        currentCareId: input.currentCareId ?? 'CARE_UNASSIGNED',
        currentCareName: matchedCare?.careName ?? 'ยังไม่กำหนดแคร์',
        followerMId: matchedFol?.followerMId ?? '',
        followerName: matchedFol?.displayName ?? '',
        convertedMId: '',
        vNextDate: matchedFol ? todayStr : '',
        vNote: input.vNote ?? '',
        vEndNote: '',
        vEndDate: '',
        pdpaConsentAt: input.pdpaConsented ? now.toISOString() : '',
        updatedAt: now.toISOString(),
      };
      setVisitors((prev) => [created, ...prev]);
      setSuccessMsg(`เพิ่มผู้เยี่ยมชมใหม่สำเร็จ (${created.vId})`);
      return null;
    }

    const res = await apiClient.call<{ visitor: VisitorViewDto }, CreateVisitorInput>(
      'visitors.create',
      input,
    );
    if (!res.success || !res.data) {
      if (res.error?.code === 'UNAUTHORIZED' && onUnauthorized) onUnauthorized();
      return res.error?.message ?? 'ไม่สามารถบันทึกผู้เยี่ยมชมใหม่ได้';
    }
    setVisitors((prev) => [res.data!.visitor, ...prev]);
    setSuccessMsg(`เพิ่มผู้เยี่ยมชมใหม่สำเร็จ (${res.data.visitor.vId})`);
    return null;
  };

  const handleQuickAssign = async (v: VisitorViewDto, followerMId: string) => {
    if (!followerMId) return;

    if (useMockData || !apiClient) {
      const matched = followers.find((f) => f.followerMId === followerMId);
      const updated: VisitorViewDto = {
        ...v,
        followerMId,
        followerName: matched?.displayName ?? followerMId,
        visitorStatus: v.visitorStatus === 'New' ? 'Assigned' : v.visitorStatus,
        vNextDate: v.vNextDate || todayStr,
        updatedAt: new Date().toISOString(),
      };
      upsertVisitor(updated);
      setSuccessMsg(`มอบหมายผู้ติดตามสำหรับ ${v.vId} สำเร็จ (ตั้งวันนัด ${updated.vNextDate})`);
      return;
    }

    const res = await apiClient.call<{ visitor: VisitorViewDto }, AssignFollowerInput>(
      'visitors.assignFollower',
      { vId: v.vId, followerMId },
    );
    if (!res.success || !res.data) {
      if (res.error?.code === 'UNAUTHORIZED' && onUnauthorized) onUnauthorized();
      setLoadError(res.error?.message ?? 'ไม่สามารถมอบหมายผู้ติดตามได้');
      return;
    }
    upsertVisitor(res.data.visitor);
    setSuccessMsg(`มอบหมายผู้ติดตามสำหรับ ${v.vId} สำเร็จ`);
  };

  const handleSaveEdit = async (input: UpdateVisitorFollowUpInput): Promise<string | null> => {
    if (useMockData || !apiClient) {
      const existing = visitors.find((item) => item.vId === input.vId);
      if (!existing) return 'ไม่พบรายการที่ต้องการแก้ไข';
      const matchedFol = followers.find((f) => f.followerMId === input.followerMId);
      const matchedCare = cares.find((c) => c.careId === input.currentCareId);
      const nextFollowerMId =
        input.followerMId !== undefined ? input.followerMId : existing.followerMId;
      const nextFollowerName =
        input.followerMId !== undefined
          ? matchedFol?.displayName ??
            (input.followerMId === existing.followerMId ? existing.followerName : input.followerMId)
          : existing.followerName;

      const updated: VisitorViewDto = {
        ...existing,
        vName: input.vName ?? existing.vName,
        vSource: input.vSource ?? existing.vSource,
        vRef: input.vRef ?? existing.vRef,
        vGender: input.vGender ?? existing.vGender,
        vAge: input.vAge ?? existing.vAge,
        vLocation: input.vLocation ?? existing.vLocation,
        vInterest: input.vInterest ?? existing.vInterest,
        tel: input.tel ?? existing.tel,
        visitorLineId: input.visitorLineId ?? existing.visitorLineId,
        email: input.email ?? existing.email,
        faithStatus: input.faithStatus ?? existing.faithStatus,
        churchStatus: input.churchStatus ?? existing.churchStatus,
        currentCareId: input.currentCareId ?? existing.currentCareId,
        currentCareName: matchedCare?.careName ?? existing.currentCareName,
        followerMId: nextFollowerMId,
        followerName: nextFollowerName,
        visitorStatus: input.visitorStatus,
        // Never overwrite V_Next_Date when Converted or Closed!
        vNextDate:
          input.visitorStatus === 'Converted' || input.visitorStatus === 'Closed'
            ? existing.vNextDate
            : input.vNextDate !== undefined
              ? input.vNextDate
              : existing.vNextDate || (input.visitorStatus === 'Assigned' ? todayStr : ''),
        vNote: input.vNote !== undefined ? input.vNote : existing.vNote,
        vEndDate:
          input.visitorStatus === 'Converted' || input.visitorStatus === 'Closed'
            ? input.vEndDate || todayStr
            : existing.vEndDate,
        vEndNote:
          input.visitorStatus === 'Closed'
            ? input.vEndNote ?? existing.vEndNote
            : existing.vEndNote,
        convertedMId:
          input.visitorStatus === 'Converted'
            ? input.confirmedMId ?? existing.convertedMId
            : existing.convertedMId,
        updatedAt: new Date().toISOString(),
      };
      upsertVisitor(updated);
      setSuccessMsg(`บันทึกข้อมูล ${updated.vId} (${updated.visitorStatus}) เรียบร้อยแล้ว`);
      return null;
    }

    const res = await apiClient.call<{ visitor: VisitorViewDto }, UpdateVisitorFollowUpInput>(
      'visitors.update',
      input,
    );
    if (!res.success || !res.data) {
      if (res.error?.code === 'UNAUTHORIZED' && onUnauthorized) onUnauthorized();
      return res.error?.message ?? 'ไม่สามารถบันทึกการแก้ไขได้';
    }
    upsertVisitor(res.data.visitor);
    setSuccessMsg(`บันทึกข้อมูล ${res.data.visitor.vId} เรียบร้อยแล้ว`);
    return null;
  };

  const handleSaveSummaryNote = async (vId: string, vNote: string): Promise<string | null> => {
    if (useMockData || !apiClient) {
      const existing = visitors.find((item) => item.vId === vId);
      if (existing) {
        upsertVisitor({ ...existing, vNote, updatedAt: new Date().toISOString() });
      }
      setSuccessMsg(`บันทึก V_Note ของ ${vId} เรียบร้อยแล้ว`);
      return null;
    }

    const res = await apiClient.call<{ visitor: VisitorViewDto }, UpdateVisitorNoteInput>(
      'visitors.updateNote',
      { vId, vNote },
    );
    if (!res.success || !res.data) {
      return res.error?.message ?? 'ไม่สามารถบันทึก V_Note ได้';
    }
    upsertVisitor(res.data.visitor);
    setSuccessMsg(`บันทึก V_Note ของ ${vId} เรียบร้อยแล้ว`);
    return null;
  };

  const handleAddInteraction = async (
    vId: string,
    interactionType: string,
    noteContent: string,
  ): Promise<string | null> => {
    if (useMockData || !apiClient) {
      const nowIso = new Date().toISOString();
      const item: VisitorInteractionDto = {
        trnId: `INT-${Date.now()}`,
        interactionDate: nowIso,
        interactionType,
        noteContent,
        noteTag: 'Visitor',
        createdAt: nowIso,
      };
      setMockInteractions((prev) => ({
        ...prev,
        [vId]: [item, ...(prev[vId] ?? [])],
      }));
      setActiveInteractions((prev) => [item, ...prev]);
      const existing = visitors.find((v) => v.vId === vId);
      if (existing) {
        upsertVisitor({ ...existing, vNote: noteContent, updatedAt: nowIso });
      }
      setSuccessMsg('บันทึกประวัติการพูดคุยลง 08_Member_Interactions เรียบร้อยแล้ว');
      return null;
    }

    const res = await apiClient.call<VisitorDetailResponse, AddVisitorInteractionInput>(
      'visitors.addInteraction',
      {
        vId,
        interactionType,
        noteContent,
        noteTag: 'Visitor',
        updateLatestNote: true,
      },
    );
    if (!res.success || !res.data) {
      return res.error?.message ?? 'ไม่สามารถบันทึกประวัติการพูดคุยได้';
    }
    upsertVisitor(res.data.visitor);
    setActiveInteractions(res.data.interactions);
    setSuccessMsg('บันทึกประวัติการพูดคุยลง 08_Member_Interactions เรียบร้อยแล้ว');
    return null;
  };

  const handleSoftDelete = async (vId: string): Promise<string | null> => {
    if (useMockData || !apiClient) {
      setVisitors((prev) => prev.filter((item) => item.vId !== vId));
      setActiveVisitor(null);
      setSuccessMsg(`ทำ Soft Delete รายการ ${vId} เรียบร้อยแล้ว`);
      return null;
    }

    const res = await apiClient.call<{ deletedVId: string }, DeleteVisitorInput>(
      'visitors.delete',
      { vId },
    );
    if (!res.success) {
      return res.error?.message ?? 'ไม่สามารถลบรายการได้';
    }
    setVisitors((prev) => prev.filter((item) => item.vId !== vId));
    setActiveVisitor(null);
    setSuccessMsg(`ทำ Soft Delete รายการ ${vId} เรียบร้อยแล้ว`);
    return null;
  };

  // Overview Pipeline Stats (5% - 90% scaled bars)
  const overviewStats = useMemo(() => {
    const byStatus = new Map<VisitorStatus, number>();
    for (const st of ALL_STATUSES) byStatus.set(st, 0);
    const bySource = new Map<string, number>();

    for (const v of filteredAndSortedVisitors) {
      byStatus.set(v.visitorStatus, (byStatus.get(v.visitorStatus) ?? 0) + 1);
      const srcKey = v.vSource || '';
      bySource.set(srcKey, (bySource.get(srcKey) ?? 0) + 1);
    }

    const maxStatusCount = Math.max(1, ...Array.from(byStatus.values()));
    const statusBars = ALL_STATUSES.map((st) => {
      const count = byStatus.get(st) ?? 0;
      return {
        status: st,
        label: getVisitorStatusLabel(st),
        count,
        widthPct: computeScaledBarPercent(count, maxStatusCount),
      };
    });

    const sourceEntries = Array.from(bySource.entries())
      .map(([code, count]) => ({
        code: code || 'NONE',
        label: code ? refLabel('Source_Code', code) : 'ไม่ระบุแหล่งที่มา',
        count,
      }))
      .sort((a, b) => b.count - a.count);
    const maxSourceCount = Math.max(1, ...sourceEntries.map((s) => s.count));
    const sourceBars = sourceEntries.map((s) => ({
      ...s,
      widthPct: computeScaledBarPercent(s.count, maxSourceCount),
    }));

    return {
      total: filteredAndSortedVisitors.length,
      byStatus,
      statusBars,
      sourceBars,
    };
  }, [filteredAndSortedVisitors, refLabel]);

  // Assign Kanban (Mode 4 — Admin Only)
  const assignKanban = useMemo(() => {
    return {
      newList: filteredAndSortedVisitors.filter((v) => v.visitorStatus === 'New'),
      assignedList: filteredAndSortedVisitors.filter((v) => v.visitorStatus === 'Assigned'),
    };
  }, [filteredAndSortedVisitors]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
      {/* ====================================================================
          ส่วนที่ 1: แถบสภาพแวดล้อม ตัวกรอง และเครื่องมือ (Header & Control Bar)
         ==================================================================== */}
      <section className="nxl-control-panel" aria-label="แถบเครื่องมือและตัวกรองระบบ Visitors">
        <div className="nxl-toolbar-row">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h1 style={{ margin: 0, fontSize: 'clamp(1.2rem, 2.5vw, 1.5rem)', letterSpacing: '-0.02em' }}>
                Visitors · ระบบคัดกรองและติดตามผู้เยี่ยมชม
              </h1>
              <span className={viewerRole === 'ADMIN' ? 'nxl-badge nxl-badge--info' : 'nxl-badge nxl-badge--success'}>
                {viewerRole === 'ADMIN' ? 'ADMIN' : 'FOLLOWER'}
              </span>
              {useMockData && <span className="nxl-badge nxl-badge--warning">โหมดตัวอย่าง</span>}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="nxl-btn"
              onClick={() => churchDirDialogRef.current?.showModal()}
            >
              <ChurchStatusIcon size={16} />
              <span>รายชื่อตาม Church_Status</span>
            </button>
            {viewerRole === 'ADMIN' && (
              <button
                type="button"
                className="nxl-btn nxl-btn--primary"
                onClick={() => createDialogRef.current?.showModal()}
              >
                + เพิ่มผู้เยี่ยมชมใหม่
              </button>
            )}
            <button type="button" className="nxl-btn" onClick={() => void loadBootstrap()} disabled={isLoading}>
              ↻ รีเฟรช
            </button>
            <button type="button" className="nxl-btn" onClick={onBack}>
              ← App Center
            </button>
          </div>
        </div>

        {/* Filter & Sort Controls */}
        <search aria-label="ตัวกรองและการเรียงลำดับผู้เยี่ยมชม">
          <div className="nxl-filter-grid">
            <div className="nxl-field">
              <label className="nxl-label" htmlFor={`${ctrlId}-date`}>
                ช่วงวันที่ (V_Timestamp)
              </label>
              <select
                id={`${ctrlId}-date`}
                className="nxl-compact-select"
                value={datePreset}
                onChange={(e) => setDatePreset(e.target.value as DatePreset)}
              >
                <option value="ALL">ALL · ทั้งหมด</option>
                <option value="THIS_YEAR">This Year · ปีนี้</option>
                <option value="3M">3M · ย้อนหลัง 3 เดือน</option>
                <option value="1M">1M · ย้อนหลัง 1 เดือน</option>
                <option value="30D">30D · 30 วันล่าสุด (Default)</option>
                <option value="15D">15D · 15 วันล่าสุด</option>
                <option value="7D">7D · 7 วันล่าสุด</option>
                <option value="TODAY">Today · วันนี้</option>
                <option value="CUSTOM">ระบุช่วงวัน (Custom)</option>
              </select>
            </div>

            {datePreset === 'CUSTOM' && (
              <>
                <div className="nxl-field">
                  <label className="nxl-label" htmlFor={`${ctrlId}-start`}>
                    ตั้งแต่วันที่
                  </label>
                  <input
                    id={`${ctrlId}-start`}
                    type="date"
                    className="nxl-compact-input"
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                  />
                </div>
                <div className="nxl-field">
                  <label className="nxl-label" htmlFor={`${ctrlId}-end`}>
                    ถึงวันที่
                  </label>
                  <input
                    id={`${ctrlId}-end`}
                    type="date"
                    className="nxl-compact-input"
                    value={customEndDate}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                  />
                </div>
              </>
            )}

            <div className="nxl-field">
              <label className="nxl-label" htmlFor={`${ctrlId}-source`}>
                ที่มา (V_Source)
              </label>
              <select
                id={`${ctrlId}-source`}
                className="nxl-compact-select"
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
              >
                <option value="ALL">ALL · ทุกแหล่งที่มา</option>
                {(references.Source_Code ?? []).map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.nameTh}
                  </option>
                ))}
              </select>
            </div>

            <div className="nxl-field">
              <label className="nxl-label" htmlFor={`${ctrlId}-status`}>
                สถานะ (Visitor_Status)
              </label>
              <select
                id={`${ctrlId}-status`}
                className="nxl-compact-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL">ALL · ทุกสถานะ</option>
                {ALL_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {getVisitorStatusLabel(st)}
                  </option>
                ))}
              </select>
            </div>

            <div className="nxl-field">
              <label className="nxl-label" htmlFor={`${ctrlId}-fol`}>
                ผู้ติดตาม (Follower)
              </label>
              <select
                id={`${ctrlId}-fol`}
                className="nxl-compact-select"
                value={followerFilter}
                onChange={(e) => setFollowerFilter(e.target.value)}
              >
                <option value="ALL">ALL · ทุกคน</option>
                <option value="UNASSIGNED">ยังไม่มีผู้ติดตาม</option>
                {followerFilterOptions.map((f) => (
                  <option key={f.mId} value={f.mId}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="nxl-field">
              <label className="nxl-label" htmlFor={`${ctrlId}-sort`}>
                เรียงลำดับ (Sort)
              </label>
              <div style={{ display: 'flex', gap: 6 }}>
                <select
                  id={`${ctrlId}-sort`}
                  className="nxl-compact-select"
                  value={sortField}
                  onChange={(e) => setSortField(e.target.value as SortField)}
                >
                  <option value="V_Timestamp">วันที่เข้าใหม่ (V_Timestamp)</option>
                  <option value="V_Name">ชื่อ (V_Name)</option>
                  <option value="V_Next_Date">วันที่นัด (V_Next_Date)</option>
                  <option value="V_End_Date">วันที่ปิด (V_End_Date)</option>
                </select>
                <button
                  type="button"
                  className="nxl-btn nxl-btn--sm"
                  onClick={() => setSortDir((d) => (d === 'DESC' ? 'ASC' : 'DESC'))}
                  title={sortDir === 'DESC' ? 'มากไปน้อย' : 'น้อยไปมาก'}
                  style={{ flexShrink: 0 }}
                >
                  {sortDir === 'DESC' ? '↓ มาก→น้อย' : '↑ น้อย→มาก'}
                </button>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <div className="nxl-inset-search">
              <SearchInputIcon size={16} />
              <input
                type="search"
                className="nxl-inset-search-field"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาด้วย V_ID, ชื่อ, เบอร์โทร, LINE, ผู้แนะนำ หรือ M_ID..."
                aria-label="ค้นหาผู้เยี่ยมชม"
              />
            </div>
            <button type="button" className="nxl-btn nxl-btn--sm" onClick={handleResetFilters}>
              ↺ Reset ตัวกรอง
            </button>
          </div>
        </search>
      </section>

      {successMsg && <SuccessBanner message={successMsg} />}

      {/* ====================================================================
          ส่วนที่ 2: แถบโหมดทำงาน (Single-Row Horizontal Scrollable Clay 3D Icon Tabs)
         ==================================================================== */}
      <nav aria-label="โหมดการทำงานระบบ Visitors">
        <div className="nxl-mode-tabs-scroll" role="tablist">
          <button
            type="button"
            role="tab"
            className="nxl-mode-tab"
            aria-selected={workMode === 'CATEGORIZE'}
            onClick={(e) => {
              setWorkMode('CATEGORIZE');
              e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
            }}
          >
            <CategorizeClayIcon />
            <span>จัดการแยกประเภท</span>
            <span className="nxl-mode-tab-count">{nonNewFilteredVisitors.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            className="nxl-mode-tab"
            aria-selected={workMode === 'REMINDERS'}
            onClick={(e) => {
              setWorkMode('REMINDERS');
              e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
            }}
          >
            <RemindersClayIcon />
            <span>แจ้งเตือน/นัดหมาย</span>
            <span className="nxl-mode-tab-count">{independentReminders.all.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            className="nxl-mode-tab"
            aria-selected={workMode === 'OVERVIEW'}
            onClick={(e) => {
              setWorkMode('OVERVIEW');
              e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
            }}
          >
            <OverviewClayIcon />
            <span>ดูภาพรวม</span>
            <span className="nxl-mode-tab-count">{overviewStats.total}</span>
          </button>

          {viewerRole === 'ADMIN' && (
            <button
              type="button"
              role="tab"
              className="nxl-mode-tab"
              aria-selected={workMode === 'ASSIGN'}
              onClick={(e) => {
                setWorkMode('ASSIGN');
                e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
              }}
            >
              <AssignClayIcon />
              <span>Assign</span>
              <span className="nxl-mode-tab-count">{newPendingAssignCount}</span>
            </button>
          )}

          <button
            type="button"
            role="tab"
            className="nxl-mode-tab"
            aria-selected={workMode === 'FOLLOWUP'}
            onClick={(e) => {
              setWorkMode('FOLLOWUP');
              e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
            }}
          >
            <FollowUpClayIcon />
            <span>FollowUp</span>
            <span className="nxl-mode-tab-count">{nonNewFilteredVisitors.length}</span>
          </button>
        </div>
      </nav>

      {/* ====================================================================
          Main Workspace Body for Active Work Mode
         ==================================================================== */}
      {isLoading ? (
        <LoadingState label="กำลังโหลดข้อมูล Visitors..." />
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={() => void loadBootstrap()} />
      ) : (
        <>
          {/* ----------------------------------------------------------------
              MODE 1: จัดการแยกประเภท (Church_Status / ช่วงอายุ / เพศ / แหล่งที่มา)
             ---------------------------------------------------------------- */}
          {workMode === 'CATEGORIZE' && (
            <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }} aria-label="จัดการแยกประเภท">
              {viewerRole === 'ADMIN' && newPendingAssignCount > 0 && (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--status-info-bg)',
                    color: 'var(--status-info-fg)',
                    fontSize: '0.84rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    flexWrap: 'wrap',
                  }}
                >
                  <span>
                    มีผู้มาใหม่สถานะ <strong>New ({newPendingAssignCount} คน)</strong> รอระบุ Follower อยู่ในโหมด Assign
                  </span>
                  <button
                    type="button"
                    className="nxl-btn nxl-btn--sm"
                    onClick={() => setWorkMode('ASSIGN')}
                  >
                    ไปที่โหมด Assign →
                  </button>
                </div>
              )}

              <div className="nxl-pill-bar" role="group" aria-label="เลือกมิติการจัดกลุ่ม">
                {(
                  [
                    { key: 'ALL', label: 'ทั้งหมด (Default)' },
                    { key: 'Church_Status', label: 'แยกตาม Church_Status' },
                    { key: 'V_Age', label: 'แยกตามช่วงอายุ' },
                    { key: 'V_Gender', label: 'แยกตามเพศ' },
                    { key: 'V_Source', label: 'แยกตามแหล่งที่มา' },
                  ] as Array<{ key: CategorizeDimension; label: string }>
                ).map((dim) => (
                  <button
                    key={dim.key}
                    type="button"
                    className="nxl-filter-pill"
                    aria-pressed={catDimension === dim.key}
                    onClick={() => setCatDimension(dim.key)}
                  >
                    {dim.label}
                  </button>
                ))}
              </div>

              {catDimension !== 'ALL' && categorizeBuckets.length > 0 && (
                <div className="nxl-pill-bar" role="group" aria-label="กลุ่มย่อย">
                  <button
                    type="button"
                    className="nxl-filter-pill"
                    aria-pressed={selectedCatBucket === 'ALL'}
                    onClick={() => setSelectedCatBucket('ALL')}
                  >
                    <span>ทุกกลุ่ม</span>
                    <span className="nxl-mode-tab-count">{nonNewFilteredVisitors.length}</span>
                  </button>
                  {categorizeBuckets.map((b) => (
                    <button
                      key={b.key}
                      type="button"
                      className="nxl-filter-pill"
                      aria-pressed={selectedCatBucket === b.key}
                      onClick={() => setSelectedCatBucket(b.key)}
                    >
                      <span>{b.label}</span>
                      <span className="nxl-mode-tab-count">{b.count}</span>
                    </button>
                  ))}
                </div>
              )}

              {categorizedVisitors.length === 0 ? (
                <EmptyState
                  title="ไม่พบรายการในกลุ่มนี้"
                  description="ลองปรับตัวกรองด้านบนหรือกด Reset ตัวกรอง"
                  actionLabel="Reset ตัวกรอง"
                  onAction={handleResetFilters}
                />
              ) : (
                <div className="nxl-visitor-grid">
                  {categorizedVisitors.map((v) => (
                    <VisitorCard
                      key={v.vId}
                      visitor={v}
                      viewerRole={viewerRole}
                      todayStr={todayStr}
                      refLabel={refLabel}
                      onOpenNote={(item) => void openNoteModal(item)}
                      onOpenEdit={openEditModal}
                      onOpenDelete={openDeleteModal}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ----------------------------------------------------------------
              MODE 2: แจ้งเตือน/นัดหมาย (Reminders / Todo — Independent of 30D!)
             ---------------------------------------------------------------- */}
          {workMode === 'REMINDERS' && (
            <section style={{ display: 'flex', flexDirection: 'column', gap: 18 }} aria-label="แจ้งเตือนและนัดหมาย">
              <div
                style={{
                  padding: '12px 16px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--surface-raised)',
                  border: '1px solid var(--surface-raised-border)',
                  boxShadow: 'var(--shadow-raised-sm)',
                  fontSize: '0.84rem',
                  color: 'var(--ink-secondary)',
                }}
              >
                โหมดนี้แสดงเคสสถานะ <strong>Assigned, In Progress, Deciding</strong> ที่มีวันนัดหมาย (<code>V_Next_Date</code>){' '}
                <strong>โดยเป็นอิสระจากตัวกรอง 30 วันด้านบน</strong> เพื่อไม่ให้เคสเก่าที่ยังมีนัดค้างหลุดหาย
              </div>

              {independentReminders.all.length === 0 ? (
                <EmptyState
                  title="ไม่มีรายการนัดหมายที่ค้างอยู่"
                  description="ทุกรายการที่กำลังติดตามยังไม่มีวันนัดหมายค้างในระบบ"
                />
              ) : (
                <>
                  {independentReminders.overdue.length > 0 && (
                    <div style={{ display: 'grid', gap: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="nxl-badge nxl-badge--error">
                          <ReminderBandDot />
                          <span>เลยกำหนดนัด ({independentReminders.overdue.length})</span>
                        </span>
                      </div>
                      <div className="nxl-visitor-grid">
                        {independentReminders.overdue.map((v) => (
                          <VisitorCard
                            key={v.vId}
                            visitor={v}
                            viewerRole={viewerRole}
                            todayStr={todayStr}
                            refLabel={refLabel}
                            reminderTone="overdue"
                            onOpenNote={(item) => void openNoteModal(item)}
                            onOpenEdit={openEditModal}
                            onOpenDelete={openDeleteModal}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {independentReminders.today.length > 0 && (
                    <div style={{ display: 'grid', gap: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="nxl-badge nxl-badge--warning">
                          <ReminderBandDot />
                          <span>นัดวันนี้ ({independentReminders.today.length})</span>
                        </span>
                      </div>
                      <div className="nxl-visitor-grid">
                        {independentReminders.today.map((v) => (
                          <VisitorCard
                            key={v.vId}
                            visitor={v}
                            viewerRole={viewerRole}
                            todayStr={todayStr}
                            refLabel={refLabel}
                            reminderTone="today"
                            onOpenNote={(item) => void openNoteModal(item)}
                            onOpenEdit={openEditModal}
                            onOpenDelete={openDeleteModal}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {independentReminders.upcoming.length > 0 && (
                    <div style={{ display: 'grid', gap: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="nxl-badge nxl-badge--info">
                          <ReminderBandDot />
                          <span>นัดล่วงหน้า ({independentReminders.upcoming.length})</span>
                        </span>
                      </div>
                      <div className="nxl-visitor-grid">
                        {independentReminders.upcoming.map((v) => (
                          <VisitorCard
                            key={v.vId}
                            visitor={v}
                            viewerRole={viewerRole}
                            todayStr={todayStr}
                            refLabel={refLabel}
                            reminderTone="upcoming"
                            onOpenNote={(item) => void openNoteModal(item)}
                            onOpenEdit={openEditModal}
                            onOpenDelete={openDeleteModal}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>
          )}

          {/* ----------------------------------------------------------------
              MODE 3: ดูภาพรวม (Overview — 5%–90% Scaled Pipeline Bar Chart)
             ---------------------------------------------------------------- */}
          {workMode === 'OVERVIEW' && (
            <section style={{ display: 'flex', flexDirection: 'column', gap: 18 }} aria-label="ภาพรวมสถิติ Visitors">
              <div className="nxl-kpi-grid">
                <div className="nxl-kpi-card">
                  <span style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>ทั้งหมดตามตัวกรอง</span>
                  <strong style={{ fontSize: '1.6rem' }}>{overviewStats.total}</strong>
                </div>
                <div className="nxl-kpi-card">
                  <span style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>New (รอ Assign)</span>
                  <strong style={{ fontSize: '1.6rem', color: 'var(--status-info-fg)' }}>
                    {overviewStats.byStatus.get('New') ?? 0}
                  </strong>
                </div>
                <div className="nxl-kpi-card">
                  <span style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>กำลังดูแล (Active)</span>
                  <strong style={{ fontSize: '1.6rem', color: 'var(--status-warning-fg)' }}>
                    {(overviewStats.byStatus.get('Assigned') ?? 0) +
                      (overviewStats.byStatus.get('In Progress') ?? 0) +
                      (overviewStats.byStatus.get('Deciding') ?? 0)}
                  </strong>
                </div>
                <div className="nxl-kpi-card">
                  <span style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>ไปต่อสมาชิก (Converted)</span>
                  <strong style={{ fontSize: '1.6rem', color: 'var(--status-success-fg)' }}>
                    {overviewStats.byStatus.get('Converted') ?? 0}
                  </strong>
                </div>
                <div className="nxl-kpi-card">
                  <span style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>พอแค่นี้ (Closed)</span>
                  <strong style={{ fontSize: '1.6rem', color: 'var(--status-error-fg)' }}>
                    {overviewStats.byStatus.get('Closed') ?? 0}
                  </strong>
                </div>
              </div>

              <div className="nxl-control-panel">
                <h2 style={{ margin: 0, fontSize: '1.02rem' }}>
                  กราฟสรุป Pipeline 6 สถานะ (ปรับสเกล 5%–90%)
                </h2>
                <div className="nxl-bar-list">
                  {overviewStats.statusBars.map((bar) => (
                    <div key={bar.status} className="nxl-bar-row">
                      <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>{bar.label}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="nxl-bar-track" style={{ flex: 1 }}>
                          <div
                            className="nxl-bar-fill"
                            style={{
                              width: `${bar.widthPct}%`,
                              opacity: bar.count === 0 ? 0.25 : 1,
                            }}
                          />
                        </div>
                        <strong style={{ minWidth: 34, textAlign: 'right', fontSize: '0.88rem' }}>
                          {bar.count}
                        </strong>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {overviewStats.sourceBars.length > 0 && (
                <div className="nxl-control-panel">
                  <h2 style={{ margin: 0, fontSize: '1.02rem' }}>แยกตามแหล่งที่มา (V_Source)</h2>
                  <div className="nxl-bar-list">
                    {overviewStats.sourceBars.map((bar) => (
                      <div key={bar.code} className="nxl-bar-row">
                        <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>{bar.label}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div className="nxl-bar-track" style={{ flex: 1 }}>
                            <div className="nxl-bar-fill" style={{ width: `${bar.widthPct}%` }} />
                          </div>
                          <strong style={{ minWidth: 34, textAlign: 'right', fontSize: '0.88rem' }}>
                            {bar.count}
                          </strong>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* ----------------------------------------------------------------
              MODE 4: Assign (Admin Only — 2-Column Kanban: New vs Assigned)
             ---------------------------------------------------------------- */}
          {workMode === 'ASSIGN' && viewerRole === 'ADMIN' && (
            <section className="nxl-kanban-2" aria-label="บอร์ดมอบหมายผู้ติดตาม (Assign Kanban)">
              <div className="nxl-kanban-col">
                <div className="nxl-kanban-col-head">
                  <strong>1. New · ยังไม่มีผู้ติดตาม</strong>
                  <span className="nxl-badge nxl-badge--info">{assignKanban.newList.length}</span>
                </div>
                <div className="nxl-kanban-list">
                  {assignKanban.newList.length === 0 ? (
                    <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', padding: '12px 4px' }}>
                      ไม่มีรายการ New ค้างในช่วงตัวกรองนี้
                    </div>
                  ) : (
                    assignKanban.newList.map((v) => (
                      <VisitorCard
                        key={v.vId}
                        visitor={v}
                        viewerRole={viewerRole}
                        todayStr={todayStr}
                        refLabel={refLabel}
                        showInlineAssign
                        followers={followers}
                        onQuickAssign={handleQuickAssign}
                        onOpenNote={(item) => void openNoteModal(item)}
                        onOpenEdit={openEditModal}
                        onOpenDelete={openDeleteModal}
                      />
                    ))
                  )}
                </div>
              </div>

              <div className="nxl-kanban-col">
                <div className="nxl-kanban-col-head">
                  <strong>2. Assigned · มีผู้ติดตามแล้ว (รอทักครั้งแรก)</strong>
                  <span className="nxl-badge nxl-badge--warning">{assignKanban.assignedList.length}</span>
                </div>
                <div className="nxl-kanban-list">
                  {assignKanban.assignedList.length === 0 ? (
                    <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', padding: '12px 4px' }}>
                      ไม่มีรายการในสถานะ Assigned
                    </div>
                  ) : (
                    assignKanban.assignedList.map((v) => (
                      <VisitorCard
                        key={v.vId}
                        visitor={v}
                        viewerRole={viewerRole}
                        todayStr={todayStr}
                        refLabel={refLabel}
                        showInlineAssign
                        followers={followers}
                        onQuickAssign={handleQuickAssign}
                        onOpenNote={(item) => void openNoteModal(item)}
                        onOpenEdit={openEditModal}
                        onOpenDelete={openDeleteModal}
                      />
                    ))
                  )}
                </div>
              </div>
            </section>
          )}

          {/* ----------------------------------------------------------------
              MODE 5: FollowUp (5-Column Kanban: Assigned -> Closed)
             ---------------------------------------------------------------- */}
          {workMode === 'FOLLOWUP' && (
            <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }} aria-label="บอร์ดติดตามผล 5 สถานะ">
              {viewerRole === 'ADMIN' && newPendingAssignCount > 0 && (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--status-info-bg)',
                    color: 'var(--status-info-fg)',
                    fontSize: '0.84rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    flexWrap: 'wrap',
                  }}
                >
                  <span>
                    มีผู้มาใหม่สถานะ <strong>New ({newPendingAssignCount} คน)</strong> รอมอบหมายผู้ติดตามอยู่ในโหมด Assign
                  </span>
                  <button
                    type="button"
                    className="nxl-btn nxl-btn--sm"
                    onClick={() => setWorkMode('ASSIGN')}
                  >
                    เปิดโหมด Assign →
                  </button>
                </div>
              )}

              <div className="nxl-kanban-scroll" role="region" aria-label="ตาราง Kanban 5 สถานะ" tabIndex={0}>
                <div className="nxl-kanban-5">
                  {FOLLOWUP_KANBAN_COLUMNS.map((colStatus) => {
                    const items = nonNewFilteredVisitors.filter((v) => v.visitorStatus === colStatus);
                    return (
                      <div key={colStatus} className="nxl-kanban-col">
                        <div className="nxl-kanban-col-head">
                          <strong style={{ fontSize: '0.88rem' }}>{getVisitorStatusLabel(colStatus)}</strong>
                          <span className="nxl-mode-tab-count">{items.length}</span>
                        </div>
                        <div className="nxl-kanban-list">
                          {items.length === 0 ? (
                            <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', padding: '10px 4px' }}>
                              ไม่มีรายการ
                            </div>
                          ) : (
                            items.map((v) => (
                              <VisitorCard
                                key={v.vId}
                                visitor={v}
                                viewerRole={viewerRole}
                                todayStr={todayStr}
                                refLabel={refLabel}
                                onOpenNote={(item) => void openNoteModal(item)}
                                onOpenEdit={openEditModal}
                                onOpenDelete={openDeleteModal}
                              />
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          )}
        </>
      )}

      {/* ====================================================================
          Modals (Create, Edit/State Machine, Quick Note, Soft Delete, Church_Status)
         ==================================================================== */}
      <CreateVisitorModal
        dialogRef={createDialogRef}
        references={references}
        cares={cares}
        followers={followers}
        onSubmit={handleCreateVisitor}
      />

      <EditVisitorModal
        dialogRef={editDialogRef}
        visitor={activeVisitor}
        viewerRole={viewerRole}
        todayStr={todayStr}
        references={references}
        cares={cares}
        followers={followers}
        onSave={handleSaveEdit}
      />

      <NoteVisitorModal
        dialogRef={noteDialogRef}
        visitor={activeVisitor}
        interactions={activeInteractions}
        isLoadingInteractions={isLoadingInteractions}
        references={references}
        refLabel={refLabel}
        onSaveSummaryNote={handleSaveSummaryNote}
        onAddInteraction={handleAddInteraction}
      />

      <DeleteVisitorModal
        dialogRef={deleteDialogRef}
        visitor={activeVisitor}
        onConfirmDelete={handleSoftDelete}
      />

      <ChurchStatusDirectoryModal
        dialogRef={churchDirDialogRef}
        visitors={filteredAndSortedVisitors}
        viewerRole={viewerRole}
        todayStr={todayStr}
        references={references}
        refLabel={refLabel}
        onOpenNote={(item) => void openNoteModal(item)}
        onOpenEdit={openEditModal}
        onOpenDelete={openDeleteModal}
      />
    </div>
  );
}
