// หน้าเลือกเมนูเค้กและขนาด
function viewShop() {
  return `
    ${IS_LINE ? `<div class="notice-box notice-blue" style="text-align:left;margin-bottom:12px">📱 คุณเปิดอยู่ในแอป LINE — แนะนำเปิดด้วย Safari/Chrome ก่อนสั่ง เพื่อให้ปุ่มเปิดแชท Facebook หลังสั่งเด้งเข้า Messenger ได้ถูกต้อง<button type="button" class="btn btn-outline" style="width:100%;margin-top:8px" onclick="openInExternalBrowser()">🌐 เปิดในเบราว์เซอร์ (Safari/Chrome)</button></div>` : ""}
    <div class="hero">
      <h1>🎂 เมนูเค้กโฮมเมด — ${SHOP_INFO.name}</h1>
      <p>อบสดใหม่ทุกก้อน ใช้วัตถุดิบคุณภาพ กดเลือกเค้กที่ชอบแล้วจองคิวล่วงหน้าได้เลยครับ (ไม่ต้องสมัครสมาชิก)</p>
      <div class="hero-badges">
        <span class="pill">📅 สั่งล่วงหน้าอย่างน้อย 2 วัน</span>
        <span class="pill">⭐ ลูกค้าเก่า จ่ายวันรับของได้เลย</span>
        <a class="pill tel-pill" href="tel:${SHOP_INFO.phone.replace(/-/g, "")}">📞 โทร. ${SHOP_INFO.phone}</a>
      </div>
      <div class="gallery-strip">
        ${GALLERY_PHOTOS.map(g => `
          <div class="gallery-item">
            <img src="${g.src}" alt="${esc(g.caption)}">
            <div class="gallery-cap">${esc(g.caption)}</div>
          </div>
        `).join('')}
      </div>
    </div>

    <div class="section-head">
      <h2>🍰 เลือกเมนูเค้ก</h2>
      <span style="color:var(--muted);font-size:15px">แตะเค้กเพื่อเลือกขนาด</span>
    </div>

    <div class="menu-grid">
      ${MENU_ITEMS.map(item => {
        const minPrice = Math.min(...item.options.map(o => o.price));
        const closed = itemClosedMsg(item);
        const inCart = cart.filter(c => c.menuId === item.id).reduce((n, c) => n + c.qty, 0);
        return `
          <div class="menu-card${closed ? ' closed' : ''}" id="mc_${item.id}" role="button" tabindex="0" onclick="openMenuSheet('${item.id}')" onkeydown="if(event.key==='Enter')openMenuSheet('${item.id}')">
            <div class="menu-img-wrap">
              ${item.photo
                ? `<img src="${item.photo}" alt="${esc(item.name)}">`
                : `<div class="menu-placeholder">${item.emoji || '🎂'}</div>`
              }
              ${item.badge ? `<span class="tag-best">${item.badge}</span>` : ''}
              <span class="in-cart" ${inCart ? '' : 'hidden'}>🛒 ในตะกร้า ×${inCart}</span>
            </div>
            <div class="menu-body">
              <h3 class="menu-title">${esc(item.name)}</h3>
              <div class="menu-from">${item.options.length > 1 ? 'เริ่มต้น ' : ''}<b>${fmt(minPrice)} บ.</b></div>
              <span class="btn ${closed ? 'btn-outline' : 'btn-primary'} btn-sm menu-pick">${closed ? esc(closed) : 'เลือกขนาด'}</span>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

// ---------- Bottom sheet เลือกขนาด ----------
let menuSheetId = null;
function openMenuSheet(id) { menuSheetId = id; paintMenuSheet(); }
function closeMenuSheet() { menuSheetId = null; paintMenuSheet(); }
function paintMenuSheet() {
  let el = document.getElementById('menuSheet');
  const item = menuSheetId && MENU_ITEMS.find(m => m.id === menuSheetId);
  if (!item) { if (el) el.remove(); document.body.classList.remove('sheet-open'); return; }
  // เปิดค้างเมนูเดิมอยู่ = ไม่วาดใหม่ทั้งก้อน (กันแอนิเมชันเด้งซ้ำ/รูปกระพริบ) → ใช้ syncMenuSheet
  if (el && el.dataset.item === item.id) { syncMenuSheet(item); return; }
  if (!el) {
    el = document.createElement('div');
    el.id = 'menuSheet';
    el.className = 'sheet-bg';
    el.onclick = e => { if (e.target === el) closeMenuSheet(); };
    document.body.appendChild(el);
  }
  document.body.classList.add('sheet-open');
  el.dataset.item = item.id;
  const cur = selectedOption[item.id] || 0;
  const closed = itemClosedMsg(item);
  el.innerHTML = `
    <div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(item.name)}">
      <button type="button" class="sheet-close" aria-label="ปิด" onclick="closeMenuSheet()">✕</button>
      <div class="sheet-top">
        <div class="sheet-img">${sheetPhoto(item) ? `<img src="${sheetPhoto(item)}" alt="${esc(item.name)}" id="sheetPhoto">` : `<div class="menu-placeholder">${item.emoji || '🎂'}</div>`}</div>
        <div class="sheet-info">
          <h3 class="menu-title">${esc(item.name)}</h3>
          <p class="sheet-desc">${esc(item.desc)}</p>
        </div>
      </div>
      ${item.seasons ? `<div class="season-note">🧧 รับออเดอร์เฉพาะช่วงเทศกาล${item.seasons.map(s => `<div class="season-row"><b>${esc(s.label)}</b> · สั่งได้ ${esc(formatThaiDate(s.from))} – ${esc(formatThaiDate(s.to))}${s.note ? `<br><span class="season-sub">${esc(s.note)}</span>` : ""}</div>`).join("")}</div>` : ""}
      ${item.designs ? designPickerHtml(item) : ''}
      <div class="size-grid">
        ${item.options.map((opt, idx) => `
          <button type="button" class="size-btn ${cur === idx ? 'active' : ''}" data-idx="${idx}" onclick="selectMenuOpt('${item.id}', ${idx})">
            <span class="sz-lbl">${esc(opt.label)}</span>
            <span class="sz-pr">${fmt(opt.price)}.-</span>
          </button>`).join('')}
      </div>
      ${closed
        ? `<button type="button" class="btn btn-primary sheet-add" disabled style="opacity:.55">${closed}</button>`
        : `<button type="button" class="btn btn-primary sheet-add" onclick="addFromSheet('${item.id}')">+ ใส่ตะกร้า (${fmt(item.options[cur].price)} บ.)</button>`}
    </div>`;
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && menuSheetId) closeMenuSheet(); });

