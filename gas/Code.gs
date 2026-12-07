// OB Bakery — แจ้งเตือนออเดอร์ใหม่เข้า LINE (Apps Script ตัวส่งต่อ · ฟรี ไม่ต้องใช้ Blaze)
// หน้าบ้านสั่งสำเร็จ → POST {code} มาที่นี่ → อ่านออเดอร์จริงจาก Firestore (get ตามรหัส ตาม Rules)
// → ส่ง LINE ไปหาคนในรายชื่อ LINE_TO เท่านั้น (ไม่ใช่ broadcast)
// กันสแปม: ต้องมีออเดอร์จริงใน Firestore + สั่งไม่เกิน 30 นาที + รหัสเดียวส่งครั้งเดียว
// Script Properties: LINE_TOKEN (Channel access token) · LINE_TO (user ID คั่นด้วยจุลภาค) · JOIN_CODE (รหัสลับเพิ่มคนรับแจ้งเตือน)
// เพิ่มคนรับ: แอดเพื่อน OA แล้วพิมพ์ JOIN_CODE ในแชต (ต้องเปิด Webhook ใน LINE Developers ชี้มาที่ URL /exec นี้)
//   พิมพ์ "หยุดแจ้งเตือน" = เอาตัวเองออก

const FS_DOC = 'https://firestore.googleapis.com/v1/projects/ob-homemade-bakery/databases/(default)/documents/orders/';

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (Array.isArray(body.events)) { handleLineEvents_(body.events); return out_({ ok: true }); }
    const code = String(body.code || '').toUpperCase();
    if (!/^OB-\d{4}-[A-Z0-9]{4}$/.test(code)) return out_({ ok: false, error: 'bad code' });
    const cache = CacheService.getScriptCache();
    if (cache.get('sent:' + code)) return out_({ ok: true, dup: true });
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      if (cache.get('sent:' + code)) return out_({ ok: true, dup: true });
      const o = readOrder_(code);
      if (!o) return out_({ ok: false, error: 'not found' });
      if (Math.abs(Date.now() - Number(o.createdAtMs || 0)) > 30 * 60 * 1000) return out_({ ok: false, error: 'old' });
      pushLine_(orderText_(o));
      cache.put('sent:' + code, '1', 21600);
    } finally { lock.releaseLock(); }
    return out_({ ok: true });
  } catch (err) {
    return out_({ ok: false, error: String(err && err.message || err) });
  }
}

// เช็กสถานะ (ไม่เปิดเผย ID): จำนวนคนรับ / ตั้งรหัสเข้าร่วมแล้วหรือยัง / ข้อความล่าสุดที่ webhook ได้รับ
function doGet() {
  const p = PropertiesService.getScriptProperties();
  return out_({ ok: true, app: 'ob-bakery-notify', recipients: recipients_().length, joinCodeSet: !!p.getProperty('JOIN_CODE'), lastWebhook: p.getProperty('LAST_WEBHOOK') || '' });
}

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function readOrder_(code) {
  const r = UrlFetchApp.fetch(FS_DOC + encodeURIComponent(code), { muteHttpExceptions: true });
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

function orderText_(o) {
  const d = o.delivery || {};
  const isDeliv = d.method === 'delivery';
  const fee = isDeliv ? Number(d.fee) || 0 : 0, total = Number(o.total) || 0;
  const dep = o.customerType === 'regular' ? 0 : Math.ceil(total * 0.5);
  const slot = String(d.slotLabel || '').replace(/\s*\((.*)\)\s*$/, ' · $1'); // "รอบเช้า (10.00 – 12.00 น.)" → "รอบเช้า · 10.00 – 12.00 น."
  const lines = [
    '🔔 ออเดอร์ใหม่ ' + o.code,
    o.customerType === 'regular' ? '⭐ ลูกค้าเก่า' : '🆕 ลูกค้าใหม่ · รอโอนมัดจำ',
    '',
    '👤 ' + (o.name || '-'),
    '📞 ' + (o.phone || '-'),
    isDeliv ? '🚗 จัดส่ง ' + thDate_(o.pickupDate) : '🏠 รับเองที่ร้าน ' + thDate_(o.pickupDate) + ' · ' + (o.pickupTime || '') + ' น.',
    isDeliv ? '🕙 ' + slot : null,
    isDeliv ? '📌 ' + (d.zoneName || '-') : null,
    isDeliv ? '📍 ' + (d.address || '-') : null,
    isDeliv && d.mapLink ? '🗺️ ' + d.mapLink : null,
    '',
    ...(o.items || []).map(it => '• ' + it.name + ' ' + sizeText_(it.sizeLabel) + ' × ' + it.qty),
    ...addonLines_(o.addons),
    o.topper && !(o.addons || []).some(a => a.kind === 'free' && String(a.id).indexOf('topper_') === 0) ? '🏷️ ' + o.topper : null,
    o.note ? '📝 ' + o.note : null,
    '',
    ((o.addons || []).length ? '💰 ค่าเค้ก+ของแถม/เสริม ' : '💰 ค่าเค้ก ') + fmt_(total) + ' บ.' + (isDeliv ? (fee ? ' + ค่าส่ง ' + fmt_(fee) + ' บ.' : ' · ส่งฟรี') : ''),
    dep ? '💳 มัดจำ 50% ' + fmt_(dep) + ' บ.' : null,
    '💵 เก็บหน้างาน ' + fmt_(total - dep + fee) + ' บ.'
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
