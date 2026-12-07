// ของแถม (ฟรีตามจำนวนเค้กปอนด์) + ของเสริม (จ่ายเพิ่ม) หน้าตะกร้า · ข้อมูลรายการอยู่ data-menu.js
// ออเดอร์เก็บใน field addons = [{ id, kind:'free'|'paid', name, qty, freeQty, extraQty, price, amount, unit, digits }]
// ออเดอร์เก่า (ก่อน 7 ธ.ค. 69) ไม่มี kind/amount → ถือเป็นของเสริม คิด price × qty

// จำนวนเค้กปอนด์ในตะกร้า (กล้วยหอม/ปุยฝ้าย size = null ไม่นับ)
function poundCakeCount() {
  return cart.reduce((s, c) => s + (Number(c.size) > 0 ? c.qty : 0), 0);
}
function addonQty(id) { return formState.addons[id] || 0; }

// สรุปโควต้าของแถม: { topper: {quota, used}, candle: {quota, used} }
function addonQuota() {
  const q = poundCakeCount();
  const used = pool => FREE_ADDONS.filter(a => a.pool === pool).reduce((s, a) => s + addonQty(a.id), 0);
  return { topper: { quota: q, used: used('topper') }, candle: { quota: q, used: used('candle') } };
}

function selectedAddons() {
  const left = { topper: poundCakeCount(), candle: poundCakeCount() };
  const out = [];
  FREE_ADDONS.forEach(a => {
    const qty = addonQty(a.id);
    if (!qty) return;
    const freeQty = Math.min(qty, left[a.pool]);
    left[a.pool] -= freeQty;
    const extraQty = qty - freeQty;
    out.push({ id: a.id, kind: 'free', name: a.short, qty, freeQty, extraQty, price: ADDON_EXTRA_PRICE, amount: extraQty * ADDON_EXTRA_PRICE, unit: 'ชิ้น' });
  });
  ADDON_ITEMS.forEach(a => {
    const qty = addonQty(a.id);
    if (!qty) return;
    const row = { id: a.id, kind: 'paid', name: a.short, qty, price: a.price, amount: a.price * qty, unit: a.unit };
    if (a.needDigits) row.digits = formState.candleDigits || '';
    out.push(row);
  });
  return out;
}
function addonAmount(a) { return a.amount != null ? Number(a.amount) || 0 : (Number(a.price) || 0) * (Number(a.qty) || 0); }
function addonTotal() { return selectedAddons().reduce((s, a) => s + addonAmount(a), 0); }
function cartGoodsTotal() { return cart.reduce((s, c) => s + c.price * c.qty, 0) + addonTotal(); }

// ข้อความ 1 บรรทัดต่อรายการ (ใช้ทั้งหน้าจอและข้อความก๊อปไปแชท)
function addonLineText(a) {
  if (a.kind === 'free') {
    const extra = Number(a.extraQty) || 0;
    return `${a.name} × ${a.qty}` + (!extra ? ' (ฟรี)' : a.freeQty ? ` (ฟรี ${a.freeQty}, เพิ่ม ${extra} = +${fmt(addonAmount(a))} บ.)` : ` (เกินสิทธิ์ฟรี +${fmt(addonAmount(a))} บ.)`);
  }
  const dg = a.digits ? ` เลข "${a.digits}"` : '';
  return `${a.name}${dg} × ${a.qty} = ${fmt(addonAmount(a))} บ.`;
}
function addonGroups(list) {
  const all = list || [];
  return { free: all.filter(a => a.kind === 'free'), paid: all.filter(a => a.kind !== 'free') };
}
// HTML สรุปแยก 2 หมวด (หน้าสั่งสำเร็จ / เช็กสถานะ / ตะกร้า)
function addonSummaryHtml(list) {
  const g = addonGroups(list);
  const sec = (title, arr) => arr.length ? `<div class="ad-sum"><b>${title}</b>${arr.map(a => `<div>• ${esc(addonLineText(a))}</div>`).join('')}</div>` : '';
  return sec('🎁 ของแถม', g.free) + sec('🛍️ ของเสริม', g.paid);
}
function addonSummaryText(list) {
  const g = addonGroups(list);
  return [
    ...(g.free.length ? ['ของแถม:', ...g.free.map(a => '• ' + addonLineText(a))] : []),
    ...(g.paid.length ? ['ของเสริม:', ...g.paid.map(a => '• ' + addonLineText(a))] : [])
  ];
}

