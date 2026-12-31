# NxLife-Hub — Project Handoff & Resume Guide

> ใช้ไฟล์นี้เพื่อรับช่วงงานต่อบนเครื่องใหม่ (เช่น Notebook) หรือเริ่ม Chat ใหม่โดยไม่เสียบริบททั้งหมด  
> **หมายเหตุความปลอดภัย:** ไฟล์นี้เก็บเฉพาะสถานะงานและกติกาของระบบ **ห้ามใส่ Secrets, OAuth Client IDs, Spreadsheet IDs หรือข้อมูลสมาชิกจริง (PII)** ในไฟล์นี้เด็ดขาด

---

## 1. สถานะปัจจุบัน (Current Milestone: Phase 1A Code Complete)

### สิ่งที่เสร็จสมบูรณ์และยืนยันแล้ว
1. **Discovery & Architecture Baseline v1.0 (100% Approved & Reconciled):**
   - [Blueprint v2.1](./architecture/blueprint-v2.1.md) — Modular Monolith + API-First (`GitHub Pages` + `GAS JSON API` + `Google Sheets`)
   - [ADRs (`ADR-001` – `ADR-013`)](./adr/README.md)
   - [BRD v1.0](./requirements/brd-v1.0.md)
   - [Core Data Dictionary v1.0](./schemas/core-data-dictionary-v1.0.md) — 2 Core Workbooks (`NxLife_Core_System` 6 Sheets + `NxLife_Core_Members` 9 Sheets)
   - [Visitors Data Dictionary v1.0](./schemas/visitors-data-dictionary-v1.0.md) — Plug-in Workbook #1 (`NxLife_App_Visitors` 1 Sheet: `01_Visitors`, 28 Columns)
   - [Workbooks & ER Summary](./schemas/workbooks.md)
   - [API Contract v1](./api-contracts/v1.md)
   - [Nexus Soft 3D Design System](./design-system/nexus-soft-3d.md)
2. **Prototype Google Workbooks (Dummy Data 100%, Zero Real PII):**
   - สร้างครบทั้ง 3 Prototype Workbooks แล้วในบัญชี Google ของคริสตจักร (`[PROTOTYPE] NxLife_Core_System`, `[PROTOTYPE] NxLife_Core_Members`, `[PROTOTYPE] NxLife_App_Visitors`) — **Spreadsheet IDs เก็บไว้ใน GAS Script Properties เท่านั้น ห้ามใส่ใน Repo**
3. **Frontend (`apps/hub`) — Hybrid Mobile-First Sheet-Over-Header App Center:**
   - แผ่นล่างสีฟ้าอ่อน (`--surface-canvas`) โค้งมนซ้อนทับขึ้นไปบน Header สี Deep Navy (รองรับ Light & Dark Mode + Mobile Bottom Dock)
   - โลโก้ก้อนเมฆและต้นอ่อนแก้วฝ้าไร้กรอบ (`apps/hub/public/icons/hub-mark.png`) + Favicon (`apps/hub/public/icons/hub.png`)
   - ชุดไอคอน Nexus Soft 3D ครบทั้ง 7 แอป (`visitors`, `members`, `care`, `journey`, `training`, `events`, `dashboard`) ใน `apps/hub/public/icons/`
   - Live URL (GitHub Pages): `https://nexuslifechurch.github.io/NxLife-Hub/`
4. **Phase 1A (`Google Sign-In + GAS Auth Guard + Practical Security + Header Contract Validator`) — Code Complete (Tested 11/11, Not Yet Deployed):**
   - GAS Backend: `backend/gas-api/src/repositories/sheetsAdapter.ts` (Header-mapped + `SCHEMA_MISMATCH` Validator), `backend/gas-api/src/auth/googleAuth.ts` (`iss` + `aud` + `sub`/`Auth_Subject` + Allowlist + Audit Log), `backend/gas-api/src/router/index.ts` (safe `system.health` status), `backend/gas-api/src/main.ts` (`100 KB` payload cap + error masking), `backend/gas-api/appsscript.json` (2 `oauthScopes` + `urlFetchWhitelist`), `backend/gas-api/build-gas.mjs`
   - Frontend Auth: `apps/hub/src/auth/googleSignIn.ts`, `apps/hub/src/auth/LoginScreen.tsx`, `apps/hub/src/App.tsx` (Dual Mode: Preview Mode จนกว่าจะตั้งค่า GitHub Variables, และสลับเป็น Live Google Sign-In อัตโนมัติเมื่อตั้งค่าครบ)
   - Automated Security & Schema Tests: `11/11 PASS` (`T1`–`T8` Practical Security + `T9` Reordered/Extra Columns + `T10` Missing Header `SCHEMA_MISMATCH` + `T11` Duplicate Header `SCHEMA_MISMATCH`)

---

## 2. กติกาสำคัญที่ห้ามละเมิด (Non-Negotiable Rules)

1. **Identifier Separation (`ADR-011`):**
   - `Person_ID` (UUID) = Internal PK/FK ภายในระบบ **ห้ามแสดงบนหน้าจอผู้ใช้ทั่วไป**
   - `M_ID` (`MYYMM-0000`) / `V_ID` (`VYYMM-0000`) = รหัสทางการที่แสดงบน Frontend, ค้นหา, Dropdown, รายงาน และ Export
