# Nexus Soft 3D Design System

แนวทางการออกแบบ UI สำหรับทุกแอปใน **NxLife Digital Platform** (รองรับ Light Mode และ Dark Mode ตั้งแต่วันแรก)

## Core Aesthetic
- Soft 3D Neumorphism + Claymorphism + Glassmorphism + Modern Dashboard UI
- Raised cards, soft inset inputs, subtle frosted glass headers/modals, rounded corners
- จำกัด `backdrop-filter` เฉพาะ Header/Overlay/Modal เพื่อความลื่นไหลบนมือถือและแท็บเล็ต
- รองรับ **7 UI States** ครบทุกคอมโพเนนต์: `Loading`, `Empty`, `Error`, `Success`, `Hover`, `Active`, `Disabled`

## Color Palette (Light & Dark Mode)
Tokens ทั้งหมดถูกกำหนดไว้ที่ `packages/design-system/src/tokens.css` (ห้ามเขียนค่า Hex ตรง ๆ ในโค้ดหน้าแอป)

- **Brand Core (Confirmed):** Deep Navy `#233B52`, Slate Blue Gray `#536F83`, Mist Blue Gray `#D7E3E8`, Soft Blue Gray `#C4D5DC`, Muted Teal `#55AEB1`, Mint `#83C9C2`, Dusty Lavender `#A5A2C6`
- **Extended Status (Soft Pastel/Muted):** Deep Mint (Success), Muted Amber (Warning), Dusty Rose (Error), Muted Steel (Info)
- **Dark Mode:** Midnight Navy `#162534` canvas, Deep Navy `#233B52` elevated surfaces, Mist White `#EBF2F5` primary ink
