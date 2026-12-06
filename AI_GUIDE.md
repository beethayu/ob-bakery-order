# AI_GUIDE.md — แผนที่โครงสร้างเว็บหน้าบ้าน OB Homemade Bakery (Order Storefront + Firebase)

> **วิธีใช้เพื่อประหยัดโทเคนเวลาสั่ง AI แก้หรือรีวิวงาน:**
> แนบเฉพาะ **`AI_GUIDE.md` + ไฟล์ที่ต้องการแก้ 1-2 ไฟล์** (เช่น จะแก้ราคาส่งแค่ `js/data-menu.js`, จะแก้หน้าเช็กสถานะส่งแค่ `js/view-status.js`)

## กฎเหล็กของโปรเจกต์ (Constraints)
1. **ห้ามใส่สูตรขนม ต้นทุน หรือราคาวัตถุดิบลงในโปรเจกต์หน้าบ้านเด็ดขาด** (แยกจากแดชบอร์ดหลังบ้าน 100%)
2. **ห้ามใช้ ES Modules (`import`/`export`) หรือ Build Tool (`npm`/React/Vite)** — ใช้ `<script src="...">` และ Firebase Compat SDK เท่านั้น เพื่อให้เปิดทดสอบผ่าน `file://` ในเครื่องได้และอัปขึ้น GitHub/Vercel ได้ทันที
3. ล็อกปฏิทินสั่งล่วงหน้าอย่างน้อย 2 วัน (`getMinDateStr()`)
4. แยกเส้นทางลูกค้าเก่า (รอร้านยืนยันคิว จ่ายวันรับ) vs ลูกค้าใหม่ (ก๊อปปี้รหัสออเดอร์ + เด้งเข้า `m.me/61552629425846`)

## แผนผังไฟล์
| ไฟล์ | หน้าที่ |
|---|---|
| `index.html` | โครงหน้าหลักและโหลด Firebase Compat SDK + สคริปต์ตามลำดับ |
| `css/style.css` | สไตล์หน้าบ้าน (ฟอนต์ใหญ่ 17px ผู้ใหญ่กดง่าย) |
| `assets/cake-*.jpg` | รูปเค้กจริง 4 รูปของทางร้าน |
| `js/firebase-config.js` | ค่า `FIREBASE_CONFIG` และตัวแปร `db` (Firestore) |
| `js/data-menu.js` | `SHOP_INFO`, `GALLERY_PHOTOS`, `MENU_ITEMS` (ราคาขายปีใหม่ 2027) |
| `js/state.js` | ตัวแปร state, helper (`getMinDateStr`, `formatThaiDate`, `fmt`, `esc`), `localStorage` |
| `js/order-service.js` | ส่งออเดอร์ขึ้น Firestore (`saveOrderToCloud`), ฟังสถานะเรียลไทม์ (`listenOrderLive`), ค้นหา (`searchOrdersFromCloud`) |
| `js/view-shop.js` | หน้าเลือกเมนูและขนาด |
| `js/view-checkout.js` | หน้าตะกร้า + ฟอร์มกรอกข้อมูล + ปุ่มส่งออเดอร์ |
| `js/view-done.js` | หน้าสรุปรหัสออเดอร์ + ปุ่มก๊อปปี้เข้าแชท Facebook |
| `js/view-status.js` | หน้าเช็กสถานะออเดอร์จาก Firebase |
| `js/app.js` | ตัวควบคุมการสลับแท็บและแถบตะกร้าด้านล่าง |

## โครงสร้างเอกสารใน Firestore (`collection: "orders"`, Document ID = `code`)
```json
{
  "code": "OB-1220-4821",
  "createdAt": "6/12/2569 15:30:00",
  "createdAtMs": 1796545800000,
  "updatedAtMs": 1796545800000,
  "pickupDate": "2026-12-20",
  "pickupTime": "10:00",
  "topper": "ป้ายสวัสดีปีใหม่ / Happy New Year",
  "note": "",
  "name": "คุณสมชาย",
  "phone": "081-234-5678",
  "phoneClean": "0812345678",
  "fbName": "Somchai Bakery",
  "customerType": "new",
  "status": "รอโอนมัดจำ",
  "importedToKitchen": false,
  "items": [{ "menuId": "coffee_almond", "name": "เค้กกาแฟอัลมอนด์", "sizeLabel": "2 ปอนด์ (7")", "size": 2, "price": 690, "qty": 1 }],
  "total": 690
}
```

## ฟังก์ชันกลางที่เพิ่มใน v3 (รีวิว 6 ธ.ค. 2569)
- `copyText(txt)` / `legacyCopy(txt)` (`state.js`) — ก๊อปปี้ข้อความ มีสำรองสำหรับเบราว์เซอร์ในแอป Facebook/LINE
- `isValidThaiPhone(p)` (`state.js`) — เช็กเบอร์ 9-10 หลัก ขึ้นต้น 0
- `retryOrderMeta` (`state.js`) — จำรหัสออเดอร์ที่ส่งไม่สำเร็จ เพื่อใช้รหัสเดิมตอนกดส่งซ้ำ (กันออเดอร์ซ้ำ)
- `saveOrderToCloud(ord)` ใช้ transaction: **ไม่เขียนทับรหัสที่มีอยู่แล้ว** (คืน `{duplicate:true}` ให้สุ่มใหม่), รอสูงสุด 20 วิ แล้วคืน `{ok:false}`
- ส่งไม่สำเร็จ = **ไม่ขึ้นหน้าสั่งสำเร็จ** เก็บตะกร้าไว้ให้กดส่งใหม่
- `sessionStorage['ob_last_order_code']` — กดเข้าแชท Facebook แล้วย้อนกลับ ยังเห็นหน้าสรุปออเดอร์เดิม

> ⚠️ ตอนเขียน Firestore Security Rules: หน้าบ้านต้องได้สิทธิ์ `get` เอกสารรายตัว (ใช้ใน transaction เช็กรหัสซ้ำ) และ `create` เท่านั้น ห้ามให้ `update/delete`