// การตั้งค่าเชื่อมต่อ Firebase โปรเจกต์ ob-homemade-bakery
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyCzkt2tOt4kOWrEH86bs4wzFYKoNbvnQFA",
  authDomain: "ob-homemade-bakery.firebaseapp.com",
  projectId: "ob-homemade-bakery",
  storageBucket: "ob-homemade-bakery.firebasestorage.app",
  messagingSenderId: "1052454858347",
  appId: "1:1052454858347:web:9ca47e8152287c5d378b2e",
  measurementId: "G-XSWQZWWMX3"
};

// App Check (reCAPTCHA Enterprise · Fraud Defense) — ยืนยันว่าคำขอมาจากเว็บร้านจริง ไม่ใช่สคริปต์บอท
// เปิดเฉพาะบนโดเมนจริง (http/https ไม่ใช่ localhost) · เปิดไฟล์ในเครื่อง (file://) ไม่เปิด จะได้ไม่พัง
// ⚠️ เปิด Enforce ใน Firebase Console ได้เมื่อหน้า App Check โชว์คำขอ "ผ่าน" เกือบ 100% แล้วเท่านั้น
const APP_CHECK_SITE_KEY = '6Lc62UQuAAAAAAdoDu6C2MDOkrlNmaEgjsS8bJoP';
let db = null;
let firebaseReady = false;
let appCheckReady = false;

try {
  if (typeof firebase !== 'undefined') {
    if (!firebase.apps.length) {
      firebase.initializeApp(FIREBASE_CONFIG);
    }
    try {
      const h = location.hostname;
      if (/^https?:$/.test(location.protocol) && h !== 'localhost' && h !== '127.0.0.1' && firebase.appCheck && APP_CHECK_SITE_KEY) {
        firebase.appCheck().activate(new firebase.appCheck.ReCaptchaEnterpriseProvider(APP_CHECK_SITE_KEY), true);
        appCheckReady = true;
      }
    } catch (e) { console.warn('App Check init warning:', e); }
    db = firebase.firestore();
    firebaseReady = true;
  }
} catch (err) {
  console.warn('Firebase init warning:', err);
}

// แจ้งเตือนออเดอร์ใหม่เข้า LINE ร้าน: URL เว็บแอป Apps Script (gas/Code.gs) · ว่าง = ไม่ส่ง
const NOTIFY_URL = 'https://script.google.com/macros/s/AKfycbzI2UE9MvRfO4Q_7C-LjcRhONFmajcQPQkuVN_n_0bMdWibBoinGsnW59sMpT79B9FiWQ/exec';
// แนบ App Check token ไปด้วย (Apps Script ใช้อ่านออเดอร์จาก Firestore ตอนเปิด Enforce) · ดึงไม่ได้/เกิน 2.5 วิ = ส่งไปไม่มี token
async function getAppCheckTokenSafe() {
  if (!appCheckReady) return '';
  try {
    const t = await Promise.race([
      firebase.appCheck().getToken(false).then(r => (r && r.token) || ''),
      new Promise(res => setTimeout(() => res(''), 2500))
    ]);
    return t || '';
  } catch (e) { return ''; }
}
async function notifyShopNewOrder(code) {
  if (!NOTIFY_URL) return;
  const appCheckToken = await getAppCheckTokenSafe();
  try {
    fetch(NOTIFY_URL, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(appCheckToken ? { code, appCheckToken } : { code }) }).catch(() => {});
  } catch (e) {}
}
