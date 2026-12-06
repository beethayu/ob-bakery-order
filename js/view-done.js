// หน้าสรุปรหัสออเดอร์หลังสั่งเสร็จ + ปุ่มก๊อปปี้เข้าแชท Facebook
function buildOrderSummaryText(o) {
  const lines = [
    `🎂 ออเดอร์ร้าน ${SHOP_INFO.name}`,
    `รหัสออเดอร์: ${o.code}`,
    `ผู้สั่ง: ${o.name} (โทร. ${o.phone})`,
    `Facebook: ${o.fbName}`,
    `วันรับเค้ก: ${formatThaiDate(o.pickupDate)} เวลา ${o.pickupTime} น.`,
    `ป้ายหน้าเค้ก: ${o.topper}`,
    o.note ? `หมายเหตุ: ${o.note}` : '',
    `--------------------`,
    ...o.items.map(it => `• ${it.name} (${it.sizeLabel}) x${it.qty} = ${fmt(it.price * it.qty)} บ.`),
    `--------------------`,
    `ยอดรวมทั้งหมด: ${fmt(o.total)} บาท`,
    o.customerType === 'new' ? `(ลูกค้าใหม่ — แจ้งรหัสออเดอร์และขอเลขบัญชีโอนมัดจำครับ)` : `(ลูกค้าเก่า — ชำระเงินวันรับเค้ก)`
  ].filter(Boolean);
  return lines.join('\n');
}

function copyOrderSummary() {
  if (!lastOrder) return;
  const txt = buildOrderSummaryText(lastOrder);
  copyText(txt).then(ok => {
    if (ok) showToast('ก๊อปปี้รหัสออเดอร์และรายละเอียดแล้ว! เอาไปวางในแชทได้เลยครับ');
    else alert('เครื่องนี้ก๊อปปี้อัตโนมัติไม่ได้ กรุณาจดรหัสออเดอร์ ' + lastOrder.code + ' แล้วพิมพ์ส่งในแชทครับ');
  });
}

function openFbChatWithCopy() {
  if (lastOrder) {
    // ก๊อปปี้แบบ sync ก่อนเปิดแชท (บางเบราว์เซอร์ในแอปบล็อกการก๊อปปี้หลังเปิดหน้าใหม่)
    const ok = legacyCopy(buildOrderSummaryText(lastOrder));
    if (!ok) copyText(buildOrderSummaryText(lastOrder));
    showToast('ก๊อปปี้รหัสออเดอร์แล้ว กำลังเปิดแชท Facebook...');
  }
  // เปิดแชทในหน้าต่างใหม่ ถ้าเบราว์เซอร์ในแอป Facebook/LINE บล็อกป๊อปอัป ให้เปิดในหน้าเดิมแทน
  // (หน้าสรุปออเดอร์จะกลับมาได้ เพราะจำรหัสไว้ใน sessionStorage — ดู app.js)
  const w = window.open(SHOP_INFO.fbMessengerUrl, '_blank');
  if (!w) window.location.href = SHOP_INFO.fbMessengerUrl;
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

      ${isNew ? `
        <div class="notice-box notice-blue" style="text-align:left">
          <b>📌 ขั้นตอนสำหรับลูกค้าใหม่ (ง่ายๆ 2 ขั้นตอน):</b><br>
          1. กดปุ่ม <b>"ก๊อปปี้รหัส + เปิดแชท Facebook เพจร้าน"</b> ด้านล่าง<br>
          2. กด <b>วาง (Paste)</b> รหัสออเดอร์ส่งในแชท เพื่อรับเลขบัญชีและส่งสลิปมัดจำ เมื่อร้านตรวจสอบแล้วจะกดยืนยันคิวให้ทันทีครับ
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
        • ผู้สั่ง: ${esc(o.name)} (โทร. ${esc(o.phone)} | FB: ${esc(o.fbName)})<br>
        • วันรับเค้ก: <b>${formatThaiDate(o.pickupDate)} เวลา ${o.pickupTime} น.</b><br>
        • ป้ายหน้าเค้ก: ${esc(o.topper)}<br>
        ${o.note ? `• หมายเหตุ: ${esc(o.note)}<br>` : ''}
        <hr style="border:none;border-top:1px solid var(--border);margin:10px 0">
        ${o.items.map(it => `• ${esc(it.name)} (${esc(it.sizeLabel)}) × ${it.qty} = <b>${fmt(it.price * it.qty)} บ.</b>`).join('<br>')}
        <div style="margin-top:10px;font-size:18px;font-weight:800;color:var(--primary-dark)">ยอดรวมทั้งหมด: ${fmt(o.total)} บาท</div>
      </div>

      <div style="margin-top:18px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
        <button class="btn btn-primary" style="width:auto" onclick="showTab('shop')">🍰 กลับหน้าเมนูเค้ก</button>
        <button class="btn btn-outline" onclick="showTab('status')">🔍 เช็กสถานะออเดอร์</button>
      </div>
    </div>
  `;
}
