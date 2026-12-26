import React from 'react';
import { AppPlaceholderPage } from '@nxlife/shared-ui';

export function CareApp({ onBack }: { onBack: () => void }) {
  return (
    <AppPlaceholderPage
      icon="🤍"
      title="Care"
      thaiTitle="ระบบการปกครองและดูแลอภิบาลสมาชิก"
      description="บริหารโครงสร้างการดูแล 3 Groups -> หลาย Care -> Members & Visitors (ไม่มีผู้ช่วยหัวหน้าแคร์ Co-Leader) โดยระยะแรกเปิดสิทธิ์เฉพาะ Admin จนผ่าน Cross-Care Isolation Test จึงทยอยเปิดให้หัวหน้าแคร์ (CL)"
      phase="Plug-in App (ระยะถัดไป)"
      highlights={[
        'รองรับ 3 Groups, หลาย Care, และกลุ่มพิเศษ (IndyCare, ยังไม่กำหนดแคร์, ไม่มีแคร์, Kids Care)',
        'แคร์ปัจจุบันเก็บที่ 01_Members.Current_Care_ID (1 คน 1 แคร์) และประวัติการย้ายพร้อมเหตุผล Reason เก็บใน 06_Care_History (ย้ายได้เฉพาะ Admin)',
        'Care Update / คำอธิษฐานยังไม่เก็บในระยะนี้ (อนาคตจำกัดสิทธิ์เฉพาะ CL แคร์นั้น + GL + Pastor)',
      ]}
      onBack={onBack}
    />
  );
}
