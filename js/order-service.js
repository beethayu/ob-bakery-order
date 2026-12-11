// ตัวเชื่อมต่อฐานข้อมูล Firebase Firestore สำหรับฝั่งลูกค้าหน้าบ้าน
// ส่งออเดอร์ขึ้น Firestore แบบปลอดภัย:
// - ถ้ารหัสนี้มีคนใช้แล้ว (สุ่มชน / ปีที่แล้ววันเดียวกัน) จะไม่เขียนทับ แต่คืนค่า duplicate ให้สุ่มรหัสใหม่
// - ถ้าเป็นออเดอร์เดิมที่ส่งซ้ำ (createdAtMs ตรงกัน) ถือว่าสำเร็จ ไม่สร้างซ้ำ
// - ตั้งเวลารอสูงสุด 20 วินาที (กันปุ่มค้าง "กำลังส่ง" ตอนเน็ตมือถือหลุด)
async function saveOrderToCloud(ord) {
  if (!firebaseReady || !db) {
    return { ok: false, offline: true };
  }
  const ref = db.collection('orders').doc(ord.code);
  const job = db.runTransaction(async tx => {
    const snap = await tx.get(ref);
    if (snap.exists) {
      if (snap.data().createdAtMs !== ord.createdAtMs) throw new Error('DUPLICATE_CODE');
      return; // ส่งสำเร็จไปแล้วรอบก่อน (เน็ตหลุดตอนรอตอบ) ไม่เขียนซ้ำ เพราะ Rules ห้ามแก้ออเดอร์
    }
    tx.set(ref, ord);
  });
  const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('TIMEOUT')), 20000));
  try {
    await Promise.race([job, timeout]);
    saveOrderToLocal(ord);
    return { ok: true };
  } catch (err) {
    if (err.message === 'DUPLICATE_CODE') return { ok: false, duplicate: true };
    console.error('Firestore save error:', err);
    return { ok: false, error: err.message };
  }
}

function listenOrderLive(code) {
  if (activeOrderUnsub) {
    activeOrderUnsub();
    activeOrderUnsub = null;
  }
  if (!firebaseReady || !db || !code) return;
  activeOrderUnsub = db.collection('orders').doc(code).onSnapshot(doc => {
    if (doc.exists) {
      const updated = doc.data();
      saveOrderToLocal(updated);
      if (lastOrder && lastOrder.code === code) {
        lastOrder = updated;
        if (currentTab === 'done') render();
      }
    } else if (!doc.metadata.fromCache && removeOrderFromLocal(code)) {
      // ร้านลบออเดอร์นี้ระหว่างเปิดหน้าอยู่
      if (currentTab === 'status') render();
    }
  }, err => {
    console.warn('Order live listen error:', err);
  });
}

async function searchOrdersFromCloud(rawQuery) {
  const q = (rawQuery || '').trim();
  if (!q) {
    statusCloudResults = null;
    render();
    return;
  }
  if (!firebaseReady || !db) {
    showToast('ขณะนี้ใช้งานโหมดออฟไลน์ กำลังค้นหาจากเครื่องนี้');
    statusCloudResults = null;
    render();
    return;
  }

  statusSearching = true;
  render();

  try {
    const resultsMap = {};
    const upperQ = q.toUpperCase();

    // 1. ค้นหาตรงจากรหัสออเดอร์ (Document ID)
    const byCode = await db.collection('orders').doc(upperQ).get();
    if (byCode.exists) {
      const d = byCode.data();
      resultsMap[d.code] = d;
      saveOrderToLocal(d);
    }

    // ไม่ค้นด้วยเบอร์โทรแล้ว: ต้องเปิดให้ทุกคนอ่านรายการออเดอร์ (ข้อมูลลูกค้าหลุด)

    const list = Object.values(resultsMap).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    statusCloudResults = list;
  } catch (err) {
    console.error('Search cloud orders error:', err);
    showToast('ไม่สามารถเชื่อมต่อฐานข้อมูลได้ แสดงข้อมูลในเครื่องแทน');
    statusCloudResults = null;
  } finally {
    statusSearching = false;
    render();
  }
}

