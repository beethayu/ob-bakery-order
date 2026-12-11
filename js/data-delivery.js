// ตั้งค่าการจัดส่ง: รอบเวลา · โซน · ค่าส่ง · ยอดส่งฟรี (แก้ตัวเลขที่ไฟล์นี้ที่เดียว)
// พิกัดร้าน (ต้องตรงกับ SHOP_LAT/SHOP_LNG ใน gas/Code.gs)
const SHOP_LOCATION = { lat: 14.1862893, lng: 99.9379260 };

const DELIVERY_CONFIG = {
  timeSlots: [
    { id: 'morning', label: 'รอบเช้า', time: '10.00 – 12.00 น.', start: '10:00' },
    { id: 'evening', label: 'รอบเย็น', time: '16.00 – 18.00 น.', start: '16:00' },
    // ต่อท้าย array (ตัวแรก = ค่าเริ่มต้น "รอบเช้า") · หน้าจอเรียงตามเวลา start
    { id: 'early', label: 'รอบเช้าตรู่', time: '07.00 – 08.00 น.', start: '07:00', desc: 'ส่งช่วงเช้า · งานบุญเช้า / โรงเรียน / งานเลี้ยงเช้า' }
  ],
  // โซนจัดส่ง 3 ปุ่มตามระยะขับรถ (11 ธ.ค. 69 เย็น · ต้องตรงกับ FREE_MIN_ZONES ใน gas/Code.gs และ coRuleFee หลังบ้าน)
  //   freeAll = ส่งฟรีทุกออเดอร์ · freeThreshold = ยอดค่าขนมครบเท่านี้ส่งฟรี ไม่ครบคิดตามระยะ (rateFeeForKm)
  //   ออเดอร์เก่าใช้ id เดิม (thungkhok / songphinong / far / kps / uthong) แสดงจาก zoneName ที่เก็บในออเดอร์ได้ตามเดิม
  zones: [
    { id: 'near', name: 'ส่งฟรีทุกขนาด (ไม่เกิน 15 กม.)', desc: 'ทุ่งคอก · บางลี่ · ทับกระดาน และพื้นที่ใกล้เคียง', maxKm: 15, freeAll: true },
    { id: 'mid', name: 'ครบ 600.- ส่งฟรี (15 – 32 กม.)', desc: 'กำแพงแสน (ม.เกษตรฯ) · อู่ทอง · ตลาดเขต', maxKm: 32, freeThreshold: 600 },
    { id: 'outer', name: 'นอกเขตโปรส่งฟรี (เกิน 32 กม.)', desc: 'คิดค่าส่งตามระยะทางจริง', freeThreshold: 0 }
  ]
};

// ค่าส่งจากยอดค่าขนม (subtotal ไม่รวมค่าส่ง) + ระยะขับรถ km (ถ้ารู้)
// ไม่รู้ระยะ หรือเกิน FAR_FEE.MAX_AUTO_KM = isTbd (ร้านยืนยันค่าส่งในหลังบ้าน) · ห้ามขึ้น "ส่งฟรี"
function calcDeliveryFee(method, zoneId, subtotal, km) {
  const none = { fee: 0, isFree: false, isTbd: false, remainingForFree: 0, zone: null, freeReason: '' };
  if (method !== 'delivery') return none;
  const zone = DELIVERY_CONFIG.zones.find(z => z.id === zoneId);
  if (!zone) return none;
  const sub = Number(subtotal) || 0;
  if (zone.freeAll) return { fee: 0, isFree: true, isTbd: false, remainingForFree: 0, zone, freeReason: 'zone' };
  const th = Number(zone.freeThreshold) || 0;
  if (th && sub >= th) return { fee: 0, isFree: true, isTbd: false, remainingForFree: 0, zone, freeReason: 'min' };
  const rf = rateFeeForKm(km);
  const remainingForFree = th ? th - sub : 0;
  if (rf == null) return { fee: 0, isFree: false, isTbd: true, remainingForFree, zone, freeReason: '' };
  return { fee: rf, isFree: false, isTbd: false, remainingForFree, zone, freeReason: '' };
}

// โซนที่ตรงกับระยะขับรถ (km) · ดูแค่ระยะ (ไม่แยกเหนือ/ใต้แล้ว · lat รับไว้เพื่อเข้ากันกับที่เรียกเดิม)
function zoneForKm(km, lat) {
  km = Number(km);
  if (!isFinite(km) || km < 0) return null;
  const id = km <= 15 ? 'near' : km <= 32 ? 'mid' : 'outer';
  return DELIVERY_CONFIG.zones.find(z => z.id === id);
}
function sameZoneRule(a, b) { return a === b; }
function maxDeliveryKm() { return 32; }

// ===== เรตค่าส่งตามระยะ (ต้องตรงกับ FAR_FEE ใน gas/Code.gs และหลังบ้าน view-orders.js) =====
// ≤ 15 กม. = BASE_FEE · เกินนั้น + (กม.ที่เกิน × EXTRA_KM_RATE) ปัดขึ้นหลักสิบ · เกิน MAX_AUTO_KM = ร้านประเมินเอง (null)
// ตัวอย่าง: 23 กม. = 110 บ. · 32 กม. = 160 บ. · 50 กม. = 250 บ.
const FAR_FEE = { BASE_KM: 15, BASE_FEE: 70, EXTRA_KM_RATE: 5, MAX_AUTO_KM: 50 };
function rateFeeForKm(km) {
  if (km == null || km === '') return null;
  km = Number(km);
  if (!isFinite(km) || km < 0 || km > FAR_FEE.MAX_AUTO_KM) return null;
  return Math.ceil((FAR_FEE.BASE_FEE + Math.max(0, km - FAR_FEE.BASE_KM) * FAR_FEE.EXTRA_KM_RATE) / 10) * 10;
}
// ชื่อเดิม (หน้าตะกร้าใช้เป็น "ค่าส่งประเมินเบื้องต้น" ตอนรอร้านยืนยัน)
function suggestFeeForKm(km) { return rateFeeForKm(km); }

// ค่าส่งยังรอร้านยืนยันไหม · ร้านยืนยันแล้ว = feeTbd:false (ใช้ fee จริง) · ออเดอร์เก่าไม่มี feeTbd → ดู zoneId
function isFeeTbd(dv) {
  if (!dv || dv.method === 'pickup') return false;
  if (dv.feeTbd === true || dv.isTbd) return true;
  if (dv.feeTbd === false) return false;
  return dv.zoneId === 'far';
}
// ข้อความค่าส่งสำหรับแสดงผล (ไม่มีวันขึ้น "ส่งฟรี" ถ้ารอร้านแจ้ง)
function deliveryFeeText(dv, unit) {
  if (isFeeTbd(dv)) return dv.suggestedFee ? `รอร้านยืนยัน (ประเมินเบื้องต้น ~${fmt(dv.suggestedFee)} ${unit || 'บาท'})` : 'รอร้านแจ้งตามระยะจริง';
  const f = Number(dv && dv.fee) || 0;
  if (f) return fmt(f) + ' ' + (unit || 'บาท');
  return dv && (dv.freeReason === 'zone' || dv.freeReason === 'min') ? 'ส่งฟรี (โปรโมชันตามโซน)' : 'ส่งฟรี';
}
