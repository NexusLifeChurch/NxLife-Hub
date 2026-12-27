# Database Schema Specification (Approved Core Data Dictionary — v1.0)

ฐานข้อมูลกลางระยะแรกบน Google Sheets ถือครองโดย **บัญชี NxLife Gmail กลาง** แบ่งเป็น **2 Core Workbooks** (อนุมัติขั้นสุดท้ายแล้ว — ดูรายละเอียดรายฟิลด์ฉบับเต็มที่ [`./core-data-dictionary-v1.0.md`](./core-data-dictionary-v1.0.md)) ส่วนไฟล์ **Plug-in App Workbooks** จะออกแบบรายละเอียดตอนพัฒนาแต่ละ App โดยเชื่อมโยงทุกตารางด้วย **`Person_ID`**

## กฎกลางทุกตาราง
- Foreign Key เชื่อมโยงบุคคลใช้ **`Person_ID` (UUID สุ่มถาวร)** ตัวเดียวเท่านั้น (ออกให้ตั้งแต่วันที่เป็น `Visitor`) — **เก็บ `M_ID` เฉพาะใน `01_Members` ที่เดียว** (ตัด `M_ID`/`Leader_M_ID` ออกจากตารางลูกทั้ง 7 Sheets เพื่อป้องกัน Data Drift)
- **Option A1 (`Visitors` Separation + `PersonResolver`):** `01_Members` เก็บเฉพาะสมาชิกจริงที่มี `M_ID` ส่วนผู้เยี่ยมชม (`Visitors`) แยกเก็บใน `NxLife_App_Visitors` (ใช้ `Person_ID` เดียวกัน) โดย Backend มี `PersonResolver` กลางคอยค้น `01_Members` ก่อนแล้วจึง `Visitors` (ติดป้าย `[Visitor]`)
- ใช้ **Soft Delete (`Deleted_At`)** แทนการลบแถวทิ้งจริง
- ห้ามใช้ `IMPORTRANGE` เป็น Business Logic
- ห้ามใส่ Sheet ID จริงหรือข้อมูลสมาชิกจริง (PII) ใน GitHub Repository

## ER Overview (2 Core Workbooks)

```mermaid
erDiagram
    SYS_USERS ||--o{ SYS_USER_APPS : "opens apps"
    SYS_APPS ||--o{ SYS_USER_APPS : "registered in App Center"
    MEMBERS ||--o| SYS_USERS : "optional login via Person_ID"
    MEMBERS ||--o{ ADDRESSES : "Person_ID"
    MEMBERS ||--o| FAITH_PROFILE : "Person_ID (API restricted)"
    MEMBERS ||--o{ LEADERSHIP_ROLES : "Person_ID"
    MEMBERS ||--o{ CARE_HISTORY : "Person_ID (Members & Visitors)"
    CARE_GROUPS ||--o{ MEMBERS : "Current_Care_ID (1 Person = 1 Care)"
    CARE_GROUPS ||--o{ CARE_GROUPS : "Parent_Care (3 Groups -> Cares)"
    MEMBERS ||--o{ SEND_HISTORY : "Person_ID (SEND & RETURN)"
    MEMBERS ||--o{ MEMBER_INTERACTIONS : "Person_ID"
    MEMBERS ||--o| LINE_PROFILES : "PK=Person_ID (1:1)"
```

---

## 1. `NxLife_Core_System` (6 Sheets — App Center, สิทธิ์เปิดแอป และ Master Data)

