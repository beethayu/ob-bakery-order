// หน้าตรวจสอบตะกร้า เลือกวันรับเค้ก และกรอกข้อมูลผู้สั่ง
function viewCheckout() {
  const total = cartGoodsTotal();
  const addonSum = addonTotal();
  const minDate = getMinDateStr();
  const dv = calcDeliveryFee(formState.deliveryMethod, formState.deliveryZone, total, currentDist().km);
  const noZone = formState.deliveryMethod === 'delivery' && !dv.zone; // เลือกจัดส่งแต่ยังไม่มีโซน
  if (dv.isTbd) dv.suggestedFee = currentSuggestedFee();
  const isDeliv = formState.deliveryMethod === 'delivery';

  return `<div class="co">
    <div style="margin-bottom:14px">
      <button class="btn btn-outline btn-sm" onclick="showTab('shop')">← กลับไปเลือกเค้กเพิ่ม</button>
    </div>

    <div class="card" id="coCart">
      <h2 style="margin:0 0 12px;color:var(--primary-dark)">🛒 1. ตรวจสอบรายการเค้กในตะกร้า</h2>
      ${cart.map((c, idx) => `
        <div class="cart-row">
          <div class="cr-name"><b>${esc(c.name)}</b> <span>${esc(sizeText(c.sizeLabel))} · ชิ้นละ ${fmt(c.price)} บ.</span></div>
          <div class="cr-line">
            <div class="qty-ctrl">
              <button type="button" class="qty-btn" aria-label="ลดจำนวน" onclick="changeCartQty(${idx}, -1)">−</button>
              <b class="cr-q">${c.qty}</b>
              <button type="button" class="qty-btn" aria-label="เพิ่มจำนวน" onclick="changeCartQty(${idx}, 1)">+</button>
            </div>
            <b class="cr-sum">${fmt(c.price * c.qty)} บ.</b>
          </div>
        </div>
      `).join('')}
      <div class="cr-total"><span>${addonSum ? 'ยอดรวม (รวมของแถม/เสริม)' : 'ยอดรวมค่าเค้ก'}</span><span>${fmt(total)} บาท</span></div>
      ${addonSum ? `<div class="cr-sub"><span>ในนี้เป็นค่าของแถมเกินสิทธิ์/ของเสริม</span><span>${fmt(addonSum)} บาท</span></div>` : ''}
      ${selectedAddons().length ? `<div class="ox-cart-sum">${addonSummaryHtml(selectedAddons())}</div>` : ''}
      ${isDeliv ? `<div style="display:flex;justify-content:space-between;gap:8px;padding-top:6px;font-size:17px;color:var(--muted)">
        <span>ค่าจัดส่ง${currentDist().km != null ? ` (~${fmtKm(currentDist().km)} กม.)` : ''} (ชำระวันส่งของ)</span>
        <span style="text-align:right${dv.fee ? ';white-space:nowrap' : ''}">${noZone ? '<b style="color:#C2410C">กรุณาเลือกโซนจัดส่ง</b>' : deliveryFeeText(dv)}</span>
      </div>
      ${!noZone ? zoneNoticeHtml(dv, 'cr-zone-note') : ''}` : ''}
    </div>

    ${addonPickerHtml()}

    <div class="card">
      <h2 style="margin:0 0 12px;color:var(--primary-dark)">📅 3. วิธีรับ วัน-เวลา และข้อมูลผู้สั่ง</h2>
      <div class="notice-box notice-amber co-rule">
        ⏰ สั่งล่วงหน้าอย่างน้อย <b>2 วัน</b> (รับเร็วสุด <b>${formatThaiDate(minDate)}</b>)
      </div>

      <label class="field-lbl">วิธีรับเค้ก *</label>
      <div class="co-grid2 co-method">
        <div class="cust-card ${!isDeliv?'active':''}" role="button" tabindex="0" onclick="setDeliveryMethod('pickup')">
          <h4>🏠 รับเองที่ร้าน</h4>
          <p>ฟรี (ทุ่งคอก)</p>
        </div>
        <div class="cust-card ${isDeliv?'active':''}" role="button" tabindex="0" onclick="setDeliveryMethod('delivery')">
          <h4>🚗 ให้ร้านจัดส่ง</h4>
          <p>รถยนต์แอร์ ส่งเป็นรอบ</p>
        </div>
      </div>

      <div class="co-grid2">
        <div class="${isDeliv ? 'co-full' : ''}">
          <label class="field-lbl" for="fDate">${isDeliv ? 'วันจัดส่ง *' : 'วันรับเค้ก *'}</label>
          <input type="date" id="fDate" min="${minDate}" value="${formState.pickupDate < minDate ? minDate : formState.pickupDate}" onchange="formState.pickupDate=this.value;updateDateWarn()">
        </div>
        <div ${isDeliv ? 'hidden' : ''}>
          <label class="field-lbl" for="fTime">เวลารับเค้ก *</label>
          <input type="time" id="fTime" min="06:30" value="${esc(formState.pickupTime || '10:00')}" required oninput="setPickupTime(this.value, true)" onchange="setPickupTime(this.value, true)">
        </div>
      </div>
      ${isDeliv ? '' : `
      <div class="time-chips" role="group" aria-label="เวลาแนะนำ">
        ${TIME_CHIPS.map(c => `<button type="button" class="time-chip${(formState.pickupTime || '10:00') === c.t ? ' active' : ''}" data-t="${c.t}" onclick="setPickupTime('${c.t}')"><small>${c.lbl}</small><b>${c.t}</b></button>`).join('')}
      </div>
      <div class="field-hint time-hint">🏠 ร้านอยู่บ้าน รับได้ตลอดตั้งแต่เช้าตรู่ – ค่ำ</div>`}
      ${closedListHtml()}
      <div id="fQuota"></div>
      <div id="fDateWarn">${isClosedDate(formState.pickupDate) ? `<div class="notice-box notice-amber" style="margin-top:8px">⛔ ขออภัย วันที่ ${formatThaiDate(formState.pickupDate)} คิวอบเต็มแล้ว กรุณาเลือกวันอื่นครับ</div>` : ""}</div>

      ${isDeliv ? `
        <label class="field-lbl" id="fZoneLbl" style="margin-top:12px">เลือกโซนจัดส่ง *</label>
        <div class="cust-type-grid co-zones co-zones3 co-zone-wrap" id="fZoneWrap">
          ${DELIVERY_CONFIG.zones.map(z => `
            <div class="cust-card ${formState.deliveryZone===z.id?'active':''}" role="button" tabindex="0" onclick="setDeliveryZone('${z.id}')">
              <h4>${esc(z.name)}</h4>
              <p>${esc(z.desc)}</p>
            </div>`).join('')}
        </div>
        <div id="fZoneNote">${noZone
          ? `<div class="notice-box notice-amber" style="margin-top:10px">👆 กรุณาเลือกโซนจัดส่ง หรือปักหมุด/กด "ใช้ตำแหน่งตอนนี้" ด้านล่างให้ระบบเลือกให้ครับ</div>`
          : zoneNoticeHtml(dv)}</div>
        <label class="field-lbl" style="margin-top:14px">เลือกรอบเวลาจัดส่ง *</label>
        <div class="cust-type-grid co-slots co-slots3">
          ${DELIVERY_CONFIG.timeSlots.slice().sort((a, b) => a.start.localeCompare(b.start)).map(s => `
            <div class="cust-card ${formState.deliverySlot===s.id?'active':''}${s.desc ? ' slot-wide' : ''}" role="button" tabindex="0" onclick="setDeliverySlot('${s.id}')">
              <h4>${esc(s.label)}</h4>
              <p>${esc(s.time)}${s.desc ? `<br><span class="slot-desc">${esc(s.desc)}</span>` : ''}</p>
            </div>`).join('')}
        </div>
        <label class="field-lbl" style="margin-top:14px">ที่อยู่ / จุดสังเกต *</label>
        <textarea id="fAddr" rows="2" maxlength="300" placeholder="${formState.customerType === 'org' ? 'เช่น โรงเรียนวัดทุ่งคอก (ส่งที่ห้องพักครู / ห้องธุรการ / ป้อมยาม)' : 'เช่น บ้านเลขที่ หมู่บ้าน ซอย หรือจุดสังเกตใกล้เคียง'}" oninput="formState.deliveryAddress=this.value">${esc(formState.deliveryAddress)}</textarea>
        <label class="field-lbl" style="margin-top:10px">ลิงก์ปักหมุด Google Maps (ถ้ามี)</label>
        <input type="url" id="fMap" maxlength="300" style="min-height:44px" value="${esc(formState.deliveryMap)}" placeholder="วางลิงก์จาก Google Maps เพื่อความแม่นยำ" oninput="formState.deliveryMap=this.value;scheduleDistCheck()">
        <div class="co-grid2 co-mapbtns">
          <button type="button" class="btn btn-outline btn-sm" onclick="useMyLocation()">📍 ใช้ตำแหน่งตอนนี้</button>
          <a class="btn btn-outline btn-sm" href="https://maps.google.com" target="_blank" rel="noopener">🗺️ เปิดแผนที่</a>
        </div>
        ${/^https?:\/\//i.test(formState.deliveryMap) ? `<div class="field-hint"><a href="${esc(formState.deliveryMap)}" target="_blank" rel="noopener">🔎 เปิดดูหมุด</a> เช็กว่าตรงบ้านไหม</div>` : ""}
        <div id="fDist">${distBoxHtml()}</div>
      ` : ''}

      <div class="co-grid2 co-gap">
        <div>
          <label class="field-lbl" for="fName">ชื่อ-นามสกุล หรือ ชื่อเล่น *</label>
          <div class="ob-hp" aria-hidden="true"><label>เว้นว่างไว้<input type="text" id="fObHp" name="ob_hp_x" tabindex="-1" autocomplete="off" value=""></label></div>
          <input type="text" id="fName" value="${esc(formState.name)}" placeholder="เช่น พี่นิด" autocomplete="name" oninput="formState.name=this.value">
        </div>
        <div>
          <label class="field-lbl" for="fPhone">เบอร์โทรศัพท์ *</label>
          <input type="tel" id="fPhone" value="${esc(formState.phone)}" placeholder="081-234-5678" inputmode="tel" autocomplete="tel" maxlength="20" oninput="formState.phone=this.value">
        </div>
      </div>
      <div class="co-field">
        <label class="field-lbl" for="fFb">ชื่อ Facebook (ไม่บังคับ)</label>
        <input type="text" id="fFb" value="${esc(formState.fbName)}" placeholder="จำไม่ได้ เว้นว่างไว้ได้เลยครับ" oninput="formState.fbName=this.value">
      </div>
      <div class="co-field">
        <label class="field-lbl" for="fNote">หมายเหตุเพิ่มเติม (ถ้ามี)</label>
        <input type="text" id="fNote" value="${esc(formState.note)}" placeholder="เช่น เขียนชื่อบนหน้าเค้ก" oninput="formState.note=this.value">
        <label class="rc-check"><input type="checkbox" id="fNeedReceipt" ${formState.needReceipt ? 'checked' : ''} onchange="toggleReceipt(this.checked)"> 🧾 ต้องการบิลเงินสด (สำหรับเบิกโรงเรียน/หน่วยงาน)</label>
        <div id="fReceiptBox" class="rc-box" ${formState.needReceipt ? '' : 'hidden'}>
          <label class="field-lbl" for="fReceiptName">ชื่อโรงเรียน / หน่วยงานที่ออกบิล *</label>
          <input type="text" id="fReceiptName" maxlength="150" value="${esc(formState.receiptName)}" placeholder="เช่น โรงเรียนบ้านทุ่งคอก" oninput="formState.receiptName=this.value">
        </div>
      </div>

      <label class="field-lbl" style="margin-top:16px">4. เลือกประเภทลูกค้า *</label>
      <div class="cust-type-grid co-cust3" id="coCustType">
        <div class="cust-card ${formState.customerType==='new'?'active':''}" role="button" tabindex="0" onclick="setCustType('new')">
          <h4>🆕 ลูกค้าใหม่ (มัดจำ ${SHOP_INFO.payment.depositPercent}%)</h4>
          <p>โอนมัดจำ <b>${fmt(calcDeposit(total))} บาท</b> (${noZone ? `คงเหลือ ${fmt(Math.max(0, total - calcDeposit(total)))} บ. + ค่าส่ง จ่ายวันรับเค้ก` : remainLabel(total, isDeliv ? dv.fee : 0, isDeliv && dv.isTbd)}) แล้วส่งรหัสออเดอร์พร้อมสลิปในแชทเพจ · เลขบัญชีจะขึ้นหลังกดสั่ง</p>
        </div>
        <div class="cust-card ${formState.customerType==='regular'?'active':''}" role="button" tabindex="0" onclick="setCustType('regular')">
          <h4>⭐ ลูกค้าเก่า (เคยสั่งแล้ว)</h4>
          <p>ไม่ต้องทักแชท ไม่ต้องโอนมัดจำ รอร้านกดยืนยันคิว แล้วชำระเงินวันรับเค้กได้เลย</p>
        </div>
        <div class="cust-card ${formState.customerType==='org'?'active':''}" role="button" tabindex="0" onclick="setCustType('org')">
          <h4>🏫 โรงเรียน / หน่วยงานราชการ</h4>
          <p>ไม่ต้องโอนมัดจำ ชำระเงินวันรับเค้ก · ต้องการบิลเงินสด ติ๊กใต้ช่องหมายเหตุด้านบนได้เลย</p>
        </div>
      </div>

      <button type="button" class="btn btn-green co-submit" id="coSubmit" ${isSubmitting ? 'disabled' : ''} onclick="submitOrder()">
        ${isSubmitting ? '⏳ กำลังส่งออเดอร์เข้าระบบร้าน...' : `📋 ตรวจสอบข้อมูลก่อนสั่งจอง (${noZone ? `${fmt(total)} บาท ยังไม่รวมค่าส่ง` : isDeliv && dv.isTbd ? `${fmt(total)} บาท + ค่าส่งรอร้านแจ้ง` : `${fmt(total + dv.fee)} บาท${dv.fee ? ' รวมค่าส่ง' : ''}`})`}
      </button>
    </div>
  </div>`;
}

// อัปเดตเฉพาะส่วนยอดเงิน (ตะกร้า / ประเภทลูกค้า / ปุ่มสั่ง) โดยไม่แตะช่องที่ลูกค้ากำลังพิมพ์
function refreshCheckoutParts() {
  if (currentTab !== 'checkout') return;
  const tmp = document.createElement('div');
  tmp.innerHTML = viewCheckout();
  ['coCart', 'fZoneNote', 'coCustType', 'coSubmit', 'oxQty_candle_number'].forEach(id => {
    const live = document.getElementById(id), fresh = tmp.querySelector('#' + id);
    if (live && fresh) live.innerHTML = fresh.innerHTML;
  });
}

function changeCartQty(idx, delta) {
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) cart.splice(idx, 1);
  if (cart.length === 0 && currentTab === 'checkout') currentTab = 'shop';
  render();
}

