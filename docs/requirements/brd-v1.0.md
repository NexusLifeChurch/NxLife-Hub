# เอกสารความต้องการทางธุรกิจและพจนานุกรมข้อมูลกลาง (BRD & Core Data Dictionary — v1.0)
## NxLife Digital Platform — Nexus Life Church

> [!IMPORTANT]
> **สถานะเอกสาร:** อนุมัติแล้วจากการสัมภาษณ์ Discovery ครบทั้ง 6 รอบ (รวมมติแยก Sheet `09_Line_Profiles` ใน `NxLife_Core_Members`)
> เอกสารฉบับนี้เป็น Single Source of Truth สำหรับการปรับโครงสร้าง Scaffold และการสร้างฐานข้อมูลจริงในขั้นถัดไป

---

## 1. ขอบเขตโครงการ (Confirmed Scope & Boundaries)

| หมวดหมู่ | ขอบเขตที่ยืนยันแล้ว |
| :--- | :--- |
| **In Scope — Core Platform** | ฐานข้อมูลกลาง 2 ไฟล์ (`NxLife_Core_System` และ `NxLife_Core_Members`), ระบบ Login ด้วย Google (Allowlist), App Launcher แบบ Plug & Play (`NxLife-Hub`), ระบบจัดการสมาชิก (`Members`), และเครื่องมือเตรียมย้ายข้อมูลเดิม ~450 คน |
| **In Scope — Plug-in Apps** | `Visitors`, `Care` *(รวม Care Update ในอนาคต)*, `Events` *(Zoom via LINE LIFF + Onsite QR)*, `Training`, `Journey`, `Dashboard` — ออกแบบรายละเอียดตารางย่อยตอนพัฒนาแต่ละ App โดยทุกแอปเชื่อมผ่าน **`Person_ID`** เดียวกัน |
| **Out of Scope** | **ระบบการเงิน / เงินถวาย (Finance)** — ยังไม่รวมในแพลตฟอร์มนี้ |
| **Hosting & Visibility** | GitHub Repository `NxLife-Hub` เป็น **Public (GitHub Pages ฟรี)** + Backend บน **Google Apps Script** ภายใต้ **บัญชี NxLife Gmail กลาง** *(Zero Secrets / Zero Sheet IDs / Zero Real PII ใน Repo 100%)* |

---

## 2. กฎทางธุรกิจที่ยืนยันแล้ว (Confirmed Business Rules)

### 2.1 ตัวตนและรหัสสมาชิก (Identity & `M_ID` Rules)
1. **`Person_ID` (รหัสสุ่มมาตรฐานสากล UUID / ULID):** เป็น **Primary/Foreign Key ถาวร** เชื่อมโยงบุคคล 1 คนข้ามทุกตารางและทุกแอป ออกให้ตั้งแต่วันที่เป็น `Visitor`
2. **`Visitors` -> `Members` Lifecycle:**
   - ผู้ที่เข้ามาใหม่ในโครงการต่าง ๆ (เช่น `Alpha Course`, `ConnectGroup`) ลงทะเบียนเป็น **Visitor** ได้รับ `Person_ID` และสามารถสังกัดกลุ่ม `Care` ได้เลยแม้ยังไม่เป็นสมาชิก
   - **Workflow `Visitors` (`NxLife_App_Visitors` — `ADR-012`):** ออกรหัส **`V_ID` (`VYYMM-0000`)** คู่ขนานกับ `M_ID` (คุมด้วย `VIS_YYYY` + `LockService`) ตามขั้นตอน `New → Assigned → In Progress [บังคับ V_Next_Date] → Deciding [ไม่ต้องมี V_Next_Date] → Converted / Closed` (หรือข้ามจาก `New` ไป `Converted`/`Closed` ได้ทันที) โดย `Converted` ต้อง **Confirm ด้วย `M_ID` ใน `01_Members`** บน `Person_ID` เดิม, `Closed` บังคับกรอก `V_End_Note` + `V_End_Date`, และ `Follower` บันทึกการคุยรายครั้งใน `08_Member_Interactions`
   - ดูรายละเอียดที่ [`../schemas/visitors-data-dictionary-v1.0.md`](../schemas/visitors-data-dictionary-v1.0.md)