// สลับขนาดในป๊อปอัป: แก้เฉพาะปุ่มที่เลือก + ราคาบนปุ่มใส่ตะกร้า
function syncMenuSheet(item) {
  const el = document.getElementById('menuSheet');
  if (!el) return;
  const cur = selectedOption[item.id] || 0;
  el.querySelectorAll('.size-btn').forEach(b => b.classList.toggle('active', Number(b.dataset.idx) === cur));
  const add = el.querySelector('.sheet-add:not([disabled])');
  if (add) add.textContent = `+ ใส่ตะกร้า (${fmt(item.options[cur].price)} บ.)`;
  // รูปตามขนาด/แบบที่เลือก
  const img = document.getElementById('sheetPhoto'), src = sheetPhoto(item);
  if (img && src && img.getAttribute('src') !== src) img.setAttribute('src', src);
  if (item.designs) {
    const d = curDesign(item);
    el.querySelectorAll('.design-btn').forEach(b => b.classList.toggle('active', b.dataset.d === d.id));
    const box = document.getElementById('designNoteBox');
    if (box) box.hidden = !d.needNote;
  }
}

// ---------- แบบหน้าเค้ก (เช่น ครีมช็อกโกแลต ปกติ / ลายการ์ตูน) ----------
const selectedDesign = {}, designNote = {};
function curDesign(item) { return (item.designs || []).find(d => d.id === selectedDesign[item.id]) || (item.designs || [])[0] || null; }
function sheetPhoto(item) {
  const d = curDesign(item); if (d && d.photo) return d.photo;
  const o = item.options[selectedOption[item.id] || 0]; if (o && o.photo) return o.photo;
  return item.photo || '';
}
function designPickerHtml(item) {
  const d = curDesign(item);
  const nd = item.designs.find(x => x.needNote);
  return `
      <div class="design-lbl">แบบหน้าเค้ก <span>(ราคาเท่ากัน)</span></div>
      <div class="design-grid">
        ${item.designs.map(x => `<button type="button" class="design-btn ${x.id === d.id ? 'active' : ''}" data-d="${x.id}" onclick="selectDesign('${item.id}','${x.id}')">${esc(x.label)}</button>`).join('')}
      </div>
      ${nd ? `<div class="design-note" id="designNoteBox" ${d.needNote ? '' : 'hidden'}>
        <label for="designNoteIn">${esc(nd.notePrompt || 'รายละเอียด')} *</label>
        <input type="text" id="designNoteIn" maxlength="80" placeholder="${esc(nd.notePlaceholder || '')}" value="${esc(designNote[item.id] || '')}" oninput="designNote['${item.id}']=this.value">
      </div>` : ''}`;
}
function selectDesign(menuId, id) {
  selectedDesign[menuId] = id;
  const item = MENU_ITEMS.find(m => m.id === menuId);
  if (item) syncMenuSheet(item);
  const d = item && curDesign(item);
  if (d && d.needNote) { const f = document.getElementById('designNoteIn'); if (f) f.focus(); }
}
function selectMenuOpt(menuId, idx) {
  selectedOption[menuId] = idx;
  if (menuSheetId === menuId) paintMenuSheet(); else render();
}
// ใส่ตะกร้าจากป๊อปอัป: ปิดป๊อปอัปก่อน แล้วอัปเดตเฉพาะป้ายบนการ์ด + แถบตะกร้า (ไม่วาดหน้าใหม่ ไม่กระชากจอ)
function addFromSheet(menuId) {
  const item = MENU_ITEMS.find(m => m.id === menuId);
  const d = item && curDesign(item);
  if (d && d.needNote && !String(designNote[menuId] || '').trim()) {
    const f = document.getElementById('designNoteIn');
    if (f) {
      f.classList.add('is-invalid');
      if (!document.getElementById('designNoteErr')) f.insertAdjacentHTML('afterend', `<div class="field-err" id="designNoteErr">⚠️ กรุณา${esc(d.notePrompt || 'กรอกรายละเอียด')}</div>`);
      f.oninput = () => { designNote[menuId] = f.value; f.classList.remove('is-invalid'); const e = document.getElementById('designNoteErr'); if (e) e.remove(); };
      f.focus();
    }
    return;
  }
  closeMenuSheet();
  addToCart(menuId);
}