function toggleReceipt(on) {
  formState.needReceipt = !!on;
  const box = document.getElementById('fReceiptBox');
  if (box) box.hidden = !on;
  if (on) { const f = document.getElementById('fReceiptName'); if (f) f.focus(); }
}
// ปุ่มลัดเวลารับเค้ก (รับเองที่ร้าน) · ไม่วาดหน้าใหม่ แค่ใส่ค่า + ไฮไลต์ปุ่มที่ตรง
const TIME_CHIPS = [{ t: '06:30', lbl: 'เช้าตรู่' }, { t: '09:00', lbl: 'เช้า' }, { t: '12:00', lbl: 'เที่ยง' }, { t: '17:00', lbl: 'เย็น' }];
function setPickupTime(v, fromInput) {
  formState.pickupTime = v || '';
  const f = document.getElementById('fTime');
  if (f && !fromInput) { f.value = v; if (typeof clearFieldError === 'function') clearFieldError(f); }
  document.querySelectorAll('.time-chip').forEach(b => b.classList.toggle('active', b.dataset.t === v));
}
function setDeliveryMethod(m) { formState.deliveryMethod = m; render(); if (m === 'delivery' && formState.deliveryMap) checkDistance(); }
function setDeliveryZone(z) { formState.deliveryZone = z; render(); }
function setDeliverySlot(s) { formState.deliverySlot = s; render(); }

