import React from 'react';
import { AppPlaceholderPage } from '@nxlife/shared-ui';

export function JourneyApp({ onBack }: { onBack: () => void }) {
  return (
    <AppPlaceholderPage
      icon="📖"
      title="Journey"
      thaiTitle="ระบบความเติบโตด้านพระคัมภีร์"
      description="ติดตามเส้นทางการเรียนรู้และเติบโตฝ่ายวิญญาณด้านพระคัมภีร์ของสมาชิกแต่ละคน ค้นหาและเชื่อมโยงกับ Members และ Care ด้วยมาตรฐาน M_ID เดียวกัน"
      phase="Phase 3"
      highlights={[
        'จัดการ Track บทเรียนพระคัมภีร์และบันทึกความคืบหน้ารายบุคคล',
        'เชื่อมสรุปความเติบโตเข้ากับโปรไฟล์สมาชิกใน Members',
        'รายงานภาพรวมให้ผู้นำกลุ่มตามขอบเขตสิทธิ์',
      ]}
      onBack={onBack}
    />
  );
}
