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
  zones: [
    { id: 'thungkhok', name: 'โซนทุ่งคอก / ใกล้เคียง', desc: 'ระยะไม่เกิน 5 กม.', maxKm: 5, fee: 35, freeThreshold: 600 },
    { id: 'songphinong', name: 'โซนตัว อ.สองพี่น้อง / นอกเขต', desc: 'ระยะ 5 – 15 กม.', maxKm: 15, fee: 70, freeThreshold: 1200 },
    // isTbd = ร้านแจ้งค่าส่งทีหลัง · ออเดอร์เก็บ fee: 0 (ตัวเลข ตาม Rules) + feeTbd: true · ห้ามขึ้นว่า "ส่งฟรี"
    { id: 'far', name: 'ไกลกว่า 15 กม. / ต่างอำเภอ', desc: 'รอร้านเช็กคิววิ่งและแจ้งค่าส่งตามระยะจริง (ไม่มีโปรส่งฟรี)', fee: 0, freeThreshold: 0, isTbd: true }
  ]
};

// ค่าส่งจากยอดค่าขนม (subtotal ไม่รวมค่าส่ง) · freeThreshold 0 = ไม่มีส่งฟรี
function calcDeliveryFee(method, zoneId, subtotal) {
  const none = { fee: 0, isFree: false, isTbd: false, remainingForFree: 0, zone: null };
  if (method !== 'delivery') return none;
  const zone = DELIVERY_CONFIG.zones.find(z => z.id === zoneId);
  if (!zone) return none;
  const sub = Number(subtotal) || 0;
  if (zone.isTbd) return { fee: 0, isFree: false, isTbd: true, remainingForFree: 0, zone };
  const hasFree = zone.freeThreshold > 0;
  const isFree = hasFree && sub >= zone.freeThreshold;
  return { fee: isFree ? 0 : zone.fee, isFree, isTbd: false, remainingForFree: hasFree ? Math.max(0, zone.freeThreshold - sub) : 0, zone };
}

// โซนที่ตรงกับระยะขับรถ (km) · เกินทุกโซนที่มี maxKm = โซนรอร้านแจ้งค่าส่ง (isTbd)
function zoneForKm(km) {
  return DELIVERY_CONFIG.zones.filter(z => z.maxKm).sort((a, b) => a.maxKm - b.maxKm).find(z => km <= z.maxKm)
    || DELIVERY_CONFIG.zones.find(z => z.isTbd) || null;
}
function maxDeliveryKm() { return Math.max(...DELIVERY_CONFIG.zones.filter(z => z.maxKm).map(z => z.maxKm)); }

// ===== ค่าส่งแนะนำ โซนไกล (ต้องตรงกับ FAR_FEE ใน gas/Code.gs) =====
// 15.1–50 กม. = BASE_FEE + (กม.ที่เกิน BASE_KM × EXTRA_KM_RATE) ปัดขึ้นหลักสิบ · เกิน MAX_AUTO_KM = ร้านประเมินเอง
const FAR_FEE = { BASE_KM: 15, BASE_FEE: 70, EXTRA_KM_RATE: 5, MAX_AUTO_KM: 50 };
function suggestFeeForKm(km) {
  km = Number(km);
  if (!isFinite(km) || km <= FAR_FEE.BASE_KM || km > FAR_FEE.MAX_AUTO_KM) return null;
  return Math.ceil((FAR_FEE.BASE_FEE + (km - FAR_FEE.BASE_KM) * FAR_FEE.EXTRA_KM_RATE) / 10) * 10;
}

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
  return f ? fmt(f) + ' ' + (unit || 'บาท') : 'ส่งฟรี';
}
