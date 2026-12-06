// ปุ่ม "เช็กอัปเดต" ในหน้าตั้งค่า: cb({dev}|{err}|{latest,isNew})
window.checkUpdateManual = function (cb) {
  if (typeof APP_BUILD === 'undefined' || APP_BUILD === '__BUILD__') return cb({ dev: true });
  fetch(location.pathname + '?t=' + Date.now(), { cache: 'no-store' })
    .then(function (r) { return r.text(); })
    .then(function (t) {
      var m = /APP_BUILD\s*=\s*'([^']+)'/.exec(t);
      if (!m) return cb({ err: true });
      cb({ latest: m[1], isNew: m[1] !== APP_BUILD });
    }).catch(function () { cb({ err: true }); });
};
// บังคับโหลดหน้าใหม่ข้ามแคช (ใช้ได้แม้เครื่องมีเวอร์ชันเก่า)
window.reloadLatest = function (b) { location.replace(location.pathname + '?v=' + encodeURIComponent(b || Date.now()) + location.hash); };
// ตัวโหลดเวอร์ชันใหม่เอง: เทียบ APP_BUILD ในหน้า (ถูก stamp ตอน deploy บน Vercel) กับของที่เซิร์ฟเวอร์มีตอนนี้
// เจอใหม่ → ขึ้นแถบเขียว "มีเวอร์ชันใหม่ · แตะเพื่อโหลด" (ไม่โหลดเองกลางทาง กันข้อมูลที่กำลังพิมพ์หาย)
// เปิดจากไฟล์ในคอม (APP_BUILD = __BUILD__) = ไม่เช็ก
(function () {
  if (typeof APP_BUILD === 'undefined' || APP_BUILD === '__BUILD__') return;
  var shown = false, last = 0;
  function fmtBuild(b) {
    var m = /^(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/.exec(b || '');
    return m ? (+m[3]) + '/' + (+m[2]) + ' ' + m[4] + ':' + m[5] : b;
  }
  function show(b) {
    if (shown) return; shown = true;
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 12px);z-index:99999;background:#15803D;color:#fff;border-radius:14px;padding:14px 16px;font:600 16px/1.3 inherit;text-align:center;box-shadow:0 6px 20px rgba(0,0,0,.3);cursor:pointer;min-height:44px';
    d.textContent = '✨ มีเวอร์ชันใหม่ (' + fmtBuild(b) + ') · แตะเพื่อโหลด';
    d.onclick = function () { location.replace(location.pathname + '?v=' + encodeURIComponent(b) + location.hash); };
    document.body.appendChild(d);
  }
  function check() {
    if (shown || Date.now() - last < 20000) return;
    last = Date.now();
    fetch(location.pathname + '?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.text(); })
      .then(function (t) {
        var m = /APP_BUILD\s*=\s*'([^']+)'/.exec(t);
        if (m && m[1] !== APP_BUILD && m[1] !== '__BUILD__') show(m[1]);
      }).catch(function () {});
  }
  // หลังโหลดเวอร์ชันใหม่: บอกว่าอัปเดตแล้ว แล้วลบ ?v= ออกจากลิงก์
  if (/[?&]v=/.test(location.search)) {
    try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
    window.addEventListener('load', function () {
      var t = document.createElement('div');
      t.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 10px);z-index:99999;background:#15803D;color:#fff;border-radius:12px;padding:10px 16px;font:600 15px/1.2 inherit';
      t.textContent = '✅ อัปเดตแล้ว · ' + fmtBuild(APP_BUILD);
      document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3500);
    });
  }
  window.checkUpdateNow = function () { last = 0; check(); };
  setTimeout(check, 3000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') check(); });
  window.addEventListener('pageshow', check);
  setInterval(check, 600000);
})();
