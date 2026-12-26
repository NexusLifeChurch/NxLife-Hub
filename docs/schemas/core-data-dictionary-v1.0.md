# Core Data Dictionary — v1.0 (Final Approved Baseline)
## NxLife Digital Platform — Nexus Life Church

> [!IMPORTANT]
> **สถานะเอกสาร:** อนุมัติขั้นสุดท้ายแล้ว (Final Approved Data Model Baseline — 2 Core Workbooks, 17 Sheets)
> ยังคงสถานะ **Discovery & Documentation Baseline** — ยังไม่มีการสร้าง Google Sheets จริง เชื่อมต่อ API ทำ Migration หรือพัฒนา Feature เพิ่มเติม

## การปรับปรุงขั้นสุดท้ายที่รวมไว้ในฉบับนี้
1. **`01_Members`:** ตัดคอลัมน์ `LINE_Display_Name` ออก (เหลือแหล่งข้อมูลเดียวที่ `09_Line_Profiles.Display_Name`)
2. **`02_Addresses`:** เก็บประวัติที่อยู่เก่าไว้ โดยเพิ่ม **`Is_Current`** (`TRUE` / `FALSE`) และ **`Created_At`** — แยกชัดเจนระหว่างการแก้ไขคำผิดบนที่อยู่ปัจจุบันกับการย้ายที่อยู่ใหม่
3. **`09_Line_Profiles`:** ตัดคอลัมน์ `Image` ออก (เดิมเป็นสูตรพรีวิว `=IMAGE(...)` เท่านั้น)
4. **Normalization ของ `M_ID` (Single Source of Truth):** เก็บ **`M_ID`** เฉพาะใน **`01_Members`** ที่เดียวเท่านั้น ตัด `M_ID` และ `Leader_M_ID` ออกจากตารางลูกทั้ง 7 Sheets (`02_Addresses`, `03_Faith_Profile`, `04_Care_Groups`, `05_Leadership_Roles`, `06_Care_History`, `07_Send_History`, `08_Member_Interactions`) เพื่อป้องกันข้อมูลไม่ตรงกัน (Data Drift) และเชื่อมโยงด้วย **`Person_ID`** (และ `Leader_Person_ID`) ตัวเดียว
5. **Option A1 (`Visitors` Separation + `PersonResolver`):** แยกผู้เยี่ยมชม (`Visitors`) ไว้ในไฟล์ Plug-in `NxLife_App_Visitors` ในอนาคต (PK = `Person_ID`) เพื่อให้ `01_Members` เก็บเฉพาะสมาชิกจริงที่มี `M_ID`; ฝั่ง Backend มีฟังก์ชันกลาง **`PersonResolver`** ค้นหา `Person_ID` ใน `01_Members` ก่อน หากไม่พบจึงค้นใน `Visitors` พร้อมติดป้าย `[Visitor]`
6. **`01_Members` (`Church_Code`, `Current_Care_ID` & ตัดฟิลด์ซ้ำซ้อน):**
   - เพิ่ม **`Church_Code`** คู่กับ `Church_Affiliation` (กรณีข้อมูลใหม่จากฟอร์มยังไม่จัดกลุ่ม ให้ใส่ `(` + `Church_Affiliation` + `)` และโค้ดมาตรฐานใน `08_Reference_Tables` **ห้ามขึ้นต้นด้วย `(`**)
   - เพิ่ม **`Current_Care_ID`** (Default = `CARE_UNASSIGNED`) เพื่อการันตีโครงสร้าง "1 คน 1 แคร์ปัจจุบัน" และดูรายชื่อ/จำนวนสมาชิกแคร์ได้ทันทีจากตารางเดียว
   - ตัด **`LINE_ID`**, **`LINE_User_ID`** (เหลือแหล่งเดียวที่ `09_Line_Profiles`) และ **`Contact_Channel`** ออกจาก `01_Members`
7. **มาตรฐาน PK `TRN_ID` ทุกตารางลูก/ประวัติ:** เปลี่ยน PK ของ `05_Leadership_Roles`, `06_Care_History`, `07_Send_History`, และ `08_Member_Interactions` เป็น **`TRN_ID`** เหมือน `02_Addresses` และ `03_Faith_Profile`
8. **เปลี่ยน `06_Care_Members` → `06_Care_History`:** เก็บประวัติ `JOIN` / `TRANSFER` / `REMOVE` / `ROLE_CHANGE` พร้อม `From_Care_ID`, `To_Care_ID` และ `Reason` (ทำงานแบบ Atomic คู่กับ `01_Members.Current_Care_ID` หรือ `Visitors.Current_Care_ID` ภายใต้ `LockService`)
9. **`09_Line_Profiles` ใช้ `Person_ID` เป็น PK (1 คน 1 แถว):** ตัด `Line_Profile_ID` ออก และคง `LINE_User_ID` เป็น Unique Key สำหรับจับคู่ LINE LIFF
10. **Final Baseline v1.0 Reconciliation (`Q-01`–`Q-04`):** คงชื่อ PK ตารางระบบ Workbook 1 (`User_Role_ID`, `Perm_ID`, `Log_ID`, `Ref_ID`); `07_Sys_Audit_Logs.Target_ID` เก็บ Internal ID เสมอ (`M_ID` ใส่ใน `Detail_JSON`); เพิ่ม `Updated_By` (`UUID`) ใน `02_Addresses`, `04_Care_Groups`, `05_Leadership_Roles`; และกำหนด Atomic Rule พร้อม Confirmation Dialog เมื่อ `Send → Bye` ให้ตั้ง `Current_Care_ID = CARE_NONE` + เพิ่ม `REMOVE` ใน `06_Care_History` อัตโนมัติ

---

## มาตรฐานกลางของ Data Type และกติกาบน Google Sheets (Global Rules)

