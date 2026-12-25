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
   - เมื่อทีมดูแลคัดกรองและสรุปว่าไปต่อ -> สมัครเข้าเป็น `Members` และออกรหัส **`M_ID` (`MYYMM-0000`)** บน **`Person_ID` เดิม** (ประวัติทั้งหมดต่อเนื่อง) หากไม่ไปต่อก็ยุติในฝั่ง `Visitors`
3. **รูปแบบและกติการหัสสมาชิก `M_ID` (`MYYMM-0000`):**
   - ตัวอย่าง `M2204-0014`: `M` = Member, `22` = ปี ค.ศ. 2022, `04` = เดือนเมษายน, `0014` = ลำดับสมาชิกคนที่ 14 ของปี 2022
   - ลำดับรันต่อเนื่องตลอดปี ค.ศ. (ไม่ Reset รายเดือน) และเริ่มนับใหม่เมื่อขึ้นปี ค.ศ. ใหม่ (1 ม.ค.)
   - **ห้ามใช้รหัสซ้ำ** แม้สมาชิกออกจากระบบไปแล้ว และต้องป้องกันเลขซ้ำด้วย `LockService` + `06_Sys_Sequences`
   - **สมาชิกเก่าที่เคย `Bye` แล้วกลับมาใหม่:** ใช้ **`M_ID` เดิม** บน `Person_ID` เดิม (ปรับสถานะกลับ)
   - **กลุ่มเด็ก (`Kids`):** ใช้รหัส **`MYYMM-0000`** ระบบเดียวกับผู้ใหญ่
   - **ครอบครัว / ข้อมูลเสริมอื่น ๆ:** ยังไม่สร้าง `Family_ID` หรือคอลัมน์เฉพาะเพิ่มเติม — บันทึกใน `Member_Note`

### 2.2 สถานภาพ `NxLife_Status` และกติกาการส่งออก (`Send` / `Return`)
- `NxLife_Status` มี 4 สถานะหลัก:
  - `Friends`: มีโบสถ์อื่นอยู่แล้ว มาร่วมเฉพาะ NxLife Community *(ไม่ต้องอภิบาล)*
  - `Family`: สมาชิกของ NxLife Church *(ต้องอภิบาล และ **เฉพาะ `Family` เท่านั้นที่ทำ Send ได้**)*
  - `Kids`: สมาชิกกลุ่มเด็ก
  - `Bye`: ออกจาก Community แล้ว (ติดต่อไม่ได้/ย้ายออกเอง หรือถูก Send ไปแล้วไม่กลับมา)
- **กติกาเมื่อ `Family` ถูกส่งออก (`Send`):**
  - บันทึกค่าใน `Send_Status` (`NCF` / `NCF-RTN` / `OTH` / `OTH-RTN`) และบันทึกประวัติทุกเหตุการณ์ทั้ง **`SEND`** และ **`RETURN`** ใน `07_Send_History`
  - หลังถูกส่งออก ปรับ `NxLife_Status` เป็น **`Friends`** *(ยังกลับมาร่วม Community ในฐานะคนโบสถ์อื่น)* หรือ **`Bye`** *(ไปแล้วไปเลย)*

### 2.3 โครงสร้างการดูแล (`3 Groups -> หลาย Care`)
- **NxLife Church** มี **3 Groups** -> แต่ละ Group มีหลาย **Care** -> แต่ละ Care มีได้ทั้ง **Members** และ **Visitors**
- **ไม่มีผู้ช่วยหัวหน้าแคร์ (Co-Leader):** 1 Care มีหัวหน้าหลัก 1 คน (`Leader_M_ID`)
- **Special Care Units:** รองรับ **`IndyCare`** (ไม่อยากเข้าแคร์), **`ยังไม่กำหนดแคร์`** *(Default หากปล่อยว่าง)*, **`ไม่มีแคร์`**, และ **`Kids Care`** (แคร์เด็กแยกต่างหาก) — แยกประเภทด้วย `Care_Type` เพื่อไม่ให้นับปนกับแคร์อภิบาลปกติในรายงาน
- **กติกาการย้ายแคร์:** 1 คนมี Active Care ได้เพียง 1 กลุ่ม เมื่อย้ายแคร์ให้ปิดรายการเดิม (`Leave_Date`) และสร้างแถวใหม่ใน `06_Care_Members` — **ดำเนินการย้ายแคร์ได้เฉพาะ Admin เท่านั้น**
- **บันทึกอภิบาล (`Care Update` / คำอธิษฐาน):** ขั้นนี้ยังไม่เก็บ (อนาคตเมื่อพัฒนาจะจำกัดสิทธิ์อ่านเฉพาะ `CL` ของแคร์นั้น + `GL` ของ Group นั้น + `Pastor`)

