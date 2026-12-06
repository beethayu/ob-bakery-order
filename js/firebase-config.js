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

let db = null;
let firebaseReady = false;

try {
  if (typeof firebase !== 'undefined') {
    if (!firebase.apps.length) {
      firebase.initializeApp(FIREBASE_CONFIG);
    }
    db = firebase.firestore();
    firebaseReady = true;
  }
} catch (err) {
  console.warn('Firebase init warning:', err);
}

// แจ้งเตือนออเดอร์ใหม่เข้า LINE ร้าน: URL เว็บแอป Apps Script (gas/Code.gs) · ว่าง = ไม่ส่ง
const NOTIFY_URL = 'https://script.google.com/macros/s/AKfycbzI2UE9MvRfO4Q_7C-LjcRhONFmajcQPQkuVN_n_0bMdWibBoinGsnW59sMpT79B9FiWQ/exec';
function notifyShopNewOrder(code) {
  if (!NOTIFY_URL) return;
  try {
    fetch(NOTIFY_URL, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ code }) }).catch(() => {});
  } catch (e) {}
}