- **`UUID`:** รหัสสุ่มมาตรฐานสากล (UUIDv4 / ULID) สร้างฝั่งระบบ ห้ามแก้ไขตลอดชีพ
- **`Date`:** รูปแบบ `YYYY-MM-DD` (ค.ศ. เช่น `2026-12-26`)
- **`DateTime`:** รูปแบบ ISO-8601 เวลาไทย `YYYY-MM-DDTHH:mm:ss+07:00`
- **`Boolean`:** `TRUE` / `FALSE`
- **`String (Text)`:** ฟิลด์ที่มีเลข `0` นำหน้า (`Phone`, `Postal_Code`, `M_ID`, `Ref_Code`, `Contact_Phone`) ต้องกำหนด Format เป็น **Plain Text** บน Google Sheets เสมอ เพื่อไม่ให้เลข `0` หาย
- **Single Source of Truth (`M_ID` & `PersonResolver` — `ADR-011`):** เก็บ `M_ID` เฉพาะใน `01_Members` ที่เดียว ตารางลูกทุกตารางอ้างอิงด้วย `Person_ID` (Internal System Identifier — **ไม่แสดงบน UI ปกติ ยกเว้นหน้า System Admin/Developer**); **`M_ID`** คือ Official Member Identifier สำหรับผู้ใช้งาน (Frontend, Search, Dropdown, Filter, Reports, Export) โดย Backend ใช้ **`PersonResolver`** แบบ 2 ทิศทาง (**`M_ID ↔ Person_ID`**) ค้นหาใน `01_Members` ก่อนแล้วจึง `Visitors`
- **Soft Delete:** ตารางหลักใช้ `Deleted_At` แทนการลบแถวทิ้งจริง (ถ้าว่าง = ใช้งานอยู่, ถ้ามีค่า = ถูกลบ/ซ่อน)
- **Zero Formula Logic:** ห้ามใช้สูตร `IMPORTRANGE` หรือสูตรคำนวณข้ามไฟล์เป็น Business Logic (เก็บเฉพาะ Raw Data เพื่อให้พร้อมย้ายไป SQL Database ในอนาคต)

---

# WORKBOOK 1: `NxLife_Core_System` (8 Sheets)
> เจ้าของไฟล์: บัญชี NxLife Gmail กลาง | หน้าที่: ระบบกลาง, App Launcher, สิทธิ์การใช้งาน, ตัวรันเลข, Audit Log และค่ามาตรฐาน

### Sheet 1.1: `01_Sys_Apps`
> ทะเบียนแอปพลิเคชันสำหรับ `NxLife-Hub` App Launcher (Plug & Play — เพิ่มแอปใหม่โดยเพิ่ม 1 แถว)

| ชื่อฟิลด์ | Data Type | Req / Opt | ความหมาย | ความสัมพันธ์ (Reference) | กฎการใช้งาน (Business & Validation Rules) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `App_ID` | String | Required | รหัสแอปพลิเคชัน | **PK** | Unique ตัวพิมพ์เล็ก เช่น `visitors`, `members`, `care`, `events` |
| `App_Name_EN` | String | Required | ชื่อแอปภาษาอังกฤษ | — | ใช้แสดงบน App Launcher |
| `App_Name_TH` | String | Required | ชื่อแอปภาษาไทย | — | ใช้แสดงคำบรรยายรองและค้นหา |
| `Description` | String | Optional | คำอธิบายสั้นของแอป | — | แสดงบนการ์ดใน App Launcher |
| `Icon_Key` | String | Required | รหัสไอคอน Clay 3D | — | อ้างอิง asset ใน `design-system` |
| `Route_Path` | String | Required | เส้นทาง URL / Route | — | เช่น `/members`, `/care` (รองรับ Hash Routing บน GitHub Pages) |
| `Category` | Enum | Required | หมวดหมู่แอป | — | `Core` / `People` / `Growth` / `Operations` / `Insights` |
| `Required_Permission` | String | Required | สิทธิ์ขั้นต่ำในการมองเห็นแอป | Ref `05_Sys_Role_Permissions.Action_Key` | เช่น `members:read`, `care:read` |
| `Sort_Order` | Integer | Required | ลำดับการแสดงผล | — | เรียงจากน้อยไปมาก (เช่น 10, 20, 30) |
| `Status` | Enum | Required | สถานะการเปิดใช้งาน | — | `ACTIVE` / `BETA` / `MAINTENANCE` / `HIDDEN` |
| `Updated_At` | DateTime | Required | เวลาแก้ไขล่าสุด | — | อัปเดตอัตโนมัติทุกครั้งที่แก้แถว |

### Sheet 1.2: `02_Sys_Users`
> บัญชีผู้ใช้ที่ได้รับอนุญาตให้ Login เข้า `NxLife-Hub` (Pre-Authorized Allowlist — แยกอิสระจาก `05_Leadership_Roles`)

| ชื่อฟิลด์ | Data Type | Req / Opt | ความหมาย | ความสัมพันธ์ (Reference) | กฎการใช้งาน (Business & Validation Rules) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `User_ID` | UUID | Required | รหัสบัญชีผู้ใช้ในระบบ | **PK** | สร้างอัตโนมัติโดยระบบเมื่อ Admin เพิ่มบัญชี |
| `Person_ID` | UUID | Optional | รหัสบุคคลที่เชื่อมโยง | **FK** → `01_Members.Person_ID` | เชื่อม `0..1` กับข้อมูลบุคคล (กรณีบัญชีกลาง Admin อาจปล่อยว่างได้) |
| `Email` | String | Required | อีเมลบัญชี Google ที่อนุญาต | Unique | ตัวพิมพ์เล็กทั้งหมด; ใช้ตรวจสิทธิ์ตอน Sign in with Google |
| `Display_Name` | String | Required | ชื่อที่แสดงในระบบ | — | แสดงบน Header และ Audit Log |
| `Auth_Provider` | Enum | Required | ผู้ให้บริการยืนยันตัวตน | — | ระยะแรก `google` (โครงสร้างรองรับเพิ่ม Provider อื่นในอนาคต) |
| `Auth_Subject` | String | Optional | รหัส `sub` ถาวรจาก Google | Unique (เมื่อมีค่า) | บันทึกอัตโนมัติตอน Login ครั้งแรก (ไม่เปลี่ยนแม้เปลี่ยนอีเมล) |
| `Is_Active` | Boolean | Required | สถานะเปิดใช้งานบัญชี | — | `FALSE` = ระงับการเข้าถึงทันทีโดยไม่ลบประวัติ |
| `Last_Login_At` | DateTime | Optional | เวลาเข้าสู่ระบบล่าสุด | — | อัปเดตทุกครั้งที่ผ่านการตรวจ Token สำเร็จ |
| `Created_At` | DateTime | Required | วันที่สร้างบัญชี | — | อัตโนมัติ |
| `Updated_At` | DateTime | Required | วันที่แก้ไขล่าสุด | — | อัตโนมัติ |

### Sheet 1.3: `03_Sys_Roles`
> นิยามบทบาทมาตรฐานในระบบและขอบเขตการมองเห็นข้อมูลระดับสูงสุดของบทบาทนั้น

