// ของแถม (ฟรีตามจำนวนเค้กปอนด์) + ของเสริม (จ่ายเพิ่ม) หน้าตะกร้า · ข้อมูลรายการอยู่ data-menu.js
// ออเดอร์เก็บใน field addons = [{ id, kind:'free'|'paid', name, qty, freeQty, extraQty, price, amount, unit, digits }]
// ออเดอร์เก่า (ก่อน 7 ธ.ค. 69) ไม่มี kind/amount → ถือเป็นของเสริม คิด price × qty

// จำนวนเค้กปอนด์ในตะกร้า (กล้วยหอม/ปุยฝ้าย size = null ไม่นับ)
function poundCakeCount() {
  return cart.reduce((s, c) => s + (Number(c.size) > 0 ? c.qty : 0), 0);
}
function addonQty(id) { if (!formState.addons) formState.addons = {}; return formState.addons[id] || 0; }

// สรุปโควต้าของแถม: { topper: {quota, used}, candle: {quota, used} }
function addonQuota() {
  const q = poundCakeCount();
  const used = pool => FREE_ADDONS.filter(a => a.pool === pool && !a.outOfStock).reduce((s, a) => s + addonQty(a.id), 0);
  return { topper: { quota: q, used: used('topper') }, candle: { quota: q, used: used('candle') } };
}

function selectedAddons() {
  const left = { topper: poundCakeCount(), candle: poundCakeCount() };
  const out = [];
  FREE_ADDONS.forEach(a => {
    if (a.outOfStock) return;
    const qty = addonQty(a.id);
    if (!qty) return;
    const freeQty = Math.min(qty, left[a.pool]);
    left[a.pool] -= freeQty;
    const extraQty = qty - freeQty;
    out.push({ id: a.id, kind: 'free', name: a.short, qty, freeQty, extraQty, price: ADDON_EXTRA_PRICE, amount: extraQty * ADDON_EXTRA_PRICE, unit: 'ชิ้น' });
  });
  ADDON_ITEMS.forEach(a => {
    if (a.outOfStock) return;
    const qty = addonQty(a.id);
    if (!qty) return;
    const row = { id: a.id, kind: 'paid', name: a.short, qty, price: a.price, amount: a.price * qty, unit: a.unit };
    if (a.needDigits) row.digits = formState.candleDigits || '';
    out.push(row);
  });
  return out;
}
function addonAmount(a) { return a.amount != null ? Number(a.amount) || 0 : (Number(a.price) || 0) * (Number(a.qty) || 0); }
function addonTotalOf(o) { return ((o && o.addons) || []).reduce((s, a) => s + addonAmount(a), 0); }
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
  const sec = (title, arr) => arr.length ? `<div class="ox-sum"><b>${title}</b>${arr.map(a => `<div>• ${esc(addonLineText(a))}</div>`).join('')}</div>` : '';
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
  const t = FREE_ADDONS.filter(a => a.pool === 'topper' && !a.outOfStock && addonQty(a.id)).map(a => `${a.short} ×${addonQty(a.id)}`);
  return t.length ? t.join(', ') : 'ไม่ใส่ป้าย';
}

function hasTopperAddon(o) { return (o.addons || []).some(a => a.kind === 'free' && String(a.id).startsWith('topper_')); }

