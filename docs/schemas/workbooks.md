# Database Schema Specification (Approved Core Data Dictionary — v1.0)

ฐานข้อมูลกลางระยะแรกบน Google Sheets ถือครองโดย **บัญชี NxLife Gmail กลาง** แบ่งเป็น **2 Core Workbooks** (อนุมัติแล้วจาก Discovery รอบ 1–6) ส่วนไฟล์ **Plug-in App Workbooks** จะออกแบบรายละเอียดตอนพัฒนาแต่ละ App โดยเชื่อมโยงทุกตารางด้วย **`Person_ID`**

## กฎกลางทุกตาราง
- Foreign Key เชื่อมโยงบุคคลใช้ **`Person_ID` (UUID สุ่มถาวร)** เท่านั้น (ออกให้ตั้งแต่วันที่เป็น `Visitor`)
- ใช้ **Soft Delete (`Deleted_At`)** แทนการลบแถวทิ้งจริง
- ห้ามใช้ `IMPORTRANGE` เป็น Business Logic
- ห้ามใส่ Sheet ID จริงหรือข้อมูลสมาชิกจริง (PII) ใน GitHub Repository

## ER Overview (2 Core Workbooks)

```mermaid
erDiagram
    SYS_USERS ||--o{ SYS_USER_ROLES : "multi-role"
    SYS_ROLES ||--o{ SYS_USER_ROLES : "assigned"
    SYS_ROLES ||--o{ SYS_ROLE_PERMISSIONS : "grants"
    SYS_APPS ||--o{ SYS_ROLE_PERMISSIONS : "controls"
    MEMBERS ||--o| SYS_USERS : "optional login via Person_ID"
    MEMBERS ||--o{ ADDRESSES : "Person_ID"
    MEMBERS ||--o| FAITH_PROFILE : "Person_ID (API restricted)"
    MEMBERS ||--o{ LEADERSHIP_ROLES : "Person_ID"
    MEMBERS ||--o{ CARE_MEMBERS : "Person_ID (Members & Visitors)"
    CARE_GROUPS ||--o{ CARE_MEMBERS : "Care_ID"
    CARE_GROUPS ||--o{ CARE_GROUPS : "Parent_Care (3 Groups -> Cares)"
    MEMBERS ||--o{ SEND_HISTORY : "Person_ID (SEND & RETURN)"
    MEMBERS ||--o{ MEMBER_INTERACTIONS : "Person_ID"
    MEMBERS ||--o| LINE_PROFILES : "Person_ID & LINE_User_ID"
```

---

## 1. `NxLife_Core_System` (8 Sheets — ระบบกลาง, สิทธิ์ และ Master Data)