| ชื่อฟิลด์ | Data Type | Req / Opt | ความหมาย | ความสัมพันธ์ (Reference) | กฎการใช้งาน (Business & Validation Rules) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `Role_ID` | String | Required | รหัสบทบาท | **PK** | เช่น `ROLE_ADMIN`, `ROLE_CL`, `ROLE_TEAM_TRAINING` |
| `Role_Code` | Enum | Required | โค้ดมาตรฐานของบทบาท | Unique | `ADMIN` / `PASTOR` / `GL` / `CL` / `REGISTRAR` / `TEAM_TRAINING` / `TEAM_VISITORS` / `TEAM_EVENTS` |
| `Role_Name` | String | Required | ชื่อบทบาทภาษาไทย/อังกฤษ | — | ใช้แสดงผลในหน้าจัดการสิทธิ์ |
| `Scope_Level` | Enum | Required | ขอบเขตการเห็นข้อมูล | — | `ALL` (ทั้งคริสตจักร) / `GROUP` (1 ใน 3 Groups) / `CARE` (เฉพาะแคร์ตน) / `SELF` |
| `Can_Export` | Boolean | Required | สิทธิ์ Export CSV/Excel | — | กำหนด `TRUE` เฉพาะ `ADMIN` และ `PASTOR` เท่านั้น |
| `Is_Active` | Boolean | Required | เปิดใช้งานบทบาทหรือไม่ | — | `TRUE` / `FALSE` |

### Sheet 1.4: `04_Sys_User_Roles`
> การมอบหมายบทบาทให้ผู้ใช้ (รองรับ **Multi-Role** และกำหนดขอบเขต `Group` / `Care` เฉพาะบุคคล)

| ชื่อฟิลด์ | Data Type | Req / Opt | ความหมาย | ความสัมพันธ์ (Reference) | กฎการใช้งาน (Business & Validation Rules) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `User_Role_ID` | UUID | Required | รหัสการมอบหมายสิทธิ์ | **PK** | สร้างอัตโนมัติ |
| `User_ID` | UUID | Required | ผู้ใช้ที่ได้รับบทบาท | **FK** → `02_Sys_Users.User_ID` | 1 User มีได้หลายแถว (Multi-Role) |
| `Role_ID` | String | Required | บทบาทที่ได้รับ | **FK** → `03_Sys_Roles.Role_ID` | ห้ามซ้ำคู่ (`User_ID`, `Role_ID`) ขณะ Active |
| `Scope_Care_IDs` | JSON String | Conditional | รายการ `Care_ID` ที่รับผิดชอบ | Ref `04_Care_Groups.Care_ID` | **Required** เมื่อ `Scope_Level` เป็น `GROUP` หรือ `CARE` เช่น `["CARE_001"]` (ว่างได้เมื่อเป็น `ALL`) |
| `Assigned_By` | UUID | Required | Admin ที่อนุมัติสิทธิ์ | **FK** → `02_Sys_Users.User_ID` | เก็บหลักฐานผู้เปิดสิทธิ์ |
| `Is_Active` | Boolean | Required | สิทธิ์นี้ยังใช้งานอยู่หรือไม่ | — | ใช้ปิดสิทธิ์รายบทบาทได้ทันที |
| `Created_At` | DateTime | Required | วันที่อนุมัติสิทธิ์ | — | อัตโนมัติ |

### Sheet 1.5: `05_Sys_Role_Permissions`
> ตารางสิทธิ์ระดับแอปและ Action (บังคับตรวจบนฝั่ง GAS Server ทุก Request)

| ชื่อฟิลด์ | Data Type | Req / Opt | ความหมาย | ความสัมพันธ์ (Reference) | กฎการใช้งาน (Business & Validation Rules) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `Perm_ID` | String | Required | รหัสสิทธิ์ | **PK** | เช่น `PRM_0001` |
| `Role_ID` | String | Required | บทบาท | **FK** → `03_Sys_Roles.Role_ID` | อ้างอิงตารางบทบาท |
| `App_ID` | String | Required | แอปที่เกี่ยวข้อง | **FK** → `01_Sys_Apps.App_ID` | เช่น `members`, `care`, `training` |
| `Action_Key` | String | Required | ชื่อการกระทำ | — | รูปแบบ `<domain>:<action>` เช่น `members:read`, `members:edit_scoped`, `members:transfer_care`, `faith:read`, `faith:edit`, `members:export` |
| `Is_Allowed` | Boolean | Required | อนุญาตหรือไม่ | — | Default = `FALSE` (Deny-by-default) |

### Sheet 1.6: `06_Sys_Sequences`
> ตารางคุมตัวเลขรันต่อเนื่องสำหรับรหัสสมาชิก `MYYMM-0000` (ป้องกันเลขซ้ำ 100%)

| ชื่อฟิลด์ | Data Type | Req / Opt | ความหมาย | ความสัมพันธ์ (Reference) | กฎการใช้งาน (Business & Validation Rules) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `Sequence_Key` | String | Required | คีย์แยกปี ค.ศ. | **PK** | รูปแบบ `MEM_YYYY` เช่น `MEM_2022`, `MEM_2026` (Reset อัตโนมัติเมื่อขึ้นปีใหม่) |
| `Current_Value` | Integer | Required | เลขลำดับล่าสุดที่ออกไปแล้ว | — | เริ่มที่ `0` เมื่อขึ้นปีใหม่ (หรือเลขสูงสุดของปีนั้นหลัง Migration); อัปเดตภายใต้ `LockService` เท่านั้น |
| `Updated_At` | DateTime | Required | เวลาที่ออกเลขล่าสุด | — | อัตโนมัติ |

### Sheet 1.7: `07_Sys_Audit_Logs`
> บันทึกประวัติการใช้งานสำคัญเพื่อความปลอดภัยและการตรวจสอบตาม PDPA (Append-Only — ห้ามแก้ไขหรือลบ)

| ชื่อฟิลด์ | Data Type | Req / Opt | ความหมาย | ความสัมพันธ์ (Reference) | กฎการใช้งาน (Business & Validation Rules) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `Log_ID` | UUID | Required | รหัสบันทึก | **PK** | สร้างอัตโนมัติ |
| `Timestamp` | DateTime | Required | วันเวลาที่เกิดเหตุการณ์ | — | เวลาเซิร์ฟเวอร์ GAS |
| `Actor_User_ID` | UUID | Optional | ผู้กระทำ | **FK** → `02_Sys_Users.User_ID` | ว่างได้กรณีคำขอที่ไม่ผ่าน Auth (บันทึกความพยายามเข้าถึงผิดพลาด) |
| `Action` | String | Required | ประเภทเหตุการณ์ | — | เช่น `AUTH_LOGIN`, `AUTH_DENIED`, `MEMBER_CREATE`, `FAITH_READ`, `CARE_TRANSFER`, `DATA_EXPORT`, `PDPA_ANONYMIZE` |
| `Target_Sheet` | String | Optional | ชื่อ Sheet เป้าหมาย | — | เช่น `01_Members`, `03_Faith_Profile` |
| `Target_ID` | String | Optional | Internal ID ของข้อมูลที่ถูกกระทำ | — | เก็บ **Internal ID** (`Person_ID` / `User_ID` / `TRN_ID`) เสมอ เพื่อให้ไล่ประวัติต่อเนื่องตั้งแต่เป็น Visitor ถึง Member |
| `Result` | Enum | Required | ผลลัพธ์ | — | `SUCCESS` / `DENIED` / `ERROR` |
| `Detail_JSON` | JSON String | Optional | รายละเอียดประกอบ | — | ใส่ `M_ID` ไว้ที่นี่เพื่ออ่านง่าย; ห้ามเก็บข้อมูลอ่อนไหวดิบ (เช่น เนื้อหา `Faith_Note`) ลงใน Log เก็บเฉพาะชื่อฟิลด์ที่เปลี่ยน |

