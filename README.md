# NxLife Digital Platform (`NxLife-Hub`)

ระบบนิเวศดิจิทัลกลางสำหรับ **Nexus Life Church** ภายใต้แนวคิด **One Platform · One Identity · Shared Database · Multiple Applications**

## โครงสร้าง Monorepo
- `docs/` — พิมพ์เขียวสถาปัตยกรรม, ADRs (`ADR-001`..`ADR-010`), Schema ทั้ง 5 Workbooks, API Contract และคู่มือ Nexus Soft 3D
- `packages/` — Shared Core (`design-system`, `shared-core`, `api-client`, `shared-ui`)
- `apps/` — 8 แอปพลิเคชัน (`hub`, `visitors`, `members`, `care`, `journey`, `training`, `events`, `dashboard`)
- `backend/gas-api/` — Google Apps Script Modular Monolith (`clasp` ready)
- `scripts/` — เครื่องมือช่วยตรวจสอบการนำเข้าข้อมูลสมาชิกเดิม (~450 คน) และ Schema Specifications

## เริ่มต้นใช้งาน (Phase 0)
```bash
npm install
npm run dev
```

## คำสั่งสำคัญ
- `npm run dev` — เปิดเซิร์ฟเวอร์พัฒนาสำหรับ `NxLife-Hub`
- `npm run build` — Build Frontend สำหรับขึ้น GitHub Pages (`/NxLife-Hub/`)
- `npm run typecheck` — ตรวจสอบ TypeScript ทั้ง Frontend และ GAS Backend
- `npm run validate:legacy -- <path-to-csv>` — ตรวจสอบไฟล์สำเนาข้อมูลสมาชิกเดิม (Dry-run)

> **Security Notice:** ห้ามนำ API Secrets, `.clasp.json`, หรือข้อมูลสมาชิกจริง (PII) ขึ้น GitHub Repository โดยเด็ดขาด
