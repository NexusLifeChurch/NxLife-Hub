import React from 'react';
import { AppPlaceholderPage } from '@nxlife/shared-ui';

export function MembersApp({ onBack }: { onBack: () => void }) {
  return (
    <AppPlaceholderPage
      icon="🪪"
      title="Members"
      thaiTitle="ระบบทะเบียนสมาชิก ประวัติ ความเชื่อ และการมีส่วนร่วม"
      description="ศูนย์กลางทะเบียนสมาชิก ~450 คนของ Nexus Life Church ใช้รหัสสมาชิก MYYMM-0000 (ค.ศ., Reset รายปี) คู่กับ person_uid ถาวร พร้อมรองรับ Search/Auto-fill ข้ามทุกแอป"
      phase="Phase 1 (MVP)"
      highlights={[
        'นำเข้าข้อมูลสมาชิกเดิม ~450 คนจากสำเนา Google Sheets แบบ Non-Destructive',
        'ออกรหัส MYYMM-0000 อัตโนมัติด้วย sys_sequences + LockService ป้องกันเลขซ้ำ',
        'เชื่อมข้อมูลครอบครัว ประวัติความเชื่อ การรับบัพติศมา และกลุ่ม Care',
      ]}
      onBack={onBack}
    />
  );
}