function setCustType(t) {
  formState.customerType = t;
  render();
}

// ปุ่มเขียวหน้าตะกร้า: ตรวจฟอร์มครบ → เปิดหน้าต่างสรุปให้ลูกค้าตรวจก่อน (ยังไม่ส่ง)
let confirmForm = null;
// ===== กันสแปม: ช่องดักบอท (honeypot · คนจริงมองไม่เห็น) + เว้น 60 วิ หลังสั่งสำเร็จจากเครื่องเดิม =====
const ORDER_COOLDOWN_MS = 60000;
function honeypotFilled() { const el = document.getElementById('fObHp'); return !!(el && el.value); }
function orderCooldownLeft() {
  let last = 0;
  try { last = Number(localStorage.getItem('ob_last_order_ms')) || 0; } catch (e) {}
  const left = ORDER_COOLDOWN_MS - (Date.now() - last);
  return left > 0 && left <= ORDER_COOLDOWN_MS ? Math.ceil(left / 1000) : 0;
}
function submitOrder() {
  if (isSubmitting) return;
  if (honeypotFilled()) return; // บอทกรอกช่องที่ซ่อนไว้ → หยุดเงียบ ๆ
  const wait = orderCooldownLeft();
  if (wait) { showToast(`เพิ่งส่งออเดอร์ไป รอสักครู่อีก ${wait} วินาที แล้วค่อยกดสั่งใหม่นะครับ`); return; }
  if (cart.length > 30) { showToast('สั่งได้ครั้งละไม่เกิน 30 รายการ กรุณาแยกเป็น 2 ออเดอร์นะครับ'); return; } // Rules: items ≤ 30
  const f = collectOrderForm();
  if (!f) return;
  confirmForm = f;
  paintConfirmSheet();
}

// ---------- ตรวจฟอร์มแบบ inline (กรอบแดง + ข้อความใต้ช่อง + เลื่อนไปช่องแรกที่ผิด) ----------
function clearFieldErrors() {
  document.querySelectorAll('#mainContainer .is-invalid').forEach(el => el.classList.remove('is-invalid'));
  document.querySelectorAll('#mainContainer .field-err').forEach(el => el.remove());
}
function clearFieldError(el) {
  if (!el || !el.classList.contains('is-invalid')) return;
  el.classList.remove('is-invalid');
  if (el.id) document.querySelectorAll(`.field-err[data-for="${el.id}"]`).forEach(x => x.remove());
}
// พิมพ์/เลือกใหม่ = ลบแดงของช่องนั้นทันที
document.addEventListener('input', e => clearFieldError(e.target), true);
document.addEventListener('change', e => clearFieldError(e.target), true);

