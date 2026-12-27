# Visitors Data Dictionary — v1.0 (Approved Plug-in Workbook #1)
## NxLife Digital Platform — Nexus Life Church

> [!IMPORTANT]
> **สถานะเอกสาร:** อนุมัติแล้ว — Plug-in Workbook ที่ 1 (`NxLife_App_Visitors`, 1 Sheet: `01_Visitors`)
> เชื่อมโยงกับ 2 Core Workbooks (`NxLife_Core_System`, `NxLife_Core_Members`) ผ่าน **`Person_ID` (UUID)** ตัวเดียว

---

## 1. Workflow และ Business Rules ของ `Visitors`

```mermaid
flowchart LR
    NEW["New (มาใหม่)"] -->|"Admin Assign Follower"| ASG["Assigned (มอบหมายแล้ว)"]
    NEW -.->|"ตัดสินใจทันที"| CNV["Converted (ไปต่อ)"]
    NEW -.->|"ตัดสินใจทันที"| CLS["Closed (พอแค่นี้)"]
    ASG -->|"เริ่มติดตาม"| INP["In Progress (บังคับมี V_Next_Date)"]
    INP -->|"รอคำตอบ ไม่ต้องตามต่อ"| DEC["Deciding (ไม่ต้องมี V_Next_Date)"]
    ASG & INP & DEC -->|"ต้อง Confirm ด้วย M_ID ใน 01_Members"| CNV
    ASG & INP & DEC -->|"บังคับกรอก V_End_Note + V_End_Date"| CLS
```

- **รหัส `V_ID` (`VYYMM-0000`):** คู่ขนานกับ `M_ID` (ปี ค.ศ., รันต่อเนื่องทั้งปี, Reset 1 ม.ค., ห้ามซ้ำ, คุมด้วย `LockService` + `04_Sys_Sequences` คีย์ `VIS_YYYY`) และเป็น Business ID สำหรับทีม Visitors แทน `Person_ID` (`ADR-011`)
- **Admin Assign Follower:** Admin เห็นรายการ `New` และกำหนด `Follower_Person_ID` โดย Dropdown ดึงจาก `05_Leadership_Roles` ที่ `Role_Type = FOLLOWER` และ `Is_Active = TRUE` (สถานะเปลี่ยน `New → Assigned`) — ประวัติผู้ติดตามยังคงแสดงชื่อได้ตลอดไปแม้เลิกเป็น `Follower` ในอนาคตเพราะชี้ไปยัง `01_Members.Person_ID` (Soft Delete)
- **การติดตามผลรายครั้ง:** `Follower` บันทึกประวัติการคุยลง **`08_Member_Interactions`** ด้วย `Person_ID` (เมื่อ Convert เป็น Member ประวัติทั้งหมดติดตัวตามสมาชิกไปอัตโนมัติ) ส่วน `01_Visitors` เก็บสรุปล่าสุด (`V_Note`) และวันนัดถัดไป (`V_Next_Date`)
- **เงื่อนไข `Converted`:** Backend บังคับตรวจว่า `Person_ID` นี้มีแถวและรหัส `M_ID` อยู่ใน `01_Members` แล้วจริง (**Confirm ด้วย `M_ID` ใหม่**) จึงเปลี่ยนสถานะเป็น `Converted` และบันทึก `V_End_Date` *(ไม่เก็บ `M_ID` ซ้ำใน `01_Visitors` — ดึงผ่าน `PersonResolver`)*; สามารถสรุปความสนใจ/ข้อมูล Visitor รวมเป็นข้อความเดียวแนบลง `01_Members.Member_Note` ได้ (ตอน Convert กรอกชื่อ-นามสกุลจริงใหม่ในฟอร์มสมาชิก)
- **เงื่อนไข `Closed`:** บังคับกรอก **`V_End_Note`** (เหตุผล) และ **`V_End_Date`** เพื่อเก็บสถิติ

---

## 2. Workbook `NxLife_App_Visitors` → Sheet `01_Visitors` (28 คอลัมน์ `A`–`AB`)