| Sheet | คอลัมน์หลัก (Columns) | หน้าที่และกติกา |
| :--- | :--- | :--- |
| **`01_Sys_Apps`** | `App_ID`, `App_Name_EN`, `App_Name_TH`, `Description`, `Icon_Key`, `Route_Path`, `Category`, `Required_Permission`, `Sort_Order`, `Status`, `Updated_At` | ทะเบียน App Launcher แบบ Plug & Play (เพิ่มแอปใหม่ = เพิ่ม 1 แถว) |
| **`02_Sys_Users`** | `User_ID`, `Person_ID`, `Email`, `Display_Name`, `Auth_Provider`, `Auth_Subject`, `Is_Active`, `Last_Login_At`, `Created_At`, `Updated_At` | Allowlist ผู้มีสิทธิ์ Login เข้า Hub (ระยะแรกเฉพาะ Admin, แยกจาก `05_Leadership_Roles`) |
| **`03_Sys_Roles`** | `Role_ID`, `Role_Code`, `Role_Name`, `Scope_Level` (`ALL`/`GROUP`/`CARE`/`SELF`), `Can_Export` (`Y`/`N`), `Is_Active` | นิยามบทบาท (`ADMIN`, `PASTOR`, `GL`, `CL`, `REGISTRAR`, `TEAM_TRAINING`, `TEAM_VISITORS`, `TEAM_EVENTS`) |
| **`04_Sys_User_Roles`** | `User_Role_ID`, `User_ID`, `Role_ID`, `Scope_Care_IDs`, `Assigned_By`, `Is_Active`, `Created_At` | รองรับ Multi-Role และขอบเขต `Group`/`Care` ที่แต่ละคนรับผิดชอบ |
| **`05_Sys_Role_Permissions`** | `Perm_ID`, `Role_ID`, `App_ID`, `Action_Key`, `Is_Allowed` | สิทธิ์ระดับแอปและ Action (ตรวจที่ฝั่ง GAS Server ทุกคำขอ) |
| **`06_Sys_Sequences`** | `Sequence_Key` (`MEM_2026`), `Current_Value`, `Updated_At` | ตัวรันเลข `MYYMM-0000` แยกปี ค.ศ. ครอบด้วย `LockService` ห้ามซ้ำ |
| **`07_Sys_Audit_Logs`** | `Log_ID`, `Timestamp`, `Actor_User_ID`, `Action`, `Target_Sheet`, `Target_ID`, `Result`, `Detail_JSON` | ประวัติ Login, แก้ไขข้อมูล, เปิดดู `03_Faith_Profile`, ย้ายแคร์, Export |
| **`08_Reference_Tables`** | `Ref_ID`, `Ref_Category`, `Ref_Code`, `Ref_Name_TH`, `Ref_Name_EN`, `Sort_Order`, `Is_Active` | ค่ามาตรฐานกลาง (`Gender`, `NxLife_Status`, `NxBkk_Status`, `Send_Status`, `Source_Code`, `Contact_Channel`, `Interaction_Type`, `Care_Type`, `Care_Status`, `Leadership_Role`, `Mentor_Level`) |

---

## 2. `NxLife_Core_Members` (9 Sheets — ฐานข้อมูลกลางสมาชิกและตัวตน)

