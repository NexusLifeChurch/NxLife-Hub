import React, { useEffect, useId, useMemo, useState } from 'react';
import {
  isValidMemberCode,
  type CreateVisitorInput,
  type ReferenceOptionDto,
  type UpdateVisitorFollowUpInput,
  type VisitorCareOption,
  type VisitorFollowerOption,
  type VisitorInteractionDto,
  type VisitorStatus,
  type VisitorViewDto,
} from '@nxlife/shared-core';
import { EmptyState } from '@nxlife/shared-ui';
import {
  VisitorCard,
  getVisitorStatusBadgeClass,
  getVisitorStatusLabel,
} from './VisitorCard';
import { ChurchStatusIcon, EditActionIcon, NoteActionIcon } from './VisitorsIcons';

/* ============================================================================
   1. Create New Visitor Modal (Admin)
   ============================================================================ */
export interface CreateVisitorModalProps {
  dialogRef: React.RefObject<HTMLDialogElement | null>;
  references: Record<string, ReferenceOptionDto[]>;
  cares: VisitorCareOption[];
  followers: VisitorFollowerOption[];
  onSubmit: (input: CreateVisitorInput) => Promise<string | null>;
}

export function CreateVisitorModal({
  dialogRef,
  references,
  cares,
  followers,
  onSubmit,
}: CreateVisitorModalProps) {
  const idPrefix = useId();
  const [form, setForm] = useState<CreateVisitorInput>({
    vName: '',
    vSource: 'FACEBOOK',
    vRef: '',
    vAge: '26_35',
    vGender: 'U',
    vLocation: 'TH-10',
    vInterest: [],
    tel: '',
    visitorLineId: '',
    email: '',
    faithStatus: 'SEEKER',
    churchStatus: 'NO_CHURCH',
    currentCareId: 'CARE_UNASSIGNED',
    followerMId: '',
    vNote: '',
    pdpaConsented: true,
  });
  const [err, setErr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setErr(null);
    setForm({
      vName: '',
      vSource: references.Source_Code?.[0]?.code ?? 'FACEBOOK',
      vRef: '',
      vAge: '26_35',
      vGender: 'U',
      vLocation: 'TH-10',
      vInterest: [],
      tel: '',
      visitorLineId: '',
      email: '',
      faithStatus: references.Faith_Status?.[0]?.code ?? 'SEEKER',
      churchStatus: references.Church_Status?.[0]?.code ?? 'NO_CHURCH',
      currentCareId: 'CARE_UNASSIGNED',
      followerMId: '',
      vNote: '',
      pdpaConsented: true,
    });
  };

  const toggleInterest = (code: string) => {
    setForm((prev) => {
      const list = prev.vInterest ?? [];
      return {
        ...prev,
        vInterest: list.includes(code) ? list.filter((c) => c !== code) : [...list, code],
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (!form.vName.trim()) {
      setErr('กรุณากรอกชื่อผู้เยี่ยมชม (V_Name)');
      return;
    }
    setSubmitting(true);
    const errorMsg = await onSubmit(form);
    setSubmitting(false);
    if (errorMsg) {
      setErr(errorMsg);
      return;
    }
    resetForm();
    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      className="nxl-dialog"
      aria-labelledby={`${idPrefix}-title`}
    >
      <div className="nxl-dialog-header">
        <div>
          <h1 id={`${idPrefix}-title`} style={{ margin: 0, fontSize: '1.18rem' }}>
            + เพิ่มผู้เยี่ยมชมใหม่ (Visitor)
          </h1>
          <p style={{ margin: '3px 0 0', fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
            ออกรหัส VYYMM-0000 อัตโนมัติ (หากเลือก Follower ทันที จะเริ่มที่สถานะ Assigned พร้อมตั้งวันนัดเป็นวันนี้)
          </p>
        </div>
        <button
          type="button"
          className="nxl-btn nxl-btn--sm"
          onClick={() => dialogRef.current?.close()}
          aria-label="ปิดหน้าต่าง"
        >
          ✕
        </button>
      </div>

      <form className="nxl-dialog-body" onSubmit={(e) => void handleSubmit(e)}>
        {err && (
          <div
            role="alert"
            style={{
              padding: '10px 14px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--status-error-bg)',
              color: 'var(--status-error-fg)',
              fontSize: '0.84rem',
            }}
          >
            {err}
          </div>
        )}

        <div className="nxl-form-grid">
          <div className="nxl-field">
            <label className="nxl-label" htmlFor={`${idPrefix}-name`}>
              ชื่อผู้เยี่ยมชม (V_Name) *
            </label>
            <input
              id={`${idPrefix}-name`}
              type="text"
              className="nxl-input"
              required
              value={form.vName}
              onChange={(e) => setForm((p) => ({ ...p, vName: e.target.value }))}
              placeholder="ชื่อ หรือชื่อเล่น"
            />
          </div>

          <div className="nxl-field">
            <label className="nxl-label" htmlFor={`${idPrefix}-tel`}>
              เบอร์โทรศัพท์ (Tel)
            </label>
            <input
              id={`${idPrefix}-tel`}
              type="tel"
              inputMode="tel"
              className="nxl-input"
              value={form.tel ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, tel: e.target.value }))}
              placeholder="08xxxxxxxx"
            />
          </div>

          <div className="nxl-field">
            <label className="nxl-label" htmlFor={`${idPrefix}-line`}>
              LINE ID
            </label>
            <input
              id={`${idPrefix}-line`}
              type="text"
              autoCorrect="off"
              autoCapitalize="none"
              className="nxl-input"
              value={form.visitorLineId ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, visitorLineId: e.target.value }))}
            />
          </div>

          <div className="nxl-field">
            <label className="nxl-label" htmlFor={`${idPrefix}-email`}>
              อีเมล
            </label>
            <input
              id={`${idPrefix}-email`}
              type="email"
              className="nxl-input"
              value={form.email ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
            />
          </div>

          <div className="nxl-field">
            <label className="nxl-label" htmlFor={`${idPrefix}-gender`}>
              เพศ
            </label>
            <select
              id={`${idPrefix}-gender`}
              className="nxl-select"
              value={form.vGender ?? 'U'}
              onChange={(e) => setForm((p) => ({ ...p, vGender: e.target.value }))}
            >
              {(references.Gender ?? []).map((o) => (
                <option key={o.code} value={o.code}>
                  {o.nameTh}
                </option>
              ))}
            </select>
          </div>

          <div className="nxl-field">
            <label className="nxl-label" htmlFor={`${idPrefix}-age`}>
              ช่วงอายุ
            </label>
            <select
              id={`${idPrefix}-age`}
              className="nxl-select"
              value={form.vAge ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, vAge: e.target.value }))}
            >
              <option value="">— ไม่ระบุ —</option>
              {(references.Age_Range ?? []).map((o) => (
                <option key={o.code} value={o.code}>
                  {o.nameTh}
                </option>
              ))}
            </select>
          </div>

          <div className="nxl-field">
            <label className="nxl-label" htmlFor={`${idPrefix}-loc`}>
              จังหวัด / ภูมิภาคต่างประเทศ
            </label>
            <select
              id={`${idPrefix}-loc`}
              className="nxl-select"
              value={form.vLocation ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, vLocation: e.target.value }))}
            >
              <option value="">— ไม่ระบุ —</option>
              {(references.Location_Code ?? []).map((o) => (
                <option key={o.code} value={o.code}>
                  {o.nameTh}
                </option>
              ))}
            </select>
          </div>

          <div className="nxl-field">
            <label className="nxl-label" htmlFor={`${idPrefix}-src`}>
              แหล่งที่มา (V_Source)
            </label>
            <select
              id={`${idPrefix}-src`}
              className="nxl-select"
              value={form.vSource ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, vSource: e.target.value }))}
            >
              <option value="">— ไม่ระบุ —</option>
              {(references.Source_Code ?? []).map((o) => (
                <option key={o.code} value={o.code}>
                  {o.nameTh}
                </option>
              ))}
            </select>
          </div>

          <div className="nxl-field">
            <label className="nxl-label" htmlFor={`${idPrefix}-ref`}>
              ผู้แนะนำ (V_Ref)
            </label>
            <input
              id={`${idPrefix}-ref`}
              type="text"
              className="nxl-input"
              value={form.vRef ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, vRef: e.target.value }))}
            />
          </div>

          <div className="nxl-field">
            <label className="nxl-label" htmlFor={`${idPrefix}-care`}>
              แคร์ปัจจุบัน
            </label>
            <select
              id={`${idPrefix}-care`}
              className="nxl-select"
              value={form.currentCareId ?? 'CARE_UNASSIGNED'}
              onChange={(e) => setForm((p) => ({ ...p, currentCareId: e.target.value }))}
            >
              {cares.map((c) => (
                <option key={c.careId} value={c.careId}>
                  {c.careName}
                </option>
              ))}
            </select>
          </div>

          <div className="nxl-field">
            <label className="nxl-label" htmlFor={`${idPrefix}-faith`}>
              สถานภาพความเชื่อ (Faith_Status)
            </label>
            <select
              id={`${idPrefix}-faith`}
              className="nxl-select"
              value={form.faithStatus ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, faithStatus: e.target.value }))}
            >
              <option value="">— ไม่ระบุ —</option>
              {(references.Faith_Status ?? []).map((o) => (
                <option key={o.code} value={o.code}>
                  {o.nameTh}
                </option>
              ))}
            </select>
          </div>

          <div className="nxl-field">
            <label className="nxl-label" htmlFor={`${idPrefix}-church`}>
              ความสัมพันธ์กับคริสตจักร (Church_Status)
            </label>
            <select
              id={`${idPrefix}-church`}
              className="nxl-select"
              value={form.churchStatus ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, churchStatus: e.target.value }))}
            >
              <option value="">— ไม่ระบุ —</option>
              {(references.Church_Status ?? []).map((o) => (
                <option key={o.code} value={o.code}>
                  {o.nameTh}
                </option>
              ))}
            </select>
          </div>
        </div>

        <fieldset className="nxl-fieldset">
          <legend className="nxl-legend">สิ่งที่สนใจใน NxLife (เลือกได้หลายข้อ)</legend>
          <div className="nxl-check-grid">
            {(references.Visitor_Interest ?? []).map((o) => (
              <label key={o.code} className="nxl-check-item">
                <input
                  type="checkbox"
                  checked={(form.vInterest ?? []).includes(o.code)}
                  onChange={() => toggleInterest(o.code)}
                />
                <span>{o.nameTh}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="nxl-form-grid">
          <div className="nxl-field">
            <label className="nxl-label" htmlFor={`${idPrefix}-fol`}>
              มอบหมาย Follower ทันที (Active FOLLOWER)
            </label>
            <select
              id={`${idPrefix}-fol`}
              className="nxl-select"
              value={form.followerMId ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, followerMId: e.target.value }))}
            >
              <option value="">— ยังไม่ระบุ (เข้าโหมด Assign สถานะ New) —</option>
              {followers.map((f) => (
                <option key={f.followerMId} value={f.followerMId}>
                  {f.displayName} ({f.followerMId})
                </option>
              ))}
            </select>
          </div>

          <div className="nxl-field">
            <label className="nxl-label" htmlFor={`${idPrefix}-note`}>
              บันทึกเบื้องต้น (V_Note)
            </label>
            <input
              id={`${idPrefix}-note`}
              type="text"
              className="nxl-input"
              value={form.vNote ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, vNote: e.target.value }))}
            />
          </div>
        </div>

        <label className="nxl-check-item">
          <input
            type="checkbox"
            checked={Boolean(form.pdpaConsented)}
            onChange={(e) => setForm((p) => ({ ...p, pdpaConsented: e.target.checked }))}
          />
          <span>ยินยอมให้จัดเก็บข้อมูลเพื่อการติดต่อดูแลตามนโยบาย PDPA (v1.0)</span>
        </label>

        <div className="nxl-dialog-footer">
          <button
            type="button"
            className="nxl-btn"
            onClick={() => dialogRef.current?.close()}
            disabled={submitting}
          >
            ยกเลิก
          </button>
          <button type="submit" className="nxl-btn nxl-btn--primary" disabled={submitting}>
            {submitting ? 'กำลังบันทึก...' : 'บันทึกผู้เยี่ยมชม'}
          </button>
        </div>
      </form>
    </dialog>
  );
}

