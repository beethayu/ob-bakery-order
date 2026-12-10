// ข้อมูลร้านและเมนูหน้าบ้าน (แยกขาดจากสูตรและต้นทุนหลังบ้าน 100%)
const SHOP_INFO = {
  name: 'OB Homemade Bakery',
  phone: '081-378-6050',
  fbPageUrl: 'https://www.facebook.com/profile.php?id=61552629425846',
  fbMessengerUrl: 'https://m.me/61552629425846',
  fbPageId: '61552629425846',
  // มัดจำลูกค้าใหม่ — เลขบัญชีโชว์เฉพาะหลังกดสั่งแล้ว (หน้าสรุปรหัส) และหน้าเช็กสถานะที่ยัง "รอโอนมัดจำ"
  payment: {
    depositPercent: 50,
    bankName: 'ธนาคารไทยพาณิชย์',
    accountNo: '235-2-38008-5',
    accountName: 'ภัททิยา ศักดิ์สงวนมนูญ',
    promptPayId: '0813786050' // พร้อมเพย์ที่ผูกบัญชี SCB ข้างบน (ผู้ใช้ยืนยัน 8 ธ.ค. 69) · QR ฝังยอดมัดจำ
  }
};

const GALLERY_PHOTOS = [
  { src: 'images/cakes/almond.jpg', caption: 'เค้กอัลมอนด์ (ขายดี)' },
  { src: 'images/cakes/choc-fudge.jpg', caption: 'ช็อกโกแลตหน้านิ่ม' },
  { src: 'images/cakes/orange-fudge.jpg', caption: 'เค้กส้มหน้านิ่ม' },
  { src: 'images/cakes/choc-cream-cartoon.jpg', caption: 'เค้กครีมลายการ์ตูน' }
];

// ปุยฝ้ายรับออเดอร์เฉพาะช่วงเทศกาล (ช่วงเปิดรับ = ประมาณ 2 สัปดาห์ก่อน ถึง 2 วันก่อนวันไหว้ เพราะต้องสั่งล่วงหน้า 2 วัน)
// ตรุษจีน 2570: วันจ่าย 4 ก.พ. · วันไหว้ 5 ก.พ. · วันเที่ยว 6 ก.พ. 2027 | สารทจีน 2570: 16 ส.ค. 2027
const SEASONS_PUIFAI = [
  { label: 'ตรุษจีน', note: 'วันไหว้ 5 ก.พ. · วันเที่ยว 6 ก.พ.', from: '2027-01-20', to: '2027-02-03' },
  { label: 'สารทจีน', note: 'วันไหว้ 16 ส.ค.', from: '2027-08-02', to: '2027-08-14' }
];

// ราคาปุยฝ้าย (แก้ตัวเลขตรงนี้ที่เดียว)
const PUIFAI_PRICE = { box2: 25, box4: 50 }; // ร้านยืนยันแล้ว 9 ธ.ค. 69