| Sheet | คอลัมน์ (Columns) | หมายเหตุและกติกา |
| :--- | :--- | :--- |
| **`01_Members`** | `Person_ID` *(PK, UUID)*, `M_ID` *(Unique, `MYYMM-0000`)*, `First_Name`, `Last_Name`, `Nickname`, `Gender`, `Birth_Date`, `Profile_Image_File_ID`, `Source_Code`, `Source_Detail`, `NxLife_Status` (`Friends`/`Family`/`Kids`/`Bye`), `NxBkk_Status` (`Y`/`N`), `Church_Affiliation`, `Send_Status` (`NCF`/`NCF-RTN`/`OTH`/`OTH-RTN`), `Email`, `Phone`, `LINE_ID`, `LINE_User_ID`, `LINE_Display_Name`, `Contact_Channel`, `Member_Note`, `PDPA_Consent_At`, `PDPA_Consent_Version`, `Created_At`, `Created_By`, `Updated_At`, `Updated_By`, `Deleted_At` | รวมข้อมูลหลักและติดต่อ; รูปเก็บเป็น Drive File ID (แปลงเป็น `lh3` ตอนแสดงผล); ยุบ `Source`; ไม่มี `Family_ID` (จดใน `Member_Note`) |
| **`02_Addresses`** | `TRN_ID` *(PK)*, `Person_ID` *(FK)*, `M_ID`, `Address_Type`, `Address_Line`, `Subdistrict`, `District`, `Province_Code`, `Postal_Code`, `Country_Code`, `Contact_Phone`, `Updated_At`, `Deleted_At` | ที่อยู่ปัจจุบันเท่านั้น (ไม่เก็บประวัติย้ายที่อยู่) |
| **`03_Faith_Profile`** *(API Restricted)* | `TRN_ID` *(PK)*, `Person_ID` *(FK)*, `M_ID`, `Mentor_Person_ID`, `Believe_Period`, `Baptism_Period`, `OldChurch_Name`, `Interest`, `Faith_Note`, `Updated_At`, `Updated_By` | อยู่ไฟล์เดียวกันตามมติ 2B แต่บังคับสิทธิ์ `faith:read`/`faith:edit` ที่ GAS API; `Mentor_Person_ID` เก็บปัจจุบัน 1 คน |
| **`04_Care_Groups`** | `Care_ID` *(PK)*, `Unit_Type` (`GROUP`/`CARE`), `Care_Type` (`REGULAR`/`KIDS`/`INDY`/`UNASSIGNED`/`NONE`), `Parent_Care`, `Care_Name`, `Leader_Person_ID`, `Leader_M_ID`, `Care_Description`, `Care_Status`, `Is_Active`, `Created_At`, `Updated_At` | รองรับ 3 Groups -> หลาย Care + `IndyCare`, `ยังไม่กำหนดแคร์` (Default), `ไม่มีแคร์`, `Kids Care`; ไม่มี Co-Leader |
| **`05_Leadership_Roles`** | `Role_Assign_ID` *(PK)*, `Person_ID` *(FK)*, `M_ID`, `Role_Type`, `Role_Level` (`Mentor`/`CL`/`GL`/`Pastor`), `Start_Date`, `End_Date`, `Is_Active`, `Role_Note`, `Updated_At` | แยกอิสระจากสิทธิ์ Login; ใช้อ้างอิงเกณฑ์ Qualify หลักสูตร Leader ใน `Training` |
| **`06_Care_Members`** | `Care_Member_ID` *(PK)*, `Care_ID` *(FK)*, `Person_ID` *(FK — Members & Visitors)*, `M_ID` *(ว่างได้ถ้าเป็น Visitor)*, `Join_Date`, `Leave_Date`, `Member_Role`, `Status`, `Is_Active_Care`, `Updated_By`, `Updated_At` | Active ได้ 1 กลุ่ม; เก็บประวัติย้ายแคร์; ย้ายได้เฉพาะ Admin |
| **`07_Send_History`** | `Send_ID` *(PK)*, `Person_ID` *(FK)*, `M_ID`, `Event_Type` (`SEND`/`RETURN`), `Event_Date`, `Send_Status_Code`, `GotoChurch`, `Result_NxLife_Status` (`Friends`/`Bye`/`Family`), `Memo`, `Created_By`, `Created_At`, `Updated_At` | เก็บครบทั้ง `SEND` และ `RETURN`; เฉพาะ `Family` ที่ทำ `SEND` ได้ |
| **`08_Member_Interactions`** | `Interaction_ID` *(PK)*, `Person_ID` *(FK)*, `M_ID`, `Interaction_Date`, `Interaction_Type`, `Note_Content`, `Note_Tag`, `Attachment_Drive_ID`, `Created_By`, `Created_At`, `Updated_By`, `Updated_At`, `Deleted_At` | บันทึกประสานงานทั่วไป (ไม่ใช่ `Care Update` ที่อ่อนไหว) |
| **`09_Line_Profiles`** | `Line_Profile_ID` *(PK)*, `Person_ID` *(FK)*, `LINE_User_ID` *(Unique)*, `Display_Name`, `Profile_Picture`, `Status_Message`, `Image`, `Line_Register_Name`, `Last_Synced_At`, `Updated_At` | เก็บข้อมูล LINE 6 คอลัมน์ที่มีอยู่แล้ว รองรับทั้ง Visitors และ Members จาก LINE LIFF |

---

## 3. Future Plug-in App Workbooks (ยังไม่สร้าง — ออกแบบเมื่อเริ่มแต่ละ App)
- `NxLife_App_Visitors` (เมื่อพัฒนาแอป `Visitors`)
- `NxLife_App_Events` (เมื่อพัฒนาแอป `Events` — แยกไฟล์เพราะแถว Check-in เติบโตเร็ว)
- `NxLife_App_Growth` (เมื่อพัฒนาแอป `Journey` & `Training`)
- `NxLife_App_Care` (เมื่อเริ่มเก็บบันทึก `Care Update` / คำอธิษฐานที่อ่อนไหวสูง)
