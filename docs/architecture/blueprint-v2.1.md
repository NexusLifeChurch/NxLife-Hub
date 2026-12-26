# NxLife Digital Platform — Architecture Blueprint (v2.1 — Aligned with BRD v1.0)

เอกสารฉบับนี้เป็นแหล่งอ้างอิงหลัก (Single Source of Truth) ใน Repository `NxLife-Hub` สำหรับ **Nexus Life Church**

## Core Principles
- **One Platform · One Identity · Shared Database · Multiple Applications**
- **Modular Monolith + API-First**
- **`Person_ID` สำหรับระบบ / `M_ID` สำหรับผู้ใช้งาน (`ADR-011`):**
  1. `Person_ID` เป็น Internal System Identifier (PK/FK) เชื่อมโยงข้อมูลระหว่าง Sheets และ Entities ภายในระบบเท่านั้น
  2. `M_ID` เป็น Official Member Identifier สำหรับผู้ใช้งาน (Frontend, หน้าค้นหา, รายละเอียด, Dropdown, Filter, Reports และ Export)
  3. ผู้ใช้ทั่วไปต้องค้นหาสมาชิกด้วย `M_ID` ได้จากทุก Module ที่เกี่ยวข้องกับสมาชิก
  4. Frontend ไม่แสดง `Person_ID` ในการใช้งานปกติ (ยกเว้นหน้า System Administrator / Developer เพื่อตรวจสอบข้อมูล)
  5. Backend ใช้ `Person_ID` เชื่อมโยงภายใน แต่ต้องรับ/ค้นหา `M_ID` จาก Frontend และ Resolve `M_ID ↔ Person_ID` ผ่าน `PersonResolver` ได้อย่างถูกต้อง
  6. ทุก Module ที่เกี่ยวข้อง (`Members`, `Care`, `Journey`, `Training`, `Events`, `Dashboard`) ใช้มาตรฐานเดียวกันทั้งหมด
- **Zero Secrets, Zero Sheet IDs & Zero Real PII in Repository** (Public GitHub Pages Repo)
- **Swappable Repository Layer** (`SheetsAdapter` ในระยะแรก -> พร้อมย้ายสู่ SQL/Cloud DB)

## Confirmed Baseline (Summary)
- **Frontend & Hosting:** Decoupled Static SPA (React + Vite + TypeScript) บน **GitHub Pages (ฟรี)** (`/NxLife-Hub/` + Hash Routing)
- **Backend/API:** **Google Apps Script Web App JSON API** (`POST text/plain` เพื่อเลี่ยง CORS preflight)
- **Database:** **Google Sheets 2 Core Workbooks** (`NxLife_Core_System` 8 Sheets + `NxLife_Core_Members` 9 Sheets รวม `03_Faith_Profile` แบบ API-restricted และ `09_Line_Profiles`) + **Plug-in App Workbooks** ที่จะออกแบบตอนพัฒนาแต่ละ App ภายใต้บัญชี **NxLife Gmail กลาง**
- **Monorepo:** ใช้ Repository `NxLife-Hub` ปัจจุบันเป็น Platform Monorepo ทั้ง 8 แอป
- **Access Policy:** ระยะแรกเปิดใช้งานเฉพาะ **Admin** จนผ่าน **Cross-Care Isolation Test** แล้วจึงทยอยเปิด `CL` / ทีมงานอื่น; สมาชิกทั่วไปเช็กอินกิจกรรมผ่าน LINE LIFF / QR เฉพาะ; **Finance = Out of Scope**
- **Identity:** `Person_ID` (UUID ถาวร) + `M_ID` รูปแบบ `MYYMM-0000` (ปี ค.ศ., Reset รายปี, ใช้กับ `Kids` ด้วย, `Bye` กลับมาใช้รหัสเดิม)
- **Care Hierarchy:** `NxLife` -> **3 Groups** -> **หลาย Care** (ไม่มี Co-Leader) -> **Members & Visitors** (รองรับ `IndyCare`, `ยังไม่กำหนดแคร์`, `ไม่มีแคร์`, `Kids Care`)
- **Design System:** **Nexus Soft 3D** (รองรับทั้ง **Light Mode** และ **Dark Mode**, สีสถานะ Soft Pastel/Muted และครบ 7 UI States)

ดูเอกสารสำคัญเพิ่มเติม:
- ความต้องการทางธุรกิจ (BRD v1.0): [`../requirements/brd-v1.0.md`](../requirements/brd-v1.0.md)
- พจนานุกรมข้อมูลกลาง (2 Core Workbooks): [`../schemas/workbooks.md`](../schemas/workbooks.md)
- บันทึกการตัดสินใจ (ADRs): [`../adr/README.md`](../adr/README.md)