// เปิดแท็บเช็กสถานะ/เปิดเว็บ: อัปเดตออเดอร์ในเครื่องจากคลาวด์ (ดึงทีละใบตามรหัส · ไม่เปิด list)
// ไม่มีเอกสารแล้ว (ร้านลบจากหลังบ้าน) → ลบออกจากเครื่องด้วย · ลบเฉพาะเมื่อคำตอบมาจากเซิร์ฟเวอร์จริง (ออฟไลน์/error = ไม่แตะ)
async function refreshLocalOrdersFromCloud() {
  if (!firebaseReady || !db) return;
  const localList = loadLocalOrders().slice(0, 20);
  const results = await Promise.all(localList.map(item =>
    db.collection('orders').doc(item.code).get({ source: 'server' }).then(doc => ({ item, doc })).catch(() => null)
  ));
  const updated = {}, gone = new Set();
  results.forEach(r => {
    if (!r) return;
    if (r.doc.exists) updated[r.item.code] = r.doc.data();
    else if (!(r.doc.metadata && r.doc.metadata.fromCache)) gone.add(r.item.code);
  });
  if (!Object.keys(updated).length && !gone.size) return;
  // เขียนทีเดียว คงลำดับเดิม (saveOrderToLocal ทีละใบจะดันขึ้นบนสุดจนลำดับสลับ)
  const now = loadLocalOrders().filter(x => !gone.has(x.code)).map(x => updated[x.code] || x);
  try { localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(now)); } catch (e) {}
  if (gone.size) {
    if (lastOrder && gone.has(lastOrder.code)) lastOrder = null;
    if (Array.isArray(statusCloudResults)) statusCloudResults = statusCloudResults.filter(o => !gone.has(o.code));
  }
  if (currentTab === 'status') render();
}

// ===== กระดานคิวของร้าน (orderBoard): เห็นแค่ ตัวอักษรแรกชื่อ / รหัสบางส่วน / วันรับ / สถานะ =====
let statusBoard = null;        // null = ยังไม่โหลด · [] = ว่าง · 'error'
let statusBoardLoading = false;
async function boardKey(code) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ob-board:' + code));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 20);
}
async function loadBoard() {
  if (!firebaseReady || !db || statusBoardLoading) return;
  statusBoardLoading = true;
  try {
    const mine = {};
    if (window.crypto && crypto.subtle) {
      try { for (const o of loadLocalOrders()) mine[await boardKey(o.code)] = o.code; } catch (e) { console.warn("boardKey", e); }
    }
    const snap = await db.collection('orderBoard').orderBy("pickupDate").limit(300).get();
    const list = [];
    snap.forEach(d => list.push(Object.assign({ mine: mine[d.id] || '' }, d.data())));
    statusBoard = list;
  } catch (e) { console.warn('board', e); statusBoard = 'error'; }
  statusBoardLoading = false;
  if (currentTab === 'status') render();
}

// ---- วันที่ปิดรับออเดอร์ (คิวเต็ม) · ร้านตั้งในหลังบ้าน → Firestore shopConfig/schedule { closedDates: ['YYYY-MM-DD'] } ----
let closedDates = [];
let dailyQuotaCakes = 0; // 0 = ไม่จำกัด
const quotaBooked = {}; // วันที่ -> จำนวนก้อนที่จองแล้ว (จาก orderBoard)
async function loadClosedDates() {
  if (!firebaseReady || !db) return;
  try {
    const s = await db.collection('shopConfig').doc('schedule').get();
    const today = getMinDateStr(); // ก่อนวันนี้+2 สั่งไม่ได้อยู่แล้ว ไม่ต้องโชว์
    closedDates = ((s.exists && s.data().closedDates) || []).filter(d => typeof d === 'string' && d >= today).sort();
    dailyQuotaCakes = Math.max(0, Number(s.exists && s.data().dailyQuotaCakes) || 0);
    if (currentTab === 'checkout') { updateDateWarn(); const l = document.getElementById('closedList'); if (l) l.outerHTML = closedListHtml(); }
  } catch (e) { console.warn('closedDates', e); }
}
function isClosedDate(d) { return closedDates.indexOf(d) >= 0; }
function closedListHtml() {
  return closedDates.length
    ? `<div id="closedList" class="field-hint">📅 วันที่คิวเต็ม (ปิดรับ): ${closedDates.map(d => formatThaiDate(d)).join(' · ')}</div>`
    : '<div id="closedList"></div>';
}
function updateDateWarn() {
  const el = document.getElementById('fDateWarn');
  const d = (document.getElementById('fDate') || {}).value || formState.pickupDate;
  refreshQuota();
  if (el) el.innerHTML = isClosedDate(d) ? `<div class="notice-box notice-amber" style="margin-top:8px">⛔ ขออภัย วันที่ ${formatThaiDate(d)} คิวอบเต็มแล้ว กรุณาเลือกวันอื่นครับ</div>` : '';
}