// ข้อความป้ายที่เลือก เก็บใน field topper เดิม (หลังบ้าน/LINE รุ่นเก่ายังอ่านได้)
function topperSummary() {
  const t = FREE_ADDONS.filter(a => a.pool === 'topper' && addonQty(a.id)).map(a => `${a.short} ×${addonQty(a.id)}`);
  return t.length ? t.join(', ') : 'ไม่ใส่ป้าย';
}

function hasTopperAddon(o) { return (o.addons || []).some(a => a.kind === 'free' && String(a.id).startsWith('topper_')); }

function changeAddon(id, d) {
  formState.addons[id] = Math.max(0, Math.min(20, addonQty(id) + d));
  if (id === 'candle_number' && !formState.addons[id]) formState.candleDigits = '';
  render();
}
// พิมพ์ตัวเลขเทียน: เก็บเฉพาะตัวเลข · ตอนพิมพ์เสร็จ (change) ปรับจำนวนเทียนให้เท่าจำนวนหลัก
function inputCandleDigits(el) {
  const v = el.value.replace(/[^0-9]/g, '').slice(0, 6);
  if (el.value !== v) el.value = v;
  formState.candleDigits = v;
}
function commitCandleDigits(el) {
  inputCandleDigits(el);
  if (formState.candleDigits) formState.addons.candle_number = formState.candleDigits.length;
  render();
}
// ตรวจก่อนสั่ง: คืนข้อความผิดพลาด หรือ '' ถ้าผ่าน
function addonValidateMsg() {
  const n = addonQty('candle_number');
  if (!n) return '';
  const dg = formState.candleDigits || '';
  if (!dg) return 'กรุณากรอกตัวเลขที่ต้องการบนเทียนตัวเลข (เช่น 35 หรือ 2027) ครับ';
  if (dg.length !== n) return `เทียนตัวเลข "${dg}" ใช้เทียน ${dg.length} ตัว แต่เลือกไว้ ${n} ตัว กรุณาแก้จำนวนหรือตัวเลขให้ตรงกันครับ`;
  return '';
}

// ---------- หน้าจอเลือกของแถม/ของเสริม ----------
function addonCardHtml(a, priceLabel) {
  const q = addonQty(a.id);
  return `
    <div class="ad-card${q ? ' on' : ''}">
      <button type="button" class="ad-img" aria-label="ดูรูปใหญ่ ${esc(a.name)}" onclick="openAddonLightbox('${a.id}', 0, this)">
        <img src="${a.imgs[0]}" alt="${esc(a.name)}" decoding="async" onerror="addonImgFail(this)">
        <span class="ad-fallback" aria-hidden="true">${a.emoji}</span>
        ${a.imgs.length > 1 ? '' : '<span class="ad-zoom" aria-hidden="true">🔍</span>'}
      </button>
      ${a.imgs.length > 1 ? `<button type="button" class="ad-size" onclick="openAddonLightbox('${a.id}', 1)">📏 ดูขนาด</button>` : ''}
      <div class="ad-name">${esc(a.short)}</div>
      <div class="ad-price">${priceLabel}</div>
      <div class="ad-qty">
        <button type="button" class="qty-btn" aria-label="ลด ${esc(a.short)}" onclick="changeAddon('${a.id}', -1)">−</button>
        <b>${q}</b>
        <button type="button" class="qty-btn" aria-label="เพิ่ม ${esc(a.short)}" onclick="changeAddon('${a.id}', 1)">+</button>
      </div>
    </div>`;
}
function addonImgFail(img) {
  const b = img.parentNode;
  if (b) b.classList.add('noimg');
  img.remove();
}

function quotaBarHtml(label, unit, info) {
  const { quota, used } = info;
  if (!quota) return `<div class="ad-bar warn">ตะกร้ายังไม่มีเค้กปอนด์ — ${label}คิด${unit}ละ ${ADDON_EXTRA_PRICE} บ.</div>`;
  const extra = Math.max(0, used - quota);
  return `<div class="ad-bar${extra ? ' warn' : ''}">เลือก${label}ฟรีได้ <b>${quota} ${unit}</b> (เลือกแล้ว ${Math.min(used, quota)}/${quota}${extra ? ` · เกิน ${extra} ${unit} = <b>+${fmt(extra * ADDON_EXTRA_PRICE)} บ.</b>` : ` · เกินคิด +${ADDON_EXTRA_PRICE} บ./${unit}`})</div>`;
}

