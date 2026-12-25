import React from 'react';
import { AppPlaceholderPage } from '@nxlife/shared-ui';

export function VisitorsApp({ onBack }: { onBack: () => void }) {
  return (
    <AppPlaceholderPage
      icon="🌱"
      title="Visitors"
      thaiTitle="ระบบคัดกรองและติดตามผู้เยี่ยมชม"
      description="บันทึกผู้เยี่ยมชมที่เข้ามาผ่าน Project ต่าง ๆ (เช่น Alpha Course, ConnectGroup) โดยออก Person_ID (UUID) ตั้งแต่เริ่มต้น และสังกัดกลุ่ม Care ได้แม้ยังไม่เป็นสมาชิก เมื่อผ่านการคัดกรองจึงสมัครเข้า Members พร้อมออก M_ID (MYYMM-0000) บน Person_ID เดิม"
      phase="Plug-in App (ออกแบบรายละเอียดถัดไป)"
      highlights={[
        'ใช้ Person_ID (UUID สุ่มถาวร) เป็น Key กลางตั้งแต่วันแรกที่ลงทะเบียน Visitor',
        'สังกัดกลุ่ม Care และเข้าร่วมหลักสูตรที่เปิดให้ Visitor ได้ (เช่น ALPHA, BeyondSuccess)',
        'เมื่อไปต่อ -> สมัครเป็น Members และรับ M_ID (MYYMM-0000) บน Person_ID เดิมโดยประวัติไม่ขาด',
      ]}
      onBack={onBack}
    />
  );
}