/* ============================================================================
   2. Edit Visitor & 6-Stage State Machine Modal (`✏️ Edit`)
   ============================================================================ */
export interface EditVisitorModalProps {
  dialogRef: React.RefObject<HTMLDialogElement | null>;
  visitor: VisitorViewDto | null;
  viewerRole: 'ADMIN' | 'FOLLOWER';
  todayStr: string;
  references: Record<string, ReferenceOptionDto[]>;
  cares: VisitorCareOption[];
  followers: VisitorFollowerOption[];
  onSave: (input: UpdateVisitorFollowUpInput) => Promise<string | null>;
}

export function EditVisitorModal({
  dialogRef,
  visitor,
  viewerRole,
  todayStr,
  references,
  cares,
  followers,
  onSave,
}: EditVisitorModalProps) {
  const idPrefix = useId();

  const [vName, setVName] = useState('');
  const [vSource, setVSource] = useState('');
  const [vRef, setVRef] = useState('');
  const [vGender, setVGender] = useState('U');
  const [vAge, setVAge] = useState('');
  const [vLocation, setVLocation] = useState('');
  const [vInterest, setVInterest] = useState<string[]>([]);
  const [tel, setTel] = useState('');
  const [visitorLineId, setVisitorLineId] = useState('');
  const [email, setEmail] = useState('');
  const [faithStatus, setFaithStatus] = useState('');
  const [churchStatus, setChurchStatus] = useState('');
  const [currentCareId, setCurrentCareId] = useState('CARE_UNASSIGNED');
  const [followerMId, setFollowerMId] = useState('');
  const [status, setStatus] = useState<VisitorStatus>('New');
  const [vNextDate, setVNextDate] = useState('');
  const [vNote, setVNote] = useState('');
  const [vEndDate, setVEndDate] = useState(todayStr);
  const [vEndNote, setVEndNote] = useState('');
  const [confirmedMId, setConfirmedMId] = useState('');
  const [appendToMemberNote, setAppendToMemberNote] = useState(true);

  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visitor) return;
    setErr(null);
    setVName(visitor.vName);
    setVSource(visitor.vSource);
    setVRef(visitor.vRef);
    setVGender(visitor.vGender || 'U');
    setVAge(visitor.vAge);
    setVLocation(visitor.vLocation);
    setVInterest(visitor.vInterest);
    setTel(visitor.tel);
    setVisitorLineId(visitor.visitorLineId);
    setEmail(visitor.email);
    setFaithStatus(visitor.faithStatus);
    setChurchStatus(visitor.churchStatus);
    setCurrentCareId(visitor.currentCareId || 'CARE_UNASSIGNED');
    setFollowerMId(visitor.followerMId);
    setStatus(visitor.visitorStatus);
    setVNextDate(visitor.vNextDate);
    setVNote(visitor.vNote);
    setVEndDate(visitor.vEndDate || todayStr);
    setVEndNote(visitor.vEndNote);
    setConfirmedMId(visitor.convertedMId);
    setAppendToMemberNote(true);
  }, [todayStr, visitor]);

  // Preserve historical Follower in dropdown if no longer Active in 05_Leadership_Roles
  const followerOptions = useMemo(() => {
    if (!visitor || !visitor.followerMId) return followers;
    const exists = followers.some((f) => f.followerMId === visitor.followerMId);
    if (exists) return followers;
    return [
      {
        followerMId: visitor.followerMId,
        displayName: `${visitor.followerName || visitor.followerMId} (ผู้ติดตามเดิม)`,
        nickname: '',
        roleLevel: 'Historical',
      },
      ...followers,
    ];
  }, [followers, visitor]);

  const handleFollowerChange = (nextFollowerMId: string) => {
    setFollowerMId(nextFollowerMId);
    if (nextFollowerMId && status === 'New') {
      // Rule 2: Assigning a Follower moves New -> Assigned and defaults V_Next_Date to today
      setStatus('Assigned');
      if (!vNextDate) setVNextDate(todayStr);
    } else if (!nextFollowerMId) {
      setStatus('New');
    }
  };

  const handleStatusChange = (nextStatus: VisitorStatus) => {
    setStatus(nextStatus);
    if (nextStatus === 'Assigned' && !vNextDate) {
      setVNextDate(todayStr);
    } else if (nextStatus === 'In Progress' && !vNextDate) {
      setVNextDate(todayStr);
    }
  };

  const toggleInterest = (code: string) => {
    setVInterest((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitor) return;
    setErr(null);

    if (!vName.trim()) {
      setErr('กรุณากรอกชื่อผู้เยี่ยมชม (V_Name)');
      return;
    }

    // Enforce 6-Stage State Machine on Client before calling Backend
    if (status !== 'New' && !followerMId) {
      setErr('ห้ามข้ามจากสถานะ New ไปสถานะอื่นหากยังไม่มีผู้ติดตาม (กรุณาเลือก Follower ก่อน)');
      return;
    }
    if (status === 'New' && followerMId) {
      setErr('เคสที่มีผู้ติดตามแล้วต้องมีสถานะตั้งแต่ Assigned ขึ้นไป');
      return;
    }
    if (status === 'In Progress' && !vNextDate) {
      setErr('สถานะ In Progress (กำลังติดตาม) บังคับต้องระบุวันนัดหมายครั้งต่อไป (V_Next_Date)');
      return;
    }
    if (status === 'Converted') {
      const normalizedMId = confirmedMId.trim().toUpperCase();
      if (!isValidMemberCode(normalizedMId)) {
        setErr('สถานะ Converted บังคับยืนยันด้วยรหัสสมาชิก (M_ID) รูปแบบ MYYMM-0000 เช่น M2612-0001');
        return;
      }
      if (!vEndDate) {
        setErr('กรุณาระบุวันที่จบงาน (V_End_Date)');
        return;
      }
    }
    if (status === 'Closed') {
      if (!vEndNote.trim()) {
        setErr('สถานะ Closed (พอแค่นี้) บังคับระบุเหตุผลใน V_End_Note');
        return;
      }
      if (!vEndDate) {
        setErr('กรุณาระบุวันที่จบงาน (V_End_Date)');
        return;
      }
    }

    const payload: UpdateVisitorFollowUpInput = {
      vId: visitor.vId,
      vName: vName.trim(),
      vSource,
      vRef,
      vGender,
      vAge,
      vLocation,
      vInterest,
      tel,
      visitorLineId,
      email,
      faithStatus,
      churchStatus,
      currentCareId: viewerRole === 'ADMIN' ? currentCareId : undefined,
      followerMId: viewerRole === 'ADMIN' ? followerMId : undefined,
      visitorStatus: status,
      // Strict separation: never overwrite V_Next_Date when saving Converted / Closed!
      vNextDate:
        status === 'Converted' || status === 'Closed'
          ? undefined
          : vNextDate,
      vNote,
      vEndDate: status === 'Converted' || status === 'Closed' ? vEndDate : undefined,
      vEndNote: status === 'Closed' ? vEndNote.trim() : undefined,
      confirmedMId: status === 'Converted' ? confirmedMId.trim().toUpperCase() : undefined,
      appendSummaryToMemberNote: status === 'Converted' ? appendToMemberNote : undefined,
    };

    setSaving(true);
    const errorMsg = await onSave(payload);
    setSaving(false);
    if (errorMsg) {
      setErr(errorMsg);
      return;
    }
    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      className="nxl-dialog nxl-dialog--wide"
      aria-labelledby={`${idPrefix}-title`}
    >
      {visitor && (
        <>
          <div className="nxl-dialog-header">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                <span className="nxl-code-pill">{visitor.vId}</span>
                <span className={getVisitorStatusBadgeClass(visitor.visitorStatus)}>
                  {getVisitorStatusLabel(visitor.visitorStatus)}
                </span>
              </div>
              <h1
                id={`${idPrefix}-title`}
                style={{ margin: 0, fontSize: '1.18rem', display: 'flex', alignItems: 'center', gap: 8 }}
              >
                <EditActionIcon size={18} />
                <span>แก้ไขข้อมูลและเปลี่ยนสถานะ · {visitor.vName}</span>
              </h1>
            </div>
            <button
              type="button"
              className="nxl-btn nxl-btn--sm"
              onClick={() => dialogRef.current?.close()}
              aria-label="ปิดหน้าต่างแก้ไข"
            >
              ✕
            </button>
          </div>

          <form className="nxl-dialog-body" onSubmit={(e) => void handleSubmit(e)}>
            {err && (
              <div
                role="alert"
                style={{
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--status-error-bg)',
                  color: 'var(--status-error-fg)',
                  fontSize: '0.84rem',
                }}
              >
                {err}
              </div>
            )}

            {/* State Machine Workflow Box */}
            <fieldset className="nxl-fieldset">
              <legend className="nxl-legend">ขั้นตอนการติดตาม (6-Stage State Machine)</legend>
              <div className="nxl-form-grid" style={{ marginTop: 6 }}>
                <div className="nxl-field">
                  <label className="nxl-label" htmlFor={`${idPrefix}-fol`}>
                    ผู้ติดตาม (Follower) {status !== 'New' ? '*' : ''}
                  </label>
                  {viewerRole === 'ADMIN' ? (
                    <select
                      id={`${idPrefix}-fol`}
                      className="nxl-select"
                      value={followerMId}
                      onChange={(e) => handleFollowerChange(e.target.value)}
                    >
                      <option value="">— ยังไม่ระบุ Follower (New) —</option>
                      {followerOptions.map((f) => (
                        <option key={f.followerMId} value={f.followerMId}>
                          {f.displayName} ({f.followerMId})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={`${idPrefix}-fol`}
                      type="text"
                      className="nxl-input"
                      disabled
                      value={
                        visitor.followerName
                          ? `${visitor.followerName} (${visitor.followerMId})`
                          : 'ยังไม่มีผู้ติดตาม'
                      }
                    />
                  )}
                </div>

                <div className="nxl-field">
                  <label className="nxl-label" htmlFor={`${idPrefix}-status`}>
                    สถานะ (Visitor_Status) *
                  </label>
                  <select
                    id={`${idPrefix}-status`}
                    className="nxl-select"
                    value={status}
                    onChange={(e) => handleStatusChange(e.target.value as VisitorStatus)}
                  >
                    {!followerMId && <option value="New">1. New · รอระบุ Follower</option>}
                    <option value="Assigned" disabled={!followerMId}>
                      2. Assigned · มอบหมายแล้ว รอทักครั้งแรก
                    </option>
                    <option value="In Progress" disabled={!followerMId}>
                      3. In Progress · กำลังติดตาม (บังคับวันนัด)
                    </option>
                    <option value="Deciding" disabled={!followerMId}>
                      4. Deciding · กำลังตัดสินใจ (ไม่บังคับวันนัด)
                    </option>
                    <option value="Converted" disabled={!followerMId}>
                      5. Converted · ไปต่อเป็นสมาชิก (ยืนยัน M_ID)
                    </option>
                    <option value="Closed" disabled={!followerMId}>
                      6. Closed · พอแค่นี้ (ระบุเหตุผล)
                    </option>
                  </select>
                  {!followerMId && (
                    <span className="nxl-hint">
                      ต้องเลือก Follower ก่อนจึงจะเปลี่ยนจาก New ไปสถานะอื่นได้
                    </span>
                  )}
                </div>

                {/* Active states use V_Next_Date */}
                {(status === 'Assigned' || status === 'In Progress' || status === 'Deciding') && (
                  <div className="nxl-field">
                    <label className="nxl-label" htmlFor={`${idPrefix}-nextdate`}>
                      วันนัดครั้งต่อไป (V_Next_Date) {status === 'In Progress' ? '*' : '(ไม่บังคับ)'}
                    </label>
                    <input
                      id={`${idPrefix}-nextdate`}
                      type="date"
                      className="nxl-input"
                      required={status === 'In Progress'}
                      value={vNextDate}
                      onChange={(e) => setVNextDate(e.target.value)}
                    />
                  </div>
                )}

                {/* Terminal states use V_End_Date separately without touching V_Next_Date */}
                {(status === 'Converted' || status === 'Closed') && (
                  <div className="nxl-field">
                    <label className="nxl-label" htmlFor={`${idPrefix}-enddate`}>
                      วันที่ปิดจบงาน (V_End_Date) *
                    </label>
                    <input
                      id={`${idPrefix}-enddate`}
                      type="date"
                      className="nxl-input"
                      required
                      value={vEndDate}
                      onChange={(e) => setVEndDate(e.target.value)}
                    />
                    {visitor.vNextDate && (
                      <span className="nxl-hint">
                        คงค่า V_Next_Date เดิม ({visitor.vNextDate}) ไว้ตามกฎไม่เขียนทับ
                      </span>
                    )}
                  </div>
                )}
              </div>

              {status === 'Converted' && (
                <div style={{ marginTop: 12, display: 'grid', gap: 10 }}>
                  <div className="nxl-field">
                    <label className="nxl-label" htmlFor={`${idPrefix}-mid`}>
                      รหัสสมาชิกเพื่อยืนยัน (M_ID ใน 01_Members) *
                    </label>
                    <input
                      id={`${idPrefix}-mid`}
                      type="text"
                      className="nxl-input"
                      required
                      autoCapitalize="characters"
                      autoCorrect="off"
                      value={confirmedMId}
                      onChange={(e) => setConfirmedMId(e.target.value.toUpperCase())}
                      placeholder="เช่น M2612-0001"
                    />
                  </div>
                  <label className="nxl-check-item">
                    <input
                      type="checkbox"
                      checked={appendToMemberNote}
                      onChange={(e) => setAppendToMemberNote(e.target.checked)}
                    />
                    <span>แนบสรุปความสนใจและบันทึก Visitor ลงใน Member_Note ของสมาชิก</span>
                  </label>
                </div>
              )}

              {status === 'Closed' && (
                <div className="nxl-field" style={{ marginTop: 12 }}>
                  <label className="nxl-label" htmlFor={`${idPrefix}-endnote`}>
                    เหตุผลการไม่ไปต่อ (V_End_Note) *
                  </label>
                  <textarea
                    id={`${idPrefix}-endnote`}
                    className="nxl-textarea"
                    required
                    value={vEndNote}
                    onChange={(e) => setVEndNote(e.target.value)}
                    placeholder="ระบุเหตุผลการยุติการติดตามเพื่อเก็บสถิติ..."
                  />
                </div>
              )}
            </fieldset>

            {/* Profile & Contact Fields */}
            <div className="nxl-form-grid">
              <div className="nxl-field">
                <label className="nxl-label" htmlFor={`${idPrefix}-vname`}>
                  ชื่อผู้เยี่ยมชม (V_Name) *
                </label>
                <input
                  id={`${idPrefix}-vname`}
                  type="text"
                  className="nxl-input"
                  required
                  value={vName}
                  onChange={(e) => setVName(e.target.value)}
                />
              </div>

              <div className="nxl-field">
                <label className="nxl-label" htmlFor={`${idPrefix}-tel`}>
                  เบอร์โทรศัพท์ (Tel)
                </label>
                <input
                  id={`${idPrefix}-tel`}
                  type="tel"
                  className="nxl-input"
                  value={tel}
                  onChange={(e) => setTel(e.target.value)}
                />
              </div>

              <div className="nxl-field">
                <label className="nxl-label" htmlFor={`${idPrefix}-line`}>
                  LINE ID
                </label>
                <input
                  id={`${idPrefix}-line`}
                  type="text"
                  className="nxl-input"
                  value={visitorLineId}
                  onChange={(e) => setVisitorLineId(e.target.value)}
                />
              </div>

              <div className="nxl-field">
                <label className="nxl-label" htmlFor={`${idPrefix}-email`}>
                  อีเมล
                </label>
                <input
                  id={`${idPrefix}-email`}
                  type="email"
                  className="nxl-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="nxl-field">
                <label className="nxl-label" htmlFor={`${idPrefix}-gender`}>
                  เพศ
                </label>
                <select
                  id={`${idPrefix}-gender`}
                  className="nxl-select"
                  value={vGender}
                  onChange={(e) => setVGender(e.target.value)}
                >
                  {(references.Gender ?? []).map((o) => (
                    <option key={o.code} value={o.code}>
                      {o.nameTh}
                    </option>
                  ))}
                </select>
              </div>

              <div className="nxl-field">
                <label className="nxl-label" htmlFor={`${idPrefix}-age`}>
                  ช่วงอายุ
                </label>
                <select
                  id={`${idPrefix}-age`}
                  className="nxl-select"
                  value={vAge}
                  onChange={(e) => setVAge(e.target.value)}
                >
                  <option value="">— ไม่ระบุ —</option>
                  {(references.Age_Range ?? []).map((o) => (
                    <option key={o.code} value={o.code}>
                      {o.nameTh}
                    </option>
                  ))}
                </select>
              </div>

              <div className="nxl-field">
                <label className="nxl-label" htmlFor={`${idPrefix}-loc`}>
                  จังหวัด / ภูมิภาคต่างประเทศ
                </label>
                <select
                  id={`${idPrefix}-loc`}
                  className="nxl-select"
                  value={vLocation}
                  onChange={(e) => setVLocation(e.target.value)}
                >
                  <option value="">— ไม่ระบุ —</option>
                  {(references.Location_Code ?? []).map((o) => (
                    <option key={o.code} value={o.code}>
                      {o.nameTh}
                    </option>
                  ))}
                </select>
              </div>

              <div className="nxl-field">
                <label className="nxl-label" htmlFor={`${idPrefix}-src`}>
                  แหล่งที่มา (V_Source)
                </label>
                <select
                  id={`${idPrefix}-src`}
                  className="nxl-select"
                  value={vSource}
                  onChange={(e) => setVSource(e.target.value)}
                >
                  <option value="">— ไม่ระบุ —</option>
                  {(references.Source_Code ?? []).map((o) => (
                    <option key={o.code} value={o.code}>
                      {o.nameTh}
                    </option>
                  ))}
                </select>
              </div>

              <div className="nxl-field">
                <label className="nxl-label" htmlFor={`${idPrefix}-ref`}>
                  ผู้แนะนำ (V_Ref)
                </label>
                <input
                  id={`${idPrefix}-ref`}
                  type="text"
                  className="nxl-input"
                  value={vRef}
                  onChange={(e) => setVRef(e.target.value)}
                />
              </div>

              {viewerRole === 'ADMIN' && (
                <div className="nxl-field">
                  <label className="nxl-label" htmlFor={`${idPrefix}-care`}>
                    แคร์ปัจจุบัน
                  </label>
                  <select
                    id={`${idPrefix}-care`}
                    className="nxl-select"
                    value={currentCareId}
                    onChange={(e) => setCurrentCareId(e.target.value)}
                  >
                    {cares.map((c) => (
                      <option key={c.careId} value={c.careId}>
                        {c.careName}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="nxl-field">
                <label className="nxl-label" htmlFor={`${idPrefix}-faith`}>
                  สถานภาพความเชื่อ (Faith_Status)
                </label>
                <select
                  id={`${idPrefix}-faith`}
                  className="nxl-select"
                  value={faithStatus}
                  onChange={(e) => setFaithStatus(e.target.value)}
                >
                  <option value="">— ไม่ระบุ —</option>
                  {(references.Faith_Status ?? []).map((o) => (
                    <option key={o.code} value={o.code}>
                      {o.nameTh}
                    </option>
                  ))}
                </select>
              </div>

              <div className="nxl-field">
                <label className="nxl-label" htmlFor={`${idPrefix}-church`}>
                  ความสัมพันธ์กับคริสตจักร (Church_Status)
                </label>
                <select
                  id={`${idPrefix}-church`}
                  className="nxl-select"
                  value={churchStatus}
                  onChange={(e) => setChurchStatus(e.target.value)}
                >
                  <option value="">— ไม่ระบุ —</option>
                  {(references.Church_Status ?? []).map((o) => (
                    <option key={o.code} value={o.code}>
                      {o.nameTh}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <fieldset className="nxl-fieldset">
              <legend className="nxl-legend">สิ่งที่สนใจใน NxLife</legend>
              <div className="nxl-check-grid">
                {(references.Visitor_Interest ?? []).map((o) => (
                  <label key={o.code} className="nxl-check-item">
                    <input
                      type="checkbox"
                      checked={vInterest.includes(o.code)}
                      onChange={() => toggleInterest(o.code)}
                    />
                    <span>{o.nameTh}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="nxl-field">
              <label className="nxl-label" htmlFor={`${idPrefix}-note`}>
                บันทึกสรุปการติดตาม (V_Note)
              </label>
              <textarea
                id={`${idPrefix}-note`}
                className="nxl-textarea"
                value={vNote}
                onChange={(e) => setVNote(e.target.value)}
              />
            </div>

            <div className="nxl-dialog-footer">
              <button
                type="button"
                className="nxl-btn"
                onClick={() => dialogRef.current?.close()}
                disabled={saving}
              >
                ยกเลิก
              </button>
              <button type="submit" className="nxl-btn nxl-btn--primary" disabled={saving}>
                {saving ? 'กำลังบันทึก...' : 'บันทึกการแก้ไข'}
              </button>
            </div>
          </form>
        </>
      )}
    </dialog>
  );
}

/* ============================================================================
   3. Quick Note & Interaction History Modal (`📝 Note`)
   ============================================================================ */
export interface NoteVisitorModalProps {
  dialogRef: React.RefObject<HTMLDialogElement | null>;
  visitor: VisitorViewDto | null;
  interactions: VisitorInteractionDto[];
  isLoadingInteractions: boolean;
  references: Record<string, ReferenceOptionDto[]>;
  refLabel: (category: string, code: string) => string;
  onSaveSummaryNote: (vId: string, vNote: string) => Promise<string | null>;
  onAddInteraction: (vId: string, interactionType: string, noteContent: string) => Promise<string | null>;
}

export function NoteVisitorModal({
  dialogRef,
  visitor,
  interactions,
  isLoadingInteractions,
  references,
  refLabel,
  onSaveSummaryNote,
  onAddInteraction,
}: NoteVisitorModalProps) {
  const idPrefix = useId();
  const [summaryNote, setSummaryNote] = useState('');
  const [logType, setLogType] = useState('CALL');
  const [logContent, setLogContent] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!visitor) return;
    setErr(null);
    setSummaryNote(visitor.vNote);
    setLogType(references.Interaction_Type?.[0]?.code ?? 'CALL');
    setLogContent('');
  }, [references, visitor]);

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitor) return;
    setErr(null);
    setBusy(true);
    const errorMsg = await onSaveSummaryNote(visitor.vId, summaryNote);
    setBusy(false);
    if (errorMsg) setErr(errorMsg);
  };

  const handleAddLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitor || !logContent.trim()) return;
    setErr(null);
    setBusy(true);
    const errorMsg = await onAddInteraction(visitor.vId, logType, logContent.trim());
    setBusy(false);
    if (errorMsg) {
      setErr(errorMsg);
      return;
    }
    setSummaryNote(logContent.trim());
    setLogContent('');
  };

  return (
    <dialog
      ref={dialogRef}
      className="nxl-dialog"
      aria-labelledby={`${idPrefix}-title`}
    >
      {visitor && (
        <>
          <div className="nxl-dialog-header">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <span className="nxl-code-pill">{visitor.vId}</span>
                <span className={getVisitorStatusBadgeClass(visitor.visitorStatus)}>
                  {getVisitorStatusLabel(visitor.visitorStatus)}
                </span>
              </div>
              <h1
                id={`${idPrefix}-title`}
                style={{ margin: 0, fontSize: '1.16rem', display: 'flex', alignItems: 'center', gap: 8 }}
              >
                <NoteActionIcon size={18} />
                <span>บันทึก V_Note & ประวัติการติดต่อ · {visitor.vName}</span>
              </h1>
            </div>
            <button
              type="button"
              className="nxl-btn nxl-btn--sm"
              onClick={() => dialogRef.current?.close()}
              aria-label="ปิดหน้าต่างบันทึก"
            >
              ✕
            </button>
          </div>

          <div className="nxl-dialog-body">
            {err && (
              <div
                role="alert"
                style={{
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--status-error-bg)',
                  color: 'var(--status-error-fg)',
                  fontSize: '0.84rem',
                }}
              >
                {err}
              </div>
            )}

            <form onSubmit={(e) => void handleSaveNote(e)} style={{ display: 'grid', gap: 8 }}>
              <label className="nxl-label" htmlFor={`${idPrefix}-vnote`}>
                บันทึกสรุปล่าสุด (01_Visitors.V_Note)
              </label>
              <textarea
                id={`${idPrefix}-vnote`}
                className="nxl-textarea"
                value={summaryNote}
                onChange={(e) => setSummaryNote(e.target.value)}
                placeholder="บันทึกสรุปภาพรวมของผู้เยี่ยมชมรายนี้..."
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="nxl-btn nxl-btn--primary nxl-btn--sm" disabled={busy}>
                  บันทึก V_Note
                </button>
              </div>
            </form>

            <div style={{ borderTop: '1px solid var(--surface-border)', paddingTop: 14, display: 'grid', gap: 12 }}>
              <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                บันทึกการพูดคุยรายครั้ง (08_Member_Interactions)
              </div>

              <form
                onSubmit={(e) => void handleAddLog(e)}
                style={{
                  padding: '12px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--surface-recessed)',
                  display: 'grid',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <select
                    aria-label="ช่องทางการติดต่อ"
                    className="nxl-compact-select"
                    style={{ flex: '0 0 180px' }}
                    value={logType}
                    onChange={(e) => setLogType(e.target.value)}
                  >
                    {(references.Interaction_Type ?? []).map((o) => (
                      <option key={o.code} value={o.code}>
                        {o.nameTh}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    aria-label="รายละเอียดการพูดคุยครั้งนี้"
                    className="nxl-compact-input"
                    style={{ flex: '1 1 220px' }}
                    value={logContent}
                    onChange={(e) => setLogContent(e.target.value)}
                    placeholder="เพิ่มบันทึกการโทร / LINE / พูดคุยครั้งนี้..."
                  />
                  <button
                    type="submit"
                    className="nxl-btn nxl-btn--sm"
                    disabled={busy || !logContent.trim()}
                  >
                    + เพิ่มประวัติ
                  </button>
                </div>
              </form>

              {isLoadingInteractions ? (
                <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                  กำลังโหลดประวัติ...
                </div>
              ) : interactions.length === 0 ? (
                <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                  ยังไม่มีประวัติการติดต่อรายครั้ง
                </div>
              ) : (
                <div className="nxl-timeline">
                  {interactions.map((item) => (
                    <div key={item.trnId} className="nxl-timeline-item">
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '0.76rem',
                          color: 'var(--ink-secondary)',
                        }}
                      >
                        <strong>{refLabel('Interaction_Type', item.interactionType)}</strong>
                        <span>{(item.interactionDate || item.createdAt).slice(0, 10)}</span>
                      </div>
                      <div style={{ fontSize: '0.84rem' }}>{item.noteContent}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </dialog>
  );
}

/* ============================================================================
   4. Soft Delete Confirmation Modal (`🗑️ Del` — Admin Only, No ADMIN_PIN)
   ============================================================================ */
export interface DeleteVisitorModalProps {
  dialogRef: React.RefObject<HTMLDialogElement | null>;
  visitor: VisitorViewDto | null;
  onConfirmDelete: (vId: string) => Promise<string | null>;
}

export function DeleteVisitorModal({
  dialogRef,
  visitor,
  onConfirmDelete,
}: DeleteVisitorModalProps) {
  const idPrefix = useId();
  const [err, setErr] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setErr(null);
  }, [visitor]);

  const handleConfirm = async () => {
    if (!visitor) return;
    setErr(null);
    setDeleting(true);
    const errorMsg = await onConfirmDelete(visitor.vId);
    setDeleting(false);
    if (errorMsg) {
      setErr(errorMsg);
      return;
    }
    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      className="nxl-dialog"
      style={{ width: 'min(92dvw, 460px)' }}
      aria-labelledby={`${idPrefix}-title`}
    >
      {visitor && (
        <>
          <div className="nxl-dialog-header">
            <h1 id={`${idPrefix}-title`} style={{ margin: 0, fontSize: '1.12rem' }}>
              ยืนยันการลบข้อมูล (Soft Delete)
            </h1>
            <button
              type="button"
              className="nxl-btn nxl-btn--sm"
              onClick={() => dialogRef.current?.close()}
              aria-label="ยกเลิก"
            >
              ✕
            </button>
          </div>
          <div className="nxl-dialog-body">
            {err && (
              <div
                role="alert"
                style={{
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--status-error-bg)',
                  color: 'var(--status-error-fg)',
                  fontSize: '0.84rem',
                }}
              >
                {err}
              </div>
            )}
            <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.55 }}>
              ต้องการซ่อนรายการ <strong>{visitor.vName}</strong> (<code>{visitor.vId}</code>) ด้วยการบันทึก{' '}
              <code>Deleted_At</code> ใช่หรือไม่? (ข้อมูลจริงใน Google Sheets ไม่ถูกลบแถวทิ้งและตรวจสอบย้อนหลังได้)
            </p>
            <div className="nxl-dialog-footer">
              <button
                type="button"
                className="nxl-btn"
                onClick={() => dialogRef.current?.close()}
                disabled={deleting}
              >
                ยกเลิก
              </button>
              <button
                type="button"
                className="nxl-btn nxl-btn--danger"
                onClick={() => void handleConfirm()}
                disabled={deleting}
              >
                {deleting ? 'กำลังลบ...' : 'ยืนยัน Soft Delete'}
              </button>
            </div>
          </div>
        </>
      )}
    </dialog>
  );
}

/* ============================================================================
   5. Separate Modal: รายชื่อตาม Church_Status (Unique Tab/Chips + Note/Edit/Del)
   ============================================================================ */
export interface ChurchStatusDirectoryModalProps {
  dialogRef: React.RefObject<HTMLDialogElement | null>;
  visitors: VisitorViewDto[];
  viewerRole: 'ADMIN' | 'FOLLOWER';
  todayStr: string;
  references: Record<string, ReferenceOptionDto[]>;
  refLabel: (category: string, code: string) => string;
  onOpenNote: (visitor: VisitorViewDto) => void;
  onOpenEdit: (visitor: VisitorViewDto) => void;
  onOpenDelete: (visitor: VisitorViewDto) => void;
}

const UNSPECIFIED_CHURCH_KEY = '__UNSPECIFIED__';

export function ChurchStatusDirectoryModal({
  dialogRef,
  visitors,
  viewerRole,
  todayStr,
  references,
  refLabel,
  onOpenNote,
  onOpenEdit,
  onOpenDelete,
}: ChurchStatusDirectoryModalProps) {
  const idPrefix = useId();
  const [selectedKey, setSelectedKey] = useState<string>('');

  const churchTabs = useMemo(() => {
    const countsByCode = new Map<string, number>();
    for (const v of visitors) {
      const key = v.churchStatus || UNSPECIFIED_CHURCH_KEY;
      countsByCode.set(key, (countsByCode.get(key) ?? 0) + 1);
    }

    const refOrder = new Map<string, number>(
      (references.Church_Status ?? []).map((r, idx) => [r.code, idx]),
    );

    return Array.from(countsByCode.entries())
      .map(([code, count]) => ({
        code,
        label:
          code === UNSPECIFIED_CHURCH_KEY
            ? 'ไม่ระบุสถานะคริสตจักร'
            : refLabel('Church_Status', code),
        count,
        order: refOrder.get(code) ?? 999,
      }))
      .sort((a, b) => a.order - b.order);
  }, [refLabel, references.Church_Status, visitors]);

  useEffect(() => {
    if (churchTabs.length === 0) {
      setSelectedKey('');
      return;
    }
    if (!selectedKey || !churchTabs.some((t) => t.code === selectedKey)) {
      setSelectedKey(churchTabs[0].code);
    }
  }, [churchTabs, selectedKey]);

  const matchingVisitors = useMemo(() => {
    if (!selectedKey) return [];
    return visitors.filter((v) => (v.churchStatus || UNSPECIFIED_CHURCH_KEY) === selectedKey);
  }, [selectedKey, visitors]);

  return (
    <dialog
      ref={dialogRef}
      className="nxl-dialog nxl-dialog--wide"
      aria-labelledby={`${idPrefix}-title`}
    >
      <div className="nxl-dialog-header">
        <div>
          <h1
            id={`${idPrefix}-title`}
            style={{ margin: 0, fontSize: '1.18rem', display: 'flex', alignItems: 'center', gap: 8 }}
          >
            <ChurchStatusIcon size={19} />
            <span>รายชื่อผู้เยี่ยมชมแยกตาม Church_Status</span>
          </h1>
          <p style={{ margin: '3px 0 0', fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
            เลือกกลุ่มความสัมพันธ์กับคริสตจักรด้านบนเพื่อดูรายชื่อ พร้อมจัดการ Note / Edit / Del ได้ทันที
          </p>
        </div>
        <button
          type="button"
          className="nxl-btn nxl-btn--sm"
          onClick={() => dialogRef.current?.close()}
          aria-label="ปิดหน้าต่าง"
        >
          ✕
        </button>
      </div>

      <div className="nxl-dialog-body">
        {churchTabs.length === 0 ? (
          <EmptyState
            title="ยังไม่มีข้อมูลผู้เยี่ยมชม"
            description="เมื่อมีรายการผู้เยี่ยมชม ระบบจะแยกกลุ่มตาม Church_Status ให้อัตโนมัติ"
          />
        ) : (
          <>
            <div className="nxl-pill-bar" role="tablist" aria-label="กลุ่ม Church_Status">
              {churchTabs.map((t) => (
                <button
                  key={t.code}
                  type="button"
                  role="tab"
                  aria-selected={selectedKey === t.code}
                  className="nxl-filter-pill"
                  aria-pressed={selectedKey === t.code}
                  onClick={() => setSelectedKey(t.code)}
                >
                  <span>{t.label}</span>
                  <span className="nxl-mode-tab-count">{t.count}</span>
                </button>
              ))}
            </div>

            <div className="nxl-visitor-grid">
              {matchingVisitors.map((v) => (
                <VisitorCard
                  key={v.vId}
                  visitor={v}
                  viewerRole={viewerRole}
                  todayStr={todayStr}
                  refLabel={refLabel}
                  onOpenNote={onOpenNote}
                  onOpenEdit={onOpenEdit}
                  onOpenDelete={onOpenDelete}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
