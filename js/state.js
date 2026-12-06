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

let formState = {
  pickupDate: getMinDateStr(),
  pickupTime: '10:00',
  topper: 'ป้ายสวัสดีปีใหม่ / Happy New Year',
  note: '',
  name: '',
  phone: '',
  fbName: '',
  customerType: 'new' // 'regular' | 'new'
};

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

function getStatusBadgeStyle(status) {
  const st = String(status || '');
  if (st.includes('ยืนยันคิวแล้ว') || st.includes('ส่งมอบแล้ว')) return 'background:var(--green-soft);color:#14532D;border:none';
  if (st.includes('ยกเลิก')) return 'background:var(--red-soft);color:var(--red);border:none';
  if (st.includes('กำลังทำ')) return 'background:#DBEAFE;color:#1D4ED8;border:none';
  return 'background:var(--accent-soft);color:#92400E;border:none';
}