function addToCart(menuId) {
  const item = MENU_ITEMS.find(m => m.id === menuId);
  if (!item || itemClosedMsg(item)) return;
  const optIdx = selectedOption[menuId] || 0;
  const opt = item.options[optIdx];
  // แบบหน้าเค้ก → ต่อท้ายชื่อในออเดอร์ (LINE/หลังบ้าน/ใบจัดของเห็นเอง · หลังบ้านจับสูตรจาก menuId)
  const d = curDesign(item);
  const note = d && d.needNote ? String(designNote[menuId] || '').trim().slice(0, 80) : '';
  const name = d ? `${item.name} (${d.needNote ? `${d.label.replace(/^แบบ/, '')}: ${note}` : d.label})` : item.name;
  const key = `${menuId}__${opt.label}__${d ? d.id + '|' + note : ''}`;
  const found = cart.find(c => c.key === key);
  if (found) found.qty += 1;
  else cart.push(Object.assign({ key, menuId, name, sizeLabel: opt.label, size: opt.size, price: opt.price, qty: 1 }, d ? { design: d.id } : {}, note ? { designNote: note } : {}));
  showToast(`เพิ่ม "${name} (${opt.label})" ลงตะกร้าแล้ว`);
  if (currentTab === 'shop' && document.getElementById('mc_' + menuId)) refreshShopBadge(menuId);
  else render();
}
function refreshShopBadge(menuId) {
  const n = cart.filter(c => c.menuId === menuId).reduce((s, c) => s + c.qty, 0);
  const b = document.querySelector(`#mc_${menuId} .in-cart`);
  if (b) { b.hidden = !n; b.textContent = `🛒 ในตะกร้า ×${n}`; }
  updateFloatingBar();
}

