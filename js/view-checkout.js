// หน้าตรวจสอบตะกร้า เลือกวันรับเค้ก และกรอกข้อมูลผู้สั่ง
function viewCheckout() {
  const total = cartGoodsTotal();
  const addonSum = addonTotal();
  const minDate = getMinDateStr();
  const dv = calcDeliveryFee(formState.deliveryMethod, formState.deliveryZone, total);
  const isDeliv = formState.deliveryMethod === 'delivery';

  return `
    <div style="margin-bottom:14px">
      <button class="btn btn-outline btn-sm" onclick="showTab('shop')">← กลับไปเลือกเค้กเพิ่ม</button>
    </div>

    <div class="card">
      <h2 style="margin:0 0 12px;color:var(--primary-dark)">🛒 1. ตรวจสอบรายการเค้กในตะกร้า</h2>
      ${cart.map((c, idx) => `
        <div class="cart-row">
          <div>
            <b style="font-size:18px">${esc(c.name)}</b>
            <div style="color:var(--muted);font-size:15px">${esc(c.sizeLabel)} • ชิ้นละ ${fmt(c.price)} บาท</div>
          </div>
          <div style="display:flex;align-items:center;gap:14px">
            <div class="qty-ctrl">
              <button type="button" class="qty-btn" onclick="changeCartQty(${idx}, -1)">−</button>
              <b style="font-size:19px;min-width:24px;text-align:center">${c.qty}</b>
              <button type="button" class="qty-btn" onclick="changeCartQty(${idx}, 1)">+</button>
            </div>
            <b style="font-size:18px;min-width:85px;text-align:right;color:var(--primary-dark)">${fmt(c.price * c.qty)} บ.</b>
          </div>
        </div>
      `).join('')}
      <div style="display:flex;justify-content:space-between;align-items:center;padding-top:14px;font-size:21px;font-weight:800;color:var(--primary-dark)">
        <span>${addonSum ? 'ยอดรวมค่าเค้ก + ของเสริม' : 'ยอดรวมค่าเค้ก'}</span>
        <span>${fmt(total)} บาท</span>
      </div>
      ${addonSum ? `<div style="display:flex;justify-content:space-between;padding-top:4px;font-size:15.5px;color:var(--muted)"><span>(รวมของเสริม)</span><span>${fmt(addonSum)} บาท</span></div>` : ''}
      ${isDeliv ? `<div style="display:flex;justify-content:space-between;padding-top:6px;font-size:17px;color:var(--muted)">
        <span>ค่าจัดส่ง (ชำระวันส่งของ)</span>
        <span>${dv.fee ? fmt(dv.fee) + ' บาท' : 'ส่งฟรี'}</span>
      </div>` : ''}
    </div>

    <div class="card">
      <h3 style="margin:0 0 4px;color:var(--primary-dark)">🎁 เพิ่มของตกแต่ง / อุปกรณ์เสริม (ไม่บังคับ)</h3>
      ${ADDON_ITEMS.map(a => { const q = formState.addons[a.id] || 0; return `
        <div class="addon-row">
          <div><b style="font-size:17px">${a.emoji} ${esc(a.name)}</b><div style="color:var(--muted);font-size:15px">ชิ้นละ ${fmt(a.price)} บาท</div></div>
          <div class="qty-ctrl">
            <button type="button" class="qty-btn" aria-label="ลด" onclick="changeAddon('${a.id}', -1)">−</button>
            <b style="font-size:19px;min-width:24px;text-align:center">${q}</b>
            <button type="button" class="qty-btn" aria-label="เพิ่ม" onclick="changeAddon('${a.id}', 1)">+</button>
          </div>
        </div>`; }).join('')}
    </div>

    <div class="card">
      <h2 style="margin:0 0 12px;color:var(--primary-dark)">📅 2. เลือกวัน-เวลารับเค้ก และกรอกข้อมูลผู้สั่ง</h2>
      <div class="notice-box notice-amber">
        ⏰ <b>เงื่อนไขการจองคิว:</b> กรุณาสั่งล่วงหน้าอย่างน้อย <b>2 วัน</b> (รับได้เร็วสุดวันที่ <b>${formatThaiDate(minDate)}</b>) เพื่อให้ทางร้านเตรียมอบสดใหม่ทุกก้อนครับ
      </div>

      <div class="form-row">
        <div>
          <label class="field-lbl">${isDeliv ? 'วันที่ต้องการให้ส่งเค้ก *' : 'วันที่ต้องการรับเค้ก *'}</label>
          <input type="date" id="fDate" min="${minDate}" value="${formState.pickupDate < minDate ? minDate : formState.pickupDate}" onchange="formState.pickupDate=this.value;updateDateWarn()">
          ${closedListHtml()}
          <div id="fQuota"></div>
          <div id="fDateWarn">${isClosedDate(formState.pickupDate) ? `<div class="notice-box notice-amber" style="margin-top:8px">⛔ ขออภัย วันที่ ${formatThaiDate(formState.pickupDate)} คิวอบเต็มแล้ว กรุณาเลือกวันอื่นครับ</div>` : ""}</div>
        </div>
        <div ${isDeliv ? 'hidden' : ''}>
          <label class="field-lbl">เวลารับเค้กโดยประมาณ *</label>
          <select id="fTime" onchange="formState.pickupTime=this.value">
            ${['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'].map(t =>
              `<option value="${t}" ${formState.pickupTime===t?'selected':''}>${t} น.</option>`
            ).join('')}
          </select>
        </div>
      </div>

      <div class="form-row">
        <div>
          <label class="field-lbl">ป้ายแต่งหน้าเค้ก</label>
          <select id="fTopper" onchange="formState.topper=this.value">
            ${[
              'ป้ายสวัสดีปีใหม่ / Happy New Year',
              'ป้ายวันเกิด / Happy Birthday',
              'ไม่ใส่ป้าย',
              'ระบุข้อความพิเศษในช่องหมายเหตุ'
            ].map(tp => `<option value="${tp}" ${formState.topper===tp?'selected':''}>${tp}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="field-lbl">หมายเหตุเพิ่มเติม (ถ้ามี)</label>
          <input type="text" id="fNote" value="${esc(formState.note)}" placeholder="เช่น เขียนชื่อบนหน้าเค้ก / ขอเทียน" oninput="formState.note=this.value">
        </div>
      </div>

      <hr style="border:none;border-top:1px solid var(--border);margin:18px 0">

      <div class="form-row">
        <div>
          <label class="field-lbl">ชื่อ-นามสกุล หรือ ชื่อเล่น *</label>
          <input type="text" id="fName" value="${esc(formState.name)}" placeholder="เช่น คุณสมชาย / พี่นิด" autocomplete="name" oninput="formState.name=this.value">
        </div>
        <div>
          <label class="field-lbl">เบอร์โทรศัพท์ *</label>
          <input type="tel" id="fPhone" value="${esc(formState.phone)}" placeholder="เช่น 081-234-5678" inputmode="tel" autocomplete="tel" maxlength="13" oninput="formState.phone=this.value">
        </div>
        <div>
          <label class="field-lbl">ชื่อ Facebook (ไม่บังคับ)</label>
          <input type="text" id="fFb" value="${esc(formState.fbName)}" placeholder="จำไม่ได้ เว้นว่างไว้ได้เลยครับ" oninput="formState.fbName=this.value">
          <div class="field-hint">ไม่ต้องใส่ก็ได้ ร้านใช้รหัสออเดอร์เช็กในแชทแทน</div>
        </div>
      </div>

      <label class="field-lbl" style="margin-top:16px">3. วิธีรับเค้ก *</label>
      <div class="cust-type-grid">
        <div class="cust-card ${!isDeliv?'active':''}" role="button" tabindex="0" onclick="setDeliveryMethod('pickup')">
          <h4>🏠 รับเองที่ร้าน</h4>
          <p>ฟรี (ทุ่งคอก)</p>
        </div>
        <div class="cust-card ${isDeliv?'active':''}" role="button" tabindex="0" onclick="setDeliveryMethod('delivery')">
          <h4>🚗 ให้ร้านจัดส่ง</h4>
          <p>รถยนต์แอร์ ส่งเป็นรอบ</p>
        </div>
      </div>
      ${isDeliv ? `
        <label class="field-lbl" style="margin-top:14px">เลือกโซนจัดส่ง *</label>
        <div class="cust-type-grid">
          ${DELIVERY_CONFIG.zones.map(z => `
            <div class="cust-card ${formState.deliveryZone===z.id?'active':''}" role="button" tabindex="0" onclick="setDeliveryZone('${z.id}')">
              <h4>${esc(z.name)} · ${z.fee} บ.</h4>
              <p>${esc(z.desc)}${z.freeThreshold ? ` · ครบ ${fmt(z.freeThreshold)} บ. ส่งฟรี` : ''}</p>
            </div>`).join('')}
        </div>
        ${dv.isFree
          ? `<div class="notice-box notice-green" style="margin-top:10px">🎉 ยอดสั่งครบ ได้ส่งฟรีในโซนนี้</div>`
          : (dv.remainingForFree > 0 ? `<div class="notice-box notice-amber" style="margin-top:10px">สั่งเพิ่มอีก <b>${fmt(dv.remainingForFree)} บาท</b> รับสิทธิ์ส่งฟรี</div>` : '')}
        <label class="field-lbl" style="margin-top:14px">เลือกรอบเวลาจัดส่ง *</label>
        <div class="cust-type-grid">
          ${DELIVERY_CONFIG.timeSlots.map(s => `
            <div class="cust-card ${formState.deliverySlot===s.id?'active':''}" role="button" tabindex="0" onclick="setDeliverySlot('${s.id}')">
              <h4>${esc(s.label)}</h4>
              <p>${esc(s.time)}</p>
            </div>`).join('')}
        </div>
        <label class="field-lbl" style="margin-top:14px">ที่อยู่ / จุดสังเกต *</label>
        <textarea id="fAddr" rows="2" maxlength="300" placeholder="เช่น บ้านเลขที่ หมู่บ้าน ซอย หรือจุดสังเกตใกล้เคียง" oninput="formState.deliveryAddress=this.value">${esc(formState.deliveryAddress)}</textarea>
        <label class="field-lbl" style="margin-top:10px">ลิงก์ปักหมุด Google Maps (ถ้ามี)</label>
        <input type="url" id="fMap" maxlength="300" style="min-height:44px" value="${esc(formState.deliveryMap)}" placeholder="วางลิงก์จาก Google Maps เพื่อความแม่นยำ" oninput="formState.deliveryMap=this.value">
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
          <button type="button" class="btn btn-outline btn-sm" style="width:auto;min-height:44px" onclick="useMyLocation()">📍 ใช้พิกัดตำแหน่งตอนนี้</button>
          <a class="btn btn-outline btn-sm" style="width:auto;min-height:44px;display:inline-flex;align-items:center" href="https://maps.google.com" target="_blank" rel="noopener">🗺️ เปิด Google Maps</a>
        </div>
        ${/^https?:\/\//i.test(formState.deliveryMap) ? `<div class="field-hint"><a href="${esc(formState.deliveryMap)}" target="_blank" rel="noopener">🔎 เปิดดูหมุด</a> เช็กว่าตรงบ้านไหม</div>` : ""}
      ` : ''}

      <label class="field-lbl" style="margin-top:16px">4. เลือกประเภทลูกค้า *</label>
      <div class="cust-type-grid">
        <div class="cust-card ${formState.customerType==='regular'?'active':''}" role="button" tabindex="0" onclick="setCustType('regular')">
          <h4>⭐ ลูกค้าเก่า (เคยสั่งแล้ว)</h4>
          <p>ไม่ต้องทักแชท ไม่ต้องโอนมัดจำ รอร้านกดยืนยันคิว แล้วชำระเงินวันรับเค้กได้เลย</p>
        </div>
        <div class="cust-card ${formState.customerType==='new'?'active':''}" role="button" tabindex="0" onclick="setCustType('new')">
          <h4>🆕 ลูกค้าใหม่ (มัดจำ ${SHOP_INFO.payment.depositPercent}%)</h4>
          <p>โอนมัดจำ <b>${fmt(calcDeposit(total))} บาท</b> (${remainLabel(total, isDeliv ? dv.fee : 0)}) แล้วส่งรหัสออเดอร์พร้อมสลิปในแชทเพจ · เลขบัญชีจะขึ้นหลังกดสั่ง</p>
        </div>
      </div>

      <button type="button" class="btn btn-green" style="width:100%;padding:16px;font-size:20px" ${isSubmitting ? 'disabled' : ''} onclick="submitOrder()">
        ${isSubmitting ? '⏳ กำลังส่งออเดอร์เข้าระบบร้าน...' : `✅ ยืนยันการสั่งจองเค้ก (${fmt(total + dv.fee)} บาท${dv.fee ? ' รวมค่าส่ง' : ''})`}
      </button>
    </div>
  `;
}

function changeCartQty(idx, delta) {
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) cart.splice(idx, 1);
  if (cart.length === 0 && currentTab === 'checkout') currentTab = 'shop';
  render();
}

function setDeliveryMethod(m) { formState.deliveryMethod = m; render(); }
function setDeliveryZone(z) { formState.deliveryZone = z; render(); }
function setDeliverySlot(s) { formState.deliverySlot = s; render(); }

function setCustType(t) {
  formState.customerType = t;
  render();
}

async function submitOrder() {
  if (isSubmitting) return;
  const minDate = getMinDateStr();
  const dateVal = document.getElementById('fDate').value;
  const timeVal = document.getElementById('fTime').value;
  const topperVal = document.getElementById('fTopper').value;
  const noteVal = document.getElementById('fNote').value.trim();
  const nameVal = document.getElementById('fName').value.trim();
  const phoneVal = document.getElementById('fPhone').value.trim();
  const fbVal = document.getElementById('fFb').value.trim();

  const qErr = quotaBlockMsg(dateVal);
  if (qErr) return alert(qErr);
  if (isClosedDate(dateVal)) return alert(`ขออภัย วันที่ ${formatThaiDate(dateVal)} คิวอบเต็มแล้ว กรุณาเลือกวันอื่นครับ`);
  if (!dateVal || dateVal < minDate) {
    return alert(`กรุณาเลือกวันรับเค้กล่วงหน้าอย่างน้อย 2 วัน (ตั้งแต่ ${formatThaiDate(minDate)} เป็นต้นไป) ครับ`);
  }
  const isDeliv = formState.deliveryMethod === 'delivery';
  const addrVal = (document.getElementById('fAddr') ? document.getElementById('fAddr').value : formState.deliveryAddress).trim();
  const mapVal = (document.getElementById('fMap') ? document.getElementById('fMap').value : formState.deliveryMap).trim();
  if (isDeliv && !addrVal) return alert('กรุณากรอกที่อยู่หรือจุดสังเกตสำหรับจัดส่งครับ');
  if (isDeliv && mapVal && !/^https?:\/\//i.test(mapVal)) return alert('ลิงก์ปักหมุดต้องขึ้นต้นด้วย http:// หรือ https:// ครับ (หรือเว้นว่างไว้)');
  if (!nameVal) return alert('กรุณากรอกชื่อผู้สั่งครับ');
  if (!phoneVal) return alert('กรุณากรอกเบอร์โทรศัพท์ครับ');
  if (!isValidThaiPhone(phoneVal)) return alert('เบอร์โทรศัพท์ไม่ถูกต้อง กรุณากรอกเป็นตัวเลข 9-10 หลัก เช่น 081-234-5678 ครับ');

  isSubmitting = true;
  render();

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
    phone: phoneVal,
    phoneClean: phoneVal.replace(/[-\s]/g, ''),
    fbName: fbVal,
    customerType: formState.customerType,
    status: formState.customerType === 'regular' ? 'รอยืนยันคิว' : 'รอโอนมัดจำ',
    importedToKitchen: false,
    items: cart.map(c => ({ menuId: c.menuId, name: c.name, sizeLabel: c.sizeLabel, size: c.size, price: c.price, qty: c.qty })),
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

  if (!res.ok) {
    // ส่งไม่สำเร็จ: เก็บตะกร้าไว้ ให้ลูกค้ากดส่งใหม่ (ใช้รหัสเดิม) ห้ามขึ้นหน้า "สั่งสำเร็จ"
    retryOrderMeta = { code: ord.code, createdAtMs: ord.createdAtMs };
    render();
    alert('❌ ส่งออเดอร์ไม่สำเร็จ (อินเทอร์เน็ตอาจไม่เสถียร)\n\nกรุณากดปุ่ม "ยืนยันการสั่งจอง" อีกครั้ง\nหรือโทร ' + SHOP_INFO.phone + ' / ทักแชทเพจร้านครับ');
    return;
  }

  retryOrderMeta = null;
  notifyShopNewOrder(ord.code); // เด้ง LINE หาร้าน (ไม่รอผล)
  saveCustomerInfo(ord);
  showToast('ส่งออเดอร์เข้าระบบร้านเรียบร้อยแล้วครับ!');
  lastOrder = ord;
  try { sessionStorage.setItem('ob_last_order_code', ord.code); } catch (e) {}
  cart = [];
  formState.addons = {};
  currentTab = 'done';
  listenOrderLive(code);
  render();
  window.scrollTo(0, 0);
}

// ข้อมูลจัดส่งที่เก็บในออเดอร์ (total = ค่าเค้กอย่างเดียว · ค่าส่งอยู่ใน delivery.fee เก็บวันส่งของ)
function buildDeliveryInfo(subtotal, address, mapLink) {
  if (formState.deliveryMethod !== 'delivery') return { method: 'pickup', fee: 0 };
  const calc = calcDeliveryFee('delivery', formState.deliveryZone, subtotal);
  const slot = DELIVERY_CONFIG.timeSlots.find(s => s.id === formState.deliverySlot) || DELIVERY_CONFIG.timeSlots[0];
  return {
    method: 'delivery',
    fee: calc.fee,
    zoneId: calc.zone.id,
    zoneName: calc.zone.name,
    slotId: slot.id,
    slotLabel: `${slot.label} (${slot.time})`,
    address,
    mapLink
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
  }, fail, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
}

// ---- ของเสริม (ไม่นับเข้าคิวผลิต · รวมในยอด total และคิดมัดจำด้วย) ----
function selectedAddons() {
  return ADDON_ITEMS.filter(a => (formState.addons[a.id] || 0) > 0).map(a => ({ id: a.id, name: a.name, price: a.price, qty: formState.addons[a.id] }));
}
function addonTotal() { return selectedAddons().reduce((s, a) => s + a.price * a.qty, 0); }
function cartGoodsTotal() { return cart.reduce((s, c) => s + c.price * c.qty, 0) + addonTotal(); }
function changeAddon(id, d) {
  formState.addons[id] = Math.max(0, Math.min(20, (formState.addons[id] || 0) + d));
  render();
}
