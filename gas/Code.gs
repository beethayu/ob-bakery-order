// OB Bakery — แจ้งเตือนออเดอร์ใหม่เข้า LINE (Apps Script ตัวส่งต่อ · ฟรี ไม่ต้องใช้ Blaze)
// หน้าบ้านสั่งสำเร็จ → POST {code} มาที่นี่ → อ่านออเดอร์จริงจาก Firestore (get ตามรหัส ตาม Rules)
// → ส่ง LINE ไปหาคนในรายชื่อ LINE_TO เท่านั้น (ไม่ใช่ broadcast)
// กันสแปม: ต้องมีออเดอร์จริงใน Firestore + สั่งไม่เกิน 30 นาที + รหัสเดียวส่งครั้งเดียว
// Script Properties: LINE_TOKEN (Channel access token) · LINE_TO (user ID คั่นด้วยจุลภาค) · JOIN_CODE (รหัสลับเพิ่มคนรับแจ้งเตือน)
// เพิ่มคนรับ: แอดเพื่อน OA แล้วพิมพ์ JOIN_CODE ในแชต (ต้องเปิด Webhook ใน LINE Developers ชี้มาที่ URL /exec นี้)
//   พิมพ์ "หยุดแจ้งเตือน" = เอาตัวเองออก

// เลขเวอร์ชันสคริปต์ (ดูได้ใน /exec และผล checkDist) → เปลี่ยนทุกครั้งที่แก้ จะได้รู้ว่า deploy ตัวไหนอยู่
const GAS_VER = '2026-12-11d';

// ค่าส่งแนะนำโซนไกล (ต้องตรงกับ FAR_FEE ใน js/data-delivery.js)
const FAR_FEE = { BASE_KM: 15, BASE_FEE: 70, EXTRA_KM_RATE: 5, MAX_AUTO_KM: 50 };
function suggestFeeForKm_(km) {
  km = Number(km);
  if (!isFinite(km) || km <= FAR_FEE.BASE_KM || km > FAR_FEE.MAX_AUTO_KM) return null;
  return Math.ceil((FAR_FEE.BASE_FEE + (km - FAR_FEE.BASE_KM) * FAR_FEE.EXTRA_KM_RATE) / 10) * 10;
}

// พิกัดร้าน (ต้องตรงกับ SHOP_LOCATION ใน js/data-delivery.js หน้าบ้าน)
const SHOP_LAT = 14.1862893, SHOP_LNG = 99.9379260;

const FS_DOC = 'https://firestore.googleapis.com/v1/projects/ob-homemade-bakery/databases/(default)/documents/orders/';

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (Array.isArray(body.events)) { handleLineEvents_(body.events); return out_({ ok: true }); }
    const code = String(body.code || '').toUpperCase();
    const appCheckToken = String(body.appCheckToken || '').slice(0, 4000); // ส่งต่อให้ Firestore ตอนเปิด App Check Enforce
    if (!/^OB-\d{4}-[A-Z0-9]{4}$/.test(code)) return out_({ ok: false, error: 'bad code' });
    const cache = CacheService.getScriptCache();
    if (cache.get('sent:' + code)) return out_({ ok: true, dup: true });
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      if (cache.get('sent:' + code)) return out_({ ok: true, dup: true });
      const o = readOrder_(code, appCheckToken);
      if (!o) return out_({ ok: false, error: 'not found' });
      if (Math.abs(Date.now() - Number(o.createdAtMs || 0)) > 30 * 60 * 1000) return out_({ ok: false, error: 'old' });
      cache.put('sent:' + code, '1', 21600);
      if (!lineBreakerAllow_(cache)) return out_({ ok: true, paused: true }); // สั่งถี่ผิดปกติ → พัก LINE (ออเดอร์ยังอยู่ใน Firestore)
      pushLine_(orderText_(o));
    } finally { lock.releaseLock(); }
    return out_({ ok: true });
  } catch (err) {
    return out_({ ok: false, error: String(err && err.message || err) });
  }
}

