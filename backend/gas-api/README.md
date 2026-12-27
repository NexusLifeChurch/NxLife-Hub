# NxLife GAS API (`backend/gas-api`)

Modular Monolith Backend ระยะแรกสำหรับ **NxLife Digital Platform** (Google Apps Script + **2 Core Google Sheets Workbooks**)

## Script Properties ที่ต้องตั้งค่าบนบัญชี NxLife Gmail กลาง
- `DB_CORE_SYSTEM_ID` — Spreadsheet ID ของ `NxLife_Core_System` (6 Sheets)
- `DB_CORE_MEMBERS_ID` — Spreadsheet ID ของ `NxLife_Core_Members` (9 Sheets รวม `03_Faith_Profile` และ `09_Line_Profiles`)
- `DB_APP_VISITORS_ID` — Spreadsheet ID ของ `NxLife_App_Visitors` (1 Sheet: `01_Visitors`)
- `GOOGLE_CLIENT_ID` — OAuth 2.0 Web Client ID ของโปรเจกต์

> **Security:** ห้ามบันทึก Sheet IDs หรือ Secrets ลงใน GitHub Repository (`NxLife-Hub` เป็น Public Repo สำหรับ GitHub Pages)

## Deployment (clasp)
1. คัดลอก `config/.clasp.json.example` ไปเป็น `.clasp.json` แล้วใส่ Script ID
2. Build/Bundle `src/` ลง `dist/`
3. Push ด้วย `npx clasp push` และ Deploy Web App (`Execute as: Me`, `Who has access: Anyone`)
