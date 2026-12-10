// สถานะของเว็บหน้าบ้านและฟังก์ชันช่วยเหลือ
const ORDER_STORAGE_KEY = 'ob_bakery_customer_orders_v2';

let currentTab = 'shop'; // 'shop' | 'checkout' | 'done' | 'status'
let selectedOption = {}; // menuId -> optionIndex
let cart = [];
let lastOrder = null;
let isSubmitting = false;
let statusSearchText = '';
let statusCloudResults = null; // null = ยังไม่ค้นหา, [] = ไม่พบ, [...] = พบจาก Firebase
let statusSearching = false;
let activeOrderUnsub = null;
let retryOrderMeta = null; // { code, createdAtMs } เก็บไว้ใช้รหัสเดิมเมื่อกดส่งซ้ำหลังเน็ตหลุด (กันออเดอร์ซ้ำ)

let formState = {
  pickupDate: getMinDateStr(),
  pickupTime: '10:00',
  topper: 'ป้ายสวัสดีปีใหม่ / Happy New Year',
  note: '',
  name: '',
  phone: '',
  fbName: '',
  customerType: 'new', // 'new' | 'regular' | 'org' (org = โรงเรียน/หน่วยงาน → ส่งเข้า Firestore เป็น 'regular' + แท็กใน note)
  deliveryMethod: 'pickup', // 'pickup' | 'delivery'
  deliveryZone: '', // ยังไม่เลือกโซน (ห้ามตั้งค่าเริ่มต้น ไม่งั้นลูกค้าไกลได้ราคาโซนใกล้/ส่งฟรี) · ปักหมุดแล้วระบบเลือกให้
  deliverySlot: DELIVERY_CONFIG.timeSlots[0].id,
  deliveryAddress: '',
  deliveryMap: '',
  addons: {}, // id -> จำนวน (ของแถม FREE_ADDONS + ของเสริม ADDON_ITEMS · ดู addons.js)
  candleDigits: '', // ตัวเลขบนเทียนตัวเลข
  needReceipt: false, // ขอบิลเงินสด (ครู/หน่วยงาน) → ต่อท้ายใน note ตอนส่ง (ไม่สร้าง field ใหม่ กันติด Rules)
  receiptName: ''
};

// จำ ชื่อ + เบอร์ + ชื่อเฟซ ของลูกค้าไว้ในเครื่องเขาเอง (สั่งรอบหน้าไม่ต้องพิมพ์ใหม่)
const CUSTOMER_KEY = 'ob_customer_v1';
function saveCustomerInfo(o) {
  try { localStorage.setItem(CUSTOMER_KEY, JSON.stringify({ name: o.name, phone: o.phone, fbName: o.fbName || '' })); } catch (e) {}
}
(function loadCustomerInfo() {
  try {
    const c = JSON.parse(localStorage.getItem(CUSTOMER_KEY) || 'null');
    if (!c) return;
    formState.name = c.name || '';
    formState.phone = c.phone || '';
    formState.fbName = c.fbName || '';
  } catch (e) {}
})();