// เช็กสถานะ (ไม่เปิดเผย ID): จำนวนคนรับ / ตั้งรหัสเข้าร่วมแล้วหรือยัง / ข้อความล่าสุดที่ webhook ได้รับ
function doGet(e) {
  const prm = (e && e.parameter) || {};
  if (prm.action === 'checkDist') return out_(Object.assign(checkDist_(prm), { ver: GAS_VER }));
  const p = PropertiesService.getScriptProperties();
  return out_({ ok: true, app: 'ob-bakery-notify', ver: GAS_VER, recipients: recipients_().length, joinCodeSet: !!p.getProperty('JOIN_CODE'), lastWebhook: p.getProperty('LAST_WEBHOOK') || '' });
}

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// ===== เบรกเกอร์กันเผาโควต้า LINE: เกิน 5 ใบ/5 นาที หรือ 15 ใบ/ชม. → เตือนครั้งเดียว แล้วพักส่ง 30 นาที =====
// นับแบบช่วงเวลา (bucket) ใน CacheService · เรียกภายใน ScriptLock ของ doPost แล้ว
const LINE_LIMIT_5MIN = 5, LINE_LIMIT_HOUR = 15, LINE_PAUSE_SEC = 1800;
function lineBreakerAllow_(cache) {
  if (cache.get('line_pause')) return false;
  const now = Date.now();
  const k5 = 'ln5:' + Math.floor(now / 300000), k60 = 'ln60:' + Math.floor(now / 3600000);
  const n5 = Number(cache.get(k5) || 0) + 1, n60 = Number(cache.get(k60) || 0) + 1;
  cache.put(k5, String(n5), 600);
  cache.put(k60, String(n60), 3900);
  if (n5 > LINE_LIMIT_5MIN || n60 > LINE_LIMIT_HOUR) {
    cache.put('line_pause', '1', LINE_PAUSE_SEC);
    try { pushLine_('⚠️ พบการสั่งถี่ผิดปกติ ระบบพักแจ้งเตือน LINE ชั่วคราว 30 นาที (ตรวจสอบออเดอร์ในแดชบอร์ดหลังบ้าน)'); } catch (e) {}
    return false;
  }
  return true;
}

function readOrder_(code, appCheckToken) {
  const opt = { muteHttpExceptions: true };
  if (appCheckToken) opt.headers = { 'X-Firebase-AppCheck': appCheckToken };
  const r = UrlFetchApp.fetch(FS_DOC + encodeURIComponent(code), opt);
  if (r.getResponseCode() !== 200) return null;
  return fsVal_({ mapValue: { fields: JSON.parse(r.getContentText()).fields || {} } });
}

// แปลงค่าแบบ Firestore REST → ค่า JS ธรรมดา
function fsVal_(v) {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fsVal_);
  if ('mapValue' in v) {
    const o = {}, f = v.mapValue.fields || {};
    Object.keys(f).forEach(k => { o[k] = fsVal_(f[k]); });
    return o;
  }
  return null;
}

function fmt_(n) { return Number(n || 0).toLocaleString('en-US'); }
function thDate_(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return s || '-';
  const mo = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'][+m[2] - 1];
  return (+m[3]) + ' ' + mo + ' ' + String(+m[1] + 543).slice(2);
}