function changeAddon(id, d) {
  if ([...FREE_ADDONS, ...ADDON_ITEMS].some(a => a.id === id && a.outOfStock)) return; // สินค้าหมด กดเพิ่มไม่ได้
  const before = addonQty(id);
  formState.addons[id] = Math.max(0, Math.min(20, before + d));
  if (id === 'candle_number' && !formState.addons[id]) formState.candleDigits = '';
  render();
  // เพิ่งเลือกเทียนตัวเลขครั้งแรก → เด้งไปที่ช่องกรอกเลขเลย
  if (id === 'candle_number' && !before && formState.addons[id]) {
    const f = document.getElementById('fCandleDigits');
    if (f) f.focus();
  }
}
// พิมพ์ตัวเลขเทียน: เก็บเฉพาะตัวเลข · ตอนพิมพ์เสร็จ (change) ปรับจำนวนเทียนให้เท่าจำนวนหลัก
// พิมพ์ตัวเลขเทียน: เก็บเฉพาะตัวเลข + ปรับจำนวนเทียน = จำนวนหลักทันที
// ไม่ render() ทั้งหน้า (ไม่งั้นบน iPhone ตอนแตะปุ่ม/ช่องถัดไป การแตะครั้งแรกหาย) → อัปเดตเฉพาะจุดที่เกี่ยว (refreshCheckoutParts)
function inputCandleDigits(el) {
  const v = el.value.replace(/[^0-9]/g, '').slice(0, 6);
  if (el.value !== v) el.value = v;
  formState.candleDigits = v;
  if (v) formState.addons.candle_number = v.length;
  const box = el.closest('.ox-digits');
  if (box) box.classList.toggle('need', !v);
  const msg = document.getElementById('oxNeedMsg');
  if (msg) msg.hidden = !!v;
  if (typeof refreshCheckoutParts === 'function') refreshCheckoutParts();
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

// ---------- หน้าจอเลือกของแถม/ของเสริม (ส่วนที่ 2 หน้าตะกร้า · กางตลอด ไม่พับ) ----------
function addonThumbHtml(a) {
  return `<button type="button" class="ox-th" aria-label="ดูรูปใหญ่ ${esc(a.name)}" onclick="openAddonLightbox('${a.id}', 0, this)">
      <img src="${a.imgs[0]}" alt="" width="44" height="44" decoding="async" onerror="addonImgFail(this)">
      <span class="ox-fallback" aria-hidden="true">${a.emoji}</span>
      <span class="ox-zoom" aria-hidden="true">🔍</span>${a.outOfStock ? '<span class="ox-oos-strip" aria-hidden="true">หมด</span>' : ''}
    </button>`;
}
function addonQtyHtml(a) {
  if (a.outOfStock) return '<div class="ox-oos-bar">สินค้าหมด</div>';
  const q = addonQty(a.id);
  return `<div class="ox-qty">
      <button type="button" class="ox-qb" aria-label="ลด ${esc(a.short)}" onclick="changeAddon('${a.id}', -1)"${q ? '' : ' disabled'}>−</button>
      <b id="oxQty_${a.id}">${q}</b>
      <button type="button" class="ox-qb" aria-label="เพิ่ม ${esc(a.short)}" onclick="changeAddon('${a.id}', 1)">+</button>
    </div>`;
}
// การ์ดป้าย/เทียนฟรี (วาง 2 คอลัมน์): รูป+ชื่อด้านบน ปุ่มจำนวนด้านล่าง
function addonTileHtml(a) {
  return `<div class="ox-tile${addonQty(a.id) ? ' on' : ''}${a.outOfStock ? ' oos' : ''}">
      <div class="ox-top">${addonThumbHtml(a)}<button type="button" class="ox-name ox-namebtn" onclick="openAddonLightbox('${a.id}', 0, this.closest('.ox-top').querySelector('.ox-th'))">${esc(a.short)}</button></div>
      ${a.detail ? `<div class="ox-detail">${esc(a.detail)}</div>` : ''}
      ${addonQtyHtml(a)}
    </div>`;
}
// การ์ดของเสริม (2 คอลัมน์): รูป+ชื่อ+ราคา ด้านบน ปุ่มจำนวนด้านล่าง
function addonPaidTileHtml(a) {
  return `<div class="ox-tile${addonQty(a.id) ? ' on' : ''}${a.outOfStock ? ' oos' : ''}">
      <div class="ox-top">${addonThumbHtml(a)}<div class="ox-info"><button type="button" class="ox-name ox-namebtn" onclick="openAddonLightbox('${a.id}', 0, this.closest('.ox-top').querySelector('.ox-th'))">${esc(a.short)}</button>
        <div class="ox-price">${fmt(a.price)} บ./${a.unit}${a.needDigits ? ' · <span class="ox-needtag">ต้องบอกเลข</span>' : ''}${a.imgs.length > 1 ? ` · <button type="button" class="ox-link" onclick="openAddonLightbox('${a.id}', 1)">ดูขนาด</button>` : ''}</div></div></div>
      ${a.detail ? `<div class="ox-detail">${esc(a.detail)}</div>` : ''}
      ${addonQtyHtml(a)}
    </div>`;
}
function addonImgFail(img) {
  const b = img.parentNode;
  if (b) b.classList.add('noimg');
  img.remove();
}

function quotaBarHtml(label, unit, info) {
  const { quota, used } = info;
  if (!quota) return `<div class="ox-bar warn">ยังไม่มีเค้กปอนด์ในตะกร้า · ${label}คิด${unit}ละ ${ADDON_EXTRA_PRICE} บ.</div>`;
  const extra = Math.max(0, used - quota);
  return `<div class="ox-bar${extra ? ' warn' : ''}">${label}: ฟรี ${quota} ${unit} · เลือกแล้ว ${used}${extra ? ` · เกิน ${extra} = <b>+${fmt(extra * ADDON_EXTRA_PRICE)} บ.</b>` : ` <span class="ox-sub">(เกินคิด ${ADDON_EXTRA_PRICE} บ./${unit})</span>`}</div>`;
}

// ช่องกรอกเลขเทียน: วางใต้การ์ดเทียนตัวเลขทันที (เต็มแถวใน grid) · ว่าง = กรอบแดงเตือน
function digitsBoxHtml() {
  const dg = formState.candleDigits || '';
  return `<div class="ox-digits${dg ? '' : ' need'}">
        <label for="fCandleDigits">🔢 อยากได้เลขอะไรบนเทียน? * <span class="ox-sub">(เลข 1 ตัว = เทียน 1 ตัว)</span></label>
        <input id="fCandleDigits" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="6" placeholder="เช่น 35 หรือ 2027" value="${esc(dg)}" oninput="inputCandleDigits(this)">
        <div class="ox-need-msg" id="oxNeedMsg"${dg ? ' hidden' : ''}>⚠️ ยังไม่ได้ใส่เลข — ร้านต้องรู้เลขก่อนถึงจะสั่งได้ครับ</div>
      </div>`;
}

function addonPickerHtml() {
  try {
    const qt = addonQuota();
    const toppers = FREE_ADDONS.filter(a => a.pool === 'topper');
    const candle = FREE_ADDONS.filter(a => a.pool === 'candle');
    const numItem = ADDON_ITEMS.find(a => a.needDigits);
    const numQty = numItem ? addonQty(numItem.id) : 0;
    return `
    <div class="card ox-card" id="extrasSection">
      <h2 class="ox-h2">🎁 2. ของแถมฟรี และของเสริม</h2>
      <div class="ox-hint">🔍 <b>แตะที่รูปหรือชื่อ</b> เพื่อดูภาพใหญ่ชัด ๆ</div>
      <div class="ox-sec">🎁 ของแถมฟรี <span class="ox-sub">(ฟรีตามจำนวนเค้กปอนด์ · ไม่นับกล้วยหอม)</span></div>
      ${quotaBarHtml('ป้ายปัก (เลือกได้ทุกแบบ)', 'ชิ้น', qt.topper)}
      <div class="ox-grid2">${toppers.map(addonTileHtml).join('')}</div>
      ${quotaBarHtml('เทียนวันเกิด', 'กล่อง', qt.candle)}
      <div class="ox-grid2">${candle.map(addonTileHtml).join('')}</div>
      <div class="ox-sec ox-sec2">🛍️ ของเสริม <span class="ox-sub">(จ่ายเพิ่ม)</span></div>
      <div class="ox-grid2">${ADDON_ITEMS.map(a => addonPaidTileHtml(a) + (a.needDigits && addonQty(a.id) ? digitsBoxHtml() : '')).join('')}</div>
      <div class="ox-tip">ไม่เอาของแถม ข้ามส่วนนี้ได้เลยครับ</div>
    </div>`;
  } catch (e) {
    console.error(e);
    return `<div class="card notice-box notice-amber">โหลดรายการของแถมไม่สำเร็จ กรุณาปิดแล้วเปิดหน้าเว็บใหม่ หรือเขียนในช่องหมายเหตุแทนได้ครับ</div>`;
  }
}

// ---------- ดูรูปใหญ่ (lightbox แบบเบา ไม่ใช้ไลบรารี) ----------
let lbState = null; // { imgs, i, name }
function openAddonLightbox(id, i, btn) {
  if (btn && btn.classList.contains('noimg')) return showToast('ยังไม่มีรูปตัวอย่างของรายการนี้ครับ');
  const a = FREE_ADDONS.concat(ADDON_ITEMS).find(x => x.id === id);
  if (!a) return;
  lbState = { imgs: a.imgs, i: i || 0, name: a.name, detail: a.detail || '' };
  paintLightbox();
}
function paintLightbox() {
  let el = document.getElementById('oxLightbox');
  if (!lbState) { if (el) el.remove(); document.removeEventListener('keydown', lbKey); return; }
  if (!el) {
    el = document.createElement('div');
    el.id = 'oxLightbox';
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
      ${lbState.detail ? `<div class="lb-detail">${esc(lbState.detail)}</div>` : ''}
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