function addonPickerHtml() {
  const qt = addonQuota();
  const hny = FREE_ADDONS.filter(a => a.id.startsWith('topper_hny'));
  const hbd = FREE_ADDONS.filter(a => a.id.startsWith('topper_hbd'));
  const candle = FREE_ADDONS.filter(a => a.pool === 'candle');
  const freeLbl = '<span class="ad-free">ฟรี</span>';
  const numItem = ADDON_ITEMS.find(a => a.needDigits);
  const numQty = numItem ? addonQty(numItem.id) : 0;
  return `
    <div class="card">
      <h3 class="ad-h">🎁 ของแถมฟรี <span class="ad-sub">(ฟรีตามจำนวนเค้กปอนด์ · ไม่บังคับ)</span></h3>
      ${quotaBarHtml('ป้ายปัก', 'ชิ้น', qt.topper)}
      <div class="ad-group">ป้าย Happy New Year</div>
      <div class="ad-grid">${hny.map(a => addonCardHtml(a, freeLbl)).join('')}</div>
      <div class="ad-group">ป้าย Happy Birthday</div>
      <div class="ad-grid">${hbd.map(a => addonCardHtml(a, freeLbl)).join('')}</div>
      <div class="ad-group">เทียนวันเกิด</div>
      ${quotaBarHtml('เทียน', 'กล่อง', qt.candle)}
      <div class="ad-grid">${candle.map(a => addonCardHtml(a, freeLbl)).join('')}</div>
    </div>
    <div class="card">
      <h3 class="ad-h">🛍️ ของเสริม <span class="ad-sub">(จ่ายเพิ่ม · ไม่บังคับ)</span></h3>
      <div class="ad-grid">
        ${ADDON_ITEMS.map(a => addonCardHtml(a, `${fmt(a.price)} บ./${a.unit}`)).join('')}
        ${numQty ? `
        <div class="ad-digits">
          <label for="fCandleDigits">🔢 ตัวเลขบนเทียน * <span class="ad-sub">(เลข 1 ตัว = เทียน 1 ตัว)</span></label>
          <input id="fCandleDigits" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="6" placeholder="เช่น 35 หรือ 2027" value="${esc(formState.candleDigits || '')}" oninput="inputCandleDigits(this)" onchange="commitCandleDigits(this)">
        </div>` : ''}
      </div>
    </div>`;
}

// ---------- ดูรูปใหญ่ (lightbox แบบเบา ไม่ใช้ไลบรารี) ----------
let lbState = null; // { imgs, i, name }
function openAddonLightbox(id, i, btn) {
  if (btn && btn.classList.contains('noimg')) return showToast('ยังไม่มีรูปตัวอย่างของรายการนี้ครับ');
  const a = FREE_ADDONS.concat(ADDON_ITEMS).find(x => x.id === id);
  if (!a) return;
  lbState = { imgs: a.imgs, i: i || 0, name: a.name };
  paintLightbox();
}
function paintLightbox() {
  let el = document.getElementById('adLightbox');
  if (!lbState) { if (el) el.remove(); document.removeEventListener('keydown', lbKey); return; }
  if (!el) {
    el = document.createElement('div');
    el.id = 'adLightbox';
    el.className = 'lb';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.onclick = e => { if (e.target === el) closeLightbox(); };
    document.body.appendChild(el);
    document.addEventListener('keydown', lbKey);
  }
  const n = lbState.imgs.length;
  el.innerHTML = `
    <div class="lb-box">
      <button type="button" class="lb-close" aria-label="ปิด" onclick="closeLightbox()">✕</button>
      <img src="${lbState.imgs[lbState.i]}" alt="${esc(lbState.name)}" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'lb-miss',textContent:'ยังไม่มีรูปนี้'}))">
      <div class="lb-cap">${esc(lbState.name)}${n > 1 ? ` · รูป ${lbState.i + 1}/${n}` : ''}</div>
      ${n > 1 ? `<div class="lb-nav">
        <button type="button" class="btn btn-outline btn-sm" onclick="stepLightbox(-1)">‹ ก่อนหน้า</button>
        <button type="button" class="btn btn-outline btn-sm" onclick="stepLightbox(1)">ถัดไป ›</button>
      </div>` : ''}
    </div>`;
}
function stepLightbox(d) { if (!lbState) return; const n = lbState.imgs.length; lbState.i = (lbState.i + d + n) % n; paintLightbox(); }
function closeLightbox() { lbState = null; paintLightbox(); }
function lbKey(e) {
  if (e.key === 'Escape') closeLightbox();
  else if (e.key === 'ArrowRight') stepLightbox(1);
  else if (e.key === 'ArrowLeft') stepLightbox(-1);
}
