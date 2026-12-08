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
  { src: 'assets/cake-almond.jpg', caption: 'เค้กอัลมอนด์ปีใหม่' },
  { src: 'assets/cake-orange.jpg', caption: 'เค้กส้มหน้านิ่ม' },
  { src: 'assets/cake-choc-ny.jpg', caption: 'ช็อกหน้านิ่ม (ปีใหม่)' },
  { src: 'assets/cake-choc-hbd.jpg', caption: 'ช็อกหน้านิ่ม (วันเกิด)' }
];

// ปุยฝ้ายรับออเดอร์เฉพาะช่วงเทศกาล (ช่วงเปิดรับ = ประมาณ 2 สัปดาห์ก่อน ถึง 2 วันก่อนวันไหว้ เพราะต้องสั่งล่วงหน้า 2 วัน)
// ตรุษจีน 2570: วันจ่าย 4 ก.พ. · วันไหว้ 5 ก.พ. · วันเที่ยว 6 ก.พ. 2027 | สารทจีน 2570: 16 ส.ค. 2027
const SEASONS_PUIFAI = [
  { label: 'ตรุษจีน', from: '2027-01-20', to: '2027-02-03' },
  { label: 'สารทจีน', from: '2027-08-02', to: '2027-08-14' }
];

// ราคาปุยฝ้าย (แก้ตัวเลขตรงนี้ที่เดียว)
const PUIFAI_PRICE = { box2: 25, box4: 50 };

