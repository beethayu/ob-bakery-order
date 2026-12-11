// หน้าสรุปรหัสออเดอร์หลังสั่งเสร็จ + เลขบัญชีมัดจำ + ปุ่มก๊อปปี้เข้าแชท Facebook
function buildOrderSummaryText(o) {
  const deposit = calcDeposit(o.total);
  const remain = Math.max(0, (Number(o.total) || 0) - deposit);
  const dv = o.delivery && o.delivery.method === 'delivery' ? o.delivery : null;
  const fee = dv ? Number(dv.fee) || 0 : 0;
  const isNew = o.customerType === 'new';
  const lines = [
    `🎂 ออเดอร์ร้าน ${SHOP_INFO.name}`,
    `รหัสออเดอร์: ${o.code}`,
    '',
    `ผู้สั่ง: ${o.name}`,
    `โทร: ${o.phone}`,
    o.fbName ? `Facebook: ${o.fbName}` : null,
    dv ? `จัดส่ง: ${formatThaiDate(o.pickupDate)}` : `วันรับเค้ก: ${formatThaiDate(o.pickupDate)} เวลา ${o.pickupTime} น.`,
    dv ? `รอบส่ง: ${String(dv.slotLabel || '').replace(/\s*\((.*)\)\s*$/, ' $1')}` : null,
    dv ? `พื้นที่: ${dv.place ? `${dv.place}${dv.distanceKm ? ` (~${dv.distanceKm} กม.)` : ''} · ${dv.zoneName}` : `${dv.zoneName}${dv.distanceKm ? ` (~${dv.distanceKm} กม.)` : ''}`}` : null,
    dv ? `ที่อยู่: ${dv.address}` : null,
    dv && dv.mapLink ? `แผนที่: ${dv.mapLink}` : null,
    '',
    ...o.items.map(it => `• ${it.name} ${sizeText(it.sizeLabel)} × ${it.qty} = ${fmt(it.price * it.qty)} บ.`),
    ...addonSummaryText(o.addons),
    hasTopperAddon(o) ? null : `ป้ายหน้าเค้ก: ${o.topper}`,
    cleanNote(o.note) ? `หมายเหตุ: ${cleanNote(o.note)}` : null,
    extractReceiptName(o.note) ? `บิลเงินสด: ออกในนาม ${extractReceiptName(o.note)}` : null,
    '',
    dv ? `${addonTotalOf(o) > 0 ? 'ยอดรวม (เค้ก+ของเสริม)' : 'ค่าเค้ก'}: ${fmt(o.total)} บาท` : `ยอดรวม: ${fmt(o.total)} บาท`,
    dv ? `ค่าจัดส่ง: ${deliveryFeeText(dv)}${isFeeTbd(dv) && dv.distanceKm ? ` (ระยะขับรถประมาณ ${dv.distanceKm} กม.)` : ''}` : null,
    isNew ? `มัดจำ ${SHOP_INFO.payment.depositPercent}%: ${fmt(deposit)} บาท` : null,
    `จ่ายวันรับเค้ก: ${fmt((isNew ? remain : (Number(o.total) || 0)) + fee)} บาท${isFeeTbd(dv) ? ' + ค่าส่ง (รอร้านแจ้ง)' : ''}`,
    '',
    isNew ? 'ลูกค้าใหม่ — ส่งสลิปโอนมัดจำในแชทนี้ได้เลยครับ' : isOrgOrder(o) ? 'หน่วยงาน / โรงเรียน — ชำระเงินวันรับเค้กครับ' : 'ลูกค้าเก่า — ชำระเงินวันรับเค้กครับ'
  ].filter(x => x != null);
  return lines.join('\n');
}

// กล่องยอดมัดจำ + เลขบัญชี (ใช้หน้าสรุปรหัส และหน้าเช็กสถานะที่ยังรอโอนมัดจำ)
function renderBankBox(total, fee, tbd) {
  const p = SHOP_INFO.payment;
  const deposit = calcDeposit(total);
  const bank = /ไทยพาณิชย์/.test(p.bankName) ? 'SCB' : p.bankName;
  const q = promptPayQrUrl(deposit);
  return `
    <div class="bank-box">
      <div class="bank-head"><span>💳 มัดจำ ${p.depositPercent}%</span><span class="bank-amt">${fmt(deposit)} บาท</span></div>
      <div class="bank-remain">${remainLabel(total, fee, tbd)}</div>
      ${q ? `<div class="pp-box">
        <img class="pp-qr" src="${q}" alt="QR พร้อมเพย์ มัดจำ ${fmt(deposit)} บาท" width="160" height="160">
        <div class="pp-hint">สแกนด้วยแอปธนาคาร ยอด ${fmt(deposit)} บ. ขึ้นเอง · <a class="pp-save" href="${q}" download="OB-มัดจำ-${deposit}.gif">💾 บันทึกรูป QR</a></div>
      </div>` : ''}
      <div class="bank-line">
        <span class="bank-txt"><b>${esc(bank)} ${esc(p.accountNo)}</b> · ${esc(p.accountName)}</span>
        <button type="button" class="btn btn-outline btn-sm" onclick="copyBankAccount()">📋 ก๊อปปี้</button>
      </div>
    </div>`;
}