### Sheet 1.8: `08_Reference_Tables`
> ตารางค่ามาตรฐานกลาง (Master Dropdowns) ใช้ร่วมกันทุกแอปเพื่อป้องกันค่าสะกดไม่ตรงกัน

| ชื่อฟิลด์ | Data Type | Req / Opt | ความหมาย | ความสัมพันธ์ (Reference) | กฎการใช้งาน (Business & Validation Rules) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `Ref_ID` | String | Required | รหัสแถวมาตรฐาน | **PK** | Unique เช่น `REF_0001` |
| `Ref_Category` | String | Required | หมวดหมู่ข้อมูล | — | เช่น `Gender`, `NxLife_Status`, `NxBkk_Status`, `Church_Code` *(ห้ามขึ้นต้นด้วย `(`)*, `Send_Status`, `Source_Code`, `Interaction_Type`, `Care_Type`, `Care_Status`, `Leadership_Role`, `Mentor_Level` |
| `Ref_Code` | String | Required | โค้ดค่าที่เก็บจริงในฐานข้อมูล | Unique ต่อ `Ref_Category` | ห้ามเปลี่ยนเมื่อมีข้อมูลอ้างอิงแล้ว (เช่น `Family`, `Friends`, `NCF`, `NCF-RTN`) |
| `Ref_Name_TH` | String | Required | ชื่อแสดงภาษาไทย | — | แก้ไขคำแสดงผลได้โดยไม่กระทบข้อมูลเดิม |
| `Ref_Name_EN` | String | Optional | ชื่อแสดงภาษาอังกฤษ | — | ใช้แสดงผลเสริมหรือในระบบ |
| `Sort_Order` | Integer | Required | ลำดับใน Dropdown | — | เรียงจากน้อยไปมาก |
| `Is_Active` | Boolean | Required | เปิดให้เลือกในฟอร์มหรือไม่ | — | หากเลิกใช้ให้ตั้ง `FALSE` (ห้ามลบ เพื่อรักษาข้อมูลเก่า) |

---

# WORKBOOK 2: `NxLife_Core_Members` (9 Sheets)
> เจ้าของไฟล์: บัญชี NxLife Gmail กลาง | หน้าที่: ศูนย์กลางตัวตนและข้อมูลสมาชิก (~450 คน) รองรับการเชื่อมโยงจากทุกแอปผ่าน `Person_ID`

### Sheet 2.1: `01_Members`
> ข้อมูลหลักของสมาชิก 1 แถวต่อ 1 คน รวมช่องทางติดต่อ แคร์ปัจจุบัน และสถานภาพปัจจุบัน (26 คอลัมน์; ไม่มี `Family_ID`, `LINE_Display_Name`, `LINE_ID`, `LINE_User_ID`, `Contact_Channel`)

| ชื่อฟิลด์ | Data Type | Req / Opt | ความหมาย | ความสัมพันธ์ (Reference) | กฎการใช้งาน (Business & Validation Rules) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `Person_ID` | UUID | Required | รหัสประจำตัวกลางถาวร (Internal System ID) | **PK** | ใช้เชื่อมโยงภายในระบบเท่านั้น; **ห้ามแสดงบน UI ปกติ** (แสดงเฉพาะหน้า Admin/Dev); คงเดิมตลอดชีพ (ใช้ `Person_ID` เดิมจาก `Visitor` หาก Convert มา) |
| `M_ID` | String (Text) | Required | รหัสสมาชิกทางการ (Business ID: `MYYMM-0000`) | Unique | รหัสหลักสำหรับผู้ใช้งานบน Frontend, ค้นหา, Dropdown, Filter, Reports และ Export; รูปแบบ `^M\d{2}(0[1-9]\|1[0-2])-\d{4}$` (ค.ศ., รันต่อเนื่องทั้งปี, Reset 1 ม.ค., ห้ามซ้ำ, ใช้กับ `Kids` ด้วย, `Bye` กลับมาใช้รหัสเดิม) |
| `First_Name` | String | Required | ชื่อจริง | — | ตัดช่องว่างหน้า-หลังอัตโนมัติ |
| `Last_Name` | String | Required | นามสกุล | — | ตัดช่องว่างหน้า-หลังอัตโนมัติ |
| `Nickname` | String | Optional | ชื่อเล่น | — | ใช้ช่วยค้นหาและ Auto-fill ในทุกแอป |
| `Gender` | String | Optional | เพศ | Ref `08_Reference_Tables` (`Gender`) | เลือกจาก Dropdown มาตรฐาน |
| `Birth_Date` | Date | Optional | วันเกิด | — | รูปแบบ `YYYY-MM-DD` (ค.ศ.) |
| `Profile_Image_File_ID` | String | Optional | รหัสไฟล์รูปโปรไฟล์บน Google Drive | Ref Google Drive File ID | เก็บเฉพาะ File ID; ระบบแปลงเป็นลิงก์ `lh3` ตอนแสดงผล (ควรบีบอัด < 150 KB) |
| `Source_Code` | String | Optional | แหล่งที่มาของสมาชิก | Ref `08_Reference_Tables` (`Source_Code`) | ยุบจาก `Source_Code` + `Source` เดิม (เช่น Alpha, สื่อ, ญาติ, พี่น้อง) |
| `Source_Detail` | String | Optional | รายละเอียดแหล่งที่มาเพิ่มเติม | — | เช่น ชื่อผู้ชวน หรือรายละเอียดโครงการ |
| `NxLife_Status` | Enum | Required | สถานภาพปัจจุบันใน NxLife | Ref `08_Reference_Tables` (`NxLife_Status`) | `Friends` (มีโบสถ์อื่น ไม่ต้องอภิบาล) / `Family` (สมาชิก NxLife ต้องอภิบาล) / `Kids` / `Bye` |
| `Current_Care_ID` | String | Required | รหัสแคร์ปัจจุบัน | **FK** → `04_Care_Groups.Care_ID` | การันตีโครงสร้าง "1 คน 1 แคร์ปัจจุบัน"; Default = `CARE_UNASSIGNED` (`ยังไม่กำหนดแคร์`); แก้ไขได้เฉพาะ Admin คู่กับการบันทึกแถวประวัติลง `06_Care_History` |
| `NxBkk_Status` | Enum | Optional | สถานะขึ้นทะเบียน Nexus Bangkok | Ref `08_Reference_Tables` (`NxBkk_Status`) | `Y` / `N` |
| `Church_Code` | String | Optional | รหัสกลุ่มคริสตจักรที่สังกัด | Ref `08_Reference_Tables` (`Church_Code`) | ใช้จัดกลุ่มคริสตจักร (ห้ามขึ้นต้นด้วย `(`); **ข้อมูลใหม่จากฟอร์มที่ยังไม่จัดกลุ่ม** ให้ใส่ค่า `(` + `Church_Affiliation` + `)` เพื่อให้ทีมงานกรองรายการรอจัดกลุ่มได้ |
| `Church_Affiliation` | String | Optional | คริสตจักรที่สังกัด (ข้อความจากฟอร์ม) | — | ชื่อคริสตจักร-สาขาที่กรอกมาจากฟอร์ม |
| `Send_Status` | Enum | Optional | สถานะการส่งออกล่าสุด | Ref `08_Reference_Tables` (`Send_Status`) | `NCF` / `NCF-RTN` / `OTH` / `OTH-RTN` (ทำ `Send` ได้เฉพาะ `Family`; หลังส่งออก `NxLife_Status` เป็น `Friends` หรือ `Bye`) |
| `Email` | String | Optional | อีเมลติดต่อ | — | ตรวจรูปแบบอีเมลเมื่อมีค่า |
| `Phone` | String (Text) | Optional | เบอร์โทรศัพท์หลัก | — | เก็บเป็น Plain Text เพื่อรักษาเลข `0` นำหน้า |
| `Member_Note` | String | Optional | หมายเหตุทั่วไปเกี่ยวกับสมาชิก | — | ใช้บันทึกข้อมูลเสริมทั่วไป/ครอบครัวแทนการเพิ่มคอลัมน์เฉพาะ (ห้ามใส่ข้อมูลอภิบาลลับระดับ Care Update) |
| `PDPA_Consent_At` | DateTime | Optional | วันเวลาที่สมาชิกยินยอม PDPA | — | บันทึกเมื่อสมาชิกให้ความยินยอมเก็บข้อมูลส่วนบุคคลและความเชื่อ |
| `PDPA_Consent_Version` | String | Optional | เวอร์ชันเอกสารยินยอม PDPA | — | เช่น `v1.0` |
| `Created_At` | DateTime | Required | วันที่สร้างข้อมูล | — | อัตโนมัติ |
| `Created_By` | UUID | Required | ผู้สร้างข้อมูล (`User_ID`) | **FK** → `02_Sys_Users.User_ID` | อัตโนมัติจาก Session |
| `Updated_At` | DateTime | Required | วันที่แก้ไขล่าสุด | — | อัตโนมัติ |
| `Updated_By` | UUID | Required | ผู้แก้ไขล่าสุด (`User_ID`) | **FK** → `02_Sys_Users.User_ID` | อัตโนมัติจาก Session |
| `Deleted_At` | DateTime | Optional | วันที่ซ่อน/ลบข้อมูล (Soft Delete) | — | ว่าง = Active; มีค่า = ถูก Soft Delete |