3. **รูปแบบและกติการหัสสมาชิก `M_ID` (`MYYMM-0000`):**
   - ตัวอย่าง `M2204-0014`: `M` = Member, `22` = ปี ค.ศ. 2022, `04` = เดือนเมษายน, `0014` = ลำดับสมาชิกคนที่ 14 ของปี 2022
   - ลำดับรันต่อเนื่องตลอดปี ค.ศ. (ไม่ Reset รายเดือน) และเริ่มนับใหม่เมื่อขึ้นปี ค.ศ. ใหม่ (1 ม.ค.)
   - **ห้ามใช้รหัสซ้ำ** แม้สมาชิกออกจากระบบไปแล้ว และต้องป้องกันเลขซ้ำด้วย `LockService` + `04_Sys_Sequences`
   - **สมาชิกเก่าที่เคย `Bye` แล้วกลับมาใหม่:** ใช้ **`M_ID` เดิม** บน `Person_ID` เดิม (ปรับสถานะกลับ)
   - **กลุ่มเด็ก (`Kids`):** ใช้รหัส **`MYYMM-0000`** ระบบเดียวกับผู้ใหญ่
   - **ครอบครัว / ข้อมูลเสริมอื่น ๆ:** ยังไม่สร้าง `Family_ID` หรือคอลัมน์เฉพาะเพิ่มเติม — บันทึกใน `Member_Note`

#### 2.1.1 หลักการระดับระบบ: `Person_ID` สำหรับระบบ / `M_ID` สำหรับผู้ใช้งาน (`ADR-011`)
1. `Person_ID` เป็น Internal System Identifier ใช้เป็น PK/FK สำหรับเชื่อมโยงข้อมูลระหว่าง Sheets และ Entities ภายในระบบเท่านั้น
2. `M_ID` เป็น Official Member Identifier สำหรับผู้ใช้งาน (Business Identifier) ต้องใช้เป็นรหัสหลักที่แสดงบน Frontend, หน้าค้นหาสมาชิก, รายละเอียดสมาชิก, Dropdown, Filter, Reports และ Export
3. ผู้ใช้งานทั่วไปต้องสามารถค้นหาสมาชิกด้วย `M_ID` ได้จากทุก Module ที่เกี่ยวข้องกับสมาชิก
4. Frontend ไม่ควรแสดง `Person_ID` ในการใช้งานปกติ เว้นแต่เป็นหน้าสำหรับ System Administrator หรือ Developer ที่จำเป็นต้องตรวจสอบข้อมูล
5. Backend ใช้ `Person_ID` เป็นหลักในการเชื่อมโยงภายใน แต่ต้องรองรับการค้นหาและรับ `M_ID` จาก Frontend โดย Resolve **`M_ID ↔ Person_ID`** ผ่าน `PersonResolver` ได้อย่างถูกต้อง
6. ทุก Module ที่เกี่ยวข้องกับสมาชิก (`Members`, `Care`, `Journey`, `Training`, `Events` และ `Dashboard`) ต้องปฏิบัติตามมาตรฐานเดียวกัน

### 2.2 สถานภาพ `NxLife_Status` และกติกาการส่งออก (`Send` / `Return`)
- `NxLife_Status` มี 4 สถานะหลัก:
  - `Friends`: มีโบสถ์อื่นอยู่แล้ว มาร่วมเฉพาะ NxLife Community *(ไม่ต้องอภิบาล)*
  - `Family`: สมาชิกของ NxLife Church *(ต้องอภิบาล และ **เฉพาะ `Family` เท่านั้นที่ทำ Send ได้**)*
  - `Kids`: สมาชิกกลุ่มเด็ก
  - `Bye`: ออกจาก Community แล้ว (ติดต่อไม่ได้/ย้ายออกเอง หรือถูก Send ไปแล้วไม่กลับมา)
