
/* =====================================================================
   KONFIGURASI TERPUSAT  (satu-satunya tempat yang perlu lu edit)
   ===================================================================== */

// ▼▼▼▼▼▼▼▼▼▼ TEMPEL firebaseConfig DARI FIREBASE CONSOLE DI SINI ▼▼▼▼▼▼▼▼▼▼
const firebaseConfig = {
  apiKey: "AIzaSyDxnz5SQ1WKJtr1R3DHBbO_YsYfE57dwtY",
  authDomain: location.hostname.endsWith(".vercel.app") ? location.hostname : "live2chat-49460.firebaseapp.com",
  projectId: "live2chat-49460",
  storageBucket: "live2chat-49460.firebasestorage.app",
  messagingSenderId: "654844800487",
  appId: "1:654844800487:web:6c3bf80c73bc215bf96142",
  measurementId: "G-7X4BQS0C36"
};
// ▲▲▲▲▲▲▲▲▲▲ SAMPAI SINI ▲▲▲▲▲▲▲▲▲▲

const ADMIN_EMAIL = "bagusaguskem@gmail.com"; // akun Google yang boleh tambah/edit/hapus karakter

/* Kalau file karakter ditaruh di situs LAIN, daftarkan alamatnya di sini, contoh:
   ["https://karakter-gue.netlify.app"]. Situs yang sama dengan index.html otomatis diizinkan. */
const ALLOWED_CHAR_ORIGINS = [];

/* ---- API key AI (Gemini) & suara (Fish Audio): dikirim ke iframe karakter lewat postMessage ---- */
const GEMINI_KEYS = ["server"]; // key asli ada di Environment Variables Vercel
const FISH_KEYS = ["server"]; // key asli ada di Environment Variables Vercel

// buang catatan "key istirahat" dari versi lama
try { localStorage.removeItem("yuna-keystate-v1"); } catch {}