function copyOrderSummary(ord) {
  const target = ord || lastOrder;
  if (!target) return;
  copyText(buildOrderSummaryText(target)).then(ok => {
    if (ok) showToast('ก๊อปปี้รหัสออเดอร์และรายละเอียดแล้ว! เอาไปวางในแชทได้เลยครับ');
    else alert('เครื่องนี้ก๊อปปี้อัตโนมัติไม่ได้ กรุณาจดรหัสออเดอร์ ' + target.code + ' แล้วพิมพ์ส่งในแชทครับ');
  });
}

// ตรวจว่าเปิดอยู่ในเบราว์เซอร์ในแอป (LINE / Facebook / Messenger / Instagram) — ลิงก์ m.me ในนี้มักเปิดเป็นเว็บซ้อนเว็บ ไม่เด้งเข้าแอป Messenger
const IN_APP_UA = navigator.userAgent || '';
const IS_LINE = /\bLine\//i.test(IN_APP_UA);
const IS_IOS = /iPhone|iPad|iPod/i.test(IN_APP_UA);
const IS_ANDROID = /Android/i.test(IN_APP_UA);
const IS_IN_APP = IS_LINE || /FBAN|FBAV|FB_IAB|Instagram/i.test(IN_APP_UA);

// LINE: เติม ?openExternalBrowser=1 แล้วโหลดหน้าใหม่ → LINE จะเปิดหน้านี้ใน Safari/Chrome แทน
function openInExternalBrowser() {
  const u = new URL(window.location.href);
  u.searchParams.set('openExternalBrowser', '1');
  window.location.href = u.toString();
}

// ord = ออเดอร์ที่จะก๊อปปี้ (หน้าเช็กสถานะส่งมา) · ไม่ส่ง = ออเดอร์ที่เพิ่งสั่ง
function openFbChatWithCopy(ord) {
  const target = ord || lastOrder;
  if (target) {
    // ก๊อปปี้แบบ sync ก่อนเปิดแชท (บางเบราว์เซอร์ในแอปบล็อกการก๊อปปี้หลังเปิดหน้าใหม่)
    const ok = legacyCopy(buildOrderSummaryText(target));
    if (!ok) copyText(buildOrderSummaryText(target));
    showToast('ก๊อปปี้รหัสออเดอร์ให้แล้ว เข้าแชทแล้วกด "วาง (Paste)" ส่งพร้อมสลิปได้เลย');
  }
  // หน้าสรุปออเดอร์จะกลับมาได้ เพราะจำรหัสไว้ใน sessionStorage — ดู app.js
  const url = SHOP_INFO.fbMessengerUrl;
  if (IS_IN_APP && (IS_IOS || IS_ANDROID)) {
    // ในแอป LINE/FB: ลองเรียกแอป Messenger ตรง ๆ ก่อน ถ้าไม่เด้งออกภายใน 1.5 วิ ค่อยเปิดลิงก์เว็บ m.me
    const deep = IS_IOS
      ? `fb-messenger://user-thread/${SHOP_INFO.fbPageId}`
      : `intent://user/${SHOP_INFO.fbPageId}/#Intent;scheme=fb-messenger;package=com.facebook.orca;S.browser_fallback_url=${encodeURIComponent(url)};end`;
    window.location.href = deep;
    setTimeout(() => { if (document.visibilityState === 'visible') window.location.href = url; }, 1500);
    return;
  }
  // เบราว์เซอร์ปกติ: เปิดในหน้าเดิม (เดิม window.open ทำให้ได้เว็บซ้อนเว็บในบางแอป)
  window.location.href = url;
}