### 2.4 บทบาท สิทธิ์การใช้งาน และความเป็นส่วนตัว (RBAC, Staged Rollout & PDPA)
- **แยกสิทธิ์ Login ออกจาก `05_Leadership_Roles`:** `Leadership_Roles` เก็บประวัติการแต่งตั้ง (`Mentor` / `CL` / `GL` / `Pastor`) ส่วนสิทธิ์ Login ใน `NxLife-Hub` กำหนดแยกโดย Admin ใน `02_Sys_Users` (Sign in with Google + Allowlist)
- **Multi-Role:** 1 บัญชีผู้ใช้ถือได้หลายบทบาทพร้อมกัน (รวมถึง `Team Training`)
- **Staged Access Rollout:** ระยะแรกเปิดใช้งานเฉพาะ **Admin** ก่อน จนผ่านการทดสอบแยกขอบเขตแคร์ (**Cross-Care Isolation Test**) ว่า `CL` แคร์ A ดู/แก้ไขข้อมูลแคร์ B ไม่ได้แม้ยิง API โดยตรง แล้วจึงทยอยเปิดสิทธิ์ให้ `CL` และทีมงานอื่น
- **Export & Soft Delete:**
  - การ Export รายชื่อ (CSV/Excel): **เฉพาะ Admin และ Pastor/ผู้บริหาร** เท่านั้น
  - การลบข้อมูล: ใช้ **Soft Delete (`Deleted_At`)** เสมอ (หากมีคำขอลบตาม PDPA ให้ Admin ทำ Anonymize เฉพาะราย)
  - บันทึก **`PDPA_Consent_At`** และ **`PDPA_Consent_Version`**

### 2.5 รอยต่อกับแอปในอนาคต (`Events`, `Training`, `Journey`)
- **`Events` (Check-in 2 ช่องทาง):**
  - ออนไลน์: เข้า Zoom ผ่าน **LINE LIFF** (จับคู่ด้วย **`LINE_User_ID`** อัตโนมัติ หากยังไม่มี `M_ID` ให้สร้างเป็น `Visitors` อัตโนมัติ) + Admin เช็กอินเพิ่มได้
  - ออนไซต์: Scan QR Check-in (รองรับ LINE LIFF / Self-Check-in / Staff Check-in) + Admin ลงชื่อเพิ่มได้
- **`Training` & `Journey`:** รองรับทั้ง `Visitors` (เช่น `ALPHA`, `BeyondSuccess`) และ `Members` (`Friends` / `Family` / `Leader`) ผ่าน `Person_ID` โดย Admin / `Team Training` ตรวจคุณสมบัติ (**Qualify** จาก `NxLife_Status` + `05_Leadership_Roles`) และขึ้นทะเบียนผู้มีสิทธิ์เรียนก่อนเช็กอินเข้าเรียน

### 2.6 ข้อมูลโปรไฟล์และสื่อ
- **`Profile_Image`:** เก็บมาตรฐานเดียวเป็น **`Profile_Image_File_ID`** (Google Drive File ID) แล้วให้ระบบสร้างลิงก์ `lh3` ตอนแสดงผล
- **`Source`:** ยุบเป็น `Source_Code` (อ้างอิง `08_Reference_Tables`) + `Source_Detail`
- **LINE Profiles:** แยกเป็น Sheet **`09_Line_Profiles`** ภายใน `NxLife_Core_Members` เพื่อเก็บทั้ง 6 คอลัมน์ที่มีอยู่ (`LineUserID`, `DisplayName`, `ProfilePicture`, `StatusMessage`, `Image`, `LineRegisterName`) รองรับทั้ง Visitors และ Members

---

## 3. แผนการรวมและย้ายข้อมูลเดิม ~450 คน (5-Step Safe Migration Playbook)

ดำเนินการบน **Staging Copy** ก่อนเสมอ (ไม่แก้ไขไฟล์ต้นฉบับ):
1. **ขั้นที่ 1 — Master & Structure:** นำเข้า `08_Reference_Tables` → `04_Care_Groups` (3 Groups + แคร์ทั้งหมด + `IndyCare` / `ยังไม่กำหนดแคร์` / `ไม่มีแคร์` / `Kids Care`)
2. **ขั้นที่ 2 — Core Members & `Person_ID`:** นำเข้า `01_Members` ~450 คน สร้าง **`Person_ID` (UUID)** 1-ต่อ-1 คู่กับ `M_ID` เดิม ยุบ `Source`, แปลง `Profile_Image` เป็น Drive File ID และตั้งค่าเริ่มต้น `06_Sys_Sequences` (`MEM_YYYY`) ให้ต่อจากเลขสูงสุดของแต่ละปี ค.ศ.
3. **ขั้นที่ 3 — Linked Sheets (`XLOOKUP` ผูก `Person_ID` จาก `M_ID`):** นำเข้า `02_Addresses`, `03_Faith_Profile`, `05_Leadership_Roles`, `06_Care_Members`, `07_Send_History`, `08_Member_Interactions` และ `09_Line_Profiles`
4. **ขั้นที่ 4 — Reconciliation Check:** ตรวจไม่มี `M_ID` ลอย (Orphan), ไม่มีคนที่มี Active Care มากกว่า 1 กลุ่ม, และตรวจ `Send_Status` สอดคล้องกับ `NxLife_Status` (`Friends` / `Bye`)
5. **ขั้นที่ 5 — First Admin & Isolation Verification:** ตั้งบัญชี Admin คนแรกใน `02_Sys_Users` และทำ **Cross-Care Isolation Test** ให้ผ่านก่อนค่อยเปิดสิทธิ์ให้ `CL`

---

ดูพจนานุกรมข้อมูลฉบับเต็มได้ที่ [`../schemas/workbooks.md`](../schemas/workbooks.md) และบันทึกการตัดสินใจที่ [`../adr/README.md`](../adr/README.md)
