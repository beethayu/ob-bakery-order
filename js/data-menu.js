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
    accountName: 'ภัททิยา ศักดิ์สงวนมนูญ'
  }
};

const GALLERY_PHOTOS = [
  { src: 'assets/cake-almond.jpg', caption: 'เค้กอัลมอนด์ปีใหม่' },
  { src: 'assets/cake-orange.jpg', caption: 'เค้กส้มหน้านิ่ม' },
  { src: 'assets/cake-choc-ny.jpg', caption: 'ช็อกหน้านิ่ม (ปีใหม่)' },
  { src: 'assets/cake-choc-hbd.jpg', caption: 'ช็อกหน้านิ่ม (วันเกิด)' }
];

const MENU_ITEMS = [
  {
    id: 'coffee_almond',
    name: 'เค้กกาแฟอัลมอนด์',
    badge: '⭐ ขายดีอันดับ 1',
    photo: 'assets/cake-almond.jpg',
    desc: 'เนื้อเค้กกาแฟหอมนุ่ม ปาดครีมกาแฟละมุน โปะหน้าด้วยอัลมอนด์พราลีนอบกรอบแน่นๆ หอมคาราเมลทุกคำ',
    options: [
      { label: '1 ปอนด์ (6")', size: 1, price: 390 },
      { label: '2 ปอนด์ (7")', size: 2, price: 690 },
      { label: '3 ปอนด์ (8")', size: 3, price: 990 },
      { label: '4 ปอนด์ (10")', size: 4, price: 1290 }
    ]
  },
  {
    id: 'choc_almond',
    name: 'เค้กช็อกโกแลตอัลมอนด์',
    badge: '⭐ ขายดี',
    photo: 'assets/cake-almond.jpg',
    desc: 'เนื้อเค้กช็อกโกแลตเข้มข้น ปาดครีมช็อกโกแลตสูตรพิเศษ โปะอัลมอนด์อบกรอบเต็มหน้า เคี้ยวเพลินไม่หวานเลี่ยน',
    options: [
      { label: '1 ปอนด์ (6")', size: 1, price: 390 },
      { label: '2 ปอนด์ (7")', size: 2, price: 690 },
      { label: '3 ปอนด์ (8")', size: 3, price: 990 },
      { label: '4 ปอนด์ (10")', size: 4, price: 1290 }
    ]
  },
  {
    id: 'choc_fudge',
    name: 'เค้กช็อกโกแลตหน้านิ่ม',
    badge: '🍫 ยอดนิยม',
    photo: 'assets/cake-choc-ny.jpg',
    desc: 'เค้กช็อกโกแลตเนื้อนุ่ม ราดซอสช็อกโกแลตหน้านิ่มฉ่ำๆ ทั้งตรงกลางและด้านบน แต่งหน้าช็อกโกแลตจัดเต็ม (เลือกป้ายปีใหม่หรือวันเกิดได้)',
    options: [
      { label: '1 ปอนด์ (6")', size: 1, price: 350 },
      { label: '2 ปอนด์ (7")', size: 2, price: 620 },
      { label: '3 ปอนด์ (8")', size: 3, price: 890 },
      { label: '4 ปอนด์ (10")', size: 4, price: 1190 }
    ]
  },
  {
    id: 'orange_fudge',
    name: 'เค้กส้มหน้านิ่ม',
    badge: '🍊 สดชื่น',
    photo: 'assets/cake-orange.jpg',
    desc: 'เนื้อเค้กส้มนุ่มเบา ราดซอสส้มซันควิกเปรี้ยวอมหวานฉ่ำๆ แต่งหน้าด้วยเนื้อส้มแมนดารินเรียงเต็มก้อน',
    options: [
      { label: '1 ปอนด์ (6")', size: 1, price: 320 },
      { label: '2 ปอนด์ (7")', size: 2, price: 550 },
      { label: '3 ปอนด์ (8")', size: 3, price: 790 },
      { label: '4 ปอนด์ (10")', size: 4, price: 990 }
    ]
  },
  {
    id: 'coffee_cream',
    name: 'เค้กครีมกาแฟ',
    badge: '',
    photo: '',
    emoji: '☕',
    desc: 'เนื้อเค้กกาแฟหอมกรุ่น ปาดด้วยบัตเตอร์ครีมกาแฟเนื้อเนียนนุ่ม (สูตรไม่โปะอัลมอนด์) ทานง่ายถูกใจผู้ใหญ่',
    options: [
      { label: '1 ปอนด์ (6")', size: 1, price: 320 },
      { label: '2 ปอนด์ (7")', size: 2, price: 550 },
      { label: '3 ปอนด์ (8")', size: 3, price: 790 },
      { label: '4 ปอนด์ (10")', size: 4, price: 990 }
    ]
  },
  {
    id: 'choc_cream',
    name: 'เค้กครีมช็อกโกแลต',
    badge: '🆕 เมนูใหม่',
    photo: '',
    emoji: '🍫',
    desc: 'เนื้อเค้กช็อกโกแลตนุ่มละมุน ปาดด้วยครีมช็อกโกแลตเข้มข้นสูตรเฉพาะของทางร้าน (ไม่โปะอัลมอนด์)',
    options: [
      { label: '1 ปอนด์ (6")', size: 1, price: 320 },
      { label: '2 ปอนด์ (7")', size: 2, price: 550 },
      { label: '3 ปอนด์ (8")', size: 3, price: 790 },
      { label: '4 ปอนด์ (10")', size: 4, price: 990 }
    ]
  },
  {
    id: 'vanilla_cake',
    name: 'เค้กวานิลลา',
    paused: true, // ยังไม่รับออเดอร์ — เอาบรรทัดนี้ออกเมื่อพร้อมขาย
    badge: '',
    photo: '',
    emoji: '🍰',
    desc: 'เนื้อเค้กวานิลลาหอมนุ่มละมุน หวานกำลังดี เหมาะสำหรับทุกเพศทุกวัย',
    options: [
      { label: '1 ปอนด์ (6")', size: 1, price: 250 },
      { label: '2 ปอนด์ (7")', size: 2, price: 450 },
      { label: '3 ปอนด์ (8")', size: 3, price: 650 }
    ]
  },
  {
    id: 'banana_cake',
    name: 'เค้กกล้วยหอม',
    badge: '🍌 ของฝาก',
    photo: '',
    emoji: '🍌',
    desc: 'เค้กกล้วยหอมอบสดใหม่ เนื้อนุ่มฟู หอมกลิ่นกล้วยหอมแท้ๆ เหมาะเป็นของว่างและของฝาก',
    options: [
      { label: 'กล่อง 1 ชิ้น', size: null, price: 12 },
      { label: 'กล่อง 2 ชิ้น', size: null, price: 25 }
    ]
  },
  {
    id: 'puifai',
    name: 'ปุยฝ้ายมงคล',
    badge: '🌸 มงคล',
    photo: '',
    emoji: '🌸',
    desc: 'ปุยฝ้ายเนื้อนุ่มฟู หอมกลิ่นมะลิ สีสันสวยงาม เหมาะสำหรับไหว้และเป็นของฝากเทศกาล',
    options: [
      { label: '1 ลูก', size: null, price: 10 },
      { label: 'ชุด 6 ลูก', size: null, price: 60 },
      { label: 'ชุด 12 ลูก', size: null, price: 120 }
    ]
  }
];
