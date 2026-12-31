# NxLife-Hub — Project Handoff & Resume Guide

> ใช้ไฟล์นี้เพื่อรับช่วงงานต่อบนเครื่องใหม่ (เช่น Notebook) หรือเริ่ม Chat ใหม่ใน Antigravity โดยไม่เสียบริบททั้งหมด  
> **หมายเหตุความปลอดภัย:** ไฟล์นี้เก็บเฉพาะสถานะงานและกติกาของระบบ **ห้ามใส่ Secrets, OAuth Client IDs, Spreadsheet IDs หรือข้อมูลสมาชิกจริง (PII)** ในไฟล์นี้เด็ดขาด

---

## 1. สถานะปัจจุบัน (Current Milestone: Phase 1B `Visitors` 3-Part Workspace & Nexus Soft 3D UI Complete)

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
   - สร้างและเชื่อมต่อครบทั้ง 3 Prototype Workbooks แล้วในบัญชี Google ของคริสตจักร (`[PROTOTYPE] NxLife_Core_System`, `[PROTOTYPE] NxLife_Core_Members`, `[PROTOTYPE] NxLife_App_Visitors`)
   - **Spreadsheet IDs เก็บไว้ใน GAS Script Properties เท่านั้น ห้ามใส่ใน Repo**
3. **Phase 1A (`Google Sign-In + GAS Auth Guard + ADR-013 Practical Security + Live App Center`) — Deployed & Live!**
   - Live URL (GitHub Pages): `https://nexuslifechurch.github.io/NxLife-Hub/`
   - ตั้งค่า Google Cloud OAuth Client ID, GAS Web App Deployment, และ GitHub Repository Variables (`VITE_GAS_API_URL`, `VITE_GOOGLE_CLIENT_ID`, `VITE_USE_MOCK_DATA=false`) ครบแล้ว และทดสอบ Login จริงผ่านเรียบร้อย (รวมถึงทดสอบเพิ่มแอป Plug-and-Play ใน `01_Sys_Apps` ได้จริง)
   - ผู้ใช้ที่มี `Is_System_Admin = TRUE` ใน `02_Sys_Users` จะเข้าถึงได้ทุกแอปที่ Active/Beta โดยไม่ต้องพึ่ง `03_Sys_User_Apps` (ยืนยันตามความต้องการเจ้าของระบบ)