// อ่าน+ตรวจฟอร์มทุกข้อพร้อมกัน · ไม่ผ่าน = ทำเครื่องหมายแดง แล้วคืน null
function collectOrderForm() {
  clearFieldErrors();
  const $ = id => document.getElementById(id);
  const val = (id, fb) => ($(id) ? $(id).value : (fb || '')).trim();
  const errs = [];
  const bad = (id, msg) => { const el = $(id); if (el) errs.push({ el, msg }); };

  const minDate = getMinDateStr();
  const dateVal = $('fDate').value;
  const timeVal = $('fTime').value;
  const topperVal = topperSummary();
  const noteVal = val('fNote');
  const nameVal = val('fName');
  const phoneVal = val('fPhone');
  const fbVal = val('fFb');
  const isDeliv = formState.deliveryMethod === 'delivery';
  const addrVal = val('fAddr', formState.deliveryAddress);
  const mapVal = val('fMap', formState.deliveryMap);

  // เทียนตัวเลข (ช่องว่าง = มีข้อความแดงในกล่องอยู่แล้ว ไม่ต้องซ้ำ)
  const adErr = addonValidateMsg();
  if (adErr) bad('fCandleDigits', formState.candleDigits ? adErr : '');
  // วันรับ
  if (!dateVal || dateVal < minDate) bad('fDate', `เลือกวันล่วงหน้าอย่างน้อย 2 วัน (ตั้งแต่ ${formatThaiDate(minDate)})`);
  else if (isClosedDate(dateVal)) bad('fDate', `วันที่ ${formatThaiDate(dateVal)} คิวอบเต็มแล้ว กรุณาเลือกวันอื่น`);
  else { const q = quotaBlockMsg(dateVal); if (q) bad('fDate', q); }
  // เวลารับ (รับเอง)
  if (!isDeliv && !/^\d{1,2}:\d{2}/.test(timeVal || '')) bad('fTime', 'กรุณาเลือกเวลารับเค้ก');
  else if (!isDeliv && timeVal.padStart(5, '0') < '06:30') bad('fTime', 'รับเค้กได้ตั้งแต่ 06:30 น. เป็นต้นไป');
  // จัดส่ง
  if (isDeliv) {
    const cd = currentDist(), autoZ = cd.km != null ? zoneForKm(cd.km, cd.lat) : null;
    if (autoZ && DELIVERY_CONFIG.zones.some(z => z.id === formState.deliveryZone) && !sameZoneRule(formState.deliveryZone, autoZ.id))
      bad('fZoneWrap', `หมุดห่างร้านประมาณ ${fmtKm(cd.km)} กม. ตรงกับ "${autoZ.name}" กรุณาเลือกโซนให้ตรงกับหมุด`);
    else if (!DELIVERY_CONFIG.zones.some(z => z.id === formState.deliveryZone)) bad('fZoneWrap', 'กรุณาเลือกโซนจัดส่ง (หรือปักหมุด/กด "ใช้ตำแหน่งตอนนี้" ให้ระบบเลือกให้)');
    if (!addrVal) bad('fAddr', 'กรุณากรอกที่อยู่หรือจุดสังเกตสำหรับจัดส่ง');
    if (mapVal && !/^https?:\/\//i.test(mapVal)) bad('fMap', 'ลิงก์ต้องขึ้นต้นด้วย http:// หรือ https:// (หรือเว้นว่างไว้)');
  }
  // ผู้สั่ง
  if (!nameVal) bad('fName', 'กรุณากรอกชื่อผู้สั่ง');
  if (!phoneVal) bad('fPhone', 'กรุณากรอกเบอร์โทรศัพท์');
  else if (!isValidThaiPhone(phoneVal)) bad('fPhone', 'เบอร์ไม่ถูกต้อง ใส่ 9–10 หลัก เช่น 081-234-5678');
  // บิลเงินสด: ต่อท้ายใน note (ไม่สร้าง field ใหม่) → เข้า LINE / หลังบ้าน / ใบจัดของเอง
  let noteOut = noteVal;
  if (formState.customerType === 'org') noteOut = (noteOut ? noteOut + ' ' : '') + ORG_TAG;
  if (formState.needReceipt) {
    const rn = val('fReceiptName', formState.receiptName);
    if (!rn) bad('fReceiptName', 'กรุณากรอกชื่อโรงเรียน/หน่วยงาน (หรือเอาเครื่องหมายถูกออกถ้าไม่ต้องการบิล)');
    else {
      formState.receiptName = rn;
      noteOut = (noteOut ? noteOut + ' ' : '') + `[ต้องการบิลเงินสด: ${rn}]`;
    }
  }
  if (noteOut.length > 1000) bad('fNote', 'หมายเหตุยาวเกินไป กรุณาย่อให้สั้นลง');

  if (errs.length) {
    errs.forEach(({ el, msg }) => {
      el.classList.add('is-invalid');
      if (msg) el.insertAdjacentHTML('afterend', `<div class="field-err" data-for="${el.id}" role="alert">⚠️ ${esc(msg)}</div>`);
    });
    // ช่องแรกจากบนลงล่าง
    const first = errs.map(e => e.el).sort((x, y) => (x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING) ? -1 : 1)[0];
    const target = first.id === 'fZoneWrap' ? ($('fZoneLbl') || first) : first;
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    // โฟกัสเฉพาะช่องพิมพ์ (ช่องวันที่/เลือก บน iPhone จะเด้งตัวเลือกขึ้นมาบังจอ)
    if (/^(text|tel|url|search|)$/.test(first.type || '') && (first.tagName === 'INPUT' || first.tagName === 'TEXTAREA')) {
      setTimeout(() => { try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); } }, 350);
    }
    return null;
  }
  return { dateVal, timeVal, topperVal, noteVal: noteOut, nameVal, phoneVal, fbVal, isDeliv, addrVal, mapVal };
}

