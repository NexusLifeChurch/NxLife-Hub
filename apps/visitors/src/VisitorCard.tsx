import React, { useState } from 'react';
import type {
  VisitorFollowerOption,
  VisitorStatus,
  VisitorViewDto,
} from '@nxlife/shared-core';
import { EditActionIcon, NoteActionIcon, TrashActionIcon } from './VisitorsIcons';

export function getVisitorStatusBadgeClass(status: VisitorStatus): string {
  switch (status) {
    case 'New':
      return 'nxl-badge nxl-badge--info';
    case 'Assigned':
      return 'nxl-badge nxl-badge--warning';
    case 'In Progress':
      return 'nxl-badge nxl-badge--info';
    case 'Deciding':
      return 'nxl-badge nxl-badge--warning';
    case 'Converted':
      return 'nxl-badge nxl-badge--success';
    case 'Closed':
      return 'nxl-badge nxl-badge--error';
    default:
      return 'nxl-badge nxl-badge--info';
  }
}

export function getVisitorStatusLabel(status: VisitorStatus): string {
  switch (status) {
    case 'New':
      return 'New · รอมอบหมาย';
    case 'Assigned':
      return 'Assigned · รอทักครั้งแรก';
    case 'In Progress':
      return 'In Progress · กำลังติดตาม';
    case 'Deciding':
      return 'Deciding · กำลังตัดสินใจ';
    case 'Converted':
      return 'Converted · ไปต่อสมาชิก';
    case 'Closed':
      return 'Closed · พอแค่นี้';
    default:
      return status;
  }
}

export interface VisitorCardProps {
  visitor: VisitorViewDto;
  viewerRole: 'ADMIN' | 'FOLLOWER';
  todayStr: string;
  refLabel: (category: string, code: string) => string;
  onOpenNote: (visitor: VisitorViewDto) => void;
  onOpenEdit: (visitor: VisitorViewDto) => void;
  onOpenDelete: (visitor: VisitorViewDto) => void;
  /** Optional inline Assign control shown inside Mode 4 (Assign Kanban) */
  showInlineAssign?: boolean;
  followers?: VisitorFollowerOption[];
  onQuickAssign?: (visitor: VisitorViewDto, followerMId: string) => Promise<void> | void;
  /** Optional reminder color accent class */
  reminderTone?: 'overdue' | 'today' | 'upcoming' | null;
}

/**
 * Unified Visitor Card used across ALL 5 Modes & Church_Status Directory Modal.
 * Guarantees every card always has standardized `Note`, `Edit`, and `Del` actions,
 * never displays `Person_ID` (ADR-011), and strictly separates `V_Next_Date` from `V_End_Date`.
 */
