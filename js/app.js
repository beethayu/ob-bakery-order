// ตัวควบคุมหน้าจอและการสลับแท็บหน้าบ้าน
function showTab(t) {
  currentTab = t;
  if (t === 'status') {
    refreshLocalOrdersFromCloud();
  }
  render();
  window.scrollTo(0, 0);
}

function goToCheckout() {
  if (cart.length === 0) return showToast('กรุณาเลือกเค้กลงตะกร้าก่อนนะครับ');
  currentTab = 'checkout';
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
  else if (currentTab === 'checkout') el.innerHTML = viewCheckout();
  else if (currentTab === 'done') el.innerHTML = viewDone();
  else if (currentTab === 'status') el.innerHTML = viewStatus();
  updateFloatingBar();
}

render();