// ปุ่ม "ยืนยันส่งออเดอร์" ในหน้าต่างสรุป → ส่งเข้า Firestore จริง
async function confirmSubmitOrder() {
  if (isSubmitting || !confirmForm) return;
  if (honeypotFilled() || orderCooldownLeft()) { confirmForm = null; paintConfirmSheet(); return; }
  const { dateVal, timeVal, topperVal, noteVal, nameVal, phoneVal, fbVal, isDeliv, addrVal, mapVal } = confirmForm;
  isSubmitting = true;
  render();
  paintConfirmSheet();

  const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rand4 = () => { const a = new Uint32Array(4); (window.crypto && crypto.getRandomValues) ? crypto.getRandomValues(a) : a.forEach((_, i) => a[i] = Math.random() * 4294967296); return Array.from(a, n => CODE_CHARS[n % CODE_CHARS.length]).join(''); };
  const newCode = () => `OB-${dateVal.slice(5,7)}${dateVal.slice(8,10)}-${rand4()}`;
  // ถ้ารอบก่อนส่งไม่สำเร็จ (เน็ตหลุด) ใช้รหัสเดิม เพื่อไม่ให้ร้านได้ออเดอร์ซ้ำ 2 ใบ
  const reuse = retryOrderMeta && retryOrderMeta.code.slice(3, 7) === `${dateVal.slice(5,7)}${dateVal.slice(8,10)}`;
  const code = reuse ? retryOrderMeta.code : newCode();
  const total = cartGoodsTotal();
  const nowMs = reuse ? retryOrderMeta.createdAtMs : Date.now();

  const ord = {
    code,
    createdAt: new Date(nowMs).toLocaleString('th-TH'),
    createdAtMs: nowMs,
    updatedAtMs: nowMs,
    pickupDate: dateVal,
    pickupTime: isDeliv ? (DELIVERY_CONFIG.timeSlots.find(s => s.id === formState.deliverySlot) || DELIVERY_CONFIG.timeSlots[0]).start : timeVal,
    topper: topperVal,
    note: noteVal,
    name: nameVal,
    phone: /^\s*(\+|00)?66/.test(phoneVal) ? normalizeThaiPhone(phoneVal) : phoneVal, // +66… (Autofill) → 08… ให้ร้านกดโทรได้
    phoneClean: normalizeThaiPhone(phoneVal),
    fbName: fbVal,
    customerType: formState.customerType === 'new' ? 'new' : 'regular', // org → 'regular' (Rules รับแค่ 2 ค่า) + แท็กใน note
    status: formState.customerType === 'new' ? 'รอโอนมัดจำ' : 'รอยืนยันคิว',
    importedToKitchen: false,
    items: cart.map(c => Object.assign({ menuId: c.menuId, name: c.name, sizeLabel: c.sizeLabel, size: c.size, price: c.price, qty: c.qty }, c.design ? { design: c.design } : {}, c.designNote ? { designNote: c.designNote } : {})),
    addons: selectedAddons(),
    total,
    delivery: buildDeliveryInfo(total, addrVal, mapVal)
  };

  let res = await saveOrderToCloud(ord);
  // รหัสชนกับออเดอร์อื่น -> สุ่มใหม่ (สูงสุด 3 ครั้ง)
  for (let i = 0; i < 3 && res.duplicate; i++) {
    ord.code = newCode();
    res = await saveOrderToCloud(ord);
  }
  isSubmitting = false;
  confirmForm = null;
  paintConfirmSheet();

  if (!res.ok) {
    // ส่งไม่สำเร็จ: เก็บตะกร้าไว้ ให้ลูกค้ากดส่งใหม่ (ใช้รหัสเดิม) ห้ามขึ้นหน้า "สั่งสำเร็จ"
    retryOrderMeta = { code: ord.code, createdAtMs: ord.createdAtMs };
    render();
    alert('❌ ส่งออเดอร์ไม่สำเร็จ (อินเทอร์เน็ตอาจไม่เสถียร)\n\nกรุณากดปุ่มสีเขียว แล้วกด "ยืนยันส่งออเดอร์" อีกครั้ง\nหรือโทร ' + SHOP_INFO.phone + ' / ทักแชทเพจร้านครับ');
    return;
  }

  retryOrderMeta = null;
  try { localStorage.setItem('ob_last_order_ms', String(Date.now())); } catch (e) {}
  notifyShopNewOrder(ord.code); // เด้ง LINE หาร้าน (ไม่รอผล)
  saveCustomerInfo(ord);
  showToast('ส่งออเดอร์เข้าระบบร้านเรียบร้อยแล้วครับ!');
  lastOrder = ord;
  try { sessionStorage.setItem('ob_last_order_code', ord.code); } catch (e) {}
  cart = [];
  formState.addons = {};
  formState.candleDigits = '';
  formState.needReceipt = false; // ชื่อหน่วยงานจำไว้ เผื่อสั่งรอบหน้า
  currentTab = 'done';
  listenOrderLive(code);
  render();
  window.scrollTo(0, 0);
}

// ---------- หน้าต่างสรุปก่อนส่งออเดอร์ (bottom sheet แบบเดียวกับ #menuSheet) ----------
function closeConfirmSheet() { if (isSubmitting) return; confirmForm = null; paintConfirmSheet(); }
function paintConfirmSheet() {
  let el = document.getElementById('confirmSheet');
  if (!confirmForm || currentTab !== 'checkout') {
    if (el) el.remove();
    if (typeof menuSheetId === 'undefined' || !menuSheetId) document.body.classList.remove('sheet-open');
    return;
  }
  if (!el) {
    el = document.createElement('div');
    el.id = 'confirmSheet';
    el.className = 'sheet-bg';
    el.onclick = e => { if (e.target === el) closeConfirmSheet(); };
    document.body.appendChild(el);
  }
  document.body.classList.add('sheet-open');
  el.innerHTML = confirmSheetHtml(confirmForm);
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && confirmForm) closeConfirmSheet(); });