// เมนูที่ปิดรับอยู่ตอนนี้ → คืนข้อความบนปุ่ม (ว่าง = สั่งได้)
function itemClosedMsg(item) {
  if (item.paused) return 'เร็วๆ นี้ · ยังไม่รับออเดอร์';
  if (item.seasons) {
    const d = new Date(), pad = n => String(n).padStart(2, '0');
    const today = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    if (!item.seasons.some(s => today >= s.from && today <= s.to)) return 'เปิดรับเฉพาะช่วงเทศกาล';
  }
  return '';
}


// ---------- Bottom sheet รายการในตะกร้า (เปิดจากแถบล่างหน้าเลือกเค้ก) ----------
let cartSheetOpen = false;
function openCartSheet() { if (!cart.length) return; cartSheetOpen = true; paintCartSheet(); }
function closeCartSheet() { cartSheetOpen = false; paintCartSheet(); }
function cartSheetQty(idx, d) {
  if (!cart[idx]) return;
  cart[idx].qty += d;
  if (cart[idx].qty <= 0) cart.splice(idx, 1);
  if (currentTab === 'shop') MENU_ITEMS.forEach(m => refreshShopBadge(m.id)); else render();
  paintCartSheet();
}
function cartSheetGo() { cartSheetOpen = false; paintCartSheet(); goToCheckout(); }
function paintCartSheet() {
  let el = document.getElementById('cartSheet');
  if (!cartSheetOpen || !cart.length) {
    cartSheetOpen = false;
    if (el) el.remove();
    if (!menuSheetId) document.body.classList.remove('sheet-open');
    return;
  }
  if (!el) {
    el = document.createElement('div');
    el.id = 'cartSheet';
    el.className = 'sheet-bg';
    el.onclick = e => { if (e.target === el) closeCartSheet(); };
    document.body.appendChild(el);
  }
  document.body.classList.add('sheet-open');
  const total = cart.reduce((s, c) => s + c.price * c.qty, 0);
  el.innerHTML = `
    <div class="sheet" role="dialog" aria-modal="true" aria-label="รายการในตะกร้า">
      <button type="button" class="sheet-close" aria-label="ปิด" onclick="closeCartSheet()">✕</button>
      <h3 class="cs-title">🛒 เค้กที่เลือกไว้</h3>
      ${cart.map((c, i) => `
        <div class="cs-row">
          <div class="cs-info"><b>${esc(c.name)}</b><span>${esc(sizeText(c.sizeLabel))} · ชิ้นละ ${fmt(c.price)} บ.</span></div>
          <div class="cs-ctl">
            <div class="qty-ctrl">
              <button type="button" class="qty-btn" aria-label="ลดจำนวน" onclick="cartSheetQty(${i}, -1)">−</button>
              <b class="cr-q">${c.qty}</b>
              <button type="button" class="qty-btn" aria-label="เพิ่มจำนวน" onclick="cartSheetQty(${i}, 1)">+</button>
            </div>
            <b class="cs-sum">${fmt(c.price * c.qty)} บ.</b>
          </div>
        </div>`).join('')}
      <div class="cs-total"><span>รวมค่าเค้ก</span><span>${fmt(total)} บาท</span></div>
      <div class="cs-note">ของแถม/ของเสริม เลือกในขั้นตอนถัดไป</div>
      <button type="button" class="btn btn-green cs-go" onclick="cartSheetGo()">สั่งจองเค้กเลย →</button>
      <button type="button" class="btn btn-outline cs-more" onclick="closeCartSheet()">+ เลือกเค้กเพิ่ม</button>
    </div>`;
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && cartSheetOpen) closeCartSheet(); });
