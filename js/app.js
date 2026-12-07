// ตัวควบคุมหน้าจอและการสลับแท็บหน้าบ้าน
function showTab(t) {
  currentTab = t;
  try { sessionStorage.removeItem('ob_last_order_code'); } catch (e) {}
  if (t === 'status') {
    refreshLocalOrdersFromCloud();
    loadBoard();
  }
  render();
  window.scrollTo(0, 0);
}

function goToCheckout() {
  if (cart.length === 0) return showToast('กรุณาเลือกเค้กลงตะกร้าก่อนนะครับ');
  currentTab = 'checkout';
  loadClosedDates();
  render();
  window.scrollTo(0, 0);
}

function updateFloatingBar() {
  const bar = document.getElementById('floatingBar');
  const count = cart.reduce((s, c) => s + c.qty, 0);
  const total = cart.reduce((s, c) => s + c.price * c.qty, 0);
  if (currentTab === 'shop' && count > 0) {
    bar.style.display = 'block';
    document.getElementById('barCount').textContent = count;
    document.getElementById('barTotal').textContent = fmt(total);
  } else {
    bar.style.display = 'none';
  }
}

function render() {
  const el = document.getElementById('mainContainer');
  if (currentTab === 'shop') el.innerHTML = viewShop();
  else if (currentTab === 'checkout') { el.innerHTML = viewCheckout(); if (typeof paintQuota === 'function') paintQuota(formState.pickupDate); }
  else if (currentTab === 'done') el.innerHTML = viewDone();
  else if (currentTab === 'status') el.innerHTML = viewStatus();
  updateNavTabs();
  updateFloatingBar();
}

function updateNavTabs() {
  const shopOn = currentTab === 'shop' || currentTab === 'checkout';
  const s = document.getElementById('navShop'), t = document.getElementById('navStatus');
  if (s) { s.classList.toggle('active', shopOn); s.setAttribute('aria-current', shopOn ? 'page' : 'false'); }
  if (t) { t.classList.toggle('active', currentTab === 'status'); t.setAttribute('aria-current', currentTab === 'status' ? 'page' : 'false'); }
}

// ถ้าลูกค้าเพิ่งสั่งเสร็จแล้วออกไปแชท Facebook แล้วกดย้อนกลับ ให้กลับมาที่หน้าสรุปออเดอร์เดิม
(function restoreLastOrder() {
  let code = null;
  try { code = sessionStorage.getItem('ob_last_order_code'); } catch (e) {}
  if (!code) return;
  const found = loadLocalOrders().find(o => o.code === code);
  if (found) {
    lastOrder = found;
    currentTab = 'done';
    listenOrderLive(code);
  }
})();

render();
loadClosedDates();