function confirmSheetHtml(f) {
  const total = cartGoodsTotal();
  const goods = cart.reduce((s, c) => s + c.price * c.qty, 0);
  const extra = total - goods;
  const dv = calcDeliveryFee(f.isDeliv ? 'delivery' : 'pickup', formState.deliveryZone, total, currentDist().km);
  const fee = f.isDeliv ? dv.fee : 0;
  const tbd = f.isDeliv && dv.isTbd;
  const isNew = formState.customerType === 'new';
  const dep = isNew ? calcDeposit(total) : 0;
  const slot = DELIVERY_CONFIG.timeSlots.find(s => s.id === formState.deliverySlot) || DELIVERY_CONFIG.timeSlots[0];
  const ads = selectedAddons();
  const missFree = poundCakeCount() > 0 && !ads.some(a => a.kind === 'free');
  const pin = !f.mapVal ? 'ไม่ได้ปักหมุด (ร้านอาจโทรถามทาง)'
    : distState && distState.status === 'ok' && distState.link === f.mapVal ? `ปักหมุดแล้ว · ห่างร้านประมาณ ${distState.km.toLocaleString('th-TH', { maximumFractionDigits: 1 })} กม.`
    : 'ปักหมุดแล้ว';
  const row = (k, v) => `<div class="cf-row"><span>${k}</span><b>${v}</b></div>`;
  const sending = isSubmitting;
  return `
    <div class="sheet cf-sheet" role="dialog" aria-modal="true" aria-label="ตรวจสอบข้อมูลก่อนส่งออเดอร์">
      <button type="button" class="sheet-close" aria-label="ปิด" onclick="closeConfirmSheet()" ${sending ? 'disabled' : ''}>✕</button>
      <h3 class="cf-title">📋 ตรวจสอบข้อมูลก่อนส่งออเดอร์</h3>

      <div class="cf-block">
        <div class="cf-h">${f.isDeliv ? '🚗 จัดส่ง' : '🏠 รับเองที่ร้าน'}</div>
        ${f.isDeliv ? `
          ${row('วันส่ง', esc(formatThaiDate(f.dateVal)))}
          ${row('รอบ', esc(`${slot.label} ${slot.time}`))}
          ${row('พื้นที่', (currentDist().place ? `<b>${esc(currentDist().place)}</b>` + (currentDist().km != null ? ` (~${fmtKm(currentDist().km)} กม.)` : '') + '<br>' : (currentDist().km != null ? `~${fmtKm(currentDist().km)} กม. · ` : '')) + esc(dv.zone ? dv.zone.name : '-'))}
          ${row('ที่อยู่', esc(f.addrVal))}
          ${row('หมุด', esc(pin))}` : `
          ${row('วันรับ', esc(formatThaiDate(f.dateVal)))}
          ${row('เวลา', esc(f.timeVal) + ' น.')}`}
      </div>

      <div class="cf-block cf-items">
        <div class="cf-h">🎂 รายการสั่งซื้อ</div>
        ${cart.map(c => `<div class="cf-row"><span>${esc(c.name)} <small>${esc(sizeText(c.sizeLabel))} × ${c.qty}</small></span><b>${fmt(c.price * c.qty)} บ.</b></div>`).join('')}
        ${ads.length ? `<div class="cf-ads">${addonSummaryHtml(ads)}</div>` : ''}
        ${missFree ? `<div class="cf-hint">💡 คุณมีสิทธิ์รับป้ายปัก/เทียนฟรี ยังไม่ได้เลือก (กดกลับไปแก้ไขเพื่อเลือกได้ครับ)</div>` : ''}
      </div>

      <div class="cf-block">
        <div class="cf-h">👤 ผู้สั่ง</div>
        ${row('ชื่อ', esc(f.nameVal))}
        ${row('เบอร์', esc(f.phoneVal))}
        ${f.fbVal ? row('Facebook', esc(f.fbVal)) : ''}
        ${cleanNote(f.noteVal) ? row('หมายเหตุ', esc(cleanNote(f.noteVal))) : ''}
        ${extractReceiptName(f.noteVal) ? row('บิลเงินสด', 'ออกในนาม ' + esc(extractReceiptName(f.noteVal))) : ''}
      </div>

      <div class="cf-block cf-money">
        <div class="cf-h">💰 สรุปยอด · ${isNew ? '🆕 ลูกค้าใหม่' : formState.customerType === 'org' ? '🏫 โรงเรียน/หน่วยงาน' : '⭐ ลูกค้าเก่า'}</div>
        ${row(extra ? 'ค่าเค้ก + ของแถม/เสริม' : 'ค่าเค้ก', fmt(total) + ' บาท')}
        ${f.isDeliv ? row('ค่าจัดส่ง (จ่ายวันส่ง)', tbd ? `<span class="cf-tbd">${deliveryFeeText({ isTbd: true, suggestedFee: currentSuggestedFee() })}</span>` : deliveryFeeText(dv)) : ''}
        ${f.isDeliv && !dv.isFree && dv.remainingForFree > 0 ? `<div class="cf-hint">💡 สั่งเพิ่มอีก ${fmt(dv.remainingForFree)} บาท เพื่อรับสิทธิ์ส่งฟรี!</div>` : ''}
        ${isNew ? `
          <div class="cf-dep"><span>โอนมัดจำ 50% หลังกดสั่ง</span><b>${fmt(dep)} บาท</b></div>
          <div class="cf-sub">${remainLabel(total, fee, tbd)}</div>` : `
          <div class="cf-dep cf-dep-reg"><span>จ่ายวันรับเค้ก (ไม่ต้องโอนมัดจำ)</span><b>${fmt(total + fee)} บาท${tbd ? ' + ค่าส่ง' : ''}</b></div>`}
      </div>

      <div class="cf-btns">
        <button type="button" class="btn btn-outline" onclick="closeConfirmSheet()" ${sending ? 'disabled' : ''}>← กลับไปแก้ไข</button>
        <button type="button" class="btn btn-green" onclick="confirmSubmitOrder()" ${sending ? 'disabled' : ''}>${sending ? '⏳ กำลังส่ง...' : '✅ ยืนยันส่งออเดอร์'}</button>
      </div>
    </div>`;
}

// ข้อมูลจัดส่งที่เก็บในออเดอร์ (total = ค่าเค้กอย่างเดียว · ค่าส่งอยู่ใน delivery.fee เก็บวันส่งของ)
function buildDeliveryInfo(subtotal, address, mapLink) {
  if (formState.deliveryMethod !== 'delivery') return { method: 'pickup', fee: 0 };
  const cd = currentDist();
  const calc = calcDeliveryFee('delivery', formState.deliveryZone, subtotal, cd.km);
  const slot = DELIVERY_CONFIG.timeSlots.find(s => s.id === formState.deliverySlot) || DELIVERY_CONFIG.timeSlots[0];
  return {
    method: 'delivery',
    fee: calc.fee,
    zoneId: calc.zone.id,
    zoneName: calc.zone.name,
    slotId: slot.id,
    slotLabel: `${slot.label} (${slot.time})`,
    address,
    mapLink,
    feeTbd: !!calc.isTbd, // ใส่ทุกออเดอร์ใหม่ (true = ร้านยืนยันค่าส่งในหลังบ้าน)
    ...(calc.freeReason ? { freeReason: calc.freeReason } : {}), // 'zone' = โซนส่งฟรีทุกออเดอร์ · 'min' = ยอดครบ 600
    ...(calc.isTbd && currentSuggestedFee() ? { suggestedFee: currentSuggestedFee() } : {}),
    ...(cd.km != null && distState.link === String(mapLink || '').trim() ? { distanceKm: cd.km } : {}),
    ...(cd.place && distState.link === String(mapLink || '').trim() ? { place: cd.place } : {}) // ต./อ. จาก Google
  };
}