// ของแถม/ของเสริม: ออเดอร์ใหม่มี kind 'free'|'paid' · ออเดอร์เก่าไม่มี kind = ของเสริม
function addonLines_(list) {
  const all = list || [];
  const amt = a => a.amount != null ? Number(a.amount) || 0 : (Number(a.price) || 0) * (Number(a.qty) || 0);
  const free = all.filter(a => a.kind === 'free'), paid = all.filter(a => a.kind !== 'free');
  const fl = a => { const ex = Number(a.extraQty) || 0; return '• ' + a.name + ' × ' + a.qty + (!ex ? ' (ฟรี)' : a.freeQty ? ' (ฟรี ' + a.freeQty + ', เพิ่ม ' + ex + ' = +' + fmt_(amt(a)) + ' บ.)' : ' (+' + fmt_(amt(a)) + ' บ.)'); };
  const pl = a => '• ' + a.name + (a.digits ? ' เลข "' + a.digits + '"' : '') + ' × ' + a.qty + ' = ' + fmt_(amt(a)) + ' บ.';
  return [].concat(free.length ? ['🎁 ของแถม:'].concat(free.map(fl)) : [], paid.length ? ['🛍️ ของเสริม:'].concat(paid.map(pl)) : []);
}

// ป้ายสถานะค่าส่งท้ายบรรทัด 🚚 (กฎโซน 11 ธ.ค. 69 · ส่งฟรีครบ 600 = โซน kps / uthong)
const FREE_MIN_ZONES = ['mid', 'kps', 'uthong']; // mid = ปุ่มใหม่ · kps/uthong = ออเดอร์เก่า
const FREE_MIN = 600;
function deliveryStatusText_(d, fee, total, tbd) {
  if (tbd) return 'รอร้านประเมินค่าส่ง';
  if (fee) {
    const short = FREE_MIN_ZONES.indexOf(d.zoneId) >= 0 && total < FREE_MIN ? ' (ขาดอีก ' + fmt_(FREE_MIN - total) + ' บ. ส่งฟรี)' : '';
    return 'ค่าส่ง ' + fmt_(fee) + ' บ.' + short;
  }
  if (d.freeReason === 'min') return 'ส่งฟรี (ยอดครบ ' + fmt_(FREE_MIN) + '.-)';
  if (d.freeReason === 'zone') return 'ส่งฟรี (โซนส่งฟรีทุกออเดอร์)';
  return 'ส่งฟรี';
}

