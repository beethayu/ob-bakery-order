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
      <h2>🍰 เลือกเมนูและขนาดที่ต้องการ</h2>
      <span style="color:var(--muted);font-size:15px">กดเลือกขนาด แล้วกด "+ ใส่ตะกร้า"</span>
    </div>

    <div class="menu-grid">
      ${MENU_ITEMS.map(item => {
        const curIdx = selectedOption[item.id] || 0;
        return `
          <div class="menu-card">
            <div class="menu-img-wrap">
              ${item.photo
                ? `<img src="${item.photo}" alt="${esc(item.name)}">`
                : `<div class="menu-placeholder">${item.emoji || '🎂'}<span>${SHOP_INFO.name}</span></div>`
              }
              ${item.badge ? `<span class="tag-best">${item.badge}</span>` : ''}
            </div>
            <div class="menu-body">
              <h3 class="menu-title">${esc(item.name)}</h3>
              <p class="menu-desc">${esc(item.desc)}</p>
              ${item.seasons ? `<div class="season-note">🧧 รับออเดอร์เฉพาะ: ${item.seasons.map(s => `<b>${s.label}</b> ${esc(formatThaiDate(s.from))} – ${esc(formatThaiDate(s.to))}`).join(" · ")}</div>` : ""}
              <div class="size-grid">
                ${item.options.map((opt, idx) => `
                  <button type="button" class="size-btn ${curIdx===idx?'active':''}" onclick="selectMenuOpt('${item.id}', ${idx})">
                    <span class="sz-lbl">${esc(opt.label)}</span>
                    <span class="sz-pr">${fmt(opt.price)}.-</span>
                  </button>
                `).join('')}
              </div>
              ${itemClosedMsg(item)
                ? `<button type="button" class="btn btn-primary" disabled style="opacity:.55">${itemClosedMsg(item)}</button>`
                : `<button type="button" class="btn btn-primary" onclick="addToCart('${item.id}')">+ ใส่ตะกร้า (${fmt(item.options[curIdx].price)} บ.)</button>`}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function selectMenuOpt(menuId, idx) {
  selectedOption[menuId] = idx;
  render();
}

function addToCart(menuId) {
  const item = MENU_ITEMS.find(m => m.id === menuId);
  if (!item || itemClosedMsg(item)) return;
  const optIdx = selectedOption[menuId] || 0;
  const opt = item.options[optIdx];
  const key = `${menuId}__${opt.label}`;
  const found = cart.find(c => c.key === key);
  if (found) found.qty += 1;
  else cart.push({ key, menuId, name: item.name, sizeLabel: opt.label, size: opt.size, price: opt.price, qty: 1 });
  showToast(`เพิ่ม "${item.name} (${opt.label})" ลงตะกร้าแล้ว`);
  render();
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