// ดึงพิกัดมือถือ → ลิงก์ Google Maps ใส่ช่องปักหมุด (ไม่อนุญาต/ไม่สำเร็จ = แจ้งสั้น ๆ ให้พิมพ์เองได้)
function useMyLocation() {
  const fail = () => alert('ดึงตำแหน่งไม่สำเร็จ หรือยังไม่อนุญาต GPS ครับ พิมพ์ที่อยู่ หรือวางลิงก์ Google Maps เองได้เลย');
  if (!navigator.geolocation) return fail();
  showToast('กำลังหาตำแหน่ง...');
  navigator.geolocation.getCurrentPosition(pos => {
    formState.deliveryMap = `https://www.google.com/maps?q=${pos.coords.latitude.toFixed(6)},${pos.coords.longitude.toFixed(6)}`;
    const a = document.getElementById('fAddr'); if (a) formState.deliveryAddress = a.value;
    render();
    checkDistance();
  }, fail, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
}


// ---------- เช็กระยะขับรถจากร้าน (ผ่าน Apps Script ?action=checkDist) → เลือกโซนให้เอง ----------
// distState: null | { status: 'loading'|'ok'|'fail', km, zoneId, link }
let distState = null, distSeq = 0, distTimer = null;

function scheduleDistCheck() {
  clearTimeout(distTimer);
  distTimer = setTimeout(checkDistance, 800);
}

// พิกัดในลิงก์ (ถ้ามี) → ส่งเป็น lat/lng (เร็วกว่า) · ไม่มี (เช่นลิงก์สั้น maps.app.goo.gl) → ส่งลิงก์ให้สคริปต์ไล่หาเอง
function coordsInLink(t) {
  t = String(t || '').replace(/\+/g, ' ');
  try { t = decodeURIComponent(t); } catch (e) {}
  const m = t.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) ||
    t.match(/\/maps\/(?:search|place|dir(?:\/[^/?@]*)*?)\/(-?\d+\.\d+)[\s+]*,[\s+]*(-?\d+\.\d+)/) ||
    t.match(/[?&](?:q|ll|query|destination|daddr)=(?:loc:)?[\s+]*(-?\d+\.\d+)[\s+]*,[\s+]*(-?\d+\.\d+)/) ||
    t.match(/@(-?\d+\.\d+),\s*(-?\d+\.\d+)/);
  return m ? { lat: m[1], lng: m[2] } : null;
}

// ระยะประมาณจากพิกัด (เส้นตรง Haversine × 1.25 เผื่อถนนจริง) · คิดในเครื่องลูกค้า ไม่ต้องรอเน็ต
function estimateRoadKm(lat, lng) {
  const R = 6371, rad = x => x * Math.PI / 180;
  const dLat = rad(lat - SHOP_LOCATION.lat), dLng = rad(lng - SHOP_LOCATION.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(SHOP_LOCATION.lat)) * Math.cos(rad(lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)) * 1.25 * 10) / 10;
}

// ถาม Apps Script (ตัดจบที่ 5 วิ) → { km, lat } หรือ null (lat ใช้แยกโซนเหนือ/ใต้ร้าน)
async function fetchRoadKm(qs) {
  if (typeof NOTIFY_URL === 'undefined' || !NOTIFY_URL) return null;
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const t = ctl ? setTimeout(() => ctl.abort(), 5000) : null;
  try {
    // GET ธรรมดา ไม่ใส่ header เพิ่ม (Apps Script ไม่รับ preflight CORS)
    const r = await fetch(`${NOTIFY_URL}?action=checkDist&${qs}`, ctl ? { signal: ctl.signal } : undefined);
    const data = await r.json();
    const km = data && data.ok ? Number(data.km) : NaN;
    if (!isFinite(km) || km < 0) return null;
    const lat = Number(data.lat);
    const place = typeof data.place === 'string' ? data.place.trim().slice(0, 80) : '';
    return { km, lat: isFinite(lat) ? lat : null, place };
  } catch (e) {
    return null;
  } finally {
    if (t) clearTimeout(t);
  }
}

// ตั้งผลระยะ + เลือกโซนให้ · force=false = ไม่ทับโซนที่ลูกค้าเปลี่ยนเองหลังเราเลือกให้
function applyDistance(link, km, approx, force, lat, place) {
  const prevAuto = distState && distState.link === link ? distState.zoneId : null;
  if (lat == null && distState && distState.link === link) lat = distState.lat;
  const z = zoneForKm(km, lat);
  // place (ต./อ.) มาจากผล GAS เท่านั้น · ระยะประมาณการยังไม่มี
  distState = { status: 'ok', link, km, lat: lat != null ? Number(lat) : null, approx, zoneId: z ? z.id : null, place: approx ? '' : (place || '') };
  const mayMove = force || !prevAuto || formState.deliveryZone === prevAuto;
  if (z && mayMove && formState.deliveryZone !== z.id) {
    formState.deliveryZone = z.id;
    renderKeepFocus();
  } else { paintDist(); refreshCheckoutParts(); } // ระยะเปลี่ยน = ค่าส่งเปลี่ยน (ไม่วาดทั้งหน้า กันช่องที่พิมพ์อยู่หลุด)
}

