# Architecture Decision Records (ADR Index)

บันทึกการตัดสินใจทางสถาปัตยกรรมที่ยืนยันแล้วหลังจบ Discovery รอบ 1–6 สำหรับ **NxLife Digital Platform**

| ADR | หัวข้อ | มติที่ยืนยัน |
| :--- | :--- | :--- |
| ADR-001 | Frontend & Hosting | Decoupled Static SPA บน **GitHub Pages (Public Repo ฟรี)** + GAS JSON API; Zero Secrets / Zero Sheet IDs / Zero Real PII ใน Repo |
| ADR-002 | Google Account & PDPA Owner | บัญชี Gmail กลางของ NxLife เป็นเจ้าของข้อมูลกลาง (เปิด 2FA, Zero Direct Sheet Access) |
| ADR-003 | Monorepo | ใช้ Repo `NxLife-Hub` เป็น Platform Monorepo ทั้ง 8 แอป |
| ADR-004 | Workbooks & Schema | **2 Core Workbooks** (`NxLife_Core_System` 8 Sheets + `NxLife_Core_Members` 9 Sheets รวม `03_Faith_Profile` แบบ API-restricted, `09_Line_Profiles` PK=`Person_ID`, `Church_Code` คู่ `Church_Affiliation`, และมาตรฐาน PK `TRN_ID` ทุกตารางลูก) + Plug-in App Workbooks ภายหลัง |
| ADR-005 | Identity & `M_ID` | `Person_ID` (UUID สุ่มถาวร) ออกตั้งแต่เป็น `Visitor`; `M_ID` รูปแบบ `MYYMM-0000` (ปี ค.ศ., รันต่อเนื่องทั้งปี, Reset ปีใหม่, ห้ามซ้ำ, ใช้กับ `Kids` ด้วย, `Bye` กลับมาใช้ `M_ID` เดิม); ไม่มี `Family_ID` |
| ADR-006 | `NxLife_Status` & `Send` | `Friends` / `Family` / `Kids` / `Bye`; เฉพาะ `Family` ทำ `Send` ได้; `07_Send_History` เก็บทั้ง `SEND` และ `RETURN`; เมื่อ `Send → Bye` ต้องมี Confirmation Dialog และอัปเดต `Current_Care_ID = CARE_NONE` + บันทึก `REMOVE` ใน `06_Care_History` อัตโนมัติแบบ Atomic |
| ADR-007 | Care Governance | `NxLife -> 3 Groups -> หลาย Care -> Members & Visitors`; ไม่มี Co-Leader; รองรับ `IndyCare`, `ยังไม่กำหนดแคร์` (Default), `ไม่มีแคร์`, `Kids Care`; แคร์ปัจจุบันเก็บที่ `01_Members.Current_Care_ID` (1 คน 1 แคร์) + ประวัติพร้อม `Reason` ใน `06_Care_History`; ย้ายแคร์เฉพาะ Admin; เพิ่ม `Updated_By` ใน `02_Addresses`, `04_Care_Groups`, `05_Leadership_Roles`; `Care Update` เลื่อนไประยะหน้า |
| ADR-008 | RBAC & Staged Rollout | แยก `02_Sys_Users` (Google Sign-In Allowlist) ออกจาก `05_Leadership_Roles`; คงชื่อ PK ตารางระบบ Workbook 1 (`User_Role_ID`, `Perm_ID`, `Log_ID`, `Ref_ID`); `07_Sys_Audit_Logs.Target_ID` เก็บ Internal ID เสมอ (`M_ID` ใส่ใน `Detail_JSON`); Multi-Role (รวม `Team Training`); **เริ่มเปิดเฉพาะ Admin** จนผ่าน Cross-Care Isolation Test จึงเปิด `CL`; Export เฉพาะ Admin/Pastor; Soft Delete + `PDPA_Consent` |
| ADR-009 | Plug-in Boundaries & Finance | `Events` รองรับ Zoom ผ่าน LINE LIFF (`LINE_User_ID` สร้าง Visitor อัตโนมัติ) + Onsite QR + Admin; `Training`/`Journey` รองรับ Visitors ตามเกณฑ์ Qualify ด้วย `Person_ID`; **Finance = Out of Scope** |
| ADR-010 | Design System | Nexus Soft 3D + สีสถานะ Soft Pastel/Muted + Light & Dark Mode ตั้งแต่ระยะแรก |
| ADR-011 | Identifier Separation (`Person_ID` vs `M_ID`) | `Person_ID` เป็น Internal PK/FK เท่านั้น (ซ่อนใน UI ปกติ แสดงเฉพาะหน้า Admin/Dev); `M_ID` เป็น Official Business Identifier สำหรับแสดง/ค้นหา/Dropdown/Filter/Report/Export; Backend ใช้ `PersonResolver` Resolve **`M_ID ↔ Person_ID`** ครบทุก Module (`Members`, `Care`, `Journey`, `Training`, `Events`, `Dashboard`) |
