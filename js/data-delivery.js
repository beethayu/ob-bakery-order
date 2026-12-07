// ตั้งค่าการจัดส่ง: รอบเวลา · โซน · ค่าส่ง · ยอดส่งฟรี (แก้ตัวเลขที่ไฟล์นี้ที่เดียว)
// พิกัดร้าน (ต้องตรงกับ SHOP_LAT/SHOP_LNG ใน gas/Code.gs)
const SHOP_LOCATION = { lat: 14.1862893, lng: 99.9379260 };

const DELIVERY_CONFIG = {
  timeSlots: [
    { id: 'morning', label: 'รอบเช้า', time: '10.00 – 12.00 น.', start: '10:00' },
    { id: 'evening', label: 'รอบเย็น', time: '16.00 – 18.00 น.', start: '16:00' }
  ],
  zones: [
    { id: 'thungkhok', name: 'โซนทุ่งคอก / ใกล้เคียง', desc: 'ระยะไม่เกิน 5 กม.', maxKm: 5, fee: 35, freeThreshold: 600 },
    { id: 'songphinong', name: 'โซนตัว อ.สองพี่น้อง / นอกเขต', desc: 'ระยะ 5 – 15 กม.', maxKm: 15, fee: 70, freeThreshold: 1200 }
  ]
};

// ค่าส่งจากยอดค่าขนม (subtotal ไม่รวมค่าส่ง) · freeThreshold 0 = ไม่มีส่งฟรี
function calcDeliveryFee(method, zoneId, subtotal) {
  const none = { fee: 0, isFree: false, remainingForFree: 0, zone: null };
  if (method !== 'delivery') return none;
  const zone = DELIVERY_CONFIG.zones.find(z => z.id === zoneId);
  if (!zone) return none;
  const sub = Number(subtotal) || 0;
  const hasFree = zone.freeThreshold > 0;
  const isFree = hasFree && sub >= zone.freeThreshold;
  return { fee: isFree ? 0 : zone.fee, isFree, remainingForFree: hasFree ? Math.max(0, zone.freeThreshold - sub) : 0, zone };
}

// โซนที่ตรงกับระยะขับรถ (km) · เกินทุกโซน = null
function zoneForKm(km) {
  return DELIVERY_CONFIG.zones.slice().sort((a, b) => a.maxKm - b.maxKm).find(z => km <= z.maxKm) || null;
}
function maxDeliveryKm() { return Math.max(...DELIVERY_CONFIG.zones.map(z => z.maxKm)); }
