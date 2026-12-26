import React from 'react';
import { AppPlaceholderPage } from '@nxlife/shared-ui';

export function VisitorsApp({ onBack }: { onBack: () => void }) {
  return (
    <AppPlaceholderPage
      icon="🌱"
      title="Visitors"
      thaiTitle="ระบบคัดกรองและติดตามผู้เยี่ยมชม"
      description="บันทึกผู้เยี่ยมชมที่เข้ามาผ่าน Project ต่าง ๆ (เช่น Alpha Course, ConnectGroup) และสังกัดกลุ่ม Care ได้แม้ยังไม่เป็นสมาชิก (แสดงป้าย [Visitor] จนกว่าจะสมัคร) เมื่อผ่านการคัดกรองจึงสมัครเข้า Members พร้อมออกรหัส M_ID (MYYMM-0000) โดยประวัติไม่ขาด"
      phase="Plug-in App (ออกแบบรายละเอียดถัดไป)"
      highlights={[
        'แยกจัดเก็บผู้เยี่ยมชมออกจากทะเบียนสมาชิกจริงเพื่อความสะอาดของฐานข้อมูล',
        'สังกัดกลุ่ม Care และเข้าร่วมหลักสูตรที่เปิดให้ Visitor ได้ (เช่น ALPHA, BeyondSuccess)',
        'เมื่อไปต่อ -> สมัครเป็น Members และรับรหัส M_ID (MYYMM-0000) ต่อเนื่องอัตโนมัติ',
      ]}
      onBack={onBack}
    />
  );
}
