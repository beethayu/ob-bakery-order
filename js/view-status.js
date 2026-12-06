// หน้าเช็กสถานะออเดอร์แบบเรียลไทม์จาก Firebase
function viewStatus() {
  const localOrders = loadLocalOrders();
  const displayList = statusCloudResults !== null ? statusCloudResults : localOrders;

  return `
    <div class="card">
      <h2 style="margin:0 0 8px;color:var(--primary-dark)">🔍 เช็กสถานะออเดอร์ของคุณ</h2>
      <p style="margin:0 0 14px;color:var(--muted)">กรอก <b>รหัสออเดอร์</b> (เช่น OB-1220-1234 ดูได้จากหน้าสั่งสำเร็จ) เพื่อดึงสถานะล่าสุดจากร้าน</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <input type="text" id="searchCode" style="flex:1;min-width:220px" value="${esc(statusSearchText)}" placeholder="พิมพ์รหัสออเดอร์ เช่น OB-1220-1234" onkeydown="if(event.key==='Enter') handleStatusSearch()">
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

function findOrderByCode(code) {
  const fromCloud = (statusCloudResults || []).find(x => x.code === code);
  if (fromCloud) return fromCloud;
  return loadLocalOrders().find(x => x.code === code) || null;
}

function copyAndOpenFbChatFromStatus(code) {
  const ord = findOrderByCode(code);
  if (ord) return openFbChatWithCopy(ord);
  legacyCopy(code);
  openFbChatWithCopy();
}

function renderStatusCards(list) {
  if (!list || !list.length) {
    return `<div class="card" style="text-align:center;color:var(--muted)">ไม่พบออเดอร์ที่ค้นหา กรุณาตรวจสอบรหัสออเดอร์อีกครั้งครับ</div>`;
  }
  return list.map(o => {
    const needDeposit = o.customerType === 'new' && String(o.status).includes('มัดจำ');
    return `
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
      <div style="margin-top:10px;font-weight:800;color:var(--primary-dark);font-size:17px">
        ยอดรวมทั้งหมด: ${fmt(o.total)} บาท
      </div>
      ${needDeposit ? `
        ${renderBankBox(o.total)}
        <div style="font-size:14px;color:var(--muted);margin-bottom:8px">
          📌 กดปุ่มด้านล่างเพื่อ <b>ก๊อปปี้รหัสออเดอร์อัตโนมัติ</b> จากนั้นเข้าแชทแล้วกด <b>วาง (Paste)</b> ส่งพร้อมรูปสลิปได้เลยครับ
        </div>
        <button type="button" class="btn btn-fb" style="width:100%" onclick="copyAndOpenFbChatFromStatus('${esc(o.code)}')">
          💬 ก๊อปปี้รหัส ${esc(o.code)} + เปิดแชทส่งสลิป
        </button>
      ` : ''}
    </div>
  `;
  }).join('');
}
