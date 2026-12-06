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
    dv ? `โซน: ${dv.zoneName}` : null,
    dv ? `ที่อยู่: ${dv.address}` : null,
    dv && dv.mapLink ? `แผนที่: ${dv.mapLink}` : null,
    '',
    ...o.items.map(it => `• ${it.name} ${sizeText(it.sizeLabel)} × ${it.qty} = ${fmt(it.price * it.qty)} บ.`),
    ...(o.addons || []).map(a => `• ${a.name} × ${a.qty} = ${fmt(a.price * a.qty)} บ.`),
    `ป้ายหน้าเค้ก: ${o.topper}`,
    o.note ? `หมายเหตุ: ${o.note}` : null,
    '',
    dv ? `ค่าเค้ก: ${fmt(o.total)} บาท` : `ยอดรวม: ${fmt(o.total)} บาท`,
    dv ? `ค่าจัดส่ง: ${fee ? fmt(fee) + ' บาท' : 'ส่งฟรี'}` : null,
    isNew ? `มัดจำ ${SHOP_INFO.payment.depositPercent}%: ${fmt(deposit)} บาท` : null,
    `จ่ายวันรับเค้ก: ${fmt(remain + fee)} บาท`,
    '',
    isNew ? 'ลูกค้าใหม่ — ส่งสลิปโอนมัดจำในแชทนี้ได้เลยครับ' : 'ลูกค้าเก่า — ชำระเงินวันรับเค้กครับ'
  ].filter(x => x != null);
  return lines.join('\n');
}