// ระยะ + ละติจูดของหมุดปัจจุบัน (เช็กแล้วและลิงก์ยังเป็นอันเดิม) · ไม่รู้ = { km: null, lat: null }
function currentDist() {
  const d = distState;
  if (d && d.status === 'ok' && d.link === String(formState.deliveryMap || '').trim()) return { km: d.km, lat: d.lat, place: d.place || '' };
  return { km: null, lat: null, place: '' };
}
function fmtKm(km) { return Number(km).toLocaleString('th-TH', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }

// กล่องแจ้งสิทธิ์ส่งฟรี/ค่าส่งของโซนที่เลือก (หน้าตะกร้า: ใต้โซน และใต้ยอดรวม)
function zoneNoticeHtml(dv, cls) {
  if (!dv || !dv.zone) return '';
  const c = cls ? ` ${cls}` : '';
  if (dv.isFree) return `<div class="notice-box notice-green${c}" style="margin-top:10px">🎉 ${dv.freeReason === 'zone' ? `ระยะไม่เกิน 15 กม. <b>ส่งฟรีทุกออเดอร์ ทุกขนาด</b>` : `ยอดสั่งครบ ${fmt(dv.zone.freeThreshold)}.- ได้รับสิทธิ์ <b>ส่งฟรีถึงหน้าบ้าน!</b>`}</div>`;
  if (dv.remainingForFree > 0) {
    return `<div class="notice-box notice-amber${c}" style="margin-top:10px">💡 สั่งเพิ่มอีก <b>${fmt(dv.remainingForFree)} บาท</b> เพื่อรับสิทธิ์ส่งฟรี!${dv.isTbd ? ' (ตอนนี้ยังไม่รู้ระยะ: ปักหมุดเพื่อดูค่าส่ง หรือร้านแจ้งค่าส่งตามระยะจริงหลังสั่ง)' : ` (ประหยัดค่าส่ง ${fmt(dv.fee)} บาท)`}</div>`;
  }
  if (dv.isTbd) return `<div class="notice-box notice-amber${c}" style="margin-top:10px">📍 ค่าส่งโซนนี้ร้านจะทักแจ้งตามระยะจริงหลังสั่ง (จ่ายวันส่งของ)</div>`;
  return `<div class="notice-box notice-amber${c}" style="margin-top:10px">🚗 คิดค่าส่งตามระยะทาง ${fmt(dv.fee)} บาท (จ่ายวันส่งของ)</div>`;
}

async function checkDistance() {
  clearTimeout(distTimer);
  const link = String(formState.deliveryMap || '').trim();
  const seq = ++distSeq;
  if (!/^https?:\/\//i.test(link)) { distState = null; paintDist(); return; }
  if (distState && distState.link === link && distState.status !== 'fail') return; // ลิงก์เดิม เช็กแล้ว

  const ll = coordsInLink(link);
  if (ll) {
    // 1) มีพิกัด → โชว์ระยะประมาณทันที (ไม่มีกล่องรอ)
    applyDistance(link, estimateRoadKm(Number(ll.lat), Number(ll.lng)), true, true, Number(ll.lat));
    // 2) ขอระยะขับรถจริงเงียบ ๆ เบื้องหลัง · พัง/ช้า = ใช้ค่าประมาณต่อ
    const r = await fetchRoadKm(`lat=${encodeURIComponent(ll.lat)}&lng=${encodeURIComponent(ll.lng)}`);
    if (r && seq === distSeq) applyDistance(link, r.km, false, false, Number(ll.lat), r.place);
    return;
  }

  // ลิงก์สั้น (ไม่มีพิกัดในลิงก์) → ต้องถาม Apps Script · รอไม่เกิน 5 วิ
  distState = { status: 'loading', link };
  paintDist();
  const r = await fetchRoadKm(`url=${encodeURIComponent(link)}`);
  if (seq !== distSeq) return; // ลูกค้าเปลี่ยนลิงก์ระหว่างรอ → ทิ้งผลเก่า
  if (!r) { distState = { status: 'fail', link }; paintDist(); return; }
  applyDistance(link, r.km, false, true, r.lat, r.place);
}

// วาดทั้งหน้าใหม่แต่คืนเคอร์เซอร์ให้ช่องที่ลูกค้ากำลังพิมพ์
function renderKeepFocus() {
  const a = document.activeElement, id = a && a.id;
  let s0 = null, s1 = null;
  try { if (id) { s0 = a.selectionStart; s1 = a.selectionEnd; } } catch (e) {}
  render();
  const b = id && document.getElementById(id);
  if (b && b !== document.activeElement) {
    b.focus({ preventScroll: true });
    try { if (s0 != null) b.setSelectionRange(s0, s1); } catch (e) {}
  }
}

// ค่าส่งแนะนำจากระยะที่เช็กได้ (ลิงก์ปัจจุบัน) · ไม่มี = null
function currentSuggestedFee() {
  const d = distState;
  if (!d || d.status !== 'ok' || d.link !== String(formState.deliveryMap || '').trim()) return null;
  return suggestFeeForKm(d.km);
}

function paintDist() {
  const el = document.getElementById('fDist');
  if (el) el.innerHTML = distBoxHtml();
}

function distBoxHtml() {
  const d = distState;
  if (!d || formState.deliveryMethod !== 'delivery') return '';
  if (d.status === 'loading') return `<div class="dist-box dist-wait">⏳ กำลังเช็กระยะทางจากร้าน...</div>`;
  if (d.status === 'fail') return `<div class="dist-box dist-muted">เช็กระยะอัตโนมัติไม่ได้ เลือกโซนเองได้เลยครับ ร้านจะเปิดดูหมุดให้อีกที</div>`;
  const km = d.km.toLocaleString('th-TH', { maximumFractionDigits: 1 });
  const how = d.approx ? 'ประมาณการตามแผนที่' : 'ระยะขับรถ';
  const z = DELIVERY_CONFIG.zones.find(x => x.id === d.zoneId);
  if (!z) return '';
  if (z.id === 'outer' && formState.deliveryZone === z.id && rateFeeForKm(d.km) == null) {
    return `<div class="dist-box dist-far">📍 ระยะทางขับรถประมาณ <b>${km} กม.</b> — อยู่นอกระยะจัดส่งปกติ (เกิน ${FAR_FEE.MAX_AUTO_KM} กม.) รอร้านเช็กคิววิ่งและแจ้งค่าส่งก่อนนะครับ</div>`;
  }
  if (!sameZoneRule(formState.deliveryZone, d.zoneId)) {
    return `<div class="dist-box dist-far">📏 หมุดห่างร้านประมาณ <b>${km} กม.</b> ซึ่งตรงกับ <b>${esc(z.name)}</b> แต่ตอนนี้เลือกโซนอื่นอยู่ — ตรวจหมุดอีกครั้ง หรือ <button type="button" class="dist-fix" onclick="setDeliveryZone('${z.id}')">ใช้${esc(z.name)}</button></div>`;
  }
  return `<div class="dist-box dist-ok">📏 ห่างร้านประมาณ <b>${km} กม.</b> ${d.place ? `(<b>${esc(d.place)}</b>)` : `(${how})`} → <b>${esc(z.name)}</b></div>`;
}