// ---- โควต้าก้อนต่อวัน: นับจาก orderBoard (สาธารณะ ไม่มีข้อมูลส่วนตัว) เฉพาะที่ไม่ยกเลิก ----
function cartCakeCount() { return cart.filter(c => Number(c.size) > 0).reduce((s, c) => s + c.qty, 0); }
const QUOTA_STATUSES = ['ยืนยันคิวแล้ว', 'กำลังทำ', 'พร้อมรับ/พร้อมส่ง', 'ส่งมอบแล้ว'];
async function refreshQuota() {
  const d = (document.getElementById('fDate') || {}).value || formState.pickupDate;
  if (!dailyQuotaCakes || !firebaseReady || !db || !d) { paintQuota(d); return; }
  try {
    const snap = await db.collection('orderBoard').where('pickupDate', '==', d).get();
    let n = 0;
    // นับเฉพาะออเดอร์ที่ร้านยืนยันแล้ว (กันบอทปั่นออเดอร์ปลอมให้คิวเต็มปลอม) · รอโอน/รอยืนยัน = ยังไม่กินคิว
    snap.forEach(x => { const b = x.data(); if (QUOTA_STATUSES.includes(b.status)) n += Number(b.totalCakes != null ? b.totalCakes : b.itemCount) || 0; });
    quotaBooked[d] = n;
  } catch (e) { console.warn('quota', e); }
  paintQuota(d);
}
function quotaRemain(d) { return dailyQuotaCakes && quotaBooked[d] != null ? dailyQuotaCakes - quotaBooked[d] : null; }
function paintQuota(d) {
  const el = document.getElementById('fQuota');
  if (!el) return;
  const r = quotaRemain(d);
  if (r == null || isClosedDate(d)) { el.innerHTML = ''; return; }
  const want = cartCakeCount();
  el.innerHTML = r <= 0
    ? `<div class="notice-box notice-amber" style="margin-top:8px">⛔ ขออภัย วันที่ ${formatThaiDate(d)} คิวอบเต็มแล้ว กรุณาเลือกวันอื่นครับ</div>`
    : want > r
      ? `<div class="notice-box notice-amber" style="margin-top:8px">⚠️ วันที่ ${formatThaiDate(d)} เหลือคิวอีก <b>${r} ก้อน</b> แต่ในตะกร้ามี ${want} ก้อน — ลดจำนวนหรือเลือกวันอื่นครับ</div>`
      : `<div class="notice-box ${r <= 3 ? 'notice-amber' : 'notice-green'}" style="margin-top:8px">${r <= 3 ? '🔥' : '✅'} วันที่ ${formatThaiDate(d)} เหลือคิวรับได้อีก <b>${r} ก้อน</b></div>`;
}
// ข้อความบล็อกตอนกดสั่ง (null = สั่งได้)
function quotaBlockMsg(d) {
  const r = quotaRemain(d);
  if (r == null) return null;
  if (r <= 0) return `ขออภัย วันที่ ${formatThaiDate(d)} คิวอบเต็มแล้ว กรุณาเลือกวันอื่นครับ`;
  if (cartCakeCount() > r) return `วันที่ ${formatThaiDate(d)} เหลือคิวอีก ${r} ก้อน กรุณาลดจำนวนหรือเลือกวันอื่นครับ`;
  return null;
}