### Sheet 2.2: `02_Addresses`
> ที่อยู่สมาชิกแบบเก็บประวัติ (แสดงผลเฉพาะแถวที่ `Is_Current = TRUE` แยกตาม `Address_Type`)

| ชื่อฟิลด์ | Data Type | Req / Opt | ความหมาย | ความสัมพันธ์ (Reference) | กฎการใช้งาน (Business & Validation Rules) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `TRN_ID` | UUID / String | Required | รหัสรายการที่อยู่ | **PK** | Unique |
| `Person_ID` | UUID | Required | รหัสบุคคลเจ้าของที่อยู่ | **FK** → `01_Members.Person_ID` | ใช้เชื่อมโยงหลัก (ดึง `M_ID`/ชื่อผ่าน `PersonResolver`) |
| `Address_Type` | String | Required | ประเภทที่อยู่ | — | เช่น `Home` / `Shipping` |
| `Address_Line` | String | Required | บ้านเลขที่/หมู่บ้าน/ซอย/ถนน | — | รายละเอียดที่อยู่ |
| `Subdistrict` | String | Optional | แขวง / ตำบล | — | — |
| `District` | String | Optional | เขต / อำเภอ | — | — |
| `Province_Code` | String | Optional | รหัสจังหวัด | — | เก็บเป็น Text/มาตรฐานรหัสจังหวัด |
| `Postal_Code` | String (Text) | Optional | รหัสไปรษณีย์ | — | เก็บเป็น Plain Text (5 หลักสำหรับไทย) |
| `Country_Code` | String | Optional | รหัสประเทศ | — | ISO-2 เช่น `TH` |
| `Contact_Phone` | String (Text) | Optional | เบอร์ติดต่อสำหรับที่อยู่นี้ | — | Plain Text |
| `Is_Current` | Boolean | Required | เป็นที่อยู่ปัจจุบันหรือไม่ | — | **กฎเหล็ก:** ต่อ 1 `Person_ID` + 1 `Address_Type` มี `Is_Current = TRUE` ได้ **เพียง 1 แถว**; หน้า App ใช้ `Is_Current = TRUE` เป็นตัวแสดงผล (ไม่ใช้แค่เรียง `Updated_At` ล่าสุด) |
| `Created_At` | DateTime | Required | วันที่สร้างรายการที่อยู่ | — | อัตโนมัติเมื่อสร้างแถวใหม่ |
| `Updated_At` | DateTime | Required | วันที่แก้ไขล่าสุด | — | อัปเดตเมื่อแก้ไขที่อยู่ |
| `Updated_By` | UUID | Required | ผู้แก้ไขล่าสุด (`User_ID`) | **FK** → `02_Sys_Users.User_ID` | อัตโนมัติจาก Session |
| `Deleted_At` | DateTime | Optional | วันที่ลบข้อมูล (Soft Delete) | — | ว่าง = Active |

> **กติกาการทำงานของ `02_Addresses`:**
> - **แก้ไขคำผิด / เบอร์โทรในที่อยู่ปัจจุบัน:** อัปเดตทับแถวที่ `Is_Current = TRUE` เดิม *(ไม่สร้างแถวประวัติขยะ)*
> - **บันทึกการย้ายที่อยู่ใหม่:** ปรับแถวเดิมเป็น `Is_Current = FALSE` แล้วเพิ่มแถวใหม่เป็น `Is_Current = TRUE`
> - **PDPA Erasure / Anonymize:** หากมีคำขอลบข้อมูลตามสิทธิ์ PDPA ระบบต้องล้างข้อมูลส่วนตัวทั้งแถวปัจจุบันและแถวประวัติทั้งหมดของ `Person_ID` นั้น