2. **2-Tier Simplified Access Model (`ADR-008` + `ADR-009`):**
   - Sign in with Google เท่านั้น (ไม่มีรหัสผ่าน)
   - Tier 1 (App Center): `02_Sys_Users` Allowlist + `03_Sys_User_Apps` (ตรวจฝั่ง GAS Server ทุก Request)
   - Tier 2 (Per-App): แต่ละ App ดูแลสิทธิ์ย่อยภายในของตัวเอง
3. **Practical Security & Hybrid Schema Resilience (`ADR-013`):**
   - ล็อก `oauthScopes` เฉพาะ 2 ตัว (`spreadsheets`, `script.external_request`) และ `urlFetchWhitelist` (`https://oauth2.googleapis.com/`)
   - ตรวจ `iss`, `aud`, `sub` (`Auth_Subject`), `email_verified`, `exp` ฝั่ง Backend; จำกัด Payload ≤ `100 KB`; ซ่อนชื่อ Config/Sheet/Column ใน Error Response (`SYSTEM_UNAVAILABLE`, `SCHEMA_MISMATCH`)
   - จับคู่ข้อมูลด้วยชื่อ Header เท่านั้น + **Default-Deny Field Allowlist** ใน Phase 1B+ (ห้ามส่งคอลัมน์ใหม่ที่ไม่ได้ลงทะเบียนออกไปโดยอัตโนมัติ)
   - แนะนำใช้บัญชี Google เฉพาะสำหรับรัน GAS API แยกจากไฟล์ส่วนตัว (แชร์เฉพาะ 3 Workbooks ที่จำเป็น)
4. **Zero Real PII / Zero Secrets in Repo:**
   - ห้ามใส่ Spreadsheet IDs, OAuth Client IDs, Tokens, `.env`, `.clasp.json`, หรือไฟล์ข้อมูลสมาชิกจริง (`.csv`/`.xlsx`) ลงใน Public GitHub Repo
   - ห้ามเชื่อมต่อหรือแก้ไข Google Sheets ข้อมูลสมาชิกจริงจนกว่าจะผ่านการทดสอบกับ Prototype Workbooks และได้รับอนุมัติ
5. **Out of Scope:** ไม่ทำระบบการเงิน (Finance / Giving) ในเฟสนี้
6. **ภาษาสื่อสาร:** ตอบเป็นภาษาไทย กระชับ แยกข้อเท็จจริง ข้อเสนอ และประเด็นที่ต้องตัดสินใจให้ชัดเจน

---

## 3. ขั้นตอนถัดไปทันที (Next Steps)

1. **ตั้งค่า 3 จุดครั้งเดียวเพื่อเปิด Live Google Sign-In กับ Prototype Workbooks:**
   - สร้าง **Google OAuth 2.0 Client ID (Web)** ใน Google Cloud Console (`Authorized JavaScript origins`: `https://nexuslifechurch.github.io` และ `http://localhost:5173`)
   - รัน `npm run build:gas` เพื่อสร้าง `backend/gas-api/dist/Code.gs` → นำไปวางและ Deploy เป็น Web App บน Google Apps Script (`Execute as: Me`, `Who has access: Anyone`) + ใส่ Script Properties ทั้ง 4 ค่า (`GOOGLE_OAUTH_CLIENT_ID`, `SHEET_ID_CORE_SYSTEM`, `SHEET_ID_CORE_MEMBERS`, `SHEET_ID_APP_VISITORS`)
   - ตั้ง GitHub Repository Variables (`VITE_GAS_API_URL`, `VITE_GOOGLE_CLIENT_ID`, `VITE_USE_MOCK_DATA=false`) แล้วทดสอบ Login จริงที่ `https://nexuslifechurch.github.io/NxLife-Hub/`
2. **Phase 1B (หลังทดสอบ Login จริงผ่านแล้ว):**
   - พัฒนา **App แรก (`Members` หรือ `Visitors`)** เชื่อมต่อ Prototype Workbooks ผ่าน `PersonResolver` (`M_ID / V_ID ↔ Person_ID`)

---

## 4. คำสั่งใช้งานพื้นฐานบนเครื่องใหม่ (Notebook)

```powershell
git pull
npm install
npm run build:gas
```

> **ทิปสำหรับ Windows:** หาก `tsc` หรือ `vite build` เจอ V8 semi-space OOM ให้รันด้วย:
> `node --max-semi-space-size=4 ./node_modules/typescript/bin/tsc -p apps/hub/tsconfig.json --noEmit`
> `node --max-semi-space-size=4 ./node_modules/vite/bin/vite.js build apps/hub`

---

## 5. ข้อความสำหรับเริ่ม Chat ใหม่บน Notebook

> อ่าน `docs/HANDOFF.md` และเอกสารใน `docs/` เพื่อรับช่วงงาน NxLife-Hub ต่อจากเครื่องเดิม จากนั้นช่วยนำต่อในขั้นตอนถัดไปได้เลยครับ