// กล่องยอดมัดจำ + เลขบัญชี (ใช้หน้าสรุปรหัส และหน้าเช็กสถานะที่ยังรอโอนมัดจำ)
function renderBankBox(total, fee) {
  const p = SHOP_INFO.payment;
  const deposit = calcDeposit(total);
  const remain = Math.max(0, (Number(total) || 0) - deposit);
  return `
    <div class="bank-box">
      <div class="bank-head">💳 ยอดมัดจำที่ต้องโอน (${p.depositPercent}%): <span class="bank-amt">${fmt(deposit)} บาท</span></div>
      <div class="bank-remain">(${remainLabel(total, fee)})</div>
      ${(() => { const q = promptPayQrUrl(deposit); return q ? `<div class="pp-box">
        <div class="pp-title">📱 สแกนจ่ายมัดจำ <b>${fmt(deposit)} บาท</b> (ยอดขึ้นอัตโนมัติ)</div>
        <img class="pp-qr" src="${q}" alt="QR พร้อมเพย์ มัดจำ ${fmt(deposit)} บาท">
        <div class="pp-name">พร้อมเพย์ · ${esc(p.accountName)}</div>
        <a class="btn btn-outline btn-sm pp-save" href="${q}" download="OB-มัดจำ-${deposit}.gif">💾 บันทึกรูป QR</a>
        <div class="pp-hint">หรือกดค้างที่รูป → บันทึกรูปภาพ แล้วเปิดแอปธนาคาร → สแกน → เลือกรูปจากอัลบั้ม</div>
      </div>` : ''; })()}
      <div class="bank-acc">
        <div>🏦 <b>${esc(p.bankName)}</b></div>
        <div class="bank-row">
          <span>เลขบัญชี: <b class="bank-no">${esc(p.accountNo)}</b></span>
          <button type="button" class="btn btn-outline btn-sm" onclick="copyBankAccount()">📋 ก๊อปปี้เลขบัญชี</button>
        </div>
        <div>ชื่อบัญชี: <b>${esc(p.accountName)}</b></div>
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

  return `
    <div class="card" style="text-align:center">
      <div style="font-size:52px">🎉</div>
      <h2 style="margin:6px 0;color:var(--primary-dark)">ได้รับรายการสั่งเค้กเรียบร้อยแล้วครับ!</h2>
      <p style="margin:0;color:var(--muted)">กรุณาบันทึกรหัสออเดอร์นี้ไว้สำหรับตรวจสอบสถานะคิวแบบเรียลไทม์</p>

      <div class="order-code-box">
        <div style="font-size:15px;color:var(--muted)">รหัสออเดอร์ของคุณ</div>
        <div class="order-code">${esc(o.code)}</div>
        <div style="margin-top:8px">
          <span class="pill" style="${getStatusBadgeStyle(o.status)}">สถานะล่าสุด: ${esc(o.status)}</span>
        </div>
      </div>

      <div class="notice-box" style="text-align:left;margin-top:12px;background:#FFF7E6;border:1px solid #FDE68A">📸 <b>แนะนำแคปหน้าจอนี้เก็บไว้</b> เผื่อเปลี่ยนเครื่องแล้วมาเช็กสถานะ (ใช้รหัสออเดอร์ด้านบนค้นหาได้เลย)</div>
      ${IS_LINE ? `<div class="notice-box notice-blue" style="text-align:left;margin-top:12px">📱 ถ้าปุ่มเปิดแชท Facebook ไม่เด้งเข้าแอป Messenger ให้กดก๊อปปี้รหัสแล้วเปิด Messenger เองได้เลยครับ</div>` : ''}
      ${isNew ? `
        ${renderBankBox(o.total, o.delivery && o.delivery.fee)}
        <div class="notice-box notice-blue" style="text-align:left">
          <b>📌 ขั้นตอนยืนยันคิว (ง่ายๆ 2 ขั้นตอน):</b><br>
          1. โอนมัดจำ <b>${fmt(calcDeposit(o.total))} บาท</b> ตามเลขบัญชีด้านบน<br>
          2. กดปุ่มสีฟ้าด้านล่างเพื่อ <b>ก๊อปปี้รหัส + เปิดแชทเพจ</b> แล้วกด <b>วาง (Paste)</b> ส่งพร้อมรูปสลิปในแชท เมื่อร้านตรวจสอบแล้วจะกดยืนยันคิวให้ทันทีครับ
        </div>
        <div style="display:flex;flex-direction:column;gap:10px;margin-top:16px">
          <button type="button" class="btn btn-fb" style="width:100%;padding:16px;font-size:19px" onclick="openFbChatWithCopy()">
            💬 ก๊อปปี้รหัส + เปิดแชท Facebook เพจร้าน
          </button>
          <button type="button" class="btn btn-outline" style="width:100%" onclick="copyOrderSummary()">
            📋 ก๊อปปี้เฉพาะข้อความสรุปออเดอร์
          </button>
          <a class="btn btn-outline btn-sm" href="${SHOP_INFO.fbPageUrl}" target="_blank" rel="noopener">
            หรือเปิดหน้าเพจ Facebook ร้าน ${SHOP_INFO.name}
          </a>
        </div>
      ` : `
        <div class="notice-box notice-green" style="text-align:left">
          <b>⭐ ขอบคุณลูกค้าประจำของทางร้านครับ!</b><br>
          • ไม่ต้องทักแชท และไม่ต้องโอนมัดจำครับ<br>
          • ทางร้านได้รับคิวในระบบแล้ว เมื่อร้านกดยืนยันคิว สถานะด้านบนจะอัปเดตทันที และชำระเงินวันรับเค้ก (<b>${formatThaiDate(o.pickupDate)} เวลา ${o.pickupTime} น.</b>) ได้เลยครับ
        </div>
        <button type="button" class="btn btn-outline" style="width:100%;margin-top:10px" onclick="copyOrderSummary()">
          📋 ก๊อปปี้สรุปรายการเก็บไว้ดู
        </button>
      `}

      <div style="text-align:left;background:var(--surface-warm);padding:16px;border-radius:14px;margin-top:18px;font-size:15.5px">
        <b>สรุปรายการสั่งซื้อ:</b><br>
        • ผู้สั่ง: ${esc(o.name)} (โทร. ${esc(o.phone)}${o.fbName ? ` | FB: ${esc(o.fbName)}` : ''})<br>
        ${o.delivery && o.delivery.method === 'delivery'
          ? `• จัดส่ง: <b>${formatThaiDate(o.pickupDate)} ${esc(o.delivery.slotLabel)}</b> · ${esc(o.delivery.zoneName)}<br>• ที่อยู่: ${esc(o.delivery.address)}<br>`
          : `• วันรับเค้ก: <b>${formatThaiDate(o.pickupDate)} เวลา ${o.pickupTime} น.</b><br>`}
        • ป้ายหน้าเค้ก: ${esc(o.topper)}<br>
        ${o.note ? `• หมายเหตุ: ${esc(o.note)}<br>` : ''}
        <hr style="border:none;border-top:1px solid var(--border);margin:10px 0">
        ${o.items.map(it => `• ${esc(it.name)} ${esc(sizeText(it.sizeLabel))} × ${it.qty} = <b>${fmt(it.price * it.qty)} บ.</b>`).join('<br>')}
        ${(o.addons || []).map(a => `<br>• ${esc(a.name)} × ${a.qty} = <b>${fmt(a.price * a.qty)} บ.</b>`).join('')}
        <div style="margin-top:10px;font-size:18px;font-weight:800;color:var(--primary-dark)">ยอดรวมทั้งหมด: ${fmt(o.total)} บาท</div>
        ${o.delivery && o.delivery.method === 'delivery' ? `<div style="margin-top:4px">ค่าจัดส่ง: <b>${o.delivery.fee ? fmt(o.delivery.fee) + ' บาท' : 'ส่งฟรี'}</b> (ชำระวันส่งของ)</div>` : ''}
      </div>

      <div class="care-box">
        <div class="care-title">🧊 วิธีเก็บรักษาและทานให้อร่อย</div>
        <ol>
          <li>แช่ตู้เย็นช่องธรรมดา เก็บได้ 3–5 วัน (ปิดฝา/ใส่กล่องให้สนิท กันเนื้อเค้กแห้ง)</li>
          <li>นำออกจากตู้เย็นวางคลายเย็น 10–15 นาทีก่อนทาน เนื้อเค้กและครีมจะนุ่มที่สุด</li>
          <li>ระหว่างเดินทาง วางเค้กบนพื้นราบในรถและเปิดแอร์ อย่าวางตากแดด</li>
        </ol>
      </div>

      <div style="margin-top:18px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
        <button class="btn btn-primary" style="width:auto" onclick="showTab('shop')">🍰 กลับหน้าเมนูเค้ก</button>
        <button class="btn btn-outline" onclick="showTab('status')">🔍 เช็กสถานะออเดอร์</button>
      </div>
    </div>
  `;
}