| Sheet | คอลัมน์หลัก (Columns) | หน้าที่และกติกา |
| :--- | :--- | :--- |
| **`01_Sys_Apps`** | `App_ID`, `App_Name_EN`, `App_Name_TH`, `Description`, `Icon_Key`, `Route_Path`, `Category`, `Sort_Order`, `Status`, `Updated_At` | ทะเบียน **NxLife-Hub App Center** แบบ Plug & Play (เพิ่มแอปใหม่ = เพิ่ม 1 แถว) |
| **`02_Sys_Users`** | `User_ID`, `Person_ID`, `Email`, `Display_Name`, `Auth_Provider`, `Auth_Subject`, `Is_System_Admin`, `Can_Export`, `Is_Active`, `Last_Login_At`, `Created_At`, `Updated_At` | Allowlist บัญชี **Sign in with Google** (แยกจาก `05_Leadership_Roles`) |
| **`03_Sys_User_Apps`** | `TRN_ID`, `User_ID`, `App_ID`, `App_Role` *(Optional)*, `Scope_Care_IDs` *(Optional)*, `Is_Active`, `Assigned_By`, `Created_At`, `Updated_At` | **ตารางสิทธิ์กลางเดียว** (แทน 3 ตาราง RBAC เดิม) — คุมว่า User ไหนเปิด App ไหนได้; GAS ตรวจทุก Request; สิทธิ์ย่อยภายในให้แต่ละ App จัดการเอง |
| **`04_Sys_Sequences`** | `Sequence_Key` (`MEM_2026`, `VIS_2026`), `Current_Value`, `Updated_At` | ตัวรันเลข `MYYMM-0000` และ `VYYMM-0000` แยกปี ค.ศ. ครอบด้วย `LockService` ห้ามซ้ำ |
| **`05_Sys_Audit_Logs`** | `Log_ID`, `Timestamp`, `Actor_User_ID`, `Action`, `Target_Sheet`, `Target_ID`, `Result`, `Detail_JSON` | ประวัติ Login, แก้ไขข้อมูล, เปิดดู `03_Faith_Profile`, ย้ายแคร์, Export (`Target_ID` = Internal ID) |
| **`06_Reference_Tables`** | `Ref_ID`, `Ref_Category`, `Ref_Code`, `Ref_Name_TH`, `Ref_Name_EN`, `Sort_Order`, `Is_Active` | ค่ามาตรฐานกลาง 159 แถว (`Gender` รวม `U`, `NxLife_Status`, `NxBkk_Status`, `Church_Code`, `Send_Status`, `Source_Code` 9 ค่าจริง, `Interaction_Type`, `Care_Type`, `Care_Status`, `Leadership_Role` รวม `FOLLOWER`, `Mentor_Level`, `Age_Range`, `Visitor_Interest`, `Visitor_Status`, `Faith_Status`, `Church_Status`, `Location_Code` 77 จังหวัด + 7 ทวีป) |

---

## 2. `NxLife_Core_Members` (9 Sheets — ฐานข้อมูลกลางสมาชิกและตัวตน)

| Sheet | คอลัมน์ (Columns) | หมายเหตุและกติกา |
| :--- | :--- | :--- |
| **`01_Members`** | `Person_ID` *(PK, UUID)*, `M_ID` *(Unique, `MYYMM-0000`)*, `First_Name`, `Last_Name`, `Nickname`, `Gender`, `Birth_Date`, `Profile_Image_File_ID`, `Source_Code`, `Source_Detail`, `NxLife_Status` (`Friends`/`Family`/`Kids`/`Bye`), `Current_Care_ID` *(FK → `04_Care_Groups`)*, `NxBkk_Status` (`Y`/`N`), `Church_Code`, `Church_Affiliation`, `Send_Status` (`NCF`/`NCF-RTN`/`OTH`/`OTH-RTN`), `Email`, `Phone`, `Member_Note`, `PDPA_Consent_At`, `PDPA_Consent_Version`, `Created_At`, `Created_By`, `Updated_At`, `Updated_By`, `Deleted_At` | 26 คอลัมน์; รวมข้อมูลหลักและแคร์ปัจจุบัน (`Current_Care_ID`); เพิ่ม `Church_Code` (ใหม่จากฟอร์มใส่ `(Church_Affiliation)`); ตัด `LINE_ID`, `LINE_User_ID`, `LINE_Display_Name`, `Contact_Channel`; ไม่มี `Family_ID` |
| **`02_Addresses`** | `TRN_ID` *(PK)*, `Person_ID` *(FK)*, `Address_Type`, `Address_Line`, `Subdistrict`, `District`, `Province_Code`, `Postal_Code`, `Country_Code`, `Contact_Phone`, `Is_Current`, `Created_At`, `Updated_At`, `Updated_By`, `Deleted_At` | เก็บประวัติที่อยู่เก่าด้วย `Is_Current` (แสดงเฉพาะ `Is_Current = TRUE` แยกตาม `Address_Type`; แก้คำผิดทับแถวเดิม ย้ายบ้านจึงสร้างแถวใหม่) |
| **`03_Faith_Profile`** *(API Restricted)* | `TRN_ID` *(PK)*, `Person_ID` *(FK)*, `Mentor_Person_ID`, `Believe_Period`, `Baptism_Period`, `OldChurch_Name`, `Interest`, `Faith_Note`, `Updated_At`, `Updated_By` | อยู่ไฟล์เดียวกันตามมติ 2B แต่บังคับสิทธิ์ `faith:read`/`faith:edit` ที่ GAS API; `Mentor_Person_ID` เก็บปัจจุบัน 1 คน |
| **`04_Care_Groups`** | `Care_ID` *(PK)*, `Unit_Type` (`GROUP`/`CARE`), `Care_Type` (`REGULAR`/`KIDS`/`INDY`/`UNASSIGNED`/`NONE`), `Parent_Care`, `Care_Name`, `Leader_Person_ID`, `Care_Description`, `Care_Status`, `Is_Active`, `Created_At`, `Updated_At`, `Updated_By` | รองรับ 3 Groups -> หลาย Care + `IndyCare`, `ยังไม่กำหนดแคร์` (Default), `ไม่มีแคร์`, `Kids Care`; ไม่มี Co-Leader |
| **`05_Leadership_Roles`** | `TRN_ID` *(PK)*, `Person_ID` *(FK)*, `Role_Type`, `Role_Level` (`Mentor`/`CL`/`GL`/`Pastor`), `Start_Date`, `End_Date`, `Is_Active`, `Role_Note`, `Updated_At`, `Updated_By` | มาตรฐาน PK `TRN_ID`; แยกอิสระจากสิทธิ์ Login; ใช้อ้างอิงเกณฑ์ Qualify หลักสูตร Leader ใน `Training` |
| **`06_Care_History`** | `TRN_ID` *(PK)*, `Person_ID` *(FK — Members & Visitors)*, `Event_Type` (`JOIN`/`TRANSFER`/`REMOVE`/`ROLE_CHANGE`), `From_Care_ID`, `To_Care_ID`, `Effective_Date`, `Member_Role`, `Reason`, `Created_By`, `Created_At` | ประวัติเข้า/ย้าย/ออกจากแคร์ พร้อมเหตุผล `Reason` (อัปเดตคู่กับ `01_Members.Current_Care_ID` แบบ Atomic; ย้ายได้เฉพาะ Admin) |
| **`07_Send_History`** | `TRN_ID` *(PK)*, `Person_ID` *(FK)*, `Event_Type` (`SEND`/`RETURN`), `Event_Date`, `Send_Status_Code`, `GotoChurch`, `Result_NxLife_Status` (`Friends`/`Bye`/`Family`), `Memo`, `Created_By`, `Created_At`, `Updated_At` | มาตรฐาน PK `TRN_ID`; เก็บครบทั้ง `SEND` และ `RETURN`; เฉพาะ `Family` ที่ทำ `SEND` ได้ |
| **`08_Member_Interactions`** | `TRN_ID` *(PK)*, `Person_ID` *(FK)*, `Interaction_Date`, `Interaction_Type`, `Note_Content`, `Note_Tag`, `Attachment_Drive_ID`, `Created_By`, `Created_At`, `Updated_By`, `Updated_At`, `Deleted_At` | มาตรฐาน PK `TRN_ID`; บันทึกประสานงานทั่วไป (ไม่ใช่ `Care Update` ที่อ่อนไหว) |
| **`09_Line_Profiles`** | `Person_ID` *(PK/FK)*, `LINE_User_ID` *(Unique)*, `Display_Name`, `Profile_Picture`, `Status_Message`, `Line_Register_Name`, `Last_Synced_At`, `Updated_At` | 1 คน 1 รายการ (ใช้ `Person_ID` เป็น PK); แหล่งข้อมูล LINE เดียวของทั้งระบบ รองรับทั้ง Visitors และ Members |

