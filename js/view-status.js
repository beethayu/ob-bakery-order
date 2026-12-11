// หน้าเช็กสถานะออเดอร์แบบเรียลไทม์จาก Firebase
function viewStatus() {
  const localOrders = loadLocalOrders();
  const displayList = statusCloudResults !== null ? statusCloudResults : localOrders;

  return `
    <div class="card">
      <h2 class="st-h">🔍 เช็กสถานะออเดอร์</h2>
      <p class="st-hint">กรอกรหัสออเดอร์เพื่อเช็กสถานะ (ลืมรหัสทักเพจหรือโทร ${SHOP_INFO.phone})</p>
      <div class="st-search">
        <input type="text" id="searchCode" value="${esc(statusSearchText)}" placeholder="เช่น OB-1220-1234" autocapitalize="characters" onkeydown="if(event.key==='Enter') handleStatusSearch()">
        <button class="btn btn-primary" onclick="handleStatusSearch()">${statusSearching ? '⏳' : '🔍 ค้นหา'}</button>
      </div>
      ${statusCloudResults !== null ? `<button class="btn btn-outline btn-sm st-back" onclick="clearStatusSearch()">แสดงประวัติเครื่องนี้</button>` : ''}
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

// กล่องพับ QR มัดจำ: ใส่ QR ตอนเปิดครั้งแรกเท่านั้น (Lazy) · จำว่าเปิดค้างไว้ใบไหน ตอนสถานะอัปเดตหน้าวาดใหม่จะได้ไม่พับเอง
const bankFoldOpen = new Set();
function toggleBankFold(el) {
  const code = el.getAttribute('data-code');
  if (el.open) {
    bankFoldOpen.add(code);
    const slot = el.querySelector('.bank-slot');
    if (slot && !slot.firstElementChild) {
      slot.innerHTML = renderBankBox(Number(slot.dataset.total) || 0, Number(slot.dataset.fee) || 0, !!slot.dataset.tbd);
    }
  } else bankFoldOpen.delete(code);
}

function renderStatusCards(list) {
  if (!list || !list.length) {
    return `<div class="card" style="text-align:center;color:var(--muted)">ไม่พบออเดอร์ที่ค้นหา กรุณาตรวจสอบรหัสออเดอร์อีกครั้งครับ</div>`;
  }
  const needDep = o => o.customerType === 'new' && String(o.status).includes('มัดจำ');
  const waitCount = list.filter(needDep).length;
  return list.map(o => {
    const needDeposit = needDep(o);
    const dv = o.delivery && o.delivery.method === 'delivery' ? o.delivery : null;
    return `
    <div class="card st-card">
      ${readyNoticeHtml(o)}
      <div class="st-top">
        <b class="st-code">${esc(o.code)}</b>
        <span class="pill" style="${getStatusBadgeStyle(o.status)}">${esc(o.status)}</span>
      </div>
      <div class="st-meta">
        ผู้สั่ง: <b>${esc(o.name)}</b> (${isOrgOrder(o) ? '🏫 หน่วยงาน/โรงเรียน' : o.customerType==='regular'?'⭐ ลูกค้าเก่า':'🆕 ลูกค้าใหม่'})
      </div>
      <div class="st-how">${dv
        ? `🚗 จัดส่ง <b>${formatThaiDate(o.pickupDate)} ${esc(dv.slotLabel || '')}</b><div class="st-zone">📍 ${dv.place ? `<b>${esc(dv.place)}</b> · ` : ''}${esc(dv.zoneName || '-')}${dv.distanceKm ? ` (ประมาณ ${esc(String(dv.distanceKm))} กม.)` : ''}</div>`
        : `🏠 รับเองที่ร้าน · <b>${formatThaiDate(o.pickupDate)} เวลา ${esc(o.pickupTime || '')} น.</b>`}</div>
      <div class="st-items">
        ${(o.items || []).map(it => `• ${esc(it.name)} ${esc(sizeText(it.sizeLabel))} × ${it.qty}`).join('<br>')}${addonSummaryHtml(o.addons)}
      </div>
      <div class="st-total">ยอดรวมทั้งหมด: ${fmt(o.total)} บาท</div>
      ${dv ? `<div class="st-fee">ค่าจัดส่ง: ${isFeeTbd(dv) ? deliveryFeeText(dv) : Number(dv.fee) ? fmt(dv.fee) + ' บาท (ชำระวันส่งของ)' : deliveryFeeText(dv)}</div>` : ''}
      ${needDeposit ? `
        ${waitCount > 1
          ? `<details class="bank-fold" data-code="${esc(o.code)}" ontoggle="toggleBankFold(this)"${bankFoldOpen.has(o.code) ? ' open' : ''}><summary>💳 แสดง QR / เลขบัญชีโอนมัดจำ</summary><div class="bank-slot" data-total="${Number(o.total) || 0}" data-fee="${Number(dv && dv.fee) || 0}" data-tbd="${isFeeTbd(dv) ? 1 : ''}">${bankFoldOpen.has(o.code) ? renderBankBox(o.total, o.delivery && o.delivery.fee, isFeeTbd(dv)) : ''}</div></details>`
          : renderBankBox(o.total, o.delivery && o.delivery.fee, isFeeTbd(dv))}
        <div class="st-tip">โอนแล้วกดปุ่มนี้ แล้ววาง (Paste) รหัสในแชทพร้อมสลิป</div>
        <button type="button" class="btn btn-fb st-chat" onclick="copyAndOpenFbChatFromStatus('${esc(o.code)}')">💬 ก๊อปปี้รหัส + เปิดแชทส่งสลิป</button>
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
  const txt = m ? `${+m[3]} ${mon[+m[2]]}` : 'ไฟล์ในเครื่อง'; // โชว์แค่วันที่ (ไม่บอกเวลา)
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

// กระดานคิวทั้งร้าน (ซ่อนข้อมูลส่วนตัว) — ช่วยหาออเดอร์ของตัวเองเมื่อลืมรหัส / เปลี่ยนเครื่อง
let boardTab = 'active'; // 'active' | 'done' | 'all'
function setBoardTab(t) { boardTab = t; render(); }
const BOARD_NOTE = {
  'รอโอนมัดจำ': '⏳ รอโอนมัดจำ 50% และส่งสลิปในแชทเพจ',
  'รอยืนยันคิว': '🔍 ร้านกำลังตรวจสอบคิวให้ครับ',
  'ยืนยันคิวแล้ว': '✅ จองคิวสำเร็จ รอถึงวันอบสดใหม่ครับ',
  'กำลังทำ': '🎂 กำลังอบและแต่งหน้าเค้ก เตรียมรับตามเวลานัด',
  'พร้อมรับ/พร้อมส่ง': '📦 เค้กเสร็จแล้ว พร้อมรับ/พร้อมส่งตามเวลานัด',
  'ส่งมอบแล้ว': '🎉 ส่งมอบเรียบร้อยแล้ว ขอบคุณที่อุดหนุนครับ'
};
// กล่องแจ้งเตือนเมื่อเค้กเสร็จ (สถานะ พร้อมรับ/พร้อมส่ง จากหลังบ้าน)
function readyNoticeHtml(o) {
  const st = String((o && o.status) || '');
  if (!st.includes('พร้อมรับ') && !st.includes('พร้อมส่ง')) return '';
  const deliv = o.delivery && o.delivery.method === 'delivery';
  return `<div class="st-ready-box">${deliv ? '📦 เค้กเสร็จพร้อมจัดส่งแล้ว รอรับตามรอบเวลาที่เลือกไว้ได้เลยค่ะ' : '📦 เค้กพร้อมรับแล้ว! เข้ามารับที่ร้านได้เลยค่ะ'}</div>`;
}
function boardDayLabel(d) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || '');
  if (!m) return d || 'ไม่ระบุวันรับ';
  const days = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
  const mon = ['', 'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const dt = new Date(+m[1], +m[2] - 1, +m[3]);
  return `วัน${days[dt.getDay()]}ที่ ${+m[3]} ${mon[+m[2]]} ${+m[1] + 543}`;
}
function boardHtml() {
  if (statusBoard === null) return statusBoardLoading ? '<div class="card" style="text-align:center;color:var(--muted)">กำลังโหลดคิวร้าน...</div>' : '';
  if (statusBoard === 'error') return '';
  const live = b => b.status !== 'ยกเลิก';
  const isDone = b => b.status === 'ส่งมอบแล้ว';
  const d30 = new Date(); d30.setDate(d30.getDate() - 30);
  const lim = `${d30.getFullYear()}-${String(d30.getMonth() + 1).padStart(2, '0')}-${String(d30.getDate()).padStart(2, '0')}`;
  const act = statusBoard.filter(b => live(b) && !isDone(b));
  const dn = statusBoard.filter(b => isDone(b) && (b.pickupDate || '') >= lim);
  const all = statusBoard.filter(live);
  const key = b => `${b.pickupDate || ''} ${b.pickupTime || ''}`;
  let list = boardTab === 'done' ? dn.slice().sort((a, b) => key(b).localeCompare(key(a)))
           : boardTab === 'all' ? all.slice().sort((a, b) => key(a).localeCompare(key(b)))
           : act.slice().sort((a, b) => key(a).localeCompare(key(b)));
  const groups = [];
  list.forEach(b => {
    const g = groups.length && groups[groups.length - 1].d === b.pickupDate ? groups[groups.length - 1] : null;
    if (g) g.items.push(b); else groups.push({ d: b.pickupDate, items: [b] });
  });
  const nm = b => b.nameMask || ((b.ini || '?') + '•');
  return `
  <div class="card">
    <h3 style="margin:0 0 4px;color:var(--primary-dark)">📋 คิวทั้งหมดของร้าน</h3>
    <p style="margin:0 0 10px;color:var(--muted);font-size:14.5px">เปลี่ยนเครื่อง / ลืมรหัส? ดูคิวของคุณจาก <b>ชื่อ + วันรับ + ท้ายรหัส</b> · คิวที่สั่งจากเครื่องนี้จะมีป้าย <b>⭐ ของคุณ</b> (ร้านไม่แสดงเบอร์โทร ยอดเงิน และรายการสินค้า)</p>
    <div class="seg-tabs">
      <button type="button" class="sub-tab ${boardTab === 'active' ? 'active' : ''}" onclick="setBoardTab('active')">กำลังดำเนินการ (${act.length})</button>
      <button type="button" class="sub-tab ${boardTab === 'done' ? 'active' : ''}" onclick="setBoardTab('done')">ส่งมอบแล้ว (${dn.length})</button>
      <button type="button" class="sub-tab ${boardTab === 'all' ? 'active' : ''}" onclick="setBoardTab('all')">ทั้งหมด (${all.length})</button>
    </div>
    ${list.length ? `<div class="board">${groups.map(g => `
      <div class="board-day">📅 ${esc(boardDayLabel(g.d))} (${g.items.length} คิว)</div>
      ${g.items.map(b => `
        <div class="board-row ${b.mine ? 'mine' : ''}">
          <span class="board-av">${esc(b.ini || '?')}</span>
          <span class="board-mid">
            <b>${esc(nm(b))}</b>${b.mine ? ' <span class="mine-tag">⭐ ของคุณ</span>' : ''}<br>
            <span class="board-code">${b.deliveryMethod === 'delivery' ? '🚗 ส่ง' + (b.deliverySlot ? ' ' + esc(b.deliverySlot) : '') : '🏠 รับเอง ' + esc(b.pickupTime || '') + ' น.'} · ${esc(b.codeMask)}${b.itemCount ? ` · ${b.itemCount} รายการ` : ''}</span>
            <span class="board-note">${esc(BOARD_NOTE[b.status] || '')}</span>
          </span>
          <span class="board-side">
            <span class="pill" style="${getStatusBadgeStyle(b.status)}">${esc(b.status)}</span>
            ${b.mine ? `<button type="button" class="btn btn-outline btn-sm" style="width:auto;margin-top:6px" onclick="statusSearchText='${esc(b.mine)}';searchOrdersFromCloud('${esc(b.mine)}')">ดูออเดอร์</button>` : ''}
          </span>
        </div>`).join('')}`).join('')}</div>`
      : '<p style="color:var(--muted);margin:6px 0 0">ยังไม่มีคิวในหมวดนี้ครับ</p>'}
  </div>`;
}
