// หน้าเช็กสถานะออเดอร์แบบเรียลไทม์จาก Firebase
function viewStatus() {
  const localOrders = loadLocalOrders();
  const displayList = statusCloudResults !== null ? statusCloudResults : localOrders;

  return `
    <div class="card">
      <h2 style="margin:0 0 8px;color:var(--primary-dark)">🔍 เช็กสถานะออเดอร์ของคุณ</h2>
      <p style="margin:0 0 14px;color:var(--muted)">กรอก <b>รหัสออเดอร์</b> (เช่น OB-1220-1234 ดูได้จากหน้าสั่งสำเร็จ) เพื่อดึงสถานะล่าสุดจากร้าน<br>ออเดอร์ที่สั่งจากเครื่องนี้จะแสดงอยู่ด้านล่างให้อัตโนมัติ · <b>ลืมรหัส / เปลี่ยนเครื่อง?</b> แชทหาร้านทางเพจ Facebook หรือโทร ${SHOP_INFO.phone} บอกชื่อกับเบอร์ที่สั่ง ร้านจะส่งรหัสให้ครับ</p>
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
    ${boardHtml()}
    ${verRowHtml()}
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

// แถวเวอร์ชันท้ายหน้าเช็กสถานะ + ปุ่มเช็กอัปเดต
function verRowHtml() {
  const dev = typeof APP_BUILD === 'undefined' || APP_BUILD === '__BUILD__';
  const m = /^(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/.exec(dev ? '' : APP_BUILD);
  const mon = ['', 'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const txt = m ? `${+m[3]} ${mon[+m[2]]} ${m[4]}:${m[5]} น.` : 'ไฟล์ในเครื่อง';
  return `<div class="ver-row">เวอร์ชันเว็บ: ${txt}
    <button type="button" class="btn btn-outline btn-sm" style="width:auto;margin-left:6px" onclick="statusCheckUpdate()">🔄 เช็กอัปเดต</button>
    <div id="updResult" style="margin-top:6px;min-height:20px"></div></div>`;
}
function statusCheckUpdate() {
  const el = document.getElementById('updResult');
  if (el) el.textContent = 'กำลังเช็ก...';
  checkUpdateManual(r => {
    if (!el) return;
    if (r.dev) el.textContent = 'เปิดจากไฟล์ในเครื่อง ไม่มีการเช็กอัปเดต';
    else if (r.err) el.textContent = '⚠️ เช็กไม่สำเร็จ ลองใหม่อีกครั้ง';
    else if (r.isNew) { el.innerHTML = '✨ มีเวอร์ชันใหม่ <button type="button" class="btn btn-green btn-sm" style="width:auto" onclick="reloadLatest(\'' + r.latest + '\')">โหลดเลย</button>'; }
    else el.textContent = '✅ เป็นเวอร์ชันล่าสุดแล้ว';
  });
}

// กระดานคิวทั้งร้าน (ซ่อนข้อมูลส่วนตัว) — ช่วยหาออเดอร์ของตัวเองเมื่อลืมรหัส
function boardHtml() {
  if (statusBoard === null) return statusBoardLoading ? '<div class="card" style="text-align:center;color:var(--muted)">กำลังโหลดคิวร้าน...</div>' : '';
  if (statusBoard === 'error') return '';
  const list = statusBoard.filter(b => b.status !== 'ยกเลิก' && b.status !== 'ส่งมอบแล้ว');
  if (!list.length) return '';
  return `
  <div class="card">
    <h3 style="margin:0 0 4px;color:var(--primary-dark)">📋 คิวทั้งหมดของร้าน</h3>
    <p style="margin:0 0 10px;color:var(--muted);font-size:14.5px">ลืมรหัส? ดูจาก <b>ชื่อ + วันรับ + ท้ายรหัส</b> ของคุณ (ร้านไม่แสดงเบอร์โทร ยอดเงิน และรายการสินค้า)</p>
    <div class="board">
      ${list.map(b => `
        <div class="board-row ${b.mine ? 'mine' : ''}">
          <span class="board-av">${esc(b.ini)}</span>
          <span class="board-mid"><b>${esc(b.name || b.ini)}</b><br><span class="board-code">${esc(formatThaiDate(b.pickupDate))} ${esc(b.pickupTime)} น. · ${esc(b.codeMask)}</span></span>
          <span class="pill" style="${getStatusBadgeStyle(b.status)}">${esc(b.status)}</span>
          ${b.mine ? `<button type="button" class="btn btn-outline btn-sm" style="width:auto" onclick="statusSearchText='${esc(b.mine)}';searchOrdersFromCloud('${esc(b.mine)}')">ของฉัน</button>` : ''}
        </div>`).join('')}
    </div>
  </div>`;
}
