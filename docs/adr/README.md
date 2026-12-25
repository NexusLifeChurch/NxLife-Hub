# Architecture Decision Records (ADR Index)

บันทึกการตัดสินใจทางสถาปัตยกรรมที่ยืนยันแล้วหลังจบ Discovery รอบ 1–6 สำหรับ **NxLife Digital Platform**

| ADR | หัวข้อ | มติที่ยืนยัน |
| :--- | :--- | :--- |
| ADR-001 | Frontend & Hosting | Decoupled Static SPA บน **GitHub Pages (Public Repo ฟรี)** + GAS JSON API; Zero Secrets / Zero Sheet IDs / Zero Real PII ใน Repo |
| ADR-002 | Google Account & PDPA Owner | บัญชี Gmail กลางของ NxLife เป็นเจ้าของข้อมูลกลาง (เปิด 2FA, Zero Direct Sheet Access) |
| ADR-003 | Monorepo | ใช้ Repo `NxLife-Hub` เป็น Platform Monorepo ทั้ง 8 แอป |
| ADR-004 | Workbooks & Schema | **2 Core Workbooks** (`NxLife_Core_System` 8 Sheets + `NxLife_Core_Members` 9 Sheets รวม `03_Faith_Profile` แบบ API-restricted และ `09_Line_Profiles`) + Plug-in App Workbooks ภายหลัง |
| ADR-005 | Identity & `M_ID` | `Person_ID` (UUID สุ่มถาวร) ออกตั้งแต่เป็น `Visitor`; `M_ID` รูปแบบ `MYYMM-0000` (ปี ค.ศ., รันต่อเนื่องทั้งปี, Reset ปีใหม่, ห้ามซ้ำ, ใช้กับ `Kids` ด้วย, `Bye` กลับมาใช้ `M_ID` เดิม); ไม่มี `Family_ID` |
| ADR-006 | `NxLife_Status` & `Send` | `Friends` / `Family` / `Kids` / `Bye`; เฉพาะ `Family` ทำ `Send` ได้; `07_Send_History` เก็บทั้ง `SEND` และ `RETURN`; หลังส่งออกเป็น `Friends` หรือ `Bye` |
| ADR-007 | Care Governance | `NxLife -> 3 Groups -> หลาย Care -> Members & Visitors`; ไม่มี Co-Leader; รองรับ `IndyCare`, `ยังไม่กำหนดแคร์` (Default), `ไม่มีแคร์`, `Kids Care`; ย้ายแคร์เฉพาะ Admin; `Care Update` เลื่อนไประยะหน้า |
| ADR-008 | RBAC & Staged Rollout | แยก `02_Sys_Users` (Google Sign-In Allowlist) ออกจาก `05_Leadership_Roles`; Multi-Role (รวม `Team Training`); **เริ่มเปิดเฉพาะ Admin** จนผ่าน Cross-Care Isolation Test จึงเปิด `CL`; Export เฉพาะ Admin/Pastor; Soft Delete + `PDPA_Consent` |
| ADR-009 | Plug-in Boundaries & Finance | `Events` รองรับ Zoom ผ่าน LINE LIFF (`LINE_User_ID` สร้าง Visitor อัตโนมัติ) + Onsite QR + Admin; `Training`/`Journey` รองรับ Visitors ตามเกณฑ์ Qualify ด้วย `Person_ID`; **Finance = Out of Scope** |
| ADR-010 | Design System | Nexus Soft 3D + สีสถานะ Soft Pastel/Muted + Light & Dark Mode ตั้งแต่ระยะแรก |
