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

async function refreshLocalOrdersFromCloud() {
  if (!firebaseReady || !db) return;
  const localList = loadLocalOrders().slice(0, 10);
  let changed = false;
  for (const item of localList) {
    try {
      const doc = await db.collection('orders').doc(item.code).get();
      if (doc.exists) {
        saveOrderToLocal(doc.data());
        changed = true;
      }
    } catch (e) {}
  }
  if (changed && currentTab === 'status') render();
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
async function loadClosedDates() {
  if (!firebaseReady || !db) return;
  try {
    const s = await db.collection('shopConfig').doc('schedule').get();
    const today = getMinDateStr(); // ก่อนวันนี้+2 สั่งไม่ได้อยู่แล้ว ไม่ต้องโชว์
    closedDates = ((s.exists && s.data().closedDates) || []).filter(d => typeof d === 'string' && d >= today).sort();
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
  if (el) el.innerHTML = isClosedDate(d) ? `<div class="notice-box notice-amber" style="margin-top:8px">⛔ ขออภัย วันที่ ${formatThaiDate(d)} คิวอบเต็มแล้ว กรุณาเลือกวันอื่นครับ</div>` : '';
}
