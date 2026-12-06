// ตัวเชื่อมต่อฐานข้อมูล Firebase Firestore สำหรับฝั่งลูกค้าหน้าบ้าน
async function saveOrderToCloud(ord) {
  saveOrderToLocal(ord);
  if (!firebaseReady || !db) {
    return { ok: false, offline: true };
  }
  try {
    await db.collection('orders').doc(ord.code).set(ord);
    return { ok: true };
  } catch (err) {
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

    // 2. ค้นหาจากเบอร์โทร (แบบตรงกัน)
    const cleanPhone = q.replace(/[-\s]/g, '');
    const snapPhone1 = await db.collection('orders').where('phone', '==', q).get();
    snapPhone1.forEach(doc => {
      const d = doc.data();
      resultsMap[d.code] = d;
      saveOrderToLocal(d);
    });
    if (cleanPhone && cleanPhone !== q) {
      const snapPhone2 = await db.collection('orders').where('phoneClean', '==', cleanPhone).get();
      snapPhone2.forEach(doc => {
        const d = doc.data();
        resultsMap[d.code] = d;
        saveOrderToLocal(d);
      });
    }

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