### Sheet 2.3: `03_Faith_Profile` *(API-Restricted — ข้อมูลส่วนบุคคลอ่อนไหว PDPA มาตรา 26)*
> ข้อมูลด้านความเชื่อของสมาชิก เก็บ 1 แถวต่อ 1 คน อยู่ในไฟล์ `NxLife_Core_Members` (ตามมติ 2B) แต่ API บังคับตรวจสิทธิ์ `faith:read` / `faith:edit` และบันทึก Audit Log ทุกครั้ง

| ชื่อฟิลด์ | Data Type | Req / Opt | ความหมาย | ความสัมพันธ์ (Reference) | กฎการใช้งาน (Business & Validation Rules) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `TRN_ID` | UUID / String | Required | รหัสรายการ | **PK** | Unique |
| `Person_ID` | UUID | Required | รหัสบุคคล | **FK** → `01_Members.Person_ID` | Unique (1 คนมี 1 โปรไฟล์ความเชื่อ; ดึง `M_ID`/ชื่อผ่าน `PersonResolver`) |
| `Mentor_Person_ID` | UUID | Optional | รหัสบุคคลของพี่เลี้ยงปัจจุบัน | **FK** → `01_Members.Person_ID` | เก็บพี่เลี้ยงปัจจุบันทีละ 1 คน (ไม่เก็บประวัติเปลี่ยนพี่เลี้ยง) |
| `Believe_Period` | String | Optional | ช่วงเวลาที่ตัดสินใจเชื่อ | — | Text อิสระ ไม่บังคับวันเดือนปีเป๊ะ (เช่น `ม.1`, `ปี 2015`, `ประมาณ 10 ปีก่อน`) |
| `Baptism_Period` | String | Optional | ช่วงเวลาที่รับบัพติศมาในน้ำ | — | Text อิสระ (เช่น `ม.ปลาย`, `ปี 2020`, `ช่วงเดือนธันวาคม`) |
| `OldChurch_Name` | String | Optional | คริสตจักรเดิม | — | Text |
| `Interest` | String | Optional | ความสนใจของสมาชิก | — | รับจากใบสมัครและทีมงานเพิ่มเติมภายหลังได้ |
| `Faith_Note` | String | Optional | บันทึกเพิ่มเติมด้านความเชื่อ | — | ข้อมูลอ่อนไหว จำกัดสิทธิ์อ่าน/แก้ไขที่ API |
| `Updated_At` | DateTime | Required | วันที่แก้ไขล่าสุด | — | อัตโนมัติ |
| `Updated_By` | UUID | Required | ผู้แก้ไขล่าสุด (`User_ID`) | **FK** → `02_Sys_Users.User_ID` | อัตโนมัติ |

### Sheet 2.4: `04_Care_Groups`
> โครงสร้างการดูแล **3 Groups → หลาย Care** รวมถึงกลุ่มพิเศษ (`IndyCare`, `ยังไม่กำหนดแคร์`, `ไม่มีแคร์`, `Kids Care`) และ **ไม่มีผู้ช่วยหัวหน้าแคร์ (Co-Leader)**

| ชื่อฟิลด์ | Data Type | Req / Opt | ความหมาย | ความสัมพันธ์ (Reference) | กฎการใช้งาน (Business & Validation Rules) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `Care_ID` | String | Required | รหัส Group หรือ Care | **PK** | Unique เช่น `GRP_01`, `CARE_001`, `CARE_UNASSIGNED`, `CARE_INDY`, `CARE_KIDS` |
| `Unit_Type` | Enum | Required | ระดับหน่วย | — | `GROUP` (3 Groups ระดับบน) / `CARE` (กลุ่มแคร์ระดับล่าง) |
| `Care_Type` | Enum | Required | ประเภทกลุ่ม | Ref `08_Reference_Tables` (`Care_Type`) | `REGULAR` (แคร์อภิบาลปกติ) / `KIDS` / `INDY` / `UNASSIGNED` (Default) / `NONE` — ใช้แยกนับในรายงาน/Dashboard |
| `Parent_Care` | String | Conditional | รหัสกลุ่มแม่ (Group) | **Self-FK** → `04_Care_Groups.Care_ID` | ว่างเมื่อ `Unit_Type = GROUP`; อ้างอิง 1 ใน 3 Group เมื่อเป็น `CARE` ปกติ |
| `Care_Name` | String | Required | ชื่อ Group / Care | — | เช่น ชื่อแคร์, `IndyCare`, `ยังไม่กำหนดแคร์` |
| `Leader_Person_ID` | UUID | Conditional | รหัสบุคคลของหัวหน้าหลัก | **FK** → `01_Members.Person_ID` | 1 Care มีหัวหน้าหลักเพียง 1 คน (ไม่มี Co-Leader); ว่างได้สำหรับกลุ่มพิเศษ (ดึง `M_ID`/ชื่อผ่าน `PersonResolver`) |
| `Care_Description` | String | Optional | รายละเอียดกลุ่ม | — | เช่น วันเวลาประชุม หรือลักษณะกลุ่ม |
| `Care_Status` | String | Required | สถานภาพกลุ่ม | Ref `08_Reference_Tables` (`Care_Status`) | เช่น เปิดรับสมาชิก / ปิดชั่วคราว |
| `Is_Active` | Boolean | Required | เปิดใช้งานหรือไม่ | — | `TRUE` / `FALSE` |
| `Created_At` | DateTime | Required | วันที่สร้างกลุ่ม | — | อัตโนมัติ |
| `Updated_At` | DateTime | Required | วันที่แก้ไขล่าสุด | — | อัตโนมัติ |
| `Updated_By` | UUID | Required | ผู้แก้ไขล่าสุด (`User_ID`) | **FK** → `02_Sys_Users.User_ID` | อัตโนมัติจาก Session |

### Sheet 2.5: `05_Leadership_Roles`
> ประวัติการแต่งตั้งบทบาทผู้นำ (แยกอิสระจากสิทธิ์ Login `02_Sys_Users`; 1 คนมีหลายบทบาทได้; ใช้เช็กเกณฑ์ Qualify หลักสูตร Leader ใน `Training`)

