# OB Bakery — หน้าบ้าน (สั่งเค้กออนไลน์)

อ่านไฟล์นี้ก่อนเริ่มงานทุกครั้ง · ไฟล์นี้ต้องสั้น ≤150 บรรทัด · รายละเอียดโค้ดอยู่ใน AI_GUIDE.md (เปิดเฉพาะส่วนที่ต้องใช้)
ใช้กฎสกิล beethayu-mobile-app (ตอบไทย, ประหยัดโควตา, push เอง, เช็ก deploy ก่อนบอกเสร็จ)

## ภาพรวม
- เครื่องนี้: gh อยู่ที่ C:/Users/User/Tools/gh/bin (ล็อกอิน beethayu แล้ว 6 ธ.ค. 69) · ไม่มี Node/Python → ทดสอบหน้าเว็บด้วยเซิร์ฟเวอร์ PowerShell (HttpListener) ที่ localhost
- ร้าน OB Homemade Bakery · โทร 081-378-6050 · แชตเพจ m.me/61552629425846
- repo สาธารณะ beethayu/ob-bakery-order → Vercel deploy อัตโนมัติเมื่อ push main
- หลังบ้านอยู่ repo **Private** beethayu/ob-bakery-dashboard — ห้ามเอาสูตร/ต้นทุนมาไว้ repo นี้เด็ดขาด
- Firestore โปรเจกต์ ob-homemade-bakery · collection `orders` · doc ID = รหัส `OB-MMDD-XXXX`

## กติกาโค้ด
- ไม่ใช้ ES modules / npm / React / Vite · ใช้ `<script src>` + Firebase Compat SDK 10.12.5 (เปิด index.html ตรง ๆ ได้)
- 1 หน้า = 1 ไฟล์ (js/view-*.js) · เมนู/รูป/ข้อมูลร้านอยู่ js/data-menu.js
- ช่องพิมพ์ ≥16px (iPhone ไม่ซูม) · ปุ่มกด ≥44px

## 📌 สถานะล่าสุด (6 ธ.ค. 69)
เสร็จ (v3.1 — เขียนแล้ว ยังไม่ได้ทดสอบกับ Rules จริง):
- เตรียมรับ Security Rules: ส่งออเดอร์ซ้ำ (createdAtMs ตรงกัน) = ถือว่าสำเร็จ ไม่เขียนซ้ำ (Rules ห้ามลูกค้า update)
- ยกเลิกค้นสถานะด้วยเบอร์โทร (ต้องเปิด list ให้ทุกคน ข้อมูลลูกค้าหลุด) → ค้นด้วยรหัสออเดอร์อย่างเดียว
- กฎ iOS 26: meta status-bar-style=default, html/body สีน้ำตาลเท่า theme-color (พื้นครีมอยู่ที่ #appWrap)
- แก้ปุ่มเปิดแชท Facebook ในแอป LINE/FB (deep link fb-messenger:// + สำรอง m.me · banner ใน LINE ให้เปิดด้วย Safari — ยังไม่ได้ทดสอบจริง)
- มัดจำ 50% + กล่องเลขบัญชี (SCB) + ปุ่มก๊อปปี้เลขบัญชี: โชว์เฉพาะหน้าสรุปรหัสหลังสั่ง และหน้าเช็กสถานะที่ "รอโอนมัดจำ" (รวมจาก zip v3 ของผู้ใช้ทีละจุด ไม่ทับไฟล์ — zip สร้างจากเวอร์ชันเก่า) · ตั้ง FAQ ในเพจ Facebook แล้ว (ผู้ใช้ทำเอง)
- ชื่อ Facebook ไม่บังคับแล้ว (เก็บ "" · ข้อความสรุปไม่ขึ้นบรรทัด FB ถ้าว่าง) · จำ ชื่อ/เบอร์/เฟซ ใน localStorage ob_customer_v1 หลังสั่งสำเร็จ (ไม่เลือกลูกค้าเก่าให้อัตโนมัติ)
- ไฟล์ Rules อยู่ที่ repo หลังบ้าน (private) firestore.rules

รอผู้ใช้: วาง Rules ใน Firebase Console แล้วทดสอบสั่งออเดอร์จริงจากมือถือ

ยังไม่ได้ทดสอบของจริง:
- ส่งออเดอร์เข้า Firestore จริงจากมือถือหลังวาง Rules · ปุ่มก๊อปปี้ในแอป Facebook

รอผู้ใช้ตัดสินใจ:
- รูป "ช็อกโกแลตอัลมอนด์" ใช้รูปเดียวกับ "กาแฟอัลมอนด์" (รอรูปจริง) · ฟอนต์ IBM Plex Sans Thai

## รายการรอทำ
1. ⚠️ วาง Rules ก่อน Test mode หมดอายุ (โค้ดหน้าบ้านพร้อมแล้ว)
   - หน้าบ้านต้องได้แค่ `get` + `create` · แก้ saveOrderToCloud: ถ้า doc มีอยู่และ createdAtMs ตรงกัน ให้ถือว่าสำเร็จ ไม่ต้อง set ซ้ำ (rules จะห้าม update)
2. ตัวเช็กเวอร์ชันใหม่อัตโนมัติ (แบบ rai-oy) — Vercel ต้องหาวิธี stamp APP_BUILD
3. พิจารณาฟอนต์ IBM Plex Sans Thai (ตอนนี้ Sarabun) — ถามผู้ใช้ก่อน
