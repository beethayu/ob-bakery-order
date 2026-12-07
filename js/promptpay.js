// QR พร้อมเพย์ฝังยอด (EMVCo + CRC16-CCITT) · สร้างในเครื่องลูกค้า ไม่ส่งข้อมูลไปที่อื่น
function ppTlv(tag, val) { return tag + String(val.length).padStart(2, '0') + val; }
function ppCrc16(str) {
  let crc = 0xFFFF;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) { crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) : (crc << 1); crc &= 0xFFFF; }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}
function buildPromptPayPayload(idRaw, amount) {
  const clean = String(idRaw || '').replace(/[^0-9]/g, '');
  if (!clean) return '';
  const isPhone = clean.length === 10 && clean.startsWith('0');
  const merchant = ppTlv('00', 'A000000677010111') + ppTlv(isPhone ? '01' : '02', isPhone ? '0066' + clean.slice(1) : clean);
  const amt = Number(amount) || 0;
  let p = ppTlv('00', '01') + ppTlv('01', amt > 0 ? '12' : '11') + ppTlv('29', merchant) + ppTlv('58', 'TH') + ppTlv('53', '764');
  if (amt > 0) p += ppTlv('54', amt.toFixed(2));
  p += '6304';
  return p + ppCrc16(p);
}
// รูป QR (data URL) · ไม่มีไลบรารี (เน็ตโหลด CDN ไม่ได้) = คืนค่าว่าง แล้วใช้กล่องเลขบัญชีแทน
// จำรูปตามยอดเงิน (หน้าเช็กสถานะวาดซ้ำบ่อยตอนสถานะอัปเดต → ไม่ต้องสร้าง QR ใหม่ทุกครั้ง)
const ppCache = {};
function promptPayQrUrl(amount) {
  const id = SHOP_INFO.payment && SHOP_INFO.payment.promptPayId;
  if (!id || typeof qrcode === 'undefined') return '';
  const key = id + '|' + (Number(amount) || 0);
  if (ppCache[key]) return ppCache[key];
  try {
    const qr = qrcode(0, 'M');
    qr.addData(buildPromptPayPayload(id, amount));
    qr.make();
    return (ppCache[key] = qr.createDataURL(8, 16));
  } catch (e) { return ''; }
}