function getMinDateStr() {
  const d = new Date();
  d.setDate(d.getDate() + 2);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function formatThaiDate(dateStr) {
  if (!dateStr) return '-';
  const [y, m, d] = dateStr.split('-');
  const months = ['', 'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  return `${Number(d)} ${months[Number(m)]} ${Number(y) + 543}`;
}

function fmt(n) { return Number(n || 0).toLocaleString('th-TH'); }
function esc(s) {
  return String(s ?? '').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// ก๊อปปี้ข้อความ (มีสำรองสำหรับเบราว์เซอร์ในแอป Facebook/LINE ที่ไม่รองรับ navigator.clipboard)
function copyText(txt) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(txt).then(() => true).catch(() => legacyCopy(txt));
  }
  return Promise.resolve(legacyCopy(txt));
}
function legacyCopy(txt) {
  try {
    const ta = document.createElement('textarea');
    ta.value = txt;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, txt.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch (e) { return false; }
}

// "1 ปอนด์ (6\")" → "1 ปอนด์" (ตัดวงเล็บซ้อนในข้อความสรุป)
function sizeText(s) { return String(s || "").replace(/\s*\(\d+(\.\d+)?"\)/g, "").trim(); }

// มัดจำลูกค้าใหม่ (ปัดขึ้นเป็นบาทเต็ม)
function calcDeposit(total) {
  const pct = (SHOP_INFO.payment && SHOP_INFO.payment.depositPercent) || 50;
  return Math.ceil((Number(total) || 0) * (pct / 100));
}

// ข้อความ "คงเหลือ" หลังหักมัดจำ (ถ้ามีค่าส่งบอกรวมให้ชัด)
function remainLabel(total, fee, tbd) {
  const rest = Math.max(0, (Number(total) || 0) - calcDeposit(total));
  if (tbd) return `คงเหลือ ${fmt(rest)} บ. + ค่าส่ง (รอร้านแจ้ง) จ่ายวันรับเค้ก`;
  fee = Number(fee) || 0;
  return fee > 0 ? `คงเหลือ ${fmt(rest)} บ. + ค่าส่ง ${fmt(fee)} บ. รวม ${fmt(rest + fee)} บ. จ่ายวันรับเค้ก` : `คงเหลือ ${fmt(rest)} บ. จ่ายวันรับเค้ก`;
}

// ก๊อปปี้เฉพาะตัวเลขบัญชี ไปวางในแอปธนาคาร
function copyBankAccount() {
  const acc = (SHOP_INFO.payment && SHOP_INFO.payment.accountNo) || '';
  const clean = acc.replace(/[^0-9]/g, '') || acc;
  copyText(clean).then(ok => showToast(ok ? `ก๊อปปี้เลขบัญชี ${acc} แล้ว` : `เลขบัญชี: ${acc}`));
}

// เบอร์มือถือ/บ้านไทย 9-10 หลัก ขึ้นต้นด้วย 0
// เบอร์ไทย → ตัวเลขล้วนขึ้นต้น 0 · รองรับ +66 / 66 จาก Autofill มือถือ (+66884489799 → 0884489799)
function normalizeThaiPhone(p) {
  let d = String(p || '').replace(/[^\d+]/g, '');
  if (d.startsWith('+66')) d = d.slice(3);
  else if (d.startsWith('0066')) d = d.slice(4);
  else if (/^66\d{8,9}$/.test(d)) d = d.slice(2);
  d = d.replace(/\D/g, '');
  if (/^[1-9]\d{7,8}$/.test(d)) d = '0' + d; // ตัด 66 แล้ว หรือพิมพ์ลืม 0 (884489799)
  return d;
}
function isValidThaiPhone(p) {
  return /^0\d{8,9}$/.test(normalizeThaiPhone(p));
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(window._t);
  window._t = setTimeout(() => el.style.display = 'none', 2800);
}

function loadLocalOrders() {
  try { return JSON.parse(localStorage.getItem(ORDER_STORAGE_KEY) || '[]'); } catch { return []; }
}

function saveOrderToLocal(ord) {
  const list = loadLocalOrders().filter(x => x.code !== ord.code);
  list.unshift(ord);
  localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(list));
}
// ร้านลบออเดอร์ออกจากระบบแล้ว → เอาออกจากเครื่องลูกค้าด้วย
function removeOrderFromLocal(code) {
  const list = loadLocalOrders();
  const next = list.filter(x => x.code !== code);
  if (next.length === list.length) return false;
  try { localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(next)); } catch (e) {}
  return true;
}

function getStatusBadgeStyle(status) {
  const st = String(status || '');
  if (st.includes('พร้อมรับ') || st.includes('พร้อมส่ง')) return 'background:#CCFBF1;color:#0F766E;border:1px solid #5EEAD4';
  if (st.includes('ยืนยันคิวแล้ว') || st.includes('ส่งมอบแล้ว')) return 'background:var(--green-soft);color:#14532D;border:none';
  if (st.includes('ยกเลิก')) return 'background:var(--red-soft);color:var(--red);border:none';
  if (st.includes('กำลังทำ')) return 'background:#DBEAFE;color:#1D4ED8;border:none';
  return 'background:var(--accent-soft);color:#92400E;border:none';
}


// ===== แท็กใน note (ไม่สร้าง field ใหม่ กันติด firestore.rules) =====
const ORG_TAG = '[หน่วยงาน/โรงเรียน]';
function isOrgOrder(o) { return String((o && o.note) || '').includes(ORG_TAG); }
function extractReceiptName(note) {
  const m = String(note || '').match(/\[ต้องการบิลเงินสด:\s*([^\]]+)\]/);
  return m ? m[1].trim() : '';
}
// หมายเหตุที่ลูกค้าพิมพ์เอง (ตัดแท็กระบบออก)
function cleanNote(note) {
  return String(note || '').split(ORG_TAG).join(' ').replace(/\[ต้องการบิลเงินสด:[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();
}