---

## 3. Approved Plug-in App Workbook #1: `NxLife_App_Visitors` (1 Sheet)
ดูรายละเอียดรายฟิลด์ฉบับเต็มที่ [`./visitors-data-dictionary-v1.0.md`](./visitors-data-dictionary-v1.0.md)

| Sheet | คอลัมน์ (28 คอลัมน์ `A`–`AB`) | หมายเหตุและกติกา |
| :--- | :--- | :--- |
| **`01_Visitors`** | `Person_ID` *(PK, UUID)*, `V_ID` *(Unique, `VYYMM-0000`)*, `V_Timestamp`, `V_Source`, `V_Ref`, `V_Name`, `V_Age`, `V_Gender`, `V_Location`, `V_Interest` *(JSON Array)*, `Tel`, `Visitor_LINE_ID`, `Email`, `Visitor_Status`, `Faith_Status`, `Church_Status`, `Current_Care_ID`, `Follower_Person_ID`, `V_Next_Date`, `V_Note`, `V_End_Note`, `V_End_Date`, `PDPA_Consent_At`, `PDPA_Consent_Version`, `Created_At`, `Updated_At`, `Updated_By`, `Deleted_At` | Workflow: `New → Assigned → In Progress → Deciding → Converted / Closed`; `Converted` ต้อง Confirm ด้วย `M_ID` ใน `01_Members`; `Closed` บังคับกรอก `V_End_Note` + `V_End_Date`; Follow-up รายครั้งบันทึกลง `08_Member_Interactions` ด้วย `Person_ID` |

## 4. Future Plug-in App Workbooks (ยังไม่สร้าง — ออกแบบเมื่อเริ่มแต่ละ App)
- `NxLife_App_Events` (เมื่อพัฒนาแอป `Events` — แยกไฟล์เพราะแถว Check-in เติบโตเร็ว)
- `NxLife_App_Growth` (เมื่อพัฒนาแอป `Journey` & `Training`)
- `NxLife_App_Care` (เมื่อเริ่มเก็บบันทึก `Care Update` / คำอธิษฐานที่อ่อนไหวสูง)