- **กติกาเมื่อ `Family` ถูกส่งออก (`Send`):**
  - บันทึกค่าใน `Send_Status` (`NCF` / `NCF-RTN` / `OTH` / `OTH-RTN`) และบันทึกประวัติทุกเหตุการณ์ทั้ง **`SEND`** และ **`RETURN`** ใน `07_Send_History`
  - หลังถูกส่งออก ปรับ `NxLife_Status` เป็น **`Friends`** *(ยังกลับมาร่วม Community ในฐานะคนโบสถ์อื่น)* หรือ **`Bye`** *(ไปแล้วไปเลย)*
  - **เมื่อ `Send` แล้วเปลี่ยนสถานะเป็น `Bye`:** หน้าจอ UI ต้องแสดง **Confirmation Dialog ยืนยันชัดเจนก่อนบันทึก** เมื่อยืนยันแล้ว Backend ทำงานแบบ Atomic ภายใต้ `LockService`: (1) อัปเดต `01_Members` (`NxLife_Status = Bye`, `Send_Status`, `Current_Care_ID = CARE_NONE`), (2) เพิ่มแถว `SEND` ลง `07_Send_History`, และ (3) เพิ่มแถว `REMOVE` (`From_Care_ID` → `CARE_NONE`) ลง `06_Care_History` อัตโนมัติ

### 2.3 โครงสร้างการดูแล (`3 Groups -> หลาย Care`)
- **NxLife Church** มี **3 Groups** -> แต่ละ Group มีหลาย **Care** -> แต่ละ Care มีได้ทั้ง **Members** และ **Visitors**
- **ไม่มีผู้ช่วยหัวหน้าแคร์ (Co-Leader):** 1 Care มีหัวหน้าหลัก 1 คน (`Leader_Person_ID` — ดึง `M_ID`/ชื่อผ่าน `PersonResolver`)
- **Special Care Units:** รองรับ **`IndyCare`** (ไม่อยากเข้าแคร์), **`ยังไม่กำหนดแคร์`** *(Default หากปล่อยว่าง)*, **`ไม่มีแคร์`**, และ **`Kids Care`** (แคร์เด็กแยกต่างหาก) — แยกประเภทด้วย `Care_Type` เพื่อไม่ให้นับปนกับแคร์อภิบาลปกติในรายงาน
- **กติกาการย้ายแคร์:** 1 คนมีแคร์ปัจจุบันได้เพียง 1 กลุ่ม โดยเก็บ **`Current_Care_ID`** ไว้ใน **`01_Members`** (และใน `Visitors` ในอนาคต) เพื่อให้การันตี "1 คน 1 แคร์" และนับจำนวนสมาชิกแคร์ได้ทันที เมื่อ Admin ทำรายการเข้า/ย้าย/ออกจากแคร์ ระบบบันทึกประวัติพร้อมเหตุผล (`Reason`) ลง **`06_Care_History`** แบบ Atomic ภายใต้ `LockService` — **ดำเนินการได้เฉพาะ Admin เท่านั้น**
- **บันทึกอภิบาล (`Care Update` / คำอธิษฐาน):** ขั้นนี้ยังไม่เก็บ (อนาคตเมื่อพัฒนาจะจำกัดสิทธิ์อ่านเฉพาะ `CL` ของแคร์นั้น + `GL` ของ Group นั้น + `Pastor`)

### 2.4 บทบาท สิทธิ์การใช้งานแบบ 2 ชั้น (`NxLife-Hub App Center`) และความเป็นส่วนตัว
- **Tier 1 — App Center Gatekeeper:** ผู้ใช้ Login ด้วย **Sign in with Google (`ADR-009`)** เข้าประตูหลัก **`NxLife-Hub App Center`** → ระบบตรวจ Allowlist (`02_Sys_Users`) และตารางสิทธิ์เปิดแอปเดียว **`03_Sys_User_Apps`** (แทน 3 ตาราง RBAC เดิม) แสดงเฉพาะ App ที่อนุญาต
- **Tier 2 — Per-App Permission Ownership:** แต่ละ App รับผิดชอบสิทธิ์ย่อยภายในตัวเองตามความจำเป็น (ไม่บังคับสร้าง Permission กลางทุกปุ่ม) เช่น:
  - `Members`: ระยะแรก Admin ใช้ได้ทุกฟังก์ชัน (หากอนาคตต้องการให้หัวหน้าแคร์ใช้ สามารถพัฒนา **`Members สำหรับหัวหน้าแคร์`** เป็นอีก App หนึ่งได้โดยไม่ต้องรื้อ `Members` เดิม)
  - `Visitors`: แบ่ง `ADMIN` และ `FOLLOWER`
  - `Care`: แบ่ง `ADMIN` และ `CL` (พร้อม `Scope_Care_IDs`)
