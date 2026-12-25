import React from 'react';
import { AppPlaceholderPage } from '@nxlife/shared-ui';

export function DashboardApp({ onBack }: { onBack: () => void }) {
  return (
    <AppPlaceholderPage
      icon="📊"
      title="Dashboard"
      thaiTitle="ภาพรวมสำหรับการบริหาร"
      description="สรุปตัวชี้วัดระดับองค์กรจากทุกโมดูลแบบ Aggregate (Read-Only) เพื่อการตัดสินใจของผู้บริหาร โดยไม่เปิดเผยบันทึกส่วนตัวจากระบบ Care"
      phase="Phase 4"
      highlights={[
        'ภาพรวมจำนวนสมาชิก ผู้เยี่ยมชม และการเติบโตแยกตาม 3 Groups',
        'สถิติการเข้าร่วมกิจกรรม (Events) และความคืบหน้า Journey / Training',
        'เคารพความเป็นส่วนตัว: แสดงเฉพาะข้อมูลสรุปไม่ดึงเนื้อหาคำอธิษฐาน/บันทึกอภิบาล',
      ]}
      onBack={onBack}
    />
  );
}