function orderText_(o) {
  const d = o.delivery || {};
  const isDeliv = d.method === 'delivery';
  const fee = isDeliv ? Number(d.fee) || 0 : 0, total = Number(o.total) || 0;
  const tbd = isDeliv && (d.feeTbd === true || (d.feeTbd !== false && d.zoneId === 'far'));
  const km = isDeliv && isFinite(Number(d.distanceKm)) && d.distanceKm != null ? Number(d.distanceKm) : null;
  const sug = tbd ? (Number(d.suggestedFee) || suggestFeeForKm_(km)) : null;
  const dep = o.customerType === 'regular' ? 0 : Math.ceil(total * 0.5);
  // แท็กใน note จากหน้าบ้าน: [หน่วยงาน/โรงเรียน] · [ต้องการบิลเงินสด: …] → แยกบรรทัด ไม่โชว์วงเล็บดิบ
  const rawNote = String(o.note || '');
  const org = rawNote.indexOf('[หน่วยงาน/โรงเรียน]') >= 0;
  const rm = rawNote.match(/\[ต้องการบิลเงินสด:\s*([^\]]+)\]/);
  const receipt = rm ? rm[1].trim() : '';
  const note = rawNote.split('[หน่วยงาน/โรงเรียน]').join(' ').replace(/\[ต้องการบิลเงินสด:[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();
  const slot = String(d.slotLabel || '').replace(/\s*\((.*)\)\s*$/, ' · $1'); // "รอบเช้า (10.00 – 12.00 น.)" → "รอบเช้า · 10.00 – 12.00 น."
  const lines = [
    '🔔 ออเดอร์ใหม่ ' + o.code,
    org ? '🏫 หน่วยงาน / โรงเรียน' : o.customerType === 'regular' ? '⭐ ลูกค้าเก่า' : '🆕 ลูกค้าใหม่ · รอโอนมัดจำ',
    receipt ? '🧾 บิลเงินสด: ' + receipt : null,
    '',
    '👤 ' + (o.name || '-'),
    '📞 ' + (o.phone || '-'),
    isDeliv ? '🚗 จัดส่ง ' + thDate_(o.pickupDate) : '🏠 รับเองที่ร้าน ' + thDate_(o.pickupDate) + ' · ' + (o.pickupTime || '') + ' น.',
    isDeliv ? '🕙 ' + slot : null,
    isDeliv ? '🚚 จัดส่ง: ' + (d.place
      ? String(d.place).slice(0, 80) + (km != null ? ' (~' + km.toFixed(1) + ' กม.)' : '') + ' · ' + (d.zoneName || '-') // ชื่อตำบลจริงก่อน (จัดสายรถ)
      : (d.zoneName || '-') + (km != null ? ' (~' + km.toFixed(1) + ' กม.)' : ' (ไม่ได้ปักหมุด)')) + ' — ' + deliveryStatusText_(d, fee, total, tbd) : null,
    tbd ? '⚠️ ค่าจัดส่ง: รอร้านประเมิน' + (km != null || sug ? ' (' + [km != null ? 'ระยะ ~' + km + ' กม.' : '', sug ? 'แนะนำ ' + fmt_(sug) + ' บ.' : ''].filter(Boolean).join(' · ') + ')' : '') + ' → ทักแจ้งลูกค้า' : null,
    isDeliv ? '📍 ' + (d.address || '-') : null,
    isDeliv && d.mapLink ? '🗺️ ' + d.mapLink : null,
    '',
    ...(o.items || []).map(it => '• ' + it.name + ' ' + sizeText_(it.sizeLabel) + ' × ' + it.qty),
    ...addonLines_(o.addons),
    o.topper && !(o.addons || []).some(a => a.kind === 'free' && String(a.id).indexOf('topper_') === 0) ? '🏷️ ' + o.topper : null,
    note ? '📝 ' + note : null,
    '',
    ((o.addons || []).length ? '💰 ค่าเค้ก+ของแถม/เสริม ' : '💰 ค่าเค้ก ') + fmt_(total) + ' บ.' + (isDeliv ? (tbd ? ' + ค่าส่ง (รอร้านแจ้ง)' : fee ? ' + ค่าส่ง ' + fmt_(fee) + ' บ.' : ' · ส่งฟรี') : ''),
    dep ? '💳 มัดจำ 50% ' + fmt_(dep) + ' บ.' : null,
    '💵 เก็บหน้างาน ' + fmt_(total - dep + fee) + ' บ.' + (tbd ? ' + ค่าส่งตามที่แจ้ง' : '')
  ].filter(x => x != null).filter((x, i, a) => x !== '' || (a[i - 1] !== '' && i > 0));
  return lines.join('\n').slice(0, 4900);
}

function recipients_() {
  return String(PropertiesService.getScriptProperties().getProperty('LINE_TO') || '')
    .split(',').map(s => s.trim()).filter(s => /^U[0-9a-f]{32}$/.test(s));
}

function lineApi_(path, payload) {
  const token = PropertiesService.getScriptProperties().getProperty('LINE_TOKEN');
  if (!token) throw new Error('ยังไม่ได้ตั้ง LINE_TOKEN');
  const r = UrlFetchApp.fetch('https://api.line.me/v2/bot/message/' + path, {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + token },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });
  if (r.getResponseCode() !== 200) throw new Error('LINE ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 200));
}

function pushLine_(text) {
  const to = recipients_();
  if (!to.length) throw new Error('ยังไม่ได้ตั้ง LINE_TO');
  const messages = [{ type: 'text', text: text }];
  if (to.length === 1) lineApi_('push', { to: to[0], messages });
  else lineApi_('multicast', { to: to, messages });
}

// แชตจาก LINE (Webhook): พิมพ์ JOIN_CODE = เพิ่มตัวเองเข้ารายชื่อรับแจ้งเตือน · "หยุดแจ้งเตือน" = เอาออก
function handleLineEvents_(events) {
  const props = PropertiesService.getScriptProperties();
  const join = String(props.getProperty('JOIN_CODE') || '').trim();
  props.setProperty('LAST_WEBHOOK', new Date().toISOString() + ' ' + events.map(ev => ev.type + (ev.message ? ':' + ev.message.type : '')).join(','));
  events.forEach(ev => {
    if (ev.type !== 'message' || !ev.message || ev.message.type !== 'text' || !ev.source || !ev.source.userId) return;
    const text = String(ev.message.text || '').trim();
    const uid = ev.source.userId;
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    let reply = '';
    try {
      const list = recipients_();
      if (join && text === join) {
        const already = list.indexOf(uid) >= 0;
        if (!already) list.push(uid);
        props.setProperty('LINE_TO', list.join(','));
        reply = (already ? '✅ คุณอยู่ในรายชื่อรับแจ้งเตือนอยู่แล้ว' : '✅ เปิดแจ้งเตือนออเดอร์ใหม่ให้แล้ว') + '\nตอนนี้มีคนรับแจ้งเตือน ' + list.length + ' คน\n\nพิมพ์ "หยุดแจ้งเตือน" เพื่อปิด';
      } else if (text === 'หยุดแจ้งเตือน' && list.indexOf(uid) >= 0) {
        props.setProperty('LINE_TO', list.filter(x => x !== uid).join(','));
        reply = '🔕 ปิดแจ้งเตือนออเดอร์ให้แล้ว';
      }
    } finally { lock.releaseLock(); }
    if (reply && ev.replyToken) {
      try { lineApi_('reply', { replyToken: ev.replyToken, messages: [{ type: 'text', text: reply }] }); } catch (e) {}
    }
  });
}

// กดรันในหน้า Apps Script เพื่อทดสอบ (ครั้งแรกจะขออนุญาตเชื่อมต่อภายนอก)
function testLine() {
  pushLine_('✅ ทดสอบแจ้งเตือนออเดอร์ OB Bakery — ถ้าเห็นข้อความนี้แปลว่าตั้งค่าถูกแล้ว');
}

// "1 ปอนด์ (6\")" → "1 ปอนด์" (ตัดวงเล็บซ้อน อ่านง่ายใน LINE)
function sizeText_(s) { return String(s || '').replace(/\s*\(\d+(\.\d+)?"\)/g, '').trim(); }


// ===== เช็กระยะขับรถจากร้าน → พิกัดลูกค้า (หน้าตะกร้าเรียก GET ?action=checkDist&lat=&lng= หรือ &url=) =====
// คืน { ok:true, km, lat, lng } · แกะพิกัดไม่ได้/หาเส้นทางไม่เจอ = { ok:false } (หน้าบ้านปล่อยผ่าน ร้านดูหมุดเอง)
// รับเฉพาะลิงก์ Google Maps (กันใช้สคริปต์นี้เป็นตัวเปิดเว็บอื่น) · จำผล 6 ชม. ประหยัดโควตา Maps
function checkDist_(prm) {
  try {
    let ll = null;
    if (prm.lat && prm.lng) ll = validLL_(Number(prm.lat), Number(prm.lng));
    const trace = [];
    // ?debug=1 → ส่งเส้นทาง redirect กลับมาด้วย (ไว้ตรวจลิงก์ที่แกะไม่ออก)
    if (!ll && prm.url) ll = resolveMapLink_(String(prm.url).trim().slice(0, 500), trace);
    if (!ll) return prm.debug ? { ok: false, error: 'no coords', trace: trace } : { ok: false, error: 'no coords' };
    // ปัดพิกัด 3 ตำแหน่ง (~110 ม.) กันขยับหมุดนิดเดียวหลบแคช · dist3_ = มี place
    const key = 'dist3_' + ll.lat.toFixed(3) + '_' + ll.lng.toFixed(3);
    const cache = CacheService.getScriptCache();
    const hit = cache.get(key);
    if (hit) return JSON.parse(hit);
    // เบรกเกอร์โควต้า Google Maps: ไม่เกิน MAPS_LIMIT_HOUR ครั้ง/ชม. (เกิน = หน้าร้านใช้ระยะประมาณ/ให้เลือกโซนเอง)
    if (!mapsQuotaAllow_(cache)) return { ok: false, error: 'rate limit' };
    const dir = Maps.newDirectionFinder()
      .setOrigin(SHOP_LAT, SHOP_LNG)
      .setDestination(ll.lat, ll.lng)
      .setMode(Maps.DirectionFinder.Mode.DRIVING)
      .setLanguage('th')
      .getDirections();
    const leg = dir && dir.routes && dir.routes[0] && dir.routes[0].legs && dir.routes[0].legs[0];
    if (!leg || !leg.distance) return { ok: false, error: 'no route' };
    const res = { ok: true, km: Math.round(leg.distance.value / 100) / 10, lat: ll.lat, lng: ll.lng, place: extractPlace_(leg.end_address) };
    cache.put(key, JSON.stringify(res), 21600);
    return res;
  } catch (err) {
    return { ok: false, error: String(err).slice(0, 120) };
  }
}

// ที่อยู่ปลายทางจาก Google (ภาษาไทย) → "ต.ทับกระดาน อ.สองพี่น้อง" / "แขวงxx เขตyy" · ไม่เจอ = ''
// ตัวอย่างที่อยู่: "Unnamed Road ตำบล ทับกระดาน อำเภอสองพี่น้อง สุพรรณบุรี 72110 ประเทศไทย"
function extractPlace_(addr) {
  const a = ' ' + String(addr || '').replace(/ประเทศไทย|Thailand/gi, ' ').replace(/\b\d{5}\b/g, ' ').replace(/,/g, ' ') + ' ';
  const grab = re => { const m = a.match(re); return m ? m[1].trim() : ''; };
  const tam = grab(/(?:ตำบล|\sต\.)\s*([^\s]+)/);
  const amp = grab(/(?:อำเภอ|\sอ\.)\s*([^\s]+)/);
  if (tam || amp) return [tam && 'ต.' + tam, amp && 'อ.' + amp].filter(Boolean).join(' ');
  const khw = grab(/\sแขวง\s*([^\s]+)/);
  const khet = grab(/\sเขต\s*([^\s]+)/);
  if (khw || khet) return [khw && 'แขวง' + khw, khet && 'เขต' + khet].filter(Boolean).join(' ');
  return '';
}

const MAPS_LIMIT_HOUR = 30;
function mapsQuotaAllow_(cache) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return false;
  try {
    const k = 'maps:' + Math.floor(Date.now() / 3600000);
    const n = Number(cache.get(k) || 0);
    if (n >= MAPS_LIMIT_HOUR) return false;
    cache.put(k, String(n + 1), 3900);
    return true;
  } finally { lock.releaseLock(); }
}

function validLL_(lat, lng) {
  if (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180 || (lat === 0 && lng === 0)) return null;
  return { lat: lat, lng: lng };
}

const MAP_HOST_RE_ = /^https?:\/\/(maps\.app\.goo\.gl|goo\.gl|(www\.|maps\.)?google\.(com|co\.th|co\.[a-z]{2}|[a-z]{2}))(:\d+)?([/?#]|$)/i; // หลังชื่อโดเมนอาจเป็น ? เลย เช่น maps.google.com?q=lat,lng

// ดึงพิกัดจากข้อความลิงก์: !3d..!4d.. (ตำแหน่งหมุดจริง) > @lat,lng > q=/ll=/query=/destination=lat,lng
function llFromText_(t) {
  t = String(t || '').replace(/\+/g, ' ');
  try { t = decodeURIComponent(t); } catch (e) {}
  let m = t.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/); // ตำแหน่งหมุดจริง
  if (m) return validLL_(Number(m[1]), Number(m[2]));
  // หมุดที่แชร์จากมือถือ ("Dropped pin") → /maps/search/14.004500,+99.988000 · /maps/place/lat,lng · /maps/dir/.../lat,lng
  m = t.match(/\/maps\/(?:search|place|dir(?:\/[^/?@]*)*?)\/(-?\d+\.\d+)[\s+]*,[\s+]*(-?\d+\.\d+)/);
  if (m) return validLL_(Number(m[1]), Number(m[2]));
  m = t.match(/[?&](?:q|ll|query|destination|daddr|center)=(?:loc:)?[\s+]*(-?\d+\.\d+)[\s+]*,[\s+]*(-?\d+\.\d+)/);
  if (m) return validLL_(Number(m[1]), Number(m[2]));
  m = t.match(/@(-?\d+\.\d+),\s*(-?\d+\.\d+)/); // กึ่งกลางแผนที่ (ใช้เมื่อไม่มีแบบอื่น)
  if (m) return validLL_(Number(m[1]), Number(m[2]));
  return null;
}

// หาในเนื้อหน้าเว็บ Google Maps: [[[ระยะ,lng,lat]] (APP_INITIALIZATION_STATE) หรือพิกัดในลิงก์ที่ฝังในหน้า
function llFromBody_(b) {
  const ll = llFromText_(b);
  if (ll) return ll;
  const m = String(b).match(/\[\[\[\d+(?:\.\d+)?,(-?\d+\.\d+),(-?\d+\.\d+)\]/);
  return m ? validLL_(Number(m[2]), Number(m[1])) : null;
}

// ลิงก์สั้น → ไล่ header Location สูงสุด 5 ครั้ง · ถ้าไม่มีพิกัดในลิงก์ ลองหาในหน้าเว็บ แล้วสุดท้ายแปลงชื่อสถานที่ (q=) เป็นพิกัด
function resolveMapLink_(url, trace) {
  if (!MAP_HOST_RE_.test(url)) return null;
  let cur = url, ll = llFromText_(cur), body = '';
  trace = trace || [];
  for (let i = 0; i < 5 && !ll; i++) {
    const r = UrlFetchApp.fetch(cur, { followRedirects: false, muteHttpExceptions: true });
    const code = r.getResponseCode();
    const h = r.getAllHeaders();
    const loc = h.Location || h.location;
    trace.push(code + ' ' + String(loc || cur).slice(0, 300));
    if (code >= 300 && code < 400 && loc) {
      cur = String(loc);
      if (!MAP_HOST_RE_.test(cur) && !/^https?:\/\/consent\.google\./i.test(cur)) return null;
      ll = llFromText_(cur);
      // หน้า consent ของ Google เก็บลิงก์จริงไว้ใน continue=
      const cont = cur.match(/[?&]continue=([^&]+)/);
      if (!ll && cont) { cur = decodeURIComponent(cont[1]); ll = llFromText_(cur); }
      continue;
    }
    if (code === 200) body = r.getContentText().slice(0, 300000);
    break;
  }
  if (!ll && body) ll = llFromBody_(body);
  if (!ll) {
    const q = cur.match(/[?&]q=([^&]+)/) || cur.match(/\/maps\/place\/([^/@?]+)/);
    if (q) {
      const g = Maps.newGeocoder().setRegion('th').setLanguage('th').geocode(decodeURIComponent(q[1].replace(/\+/g, ' ')));
      const loc = g && g.results && g.results[0] && g.results[0].geometry && g.results[0].geometry.location;
      if (loc) ll = validLL_(loc.lat, loc.lng);
    }
  }
  return ll;
}

// ทดสอบในหน้า Apps Script: เลือกฟังก์ชันนี้แล้วกด "เรียกใช้" (ครั้งแรกจะขออนุญาตใช้ Maps)
function testCheckDist() {
  Logger.log(JSON.stringify(checkDist_({ lat: '14.186097', lng: '99.95' })));
}