- **Server-Side Verification ทุก Request:** GAS Backend ตรวจ Google ID Token + `02_Sys_Users.Is_Active` + **`03_Sys_User_Apps`** (`User_ID` + `App_ID`) **ทุกครั้ง** ก่อนส่งให้ App Logic ป้องกันการเข้าผ่าน URL ตรงหรือเรียก API ข้ามทาง
- **แยกสิทธิ์ Login ออกจาก `05_Leadership_Roles`:** `Leadership_Roles` เก็บประวัติการแต่งตั้ง (`Mentor` / `CL` / `GL` / `Pastor` / `FOLLOWER`)
- **Staged Access Rollout:** ระยะแรกเปิดใช้งานเฉพาะ **Admin** ก่อน จนผ่านการทดสอบแยกขอบเขตแคร์ (**Cross-Care Isolation Test**) แล้วจึงทยอยเปิดให้ `CL` / `FOLLOWER` / ทีมงานอื่น
- **Export & Soft Delete:**
  - การ Export รายชื่อ (CSV/Excel): เฉพาะบัญชีที่ `02_Sys_Users.Can_Export = TRUE` (`Admin` / `Pastor`)
  - การลบข้อมูล: ใช้ **Soft Delete (`Deleted_At`)** เสมอ (หากมีคำขอลบตาม PDPA ให้ Admin ทำ Anonymize เฉพาะราย)
  - บันทึก **`PDPA_Consent_At`** และ **`PDPA_Consent_Version`**
  - **`05_Sys_Audit_Logs.Target_ID`** เก็บ Internal ID (`Person_ID` / `User_ID` / `TRN_ID`) เสมอ ส่วน `M_ID` เก็บใน `Detail_JSON`; และเพิ่ม **`Updated_By` (`UUID`)** ใน `02_Addresses`, `04_Care_Groups`, `05_Leadership_Roles`

### 2.5 รอยต่อกับแอปในอนาคต (`Events`, `Training`, `Journey`)
- **`Events` (Check-in 2 ช่องทาง):**
  - ออนไลน์: เข้า Zoom ผ่าน **LINE LIFF** (จับคู่ด้วย **`LINE_User_ID`** อัตโนมัติ หากยังไม่มี `M_ID` ให้สร้างเป็น `Visitors` อัตโนมัติ) + Admin เช็กอินเพิ่มได้
  - ออนไซต์: Scan QR Check-in (รองรับ LINE LIFF / Self-Check-in / Staff Check-in) + Admin ลงชื่อเพิ่มได้
- **`Training` & `Journey`:** รองรับทั้ง `Visitors` (เช่น `ALPHA`, `BeyondSuccess`) และ `Members` (`Friends` / `Family` / `Leader`) ผ่าน `Person_ID` โดย Admin / `Team Training` ตรวจคุณสมบัติ (**Qualify** จาก `NxLife_Status` + `05_Leadership_Roles`) และขึ้นทะเบียนผู้มีสิทธิ์เรียนก่อนเช็กอินเข้าเรียน