// photo = รูปบนการ์ด/ป๊อปอัป · options[].photo = รูปเฉพาะขนาดนั้น (สลับตามที่เลือก)
// designs = แบบหน้าเค้กให้เลือก (ราคาเท่ากัน) · needNote = ต้องพิมพ์รายละเอียด (ไปต่อท้ายชื่อในออเดอร์ → LINE/หลังบ้านเห็นเอง)
const MENU_ITEMS = [
  {
    id: 'coffee_almond',
    name: 'เค้กกาแฟอัลมอนด์',
    badge: '⭐ ขายดี',
    photo: 'images/cakes/almond.jpg',
    desc: 'เนื้อเค้กกาแฟนุ่มเบา หอมละมุน หวานกำลังดี ท็อปอัลมอนด์คาราเมล เคี้ยวเพลิน อบสดใหม่ไม่ใส่สารกันเสีย',
    options: [
      { label: '1 ปอนด์', size: 1, price: 390 },
      { label: '2 ปอนด์', size: 2, price: 670 },
      { label: '3 ปอนด์', size: 3, price: 990 },
      { label: '4 ปอนด์', size: 4, price: 1270 }
    ]
  },
  {
    id: 'choc_almond',
    name: 'เค้กช็อกโกแลตอัลมอนด์',
    badge: '⭐ ขายดี',
    photo: 'images/cakes/almond.jpg',
    desc: 'เค้กช็อกโกแลตเข้มข้นแต่นุ่มเบา ปรับหวานลงกำลังดี ตัดกับอัลมอนด์คาราเมลกรอบมันเต็มหน้า ทานคู่ชาร้อนหรือกาแฟได้แบบสบายใจ',
    options: [
      { label: '1 ปอนด์', size: 1, price: 390 },
      { label: '2 ปอนด์', size: 2, price: 670 },
      { label: '3 ปอนด์', size: 3, price: 990 },
      { label: '4 ปอนด์', size: 4, price: 1270 }
    ]
  },
  {
    id: 'choc_fudge',
    name: 'เค้กช็อกโกแลตหน้านิ่ม',
    badge: '🍫 ยอดนิยม',
    photo: 'images/cakes/choc-fudge.jpg',
    desc: 'เนื้อเค้กนุ่มฟู ราดซอสช็อกโกแลตโฮมเมดเข้มข้นกลมกล่อม ไม่หวานจัดและไม่หนักครีม ทานเพลินได้ทั้งเด็กและผู้ใหญ่ อบสดใหม่ทุกก้อน',
    options: [
      { label: '1 ปอนด์', size: 1, price: 350 },
      { label: '2 ปอนด์', size: 2, price: 590 },
      { label: '3 ปอนด์', size: 3, price: 850 },
      { label: '4 ปอนด์', size: 4, price: 1150 }
    ]
  },
  {
    id: 'orange_fudge',
    name: 'เค้กส้มหน้านิ่ม',
    badge: '🍊 สดชื่น',
    photo: 'images/cakes/orange-fudge.jpg',
    desc: 'เค้กส้มเนื้อนุ่มเบา ราดซอสส้มโฮมเมดเปรี้ยวอมหวานสดชื่น ท็อปเนื้อส้มแมนดารินเต็มหน้า ไม่มีครีมหนักๆ ให้เลี่ยน กินง่ายสบายท้อง',
    options: [
      { label: '1 ปอนด์', size: 1, price: 320 },
      { label: '2 ปอนด์', size: 2, price: 550 },
      { label: '3 ปอนด์', size: 3, price: 790 },
      { label: '4 ปอนด์', size: 4, price: 990 }
    ]
  },
  {
    id: 'coffee_cream',
    name: 'เค้กครีมกาแฟ',
    badge: '',
    photo: 'images/cakes/coffee-cream.jpg',
    emoji: '☕',
    desc: 'เค้กเนื้อนุ่มหอมกลิ่นกาแฟ ปาดครีมบางๆ พอดีคำ เน้นความนุ่มละมุน ไม่หวานจัดและไม่เลี่ยน เหมาะสำหรับคนชอบเค้กครีมแบบทานได้เรื่อยๆ',
    options: [
      { label: '1 ปอนด์', size: 1, price: 320 },
      { label: '2 ปอนด์', size: 2, price: 550 },
      { label: '3 ปอนด์', size: 3, price: 790 },
      { label: '4 ปอนด์', size: 4, price: 990 }
    ]
  },
  {
    id: 'choc_cream',
    name: 'เค้กครีมช็อกโกแลต',
    badge: '🆕 เมนูใหม่',
    photo: 'images/cakes/choc-cream-normal.jpg',
    emoji: '🍫',
    desc: 'เค้กช็อกโกแลตเนื้อนุ่ม ปาดครีมช็อกโกแลตเข้มข้นแบบพอดีคำ รสกลมกล่อมหวานกำลังดี ไม่หนักครีมจนเลี่ยน อบสดใหม่ตามออเดอร์',
    designs: [
      { id: 'normal', label: 'แบบปกติ', photo: 'images/cakes/choc-cream-normal.jpg' },
      { id: 'cartoon', label: 'แบบลายการ์ตูน', photo: 'images/cakes/choc-cream-cartoon.jpg', needNote: true, notePrompt: 'ระบุลายการ์ตูนที่ต้องการ', notePlaceholder: 'เช่น สไปเดอร์แมน, คิตตี้, ไดโนเสาร์' }
    ],
    options: [
      { label: '1 ปอนด์', size: 1, price: 320 },
      { label: '2 ปอนด์', size: 2, price: 550 },
      { label: '3 ปอนด์', size: 3, price: 790 },
      { label: '4 ปอนด์', size: 4, price: 990 }
    ]
  },
  {
    id: 'vanilla_cake',
    name: 'เค้กวานิลลา',
    paused: true, // ยังไม่รับออเดอร์ — เอาบรรทัดนี้ออกเมื่อพร้อมขาย
    badge: '🆕 เมนูใหม่',
    photo: 'images/cakes/vanilla-cream.jpg',
    emoji: '🍰',
    desc: 'เนื้อเค้กวานิลลานุ่มฟู หอมละมุน รสชาติกลมกล่อมหวานน้อย ทานง่ายสบายท้อง เหมาะสำหรับผู้ใหญ่ เด็ก หรือทานคู่เครื่องดื่มร้อน',
    options: [
      { label: '1 ปอนด์', size: 1, price: 320 },
      { label: '2 ปอนด์', size: 2, price: 550 },
      { label: '3 ปอนด์', size: 3, price: 790 },
      { label: '4 ปอนด์', size: 4, price: 990 }
    ]
  },
  {
    id: 'banana_cake',
    name: 'เค้กกล้วยหอม',
    badge: '🍌 ของฝาก',
    photo: 'images/cakes/banana-1pc.jpg',
    emoji: '🍌',
    desc: 'ใช้กล้วยหอมสุกงอมธรรมชาติ เนื้อนุ่มชุ่มฉ่ำ หอมกลิ่นกล้วยแท้ หวานกำลังดี ไม่แต่งกลิ่น ไม่ใส่สารกันเสีย ทานรองท้องมื้อเช้าหรือจัดชุดเบรกได้สบายใจ',
    options: [
      { label: 'กล่อง 1 ชิ้น', size: null, price: 13, photo: 'images/cakes/banana-1pc.jpg' },
      { label: 'กล่อง 2 ชิ้น', size: null, price: 25, photo: 'images/cakes/banana-2pc.jpg' }
    ]
  },
  {
    id: 'puifai',
    name: 'ปุยฝ้ายมงคล',
    badge: '🌸 มงคล',
    photo: 'images/cakes/puifai-2pc.jpg',
    emoji: '🌸',
    desc: 'เนื้อนุ่มฟูละมุนลิ้น ไม่ฝืดคอ หวานกำลังดี หอมกลิ่นอ่อนๆ อบสดใหม่ทุกวัน เหมาะสำหรับไหว้เจ้า ทำบุญ หรือจัดชุดของฝากมงคล',
    seasons: SEASONS_PUIFAI,
    options: [
      { label: 'กล่อง 2 ชิ้น', size: null, price: PUIFAI_PRICE.box2, photo: 'images/cakes/puifai-2pc.jpg' },
      { label: 'กล่อง 4 ชิ้น', size: null, price: PUIFAI_PRICE.box4, photo: 'images/cakes/puifai-4pc.jpg' }
    ]
  }
];