| ชื่อฟิลด์ | Data Type | Req / Opt | ความหมาย | ความสัมพันธ์ (Reference) | กฎการใช้งาน (Business & Validation Rules) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `TRN_ID` | UUID / String | Required | รหัสรายการแต่งตั้งบทบาท | **PK** | Unique (มาตรฐาน `TRN_ID` เดียวกันทุกตารางลูก) |
| `Person_ID` | UUID | Required | รหัสบุคคลผู้ดำรงตำแหน่ง | **FK** → `01_Members.Person_ID` | 1 คนมีได้หลายแถวตามการแต่งตั้ง (ดึง `M_ID`/ชื่อผ่าน `PersonResolver`) |
| `Role_Type` | String | Required | ประเภทบทบาท | Ref `08_Reference_Tables` (`Leadership_Role`) | เช่น อภิบาล, พี่เลี้ยง, พันธกิจ |
| `Role_Level` | Enum | Required | ระดับผู้นำ | Ref `08_Reference_Tables` (`Mentor_Level`) | `Mentor` / `CL` / `GL` / `Pastor` |
| `Start_Date` | Date | Required | วันที่เริ่มดำรงบทบาท | — | `YYYY-MM-DD` |
| `End_Date` | Date | Optional | วันที่สิ้นสุดบทบาท | — | ว่าง = ยังดำรงตำแหน่งอยู่ |
| `Is_Active` | Boolean | Required | ยังดำรงบทบาทหรือไม่ | — | หากมี `End_Date` ที่ผ่านมาแล้วต้องเป็น `FALSE` |
| `Role_Note` | String | Optional | หมายเหตุการแต่งตั้ง | — | — |
| `Updated_At` | DateTime | Required | วันที่แก้ไขล่าสุด | — | อัตโนมัติ |
| `Updated_By` | UUID | Required | ผู้แก้ไขล่าสุด (`User_ID`) | **FK** → `02_Sys_Users.User_ID` | อัตโนมัติจาก Session |

### Sheet 2.6: `06_Care_History` *(เปลี่ยนชื่อจาก `06_Care_Members`)*
> บันทึกประวัติการเข้าแคร์ ย้ายแคร์ ออกจากแคร์ และเปลี่ยนบทบาทในแคร์ (รองรับทั้ง **Members** และ **Visitors** ผ่าน `Person_ID`; **แคร์ปัจจุบันเก็บที่ `01_Members.Current_Care_ID` และ `Visitors.Current_Care_ID` ในอนาคต**)

| ชื่อฟิลด์ | Data Type | Req / Opt | ความหมาย | ความสัมพันธ์ (Reference) | กฎการใช้งาน (Business & Validation Rules) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `TRN_ID` | UUID / String | Required | รหัสรายการประวัติแคร์ | **PK** | Unique (มาตรฐาน `TRN_ID` เดียวกันทุกตารางลูก) |
| `Person_ID` | UUID | Required | รหัสบุคคล (Member หรือ Visitor) | **FK** → `01_Members.Person_ID` *(หรือ `Visitors`)* | ใช้ `PersonResolver` แสดง `M_ID` / ชื่อ / `[Visitor]` บน Frontend |
| `Event_Type` | Enum | Required | ประเภทเหตุการณ์ | — | `JOIN` (เข้าแคร์) / `TRANSFER` (ย้ายแคร์) / `REMOVE` (นำออกจากแคร์) / `ROLE_CHANGE` (เปลี่ยนบทบาท) |
| `From_Care_ID` | String | Conditional | รหัสแคร์ต้นทาง | **FK** → `04_Care_Groups.Care_ID` | ว่างได้เมื่อ `Event_Type = JOIN` ครั้งแรก; Required เมื่อ `TRANSFER` / `REMOVE` |
| `To_Care_ID` | String | Conditional | รหัสแคร์ปลายทาง | **FK** → `04_Care_Groups.Care_ID` | Required เมื่อ `JOIN` / `TRANSFER` / `ROLE_CHANGE`; ว่างหรือ `CARE_NONE`/`CARE_UNASSIGNED` เมื่อ `REMOVE` |
| `Effective_Date` | Date | Required | วันที่มีผล | — | `YYYY-MM-DD` |
| `Member_Role` | String | Optional | บทบาทในกลุ่มแคร์ | — | เช่น `Leader` / `Member` / `Visitor` *(ไม่มี Co-Leader)* |
| `Reason` | String | Optional | เหตุผล / คำอธิบายการย้ายหรือเปลี่ยนแปลง | — | ช่วยให้ Admin/ผู้ดูแลตรวจสอบที่มาการย้ายแคร์ย้อนหลังได้ |
| `Created_By` | UUID | Required | ผู้บันทึก/ย้ายกลุ่ม (`User_ID`) | **FK** → `02_Sys_Users.User_ID` | อัตโนมัติ (เฉพาะ Admin เท่านั้น) |
| `Created_At` | DateTime | Required | วันที่บันทึก | — | อัตโนมัติ (Append-Only — ห้ามแก้ย้อนหลัง) |

> **Atomic Update Rule (`LockService`):** เมื่อ Admin ทำรายการเข้า/ย้าย/ออกจากแคร์ Backend ต้อง (1) อัปเดต `01_Members.Current_Care_ID` (หรือ `Visitors.Current_Care_ID`) และ (2) เพิ่มประวัติ 1 แถวลง `06_Care_History` พร้อม `Reason` ใน Transaction เดียวกัน เพื่อการันตี "1 คน 1 แคร์ปัจจุบัน" 100%

### Sheet 2.7: `07_Send_History`
> ประวัติการส่งออก (`SEND`) และการกลับมา (`RETURN`) ทั้งหมด (เฉพาะ `Family` เท่านั้นที่ทำรายการ `SEND` ได้)

| ชื่อฟิลด์ | Data Type | Req / Opt | ความหมาย | ความสัมพันธ์ (Reference) | กฎการใช้งาน (Business & Validation Rules) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `TRN_ID` | UUID / String | Required | รหัสรายการประวัติ | **PK** | Unique (มาตรฐาน `TRN_ID` เดียวกันทุกตารางลูก) |
| `Person_ID` | UUID | Required | รหัสบุคคล | **FK** → `01_Members.Person_ID` | 1 คนมีได้หลายประวัติ (ส่งออก -> กลับมา -> ส่งออก; ต้องเป็นสมาชิกที่เคยมีสถานะ `Family`, ดึง `M_ID` ผ่าน `PersonResolver`) |
| `Event_Type` | Enum | Required | ประเภทเหตุการณ์ | — | `SEND` (ส่งออก) / `RETURN` (กลับมา) |
| `Event_Date` | Date | Required | วันที่ส่งออกหรือกลับมา | — | `YYYY-MM-DD` |
| `Send_Status_Code` | Enum | Required | รหัสสถานะการส่งต่อ | Ref `08_Reference_Tables` (`Send_Status`) | `NCF` / `OTH` (สำหรับ `SEND`), `NCF-RTN` / `OTH-RTN` (สำหรับ `RETURN`) |
| `GotoChurch` | String | Optional | คริสตจักรปลายทางที่ส่งไป | — | Required เมื่อ `Event_Type = SEND` |
| `Result_NxLife_Status` | Enum | Required | สถานภาพ NxLife หลังเกิดเหตุการณ์ | — | หลัง `SEND` ต้องเป็น `Friends` หรือ `Bye`; หลัง `RETURN` เป็น `Friends` หรือ `Family` |
| `Memo` | String | Optional | บันทึกเพิ่มเติม | — | — |
| `Created_By` | UUID | Required | ผู้บันทึก (`User_ID`) | **FK** → `02_Sys_Users.User_ID` | อัตโนมัติ |
| `Created_At` | DateTime | Required | วันที่บันทึก | — | อัตโนมัติ |
| `Updated_At` | DateTime | Required | วันที่แก้ไขล่าสุด | — | อัตโนมัติ |