function viewDone() {
  const o = lastOrder;
  if (!o) return viewShop();
  const isNew = o.customerType === 'new';
  const dv = o.delivery && o.delivery.method === 'delivery' ? o.delivery : null;

  return `
    <div class="card done-card" style="text-align:center">
      <h2 class="done-title">🎉 ได้รับออเดอร์เรียบร้อยแล้วครับ!</h2>

      <div class="order-code-box">
        <div class="oc-label">รหัสออเดอร์ของคุณ</div>
        <div class="order-code">${esc(o.code)}</div>
        <span class="pill" style="${getStatusBadgeStyle(o.status)}">${esc(o.status)}</span>
        <div class="oc-hint">📸 แคปหน้าจอนี้เก็บไว้ · ใช้รหัสนี้เช็กสถานะได้ทุกเครื่อง</div>
      </div>
      ${IS_LINE ? `<div class="notice-box notice-blue" style="text-align:left">📱 ถ้าปุ่มแชทไม่เด้งเข้า Messenger ให้ก๊อปปี้รหัสแล้วเปิด Messenger เองครับ</div>` : ''}
      ${isNew ? `
        ${renderBankBox(o.total, o.delivery && o.delivery.fee, isFeeTbd(dv))}
        <div class="done-steps">📌 โอนแล้วกดปุ่มฟ้า → วาง (Paste) ในแชทพร้อมสลิป ร้านจะยืนยันคิวให้ครับ</div>
        <div class="done-btns">
          <button type="button" class="btn btn-fb" style="width:100%;padding:14px;font-size:18px" onclick="openFbChatWithCopy()">
            💬 ก๊อปปี้รหัส + เปิดแชทส่งสลิป
          </button>
          <button type="button" class="btn btn-outline btn-sm" style="width:100%" onclick="copyOrderSummary()">
            📋 ก๊อปปี้ข้อความสรุปออเดอร์
          </button>
        </div>
      ` : `
        <div class="notice-box notice-green" style="text-align:left">
          ${isOrgOrder(o) ? (() => { const rc = extractReceiptName(o.note); return `<b>🏫 ขอบคุณคุณครู / หน่วยงานครับ!</b> ไม่ต้องโอนมัดจำ ร้านได้รับคิวแล้ว${rc ? ` (เตรียมบิลเงินสดในนาม "${esc(rc)}" + สำเนาบัตรประชาชนแนบให้วันรับ/ส่งเค้ก)` : ''} ชำระเงินวันรับเค้กได้เลยครับ<br>`; })() : '<b>⭐ ขอบคุณลูกค้าประจำครับ!</b> ไม่ต้องทักแชทหรือโอนมัดจำ ร้านได้รับคิวแล้ว'} เมื่อยืนยันคิวสถานะด้านบนจะอัปเดตทันที ชำระวันรับเค้ก (<b>${formatThaiDate(o.pickupDate)} ${dv ? esc(dv.slotLabel || '') : o.pickupTime + ' น.'}</b>${isFeeTbd(dv) ? ' + ค่าส่งตามที่ร้านแจ้ง' : dv && dv.fee ? ` + ค่าส่ง ${fmt(dv.fee)} บ.` : ''})
        </div>
        <button type="button" class="btn btn-outline btn-sm" style="width:100%" onclick="copyOrderSummary()">
          📋 ก๊อปปี้สรุปรายการเก็บไว้ดู
        </button>
      `}

      <details class="done-fold">
        <summary>📋 ดูรายการสั่งซื้อ <span class="df-total">${fmt(o.total)} บาท</span></summary>
        <div class="done-sum">
          • ผู้สั่ง: ${esc(o.name)} (โทร. ${esc(o.phone)}${o.fbName ? ` | FB: ${esc(o.fbName)}` : ''})<br>
          ${dv
            ? `• จัดส่ง: <b>${formatThaiDate(o.pickupDate)} ${esc(dv.slotLabel)}</b> · ${dv.place ? `<b>${esc(dv.place)}</b> · ` : ''}${esc(dv.zoneName)}${dv.distanceKm ? ` (~${esc(String(dv.distanceKm))} กม.)` : ''}<br>• ที่อยู่: ${esc(dv.address)}<br>`
            : `• วันรับเค้ก: <b>${formatThaiDate(o.pickupDate)} เวลา ${o.pickupTime} น.</b><br>`}
          ${hasTopperAddon(o) ? '' : `• ป้ายหน้าเค้ก: ${esc(o.topper)}<br>`}
          ${o.note ? `• หมายเหตุ: ${esc(o.note)}<br>` : ''}
          <hr>
          ${o.items.map(it => `• ${esc(it.name)} ${esc(sizeText(it.sizeLabel))} × ${it.qty} = <b>${fmt(it.price * it.qty)} บ.</b>`).join('<br>')}
          ${addonSummaryHtml(o.addons)}
          ${dv ? `<br>• ค่าจัดส่ง: <b>${deliveryFeeText(dv, 'บ.')}</b>${isFeeTbd(dv) && dv.distanceKm ? ` (ระยะขับรถประมาณ ${dv.distanceKm} กม.)` : ''} (ชำระวันส่งของ)` : ''}
        </div>
      </details>

      <details class="done-fold care">
        <summary>🧊 วิธีเก็บรักษาและทานให้อร่อย</summary>
        <ol>
          <li>แช่ตู้เย็นช่องธรรมดา เก็บได้ 3–5 วัน (ปิดฝา/ใส่กล่องให้สนิท กันเนื้อเค้กแห้ง)</li>
          <li>นำออกจากตู้เย็นวางคลายเย็น 10–15 นาทีก่อนทาน เนื้อเค้กและครีมจะนุ่มที่สุด</li>
          <li>ระหว่างเดินทาง วางเค้กบนพื้นราบในรถและเปิดแอร์ อย่าวางตากแดด</li>
        </ol>
      </details>

      <div class="done-nav">
        <button class="btn btn-primary btn-sm" onclick="showTab('shop')">🍰 กลับหน้าเมนู</button>
        <button class="btn btn-outline btn-sm" onclick="showTab('status')">🔍 เช็กสถานะ</button>
      </div>
    </div>
  `;
}