| ชื่อฟิลด์ | Data Type | Req / Opt | ความหมาย | ความสัมพันธ์ (Reference) | กฎการใช้งาน (Business & Validation Rules) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `Person_ID` | UUID | Required | รหัสบุคคลกลางถาวร (Internal ID) | **PK** | ซ่อนบน UI ปกติ (`ADR-011`); ใช้ `Person_ID` เดิมเมื่อ Convert ไป `01_Members` |
| `V_ID` | String (Text) | Required | รหัสผู้เยี่ยมชม (`VYYMM-0000`) | Unique | Business ID สำหรับค้นหา/แสดงผล (`^V\d{2}(0[1-9]\|1[0-2])-\d{4}$`, คุมด้วย `VIS_YYYY` + `LockService`) |
| `V_Timestamp` | DateTime | Required | วันเวลาที่กรอกข้อมูล | — | ISO-8601 (`+07:00`) |
| `V_Source` | String | Optional | แหล่งที่มา | Ref `06_Reference_Tables` (`Source_Code`) | ใช้ชุด 9 ค่าจริงร่วมกับ `01_Members.Source_Code` |
| `V_Ref` | String | Optional | ชื่อผู้แนะนำ | — | Text อิสระ |
| `V_Name` | String | Required | ชื่อผู้เยี่ยมชม | — | ช่องชื่อเดียว (ตอน Convert กรอกชื่อ-นามสกุลจริงใหม่ในฟอร์มสมาชิก) |
| `V_Age` | String | Optional | ช่วงอายุ | Ref `06_Reference_Tables` (`Age_Range`) | 6 ช่วงอายุ (`<18` ถึง `56+`) |
| `V_Gender` | String | Optional | เพศ | Ref `06_Reference_Tables` (`Gender`) | `M` (ชาย) / `F` (หญิง) / `U` (ไม่ระบุ) |
| `V_Location` | String | Optional | จังหวัด / ทวีปต่างประเทศ | Ref `06_Reference_Tables` (`Location_Code`) | **77 จังหวัดไทย + 7 ทวีป/ภูมิภาคต่างประเทศ** |
| `V_Interest` | JSON String | Optional | สิ่งที่สนใจใน NxLife (Multi-select) | Ref `06_Reference_Tables` (`Visitor_Interest`) | เก็บ Array ของ `Ref_Code` เช่น `["ALPHA","CARE"]` (8 ตัวเลือก) |
| `Tel` | String (Text) | Optional | เบอร์โทรติดต่อ | — | Plain Text รักษาเลข `0` นำหน้า |
| `Visitor_LINE_ID` | String | Optional | LINE ID จากฟอร์ม | — | ใช้ให้ `Follower` แอดทักติดตามผล (บัญชี LINE LIFF เก็บใน `09_Line_Profiles`) |
| `Email` | String | Optional | อีเมลติดต่อ | — | ตรวจรูปแบบเมื่อมีค่า |
| `Visitor_Status` | Enum | Required | สถานะใน Workflow | Ref `06_Reference_Tables` (`Visitor_Status`) | `New` / `Assigned` / `In Progress` / `Deciding` / `Converted` / `Closed` |
| `Faith_Status` | String | Optional | สถานภาพด้านความเชื่อ | Ref `06_Reference_Tables` (`Faith_Status`) | 5 ค่า (ข้อมูลอ่อนไหว PDPA มาตรา 26) |
| `Church_Status` | String | Optional | ความสัมพันธ์กับคริสตจักร | Ref `06_Reference_Tables` (`Church_Status`) | 7 ค่า |
| `Current_Care_ID` | String | Required | รหัสแคร์ปัจจุบัน | **FK** → `04_Care_Groups.Care_ID` | Default = `CARE_UNASSIGNED`; ย้ายแคร์บันทึกประวัติลง `06_Care_History` ร่วมกัน |
| `Follower_Person_ID` | UUID | Conditional | ผู้ติดตามผล | **FK** → `01_Members.Person_ID` | Required เมื่อ `Assigned`/`In Progress`; เลือกจาก `05_Leadership_Roles` (`Role_Type = FOLLOWER`, `Is_Active = TRUE`) |
| `V_Next_Date` | Date | Conditional | วันนัดหมายครั้งต่อไป | — | **Required เมื่อ `In Progress`** (ใช้แจ้งเตือน); ว่างเมื่อ `Deciding`/`Converted`/`Closed` |
| `V_Note` | String | Optional | บันทึกสรุปการติดตามล่าสุด | — | การคุยรายครั้งบันทึกลง `08_Member_Interactions` ด้วย `Person_ID` |
| `V_End_Note` | String | Conditional | เหตุผลการไม่ไปต่อ | — | **Required เมื่อ `Closed`** |
| `V_End_Date` | Date | Conditional | วันที่จบงาน Visitors | — | **Required เมื่อ `Converted` หรือ `Closed`** |
| `PDPA_Consent_At` | DateTime | Optional | วันเวลายินยอม PDPA | — | เก็บตั้งแต่หน้าฟอร์ม Visitor เพราะมี `Faith_Status` |
| `PDPA_Consent_Version` | String | Optional | เวอร์ชันเอกสารยินยอม | — | เช่น `v1.0` |
| `Created_At` | DateTime | Required | วันที่สร้างรายการ | — | อัตโนมัติ |
| `Updated_At` | DateTime | Required | วันที่แก้ไขล่าสุด | — | อัตโนมัติ |
| `Updated_By` | UUID | Optional | ผู้แก้ไขล่าสุด (`User_ID`) | **FK** → `02_Sys_Users.User_ID` | ว่างได้กรณีสร้างอัตโนมัติจากเว็บฟอร์มสาธารณะหรือ LINE LIFF |
| `Deleted_At` | DateTime | Optional | Soft Delete | — | ว่าง = Active |