4. **Phase 1B (`Visitors` Plug-in App #1 · `#/visitors`) — 3-Part Workspace + 6-Stage State Machine + Nexus Soft 3D Unity Complete (21/21 Automated Tests PASS):**
   - **GAS Backend (`backend/gas-api/src/`):**
     - `services/sequenceService.ts` — ออกรหัส `VIS_YYYY` (`VYYMM-0000`) และ `MEM_YYYY` (`MYYMM-0000`) ภายใต้ `LockService.getScriptLock()` + เวลาไทย `UTC+7`
     - `services/personResolver.ts` — แปลง `M_ID ↔ Person_ID` แบบสองทาง และดึงรายชื่อ Active `FOLLOWER` จาก `05_Leadership_Roles` (`Role_Type = FOLLOWER`, `Is_Active = TRUE`)
     - `modules/visitorsService.ts` — ครบทุก Action (`visitors.bootstrap`, `visitors.list`, `visitors.getByVisitorId`, `visitors.create`, `visitors.assignFollower`, `visitors.update`, `visitors.updateStatus`, `visitors.updateNote`, `visitors.addInteraction`, `visitors.convert`, `visitors.close`, `visitors.delete`) พร้อมบังคับใช้ 6-Stage State Machine, แยก `V_Next_Date` กับ `V_End_Date` เด็ดขาด (ห้ามเขียนทับ `V_Next_Date` เมื่อปิดจบ), คงชื่อผู้ติดตามเดิมในเคสเก่าแม้ไม่ Active แล้ว, Soft Delete (`Deleted_At`) เฉพาะ `ADMIN` (ไม่ใช้ PIN), ฟอร์แมต Plain Text (`@`) รักษาเลข `0` นำหน้าเบอร์โทร, และ Default-Deny Field Allowlist
   - **Frontend (`apps/visitors/src/` + `apps/hub/src/App.tsx` + `packages/design-system/src/`):**
     - **ส่วนที่ 1 (Header & Control Bar):** ตัวกรอง `V_Timestamp` (`ALL`, `This Year`, `3M`, `1M`, `30D` Default, `15D`, `7D`, `Today`, `Custom`), ที่มา, สถานะ, ผู้ติดตาม, ช่องค้นหา Soft Inset, การเรียงลำดับ + สลับมาก/น้อย, ปุ่ม `Reset ตัวกรอง`, `+ เพิ่มผู้เยี่ยมชมใหม่`, และ Modal แยก `รายชื่อตาม Church_Status`
     - **ส่วนที่ 2 (Horizontal Scrollable Clay 3D Icon Tabs — 5 โหมด):** `จัดการแยกประเภท`, `แจ้งเตือน/นัดหมาย` (อิสระจากตัวกรอง 30 วัน แบ่ง 3 แถบสี แดง/เหลือง/ฟ้า), `ดูภาพรวม` (กราฟแท่งสเกล `5%–90%`), `Assign` (Kanban 2 ช่อง เฉพาะ `ADMIN`), และ `FollowUp` (Kanban 5 ช่อง) โดยใช้ชุดไอคอน **Clay 3D Squircle SVG** (`apps/visitors/src/VisitorsIcons.tsx`) ที่ดึงสีจาก `tokens.css` 100%
     - **ส่วนที่ 3 (Unified Card & 5 Native `<dialog>` Modals):** การ์ดทุกใบในทุกโหมดและใน Modal `Church_Status` มีปุ่ม `Note`, `Edit`, `Del` ครบและซ่อน `Person_ID` 100%
     - **Nexus Soft 3D & Theme Standard:** ตั้ง `Light Mode` (`Mist Blue Gray` Canvas + `Deep Navy` Sidebar บน Desktop / Sticky Header บนมือถือ) เป็นโหมดเริ่มต้น, เงา Soft 3D 2 ด้าน (Raised Cards & Soft Inset Inputs) สมดุลทั้ง Light/Dark Mode, ดึงสีจาก `packages/design-system/src/tokens.css` เท่านั้น (0 Hardcoded Hex), และจำกัด `backdrop-filter` เฉพาะ Header/Overlay/Modal

---

## 2. กติกาสำคัญที่ห้ามละเมิด (Non-Negotiable Rules)

1. **Identifier Separation (`ADR-011`):**
   - `Person_ID` (UUID) = Internal PK/FK ภายในระบบ **ห้ามแสดงบนหน้าจอผู้ใช้ทั่วไปและห้ามส่งออกใน Frontend DTO ปกติ**
   - `M_ID` (`MYYMM-0000`) / `V_ID` (`VYYMM-0000`) = รหัสทางการที่แสดงบน Frontend, ค้นหา, Dropdown, รายงาน และ Export
2. **2-Tier Simplified Access Model (`ADR-008` + `ADR-009`):**
   - Sign in with Google เท่านั้น
   - Tier 1 (App Center): `02_Sys_Users` Allowlist (`Is_Active = TRUE`) + `03_Sys_User_Apps` (ยกเว้น `Is_System_Admin = TRUE` เข้าได้ทุกแอปที่เปิดใช้งาน) ตรวจฝั่ง GAS Server ทุก Request
   - Tier 2 (Per-App): แต่ละ App ดูแลสิทธิ์ย่อยภายในของตัวเอง (เช่น `Visitors` แยก `ADMIN` กับ `FOLLOWER`)
3. **Practical Security & Hybrid Schema Resilience (`ADR-013`):**
   - ล็อก `oauthScopes` เฉพาะ 2 ตัว (`spreadsheets`, `script.external_request`) และ `urlFetchWhitelist` (`https://oauth2.googleapis.com/`)
   - ตรวจ `iss`, `aud`, `sub` (`Auth_Subject`), `email_verified`, `exp` ฝั่ง Backend; จำกัด Payload ≤ `100 KB`; ซ่อนชื่อ Config/Sheet/Column ใน Error Response (`SYSTEM_UNAVAILABLE`, `SCHEMA_MISMATCH`)
   - จับคู่ข้อมูลด้วยชื่อ Header เท่านั้น + **Default-Deny Field Allowlist**
4. **Nexus Soft 3D UI Discipline:**
   - ดึงค่าสีและเงาทั้งหมดจาก `packages/design-system/src/tokens.css` เท่านั้น (**ห้ามเขียนค่าสี Hex ตรงๆ** ในโค้ดหน้าแอปหรือ `components.css`)
   - จำกัด `backdrop-filter` เฉพาะ Header / Overlay / Modal เพื่อความลื่นไหลบนมือถือ
   - **ห้ามแก้ไขถ้อยคำ/ข้อความบน UI หรือ Commit/Push/Deploy โดยไม่ได้รับอนุมัติจากเจ้าของระบบก่อน**
5. **Zero Real PII / Zero Secrets in Repo:**
   - ห้ามใส่ Spreadsheet IDs, OAuth Client IDs, Tokens, `.env`, `.clasp.json`, หรือไฟล์ข้อมูลสมาชิกจริงลงใน Public GitHub Repo
   - ห้ามเชื่อมต่อหรือแก้ไข Google Sheets ข้อมูลสมาชิกจริงจนกว่าจะผ่านการทดสอบกับ Prototype Workbooks และได้รับอนุมัติ
6. **ภาษาสื่อสาร:** ตอบเป็นภาษาไทย กระชับ มีลิงก์ไฟล์แบบคลิกได้ แยกข้อเท็จจริง ข้อเสนอ และประเด็นที่ต้องตัดสินใจให้ชัดเจน

---

## 3. ขั้นตอนถัดไปทันที (Immediate Next Steps)

1. **อัปเดต `Code.gs` ขึ้น Google Apps Script เพื่อทดสอบ `Visitors` แบบเชื่อมข้อมูลจริง (Live Prototype Workbooks):**
   - รันคำสั่งสร้างไฟล์ `backend/gas-api/dist/Code.gs` (ไฟล์นี้ถูก gitignore ไว้ จึงต้องสั่ง Build บนเครื่องที่จะคัดลอกไปวาง):
     ```powershell
     node --max-semi-space-size=4 backend/gas-api/build-gas.mjs
     ```
   - คัดลอกเนื้อหาจาก `backend/gas-api/dist/Code.gs` ไปวางทับในโปรเจกต์บน `script.google.com` → กด **Deploy → Manage deployments → Edit (รูปดินสอ) → Version: New version → Deploy**
   - เปิดทดสอบ Live บน `https://nexuslifechurch.github.io/NxLife-Hub/#/visitors` ร่วมกับ `[PROTOTYPE] NxLife_App_Visitors`
2. **เก็บรายละเอียดปรับแต่ง UI / ข้อความของ `Visitors` (ถ้ามี) หลังทดสอบใช้งานจริง**
3. **เริ่มพัฒนา Phase 1C (`Members` App · `#/members`):**
   - ระบบทะเบียนสมาชิกหลัก (`01_Members`, `02_Addresses`, `03_Faith_Profile`, `09_Line_Profiles`) และการออกรหัสสมาชิก `MYYMM-0000` บน `Person_ID` เดิม เพื่อให้ขั้นตอน `Converted` จากแอป `Visitors` เชื่อมต่อครบวงจรตั้งแต่ต้นจนจบ

---

## 4. คำสั่งใช้งานบนเครื่องใหม่ (Notebook Setup & Commands)

### ครั้งแรกที่เปิดโปรเจกต์บน Notebook (หรือหลัง Pull โค้ดล่าสุด)
```powershell
git pull origin main
npm install
node --max-semi-space-size=4 backend/gas-api/build-gas.mjs
```

### รันเซิร์ฟเวอร์ทดสอบหน้าเว็บในเครื่อง (Local Dev Server)
```powershell
node --max-semi-space-size=4 ./node_modules/vite/bin/vite.js apps/hub --port 5173 --host
```
- เปิดเบราว์เซอร์ไปที่ **`http://localhost:5173/NxLife-Hub/`** หรือ **`http://localhost:5173/NxLife-Hub/#/visitors`** *(ใช้ `localhost` เสมอ ห้ามใช้ `127.0.0.1` เพื่อให้ตรงกับ Google OAuth Origin)*

### ตรวจสอบ TypeScript และ Production Build (ป้องกัน V8 Semi-Space OOM บน Windows Node v24)
```powershell
node --max-semi-space-size=4 ./node_modules/typescript/bin/tsc -p backend/gas-api/tsconfig.json --noEmit
node --max-semi-space-size=4 ./node_modules/typescript/bin/tsc -p apps/hub/tsconfig.json --noEmit
node --max-semi-space-size=4 ./node_modules/vite/bin/vite.js build apps/hub
```

---

## 5. ข้อความพร้อมคัดลอกสำหรับเริ่ม Chat ใหม่บน Notebook

> อ่านไฟล์ `docs/HANDOFF.md` และเอกสารที่เกี่ยวข้องใน `docs/` เพื่อรับช่วงงานโครงการ NxLife-Hub ต่อจากเครื่อง PC ล่าสุด (ขณะนี้ Phase 1B แอป Visitors โครงสร้าง 3 ส่วน + 6-Stage State Machine + Nexus Soft 3D UI Push ขึ้น GitHub แล้ว) จากนั้นสรุปความเข้าใจสั้นๆ และช่วยแนะนำขั้นตอนถัดไปได้เลยครับ