> **Atomic Rule (`Send → Bye` + Confirmation):** ก่อนบันทึก `SEND` ที่ทำให้ `Result_NxLife_Status = Bye` หน้าจอต้องแสดง **Confirmation Dialog ยืนยันชัดเจน** ว่าจะมีผลปรับ `Current_Care_ID` เป็น `CARE_NONE` และบันทึก `REMOVE` ใน `06_Care_History` เมื่อ Admin ยืนยันแล้ว Backend จะทำงานทั้ง 3 ขั้นตอนพร้อมกันภายใต้ `LockService`: (1) อัปเดต `01_Members` (`NxLife_Status = Bye`, `Send_Status`, `Current_Care_ID = CARE_NONE`), (2) เพิ่มแถว `SEND` ใน `07_Send_History`, และ (3) เพิ่มแถว `REMOVE` (`From_Care_ID` = แคร์เดิม → `To_Care_ID = CARE_NONE`) ใน `06_Care_History`

### Sheet 2.8: `08_Member_Interactions`
> บันทึกการติดต่อประสานงานทั่วไป (เช่น สอบถามข้อมูล, ส่งข่าวกิจกรรม, ติดตามสมัคร — **ไม่ใช่** `Care Update` ที่อ่อนไหว PDPA)

| ชื่อฟิลด์ | Data Type | Req / Opt | ความหมาย | ความสัมพันธ์ (Reference) | กฎการใช้งาน (Business & Validation Rules) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `TRN_ID` | UUID / String | Required | รหัสรายการติดต่อ | **PK** | Unique (มาตรฐาน `TRN_ID` เดียวกันทุกตารางลูก) |
| `Person_ID` | UUID | Required | รหัสบุคคล | **FK** → `01_Members.Person_ID` *(หรือ `Visitors`)* | รองรับทั้ง Member และ Visitor (ดึง `M_ID`/ชื่อผ่าน `PersonResolver`) |
| `Interaction_Date` | DateTime | Required | วันเวลาที่ติดต่อ | — | ISO-8601 |
| `Interaction_Type` | String | Required | ประเภทการติดต่อ | Ref `08_Reference_Tables` (`Interaction_Type`) | เลือกจาก Dropdown มาตรฐาน |
| `Note_Content` | String | Required | รายละเอียดการติดต่อ | — | ข้อความทั่วไป ห้ามใส่บันทึกอภิบาลลับระดับ Care Update |
| `Note_Tag` | String | Optional | ป้ายกำกับสำหรับค้นหา | — | เช่น `Event`, `Followup`, `Register` |
| `Attachment_Drive_ID` | String | Optional | รหัสไฟล์แนบบน Google Drive | Ref Google Drive File ID | เก็บเฉพาะ File ID |
| `Created_By` | UUID | Required | ผู้บันทึก (`User_ID`) | **FK** → `02_Sys_Users.User_ID` | อัตโนมัติ |
| `Created_At` | DateTime | Required | วันที่สร้างบันทึก | — | อัตโนมัติ |
| `Updated_By` | UUID | Required | ผู้แก้ไขล่าสุด (`User_ID`) | **FK** → `02_Sys_Users.User_ID` | อัตโนมัติ |
| `Updated_At` | DateTime | Required | วันที่แก้ไขล่าสุด | — | อัตโนมัติ |
| `Deleted_At` | DateTime | Optional | วันที่ลบข้อมูล (Soft Delete) | — | ว่าง = Active |

### Sheet 2.9: `09_Line_Profiles`
> ศูนย์กลางข้อมูลบัญชี LINE จาก LINE OA / LINE LIFF (1 คน 1 รายการ — **ใช้ `Person_ID` เป็น PK**; รองรับทั้ง **Members** และ **Visitors**; ไม่มีคอลัมน์สูตรพรีวิว `Image`)

| ชื่อฟิลด์ | Data Type | Req / Opt | ความหมาย | ความสัมพันธ์ (Reference) | กฎการใช้งาน (Business & Validation Rules) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `Person_ID` | UUID | Required | รหัสบุคคลที่ผูกกับ LINE นี้ | **PK / FK** → `01_Members.Person_ID` *(หรือ `Visitors`)* | **1 คนมีได้ 1 รายการ**; ใช้เชื่อมตัวตนกลาง (ตอนเข้า Zoom ผ่าน LINE LIFF ถ้ายังไม่มี `M_ID` จะผูก `Person_ID` ของ Visitor ทันที) |
| `LINE_User_ID` | String | Required | `LineUserID` จาก LINE (`U...`) | Unique | Key สำหรับจับคู่ LINE LIFF อัตโนมัติ ห้ามซ้ำ (หากเปลี่ยนบัญชี LINE ให้อัปเดตทับแถว `Person_ID` เดิม) |
| `Display_Name` | String | Optional | `DisplayName` ชื่อแสดงบน LINE | — | แหล่งข้อมูลเดียวสำหรับชื่อแสดงบน LINE (ไม่เก็บซ้ำใน `01_Members`) |
| `Profile_Picture` | String (URL) | Optional | `ProfilePicture` URL รูปโปรไฟล์ LINE | — | ลิงก์รูปจาก LINE CDN |
| `Status_Message` | String | Optional | `StatusMessage` ข้อความสถานะบน LINE | — | อัปเดตซิงก์จาก LINE Profile ได้ |
| `Line_Register_Name` | String | Optional | `LineRegisterName` ชื่อที่ใช้ลงทะเบียนผ่าน LINE | — | เก็บชื่อที่ผู้ใช้กรอกตอนลงทะเบียนครั้งแรกผ่าน LINE |
| `Last_Synced_At` | DateTime | Optional | เวลาซิงก์ข้อมูลจาก LINE ล่าสุด | — | อัปเดตทุกครั้งที่ผู้ใช้เปิด LINE LIFF |
| `Updated_At` | DateTime | Required | วันที่แก้ไขล่าสุด | — | อัตโนมัติ |