// photo = รูปบนการ์ด/ป๊อปอัป · options[].photo = รูปเฉพาะขนาดนั้น (สลับตามที่เลือก)
// designs = แบบหน้าเค้กให้เลือก (ราคาเท่ากัน) · needNote = ต้องพิมพ์รายละเอียด (ไปต่อท้ายชื่อในออเดอร์ → LINE/หลังบ้านเห็นเอง)
const MENU_ITEMS = [
  {
    id: 'coffee_almond',
    name: 'เค้กกาแฟอัลมอนด์',
    badge: '⭐ ขายดี',
    photo: 'images/cakes/almond.jpg',
    desc: 'เค้กกาแฟนุ่ม ๆ หอมกรุ่น สลับครีมกาแฟเนียนละมุน โรยอัลมอนด์คาราเมลกรอบเต็มหน้า หวานกำลังดี ไม่เลี่ยน ไม่ใส่สารกันเสีย อร่อยแบบสบายใจ',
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
    desc: 'เค้กช็อกโกแลตนุ่มเข้มกำลังดี ตัดด้วยครีมเนียนเบา ท็อปอัลมอนด์คาราเมลกรอบหอมมัน หวานพอดี ไม่เลี่ยน ไม่ใส่สารกันเสีย กินได้เรื่อย ๆ',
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
    desc: 'เนื้อเค้กช็อกโกแลตนุ่มฟู เคลือบซอสช็อกโกแลตหน้านิ่มละลายในปาก หอมโกโก้ หวานกำลังดี ไม่เลี่ยน ไม่ใส่สารกันเสีย',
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
    desc: 'เนื้อเค้กส้มนุ่มเบา ราดซอสส้มโฮมเมดเปรี้ยวอมหวาน ท็อปส้มแมนดารินฉ่ำ ๆ สดชื่น ไม่เลี่ยน ไม่ใส่สารกันเสีย อร่อยแบบสบายใจ',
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
    desc: 'เค้กกาแฟเนื้อนุ่มเบา ปาดครีมกาแฟเนียน ๆ หอมกาแฟอ่อน ๆ หวานน้อย ทานเพลินไม่เลี่ยน ไม่ใส่สารกันเสีย',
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
    desc: 'เค้กช็อกโกแลตนุ่มละมุน ปาดครีมช็อกโกแลตเนียนเบา หวานกำลังดี ไม่เลี่ยน ไม่ใส่สารกันเสีย เลือกหน้าแบบปกติหรือลายการ์ตูนได้ (ราคาเท่ากัน)',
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
    badge: '🆕 เมนูใหม่',
    photo: 'images/cakes/vanilla-cream.jpg',
    emoji: '🍰',
    desc: 'เค้กวานิลลานุ่มหอมเนย ปาดครีมวานิลลาเนียนเบา แต่งดอกไม้ครีมสีหวาน หวานกำลังดี ไม่เลี่ยน ไม่ใส่สารกันเสีย',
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
    desc: 'เค้กกล้วยหอมเนื้อนุ่มชุ่ม หอมกล้วยสุกเต็มคำ โรยเมล็ดฟักทองกับงา หวานกำลังดี ไม่ใส่สารกันเสีย อบใหม่ทุกวัน',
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
    desc: 'ปุยฝ้ายเนื้อนุ่มฟู สีสวยน่ารัก หวานอ่อน ๆ ไม่ใส่สารกันเสีย เหมาะไหว้และเป็นของฝากเทศกาล',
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
  { id: 'topper_hny_th_gold', pool: 'topper', short: 'ป้าย HNY ไทย-ทอง', name: 'ป้ายสวัสดีปีใหม่ (ไทย) สีทอง', emoji: '🎊', imgs: ['images/addons/topper-hny-th-gold.jpg'] },
  { id: 'topper_hny_en_white', pool: 'topper', short: 'ป้าย HNY อังกฤษ-ขาว', name: 'ป้าย Happy New Year สีขาว', emoji: '🎊', imgs: ['images/addons/topper-hny-en-white.jpg'] },
  { id: 'topper_hny_en_gold', pool: 'topper', short: 'ป้าย HNY อังกฤษ-ทอง', name: 'ป้าย Happy New Year สีทอง', emoji: '🎊', imgs: ['images/addons/topper-hny-en-gold.jpg'] },
  { id: 'topper_hbd_white_caps', pool: 'topper', short: 'ป้าย HBD ขาว-พิมพ์ใหญ่', name: 'ป้าย Happy Birthday ขาว ตัวพิมพ์ใหญ่', emoji: '🎂', imgs: ['images/addons/topper-hbd-white-caps.jpg'] },
  { id: 'topper_hbd_white_mix', pool: 'topper', short: 'ป้าย HBD ขาว-ตัวเขียน', name: 'ป้าย Happy Birthday ขาว ตัวเขียน', emoji: '🎂', imgs: ['images/addons/topper-hbd-white-mix.jpg'] },
  { id: 'candle_small', pool: 'candle', short: 'เทียนวันเกิดกล่องเล็ก', name: 'เทียนวันเกิดกล่องเล็ก', emoji: '🕯️', detail: '1 กล่อง = 5 แท่ง สีพาสเทล', imgs: ['images/addons/candle-small.jpg'] }
];
// detail = บรรทัดรายละเอียดใต้ชื่อบนการ์ด + ในภาพใหญ่ (แก้ที่นี่ · '5 แท่ง' ของเทียนกล่องเล็กนับจากรูป รอร้านยืนยัน)
// ของเสริม: จ่ายเพิ่มตามราคา · needDigits = ต้องกรอกตัวเลขเทียน
const ADDON_ITEMS = [
  { id: 'plate_set', short: 'ชุดจานกระดาษ', name: 'ชุดจานกระดาษ (จาน 5 + ช้อน 5 + มีดตัดเค้ก 1)', price: 15, unit: 'ชุด', emoji: '🍽️', detail: 'จาน 5 · ช้อน 5 · มีดตัดเค้ก 1 (สำหรับ 5 คน)', imgs: ['images/addons/plate-set.jpg'] },
  { id: 'candle_number', short: 'เทียนตัวเลขทอง', name: 'เทียนตัวเลขสีทอง', price: 20, unit: 'ตัว', emoji: '🔢', needDigits: true, detail: 'สีทอง สูง 4.4 ซม. · ตัวเลขละ 1 เทียน', imgs: ['images/addons/candle-number-all.jpg', 'images/addons/candle-number-size.jpg'] },
  { id: 'candle_spiral', short: 'เทียนเกลียวทอง', name: 'เทียนเกลียวทอง (6 แท่ง)', price: 15, unit: 'ชุด', emoji: '✨', detail: 'สีทอง ยาว 15 ซม. · 1 ชุด = 6 แท่ง', imgs: ['images/addons/candle-spiral.jpg'] }
];
