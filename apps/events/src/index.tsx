import React from 'react';
import { AppPlaceholderPage } from '@nxlife/shared-ui';

export function EventsApp({ onBack }: { onBack: () => void }) {
  return (
    <AppPlaceholderPage
      icon="📅"
      title="Events"
      thaiTitle="ระบบการมีส่วนร่วมในกิจกรรมของสมาชิก"
      description="รองรับการเช็กอิน 2 ช่องทางหลัก ทั้งออนไลน์ (Zoom ผ่าน LINE LIFF) และออนไซต์ (Scan QR Check-in) โดยค้นหาและแสดงผลด้วย M_ID / ป้าย [Visitor] และเปิดให้ Admin เช็กอินเพิ่มเติมได้"
      phase="Plug-in App (ระยะถัดไป)"
      highlights={[
        'ออนไลน์: เข้า Zoom ผ่าน LINE LIFF จับคู่กับ 09_Line_Profiles อัตโนมัติ (ไม่มี M_ID สร้างเป็น Visitor)',
        'ออนไซต์: Scan QR Check-in และรองรับการลงชื่อเพิ่มเติมโดย Admin',
        'แยก Plug-in Workbook (NxLife_App_Events) ในอนาคตเพื่อรองรับจำนวนแถวที่เติบโตทุกสัปดาห์',
      ]}
      onBack={onBack}
    />
  );
}
