import React from 'react';
import { AppPlaceholderPage } from '@nxlife/shared-ui';

export function MembersApp({ onBack }: { onBack: () => void }) {
  return (
    <AppPlaceholderPage
      icon="🪪"
      title="Members"
      thaiTitle="ระบบทะเบียนสมาชิก ประวัติ ความเชื่อ และการมีส่วนร่วม"
      description="ศูนย์กลางทะเบียนสมาชิก ~450 คนของ Nexus Life Church ค้นหาและแสดงผลด้วยรหัสสมาชิกทางการ M_ID (MYYMM-0000 ปี ค.ศ., Reset รายปี) พร้อมเก็บแคร์ปัจจุบัน (Current_Care_ID), ที่อยู่แบบมีประวัติ (Is_Current) และข้อมูลความเชื่อแยกสิทธิ์"
      phase="Phase 1 (MVP)"
      highlights={[
        'นำเข้าข้อมูลสมาชิกเดิม ~450 คนจากสำเนา Google Sheets แบบ Non-Destructive',
        'ออกรหัส MYYMM-0000 อัตโนมัติด้วย 04_Sys_Sequences + LockService ป้องกันเลขซ้ำ',
        'รองรับ Church_Code, Current_Care_ID, ประวัติที่อยู่ และประวัติการส่งออก (Send/Return)',
      ]}
      onBack={onBack}
    />
  );
}