### 2.6 ข้อมูลโปรไฟล์และสื่อ
- **`Profile_Image`:** เก็บมาตรฐานเดียวเป็น **`Profile_Image_File_ID`** (Google Drive File ID) แล้วให้ระบบสร้างลิงก์ `lh3` ตอนแสดงผล
- **`Source` & `Church`:** ยุบ `Source` เป็น `Source_Code` + `Source_Detail` และเพิ่ม **`Church_Code`** คู่กับ `Church_Affiliation` (ข้อมูลใหม่จากฟอร์มที่ยังไม่จัดกลุ่มให้ใส่ `(` + `Church_Affiliation` + `)` และโค้ดมาตรฐานห้ามขึ้นต้นด้วย `(`)
- **มาตรฐาน PK ตารางลูก (`TRN_ID`):** ใช้ **`TRN_ID`** เป็น PK มาตรฐานเดียวกันทุกตารางลูก (`02_Addresses`, `03_Faith_Profile`, `05_Leadership_Roles`, `06_Care_History`, `07_Send_History`, `08_Member_Interactions`)
- **Single Source of Truth สำหรับ `M_ID`:** เก็บ **`M_ID`** เฉพาะใน **`01_Members`** ที่เดียวเท่านั้น ตารางลูกทั้ง 7 Sheets เชื่อมโยงด้วย **`Person_ID`** (และ `Leader_Person_ID`) ตัวเดียว เพื่อไม่ให้เกิดข้อมูลไม่ตรงกันเมื่อ Visitor เปลี่ยนเป็น Member
- **Option A1 (`Visitors` Separation + `PersonResolver`):** แยก `Visitors` ไว้ใน `NxLife_App_Visitors` (PK = `Person_ID`) ส่วน `01_Members` เก็บเฉพาะสมาชิกจริงที่มี `M_ID`; ฝั่ง Backend มี **`PersonResolver`** กลางคอยดึงชื่อ/`M_ID` จาก `01_Members` ก่อน หากไม่พบจึงค้นใน `Visitors` พร้อมติดป้าย `[Visitor]`
- **LINE Profiles & ตัดฟิลด์ซ้ำซ้อน:** แยก **`09_Line_Profiles`** ภายใน `NxLife_Core_Members` โดยใช้ **`Person_ID` เป็น PK (1 คน 1 แถว)** และ `LINE_User_ID` เป็น Unique Key เก็บข้อมูลจริง 5 ฟิลด์ (`LINE_User_ID`, `Display_Name`, `Profile_Picture`, `Status_Message`, `Line_Register_Name` — ตัดสูตรพรีวิว `Image` ออก) และตัด `LINE_Display_Name`, `LINE_ID`, `LINE_User_ID`, `Contact_Channel` ออกจาก `01_Members`
- **Addresses (`02_Addresses`):** เก็บประวัติที่อยู่เก่าไว้ด้วย `Is_Current` (`TRUE` / `FALSE`) และ `Created_At` แสดงผลเฉพาะแถวที่ `Is_Current = TRUE` แยกตาม `Address_Type` (แก้ไขคำผิดทับแถวเดิม, ย้ายที่อยู่จึงปิดแถวเก่าและสร้างแถวใหม่) และหากมีการทำ PDPA Anonymize ต้องล้างทั้งแถวปัจจุบันและแถวประวัติทั้งหมด

---

## 3. แผนการรวมและย้ายข้อมูลเดิม ~450 คน (5-Step Safe Migration Playbook)

ดำเนินการบน **Staging Copy** ก่อนเสมอ (ไม่แก้ไขไฟล์ต้นฉบับ):
1. **ขั้นที่ 1 — Master & Structure:** นำเข้า `06_Reference_Tables` → `04_Care_Groups` (3 Groups + แคร์ทั้งหมด + `IndyCare` / `ยังไม่กำหนดแคร์` / `ไม่มีแคร์` / `Kids Care`)
2. **ขั้นที่ 2 — Core Members & `Person_ID`:** นำเข้า `01_Members` ~450 คน สร้าง **`Person_ID` (UUID)** 1-ต่อ-1 คู่กับ `M_ID` เดิม ยุบ `Source`, แปลง `Profile_Image` เป็น Drive File ID และตั้งค่าเริ่มต้น `04_Sys_Sequences` (`MEM_YYYY`) ให้ต่อจากเลขสูงสุดของแต่ละปี ค.ศ.
3. **ขั้นที่ 3 — Linked Sheets (`XLOOKUP` ผูก `Person_ID` จาก `M_ID`):** นำเข้า `02_Addresses`, `03_Faith_Profile`, `05_Leadership_Roles`, `06_Care_History`, `07_Send_History`, `08_Member_Interactions` และ `09_Line_Profiles`
4. **ขั้นที่ 4 — Reconciliation Check:** ตรวจไม่มี `M_ID` ลอย (Orphan), ตรวจ `Current_Care_ID` ของทุกคนใน `01_Members` (Default = `CARE_UNASSIGNED`), และตรวจ `Send_Status` สอดคล้องกับ `NxLife_Status` (`Friends` / `Bye`)
5. **ขั้นที่ 5 — First Admin & Isolation Verification:** ตั้งบัญชี Admin คนแรกใน `02_Sys_Users` และทำ **Cross-Care Isolation Test** ให้ผ่านก่อนค่อยเปิดสิทธิ์ให้ `CL`

---

ดูพจนานุกรมข้อมูลฉบับสมบูรณ์ได้ที่ [`../schemas/core-data-dictionary-v1.0.md`](../schemas/core-data-dictionary-v1.0.md), ภาพรวมโครงสร้าง Workbooks ที่ [`../schemas/workbooks.md`](../schemas/workbooks.md) และบันทึกการตัดสินใจที่ [`../adr/README.md`](../adr/README.md)