// ===== ของแถม + ของเสริม หน้าตะกร้า (ไม่นับเข้าคิวผลิตเค้ก) · แก้ราคา/ชื่อ/รูปที่นี่ที่เดียว =====
// ของแถม: ฟรีตามจำนวน "เค้กปอนด์" ในตะกร้า (ไม่นับกล้วยหอม/ปุยฝ้าย) · เกินโควต้าคิดชิ้นละ ADDON_EXTRA_PRICE
// pool = กลุ่มโควต้า: ป้ายปักทุกแบบใช้โควต้าร่วมกัน (topper) · เทียนกล่องเล็กโควต้าแยก (candle)
const ADDON_EXTRA_PRICE = 10;
const FREE_ADDONS = [
  { id: 'topper_hny_th_white', pool: 'topper', short: 'ป้าย HNY ไทย-ขาว', name: 'ป้ายสวัสดีปีใหม่ (ไทย) สีขาว', emoji: '🎊', imgs: ['images/addons/topper-hny-th-white.jpg'] },
  { id: 'topper_hny_th_gold', outOfStock: true /* สินค้าหมด — เอาออกเมื่อมีของ */, pool: 'topper', short: 'ป้าย HNY ไทย-ทอง', name: 'ป้ายสวัสดีปีใหม่ (ไทย) สีทอง', emoji: '🎊', imgs: ['images/addons/topper-hny-th-gold.jpg'] },
  { id: 'topper_hny_en_white', pool: 'topper', short: 'ป้าย HNY อังกฤษ-ขาว', name: 'ป้าย Happy New Year สีขาว', emoji: '🎊', imgs: ['images/addons/topper-hny-en-white.jpg'] },
  { id: 'topper_hny_en_gold', pool: 'topper', short: 'ป้าย HNY อังกฤษ-ทอง', name: 'ป้าย Happy New Year สีทอง', emoji: '🎊', imgs: ['images/addons/topper-hny-en-gold.jpg'] },
  { id: 'topper_hbd_white_caps', pool: 'topper', short: 'ป้าย HBD ขาว-พิมพ์ใหญ่', name: 'ป้าย Happy Birthday ขาว ตัวพิมพ์ใหญ่', emoji: '🎂', imgs: ['images/addons/topper-hbd-white-caps.jpg'] },
  { id: 'topper_hbd_white_mix', outOfStock: true /* สินค้าหมด — เอาออกเมื่อมีของ */, pool: 'topper', short: 'ป้าย HBD ขาว-ตัวเขียน', name: 'ป้าย Happy Birthday ขาว ตัวเขียน', emoji: '🎂', imgs: ['images/addons/topper-hbd-white-mix.jpg'] },
  { id: 'candle_small', pool: 'candle', short: 'เทียนวันเกิดกล่องเล็ก', name: 'เทียนวันเกิดกล่องเล็ก', emoji: '🕯️', detail: '1 แพ็ค = 10 แท่ง สีพาสเทล', imgs: ['images/addons/candle-small.jpg'] }
];
// detail = บรรทัดรายละเอียดใต้ชื่อบนการ์ด + ในภาพใหญ่ (แก้ที่นี่)
// ของเสริม: จ่ายเพิ่มตามราคา · needDigits = ต้องกรอกตัวเลขเทียน
const ADDON_ITEMS = [
  { id: 'plate_set', short: 'ชุดจานกระดาษ', name: 'ชุดจานกระดาษ (จาน 5 + ช้อน 5 + มีดตัดเค้ก 1)', price: 15, unit: 'ชุด', emoji: '🍽️', detail: 'จาน 5 · ช้อน 5 · มีดตัดเค้ก 1 (สำหรับ 5 คน)', imgs: ['images/addons/plate-set.jpg'] },
  { id: 'candle_number', short: 'เทียนตัวเลขทอง', name: 'เทียนตัวเลขสีทอง', price: 20, unit: 'ตัว', emoji: '🔢', needDigits: true, detail: 'สีทอง สูง 4.4 ซม. · ตัวเลขละ 1 เทียน', imgs: ['images/addons/candle-number-all.jpg', 'images/addons/candle-number-size.jpg'] },
  { id: 'candle_spiral', short: 'เทียนเกลียวทอง', name: 'เทียนเกลียวทอง (6 แท่ง)', price: 15, unit: 'ชุด', emoji: '✨', detail: 'สีทอง ยาว 15 ซม. · 1 ชุด = 6 แท่ง', imgs: ['images/addons/candle-spiral.jpg'] }
];