export function VisitorCard({
  visitor: v,
  viewerRole,
  todayStr,
  refLabel,
  onOpenNote,
  onOpenEdit,
  onOpenDelete,
  showInlineAssign = false,
  followers = [],
  onQuickAssign,
  reminderTone = null,
}: VisitorCardProps) {
  const [selectedFollower, setSelectedFollower] = useState<string>(
    v.followerMId || (followers[0]?.followerMId ?? ''),
  );
  const [isAssigning, setIsAssigning] = useState<boolean>(false);

  const isActiveFollowUp =
    v.visitorStatus === 'Assigned' ||
    v.visitorStatus === 'In Progress' ||
    v.visitorStatus === 'Deciding';

  const dateUrgency =
    isActiveFollowUp && v.vNextDate
      ? v.vNextDate < todayStr
        ? 'overdue'
        : v.vNextDate === todayStr
          ? 'today'
          : 'upcoming'
      : null;

  const toneClass = reminderTone
    ? `nxl-reminder--${reminderTone}`
    : dateUrgency === 'overdue'
      ? 'nxl-reminder--overdue'
      : dateUrgency === 'today'
        ? 'nxl-reminder--today'
        : '';

  const handleQuickAssignClick = async () => {
    if (!onQuickAssign || !selectedFollower) return;
    setIsAssigning(true);
    try {
      await onQuickAssign(v, selectedFollower);
    } finally {
      setIsAssigning(false);
    }
  };

  return (
    <article className={`nxl-visitor-card ${toneClass}`.trim()}>
      {/* Header: V_ID + Converted M_ID + Status */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span className="nxl-code-pill">{v.vId}</span>
          {v.convertedMId ? (
            <span className="nxl-badge nxl-badge--success">สมาชิก: {v.convertedMId}</span>
          ) : (
            <span className="nxl-mini-chip">[Visitor]</span>
          )}
        </div>
        <span className={getVisitorStatusBadgeClass(v.visitorStatus)}>
          {getVisitorStatusLabel(v.visitorStatus)}
        </span>
      </div>

      {/* Name & Demographics */}
      <div>
        <h3 style={{ margin: 0, fontSize: '1.04rem', lineHeight: 1.3 }}>{v.vName}</h3>
        <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)', marginTop: 2 }}>
          {[
            v.vGender ? refLabel('Gender', v.vGender) : '',
            v.vAge ? refLabel('Age_Range', v.vAge) : '',
            v.vLocation ? refLabel('Location_Code', v.vLocation) : '',
          ]
            .filter(Boolean)
            .join(' · ') || 'ไม่ระบุข้อมูลเบื้องต้น'}
        </div>
      </div>

      {/* Interests */}
      {v.vInterest.length > 0 && (
        <div className="nxl-chip-row">
          {v.vInterest.slice(0, 3).map((code) => (
            <span key={code} className="nxl-mini-chip">
              {refLabel('Visitor_Interest', code)}
            </span>
          ))}
          {v.vInterest.length > 3 && (
            <span className="nxl-mini-chip">+{v.vInterest.length - 3}</span>
          )}
        </div>
      )}

      {/* Key Details (Strictly separating V_Next_Date vs V_End_Date) */}
      <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)', display: 'grid', gap: 4 }}>
        <div>
          <strong>ติดต่อ:</strong>{' '}
          {v.tel ? (
            <a
              href={`tel:${v.tel}`}
              style={{ textDecoration: 'underline', fontWeight: 600, color: 'var(--ink-primary)' }}
            >
              {v.tel}
            </a>
          ) : (
            'ไม่ระบุเบอร์'
          )}
          {v.visitorLineId ? ` · LINE: ${v.visitorLineId}` : ''}
        </div>

        <div>
          <strong>ที่มา:</strong> {v.vSource ? refLabel('Source_Code', v.vSource) : '—'}
          {v.vRef ? ` (${v.vRef})` : ''}
        </div>

        {v.churchStatus && (
          <div>
            <strong>คริสตจักร:</strong> {refLabel('Church_Status', v.churchStatus)}
          </div>
        )}

        <div>
          <strong>ผู้ติดตาม:</strong>{' '}
          {v.followerName ? (
            <span>
              {v.followerName} (<code>{v.followerMId}</code>)
            </span>
          ) : (
            <span style={{ color: 'var(--status-warning-fg)', fontWeight: 600 }}>
              ยังไม่มีผู้ติดตาม
            </span>
          )}
        </div>

        {v.vNextDate && isActiveFollowUp && (
          <div>
            <strong>วันนัด (V_Next_Date):</strong>{' '}
            <span
              className={
                dateUrgency === 'overdue'
                  ? 'nxl-badge nxl-badge--error'
                  : dateUrgency === 'today'
                    ? 'nxl-badge nxl-badge--warning'
                    : 'nxl-badge nxl-badge--info'
              }
            >
              {dateUrgency === 'overdue'
                ? `เลยกำหนด ${v.vNextDate}`
                : dateUrgency === 'today'
                  ? `วันนี้ ${v.vNextDate}`
                  : `นัดล่วงหน้า ${v.vNextDate}`}
            </span>
          </div>
        )}

        {(v.visitorStatus === 'Converted' || v.visitorStatus === 'Closed') && v.vEndDate && (
          <div>
            <strong>วันที่ปิดจบ (V_End_Date):</strong> {v.vEndDate}
          </div>
        )}

        {v.visitorStatus === 'Closed' && v.vEndNote && (
          <div>
            <strong>เหตุผลยุติ:</strong> {v.vEndNote}
          </div>
        )}
      </div>

      {/* Latest V_Note snippet (Soft Inset Well) */}
      {v.vNote && <p className="nxl-visitor-note-well">{v.vNote}</p>}

      {/* Optional Inline Quick Assign inside Mode 4 (Assign Kanban) */}
      {showInlineAssign && viewerRole === 'ADMIN' && onQuickAssign && (
        <div
          style={{
            display: 'flex',
            gap: 6,
            flexWrap: 'wrap',
            paddingTop: 6,
            borderTop: '1px dashed var(--surface-border)',
          }}
        >
          <select
            className="nxl-compact-select"
            style={{ flex: '1 1 150px' }}
            aria-label={`เลือกผู้ติดตามสำหรับ ${v.vName}`}
            value={selectedFollower}
            onChange={(e) => setSelectedFollower(e.target.value)}
          >
            <option value="">— เลือก Follower —</option>
            {followers.map((f) => (
              <option key={f.followerMId} value={f.followerMId}>
                {f.displayName} ({f.followerMId})
              </option>
            ))}
          </select>
          <button
            type="button"
            className="nxl-btn nxl-btn--primary nxl-btn--sm"
            disabled={!selectedFollower || isAssigning}
            onClick={() => void handleQuickAssignClick()}
          >
            {isAssigning ? '...' : v.visitorStatus === 'New' ? 'Assign' : 'เปลี่ยน'}
          </button>
        </div>
      )}

      {/* Standardized Footer: Note / Edit / Del on EVERY card in EVERY mode */}
      <div className="nxl-card-actions">
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="nxl-btn nxl-btn--sm"
            onClick={() => onOpenNote(v)}
            title="ดู/แก้ไขบันทึก V_Note และประวัติการพูดคุย"
          >
            <NoteActionIcon />
            <span>Note</span>
          </button>
          <button
            type="button"
            className="nxl-btn nxl-btn--sm"
            onClick={() => onOpenEdit(v)}
            title="แก้ไขข้อมูลและอัปเดตสถานะ"
          >
            <EditActionIcon />
            <span>Edit</span>
          </button>
        </div>

        <button
          type="button"
          className="nxl-btn nxl-btn--sm nxl-btn--danger"
          disabled={viewerRole !== 'ADMIN'}
          title={
            viewerRole === 'ADMIN'
              ? 'ลบรายการแบบ Soft Delete (Deleted_At)'
              : 'เฉพาะสิทธิ์ ADMIN เท่านั้นที่ลบรายการได้'
          }
          onClick={() => onOpenDelete(v)}
        >
          <TrashActionIcon />
          <span>Del</span>
        </button>
      </div>
    </article>
  );
}
