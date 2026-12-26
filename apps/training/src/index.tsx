import React from 'react';
import { AppPlaceholderPage } from '@nxlife/shared-ui';

export function TrainingApp({ onBack }: { onBack: () => void }) {
  return (
    <AppPlaceholderPage
      icon="🎓"
      title="Training"
      thaiTitle="ระบบการจัดอบรมวิชาการและหลักสูตรต่าง ๆ"
      description="บริหารหลักสูตรและการขึ้นทะเบียนผู้มีสิทธิ์เรียนโดย Admin / Team Training ตรวจสอบคุณสมบัติ (Qualify) จาก NxLife_Status และ 05_Leadership_Roles ค้นหาและแสดงผลด้วย M_ID หรือ [Visitor]"
      phase="Plug-in App (ระยะถัดไป)"
      highlights={[
        'รองรับเกณฑ์ Qualify ตามหลักสูตร: Visitors (เช่น ALPHA, BeyondSuccess), Friends, Family หรือ Leader',
        'ขึ้นทะเบียนผู้อบรมและเช็กอินเข้าเรียนด้วยมาตรฐานค้นหา M_ID / [Visitor] เดียวกันทั้งระบบ',
        'จัดเก็บเอกสาร/วุฒิบัตรบน Google Drive ของบัญชี NxLife Gmail กลาง',
      ]}
      onBack={onBack}
    />
  );
}
