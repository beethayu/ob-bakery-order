// หน้าเช็กสถานะออเดอร์แบบเรียลไทม์จาก Firebase
function viewStatus() {
  const localOrders = loadLocalOrders();
  const displayList = statusCloudResults !== null ? statusCloudResults : localOrders;

  return `
    <div class="card">
      <h2 style="margin:0 0 8px;color:var(--primary-dark)">🔍 เช็กสถานะออเดอร์ของคุณ</h2>
      <p style="margin:0 0 14px;color:var(--muted)">กรอก <b>รหัสออเดอร์</b> (เช่น OB-1220-1234) หรือ <b>เบอร์โทรศัพท์</b> เพื่อดึงสถานะล่าสุดจากร้าน</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <input type="text" id="searchCode" style="flex:1;min-width:220px" value="${esc(statusSearchText)}" placeholder="พิมพ์รหัสออเดอร์ หรือ เบอร์โทร..." onkeydown="if(event.key==='Enter') handleStatusSearch()">
        <button class="btn btn-primary" style="width:auto;padding:12px 22px" onclick="handleStatusSearch()">
          ${statusSearching ? '⏳ กำลังค้นหา...' : '🔍 ค้นหาสถานะ'}
        </button>
        ${statusCloudResults !== null ? `<button class="btn btn-outline" onclick="clearStatusSearch()">แสดงประวัติเครื่องนี้</button>` : ''}
      </div>
    </div>

    <div id="statusList">
      ${statusSearching
        ? '<div class="card" style="text-align:center;color:var(--muted)">กำลังตรวจสอบข้อมูลล่าสุดจากร้าน...</div>'
        : renderStatusCards(displayList)
      }
    </div>
  `;
}

function handleStatusSearch() {
  const input = document.getElementById('searchCode');
  statusSearchText = input ? input.value.trim() : '';
  searchOrdersFromCloud(statusSearchText);
}

function clearStatusSearch() {
  statusSearchText = '';
  statusCloudResults = null;
  render();
}

function renderStatusCards(list) {
  if (!list || !list.length) {
    return `<div class="card" style="text-align:center;color:var(--muted)">ไม่พบออเดอร์ที่ค้นหา กรุณาตรวจสอบรหัสออเดอร์หรือเบอร์โทรอีกครั้งครับ</div>`;
  }
  return list.map(o => `
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
        <b style="font-size:20px;color:var(--primary-dark)">${esc(o.code)}</b>
        <span class="pill" style="${getStatusBadgeStyle(o.status)}">${esc(o.status)}</span>
      </div>
      <div style="font-size:15.5px;color:var(--muted);margin-bottom:8px">
        ผู้สั่ง: <b>${esc(o.name)}</b> (${o.customerType==='regular'?'⭐ ลูกค้าเก่า':'🆕 ลูกค้าใหม่'}) • รับเค้กวันที่ <b>${formatThaiDate(o.pickupDate)} เวลา ${o.pickupTime} น.</b>
      </div>
      <div style="font-size:15.5px">
        ${(o.items || []).map(it => `• ${esc(it.name)} (${esc(it.sizeLabel)}) × ${it.qty}`).join('<br>')}
      </div>
      <div style="margin-top:10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <b style="color:var(--primary-dark)">ยอดรวม: ${fmt(o.total)} บาท</b>
        ${o.customerType === 'new' && String(o.status).includes('มัดจำ') ? `
          <a class="btn btn-fb btn-sm" href="${SHOP_INFO.fbMessengerUrl}" target="_blank" rel="noopener">💬 ส่งสลิปมัดจำในแชทเพจ</a>
        ` : ''}
      </div>
    </div>
  `).join('');
}
