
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
const GEMINI_KEYS = [
  "AQ.Ab8RN6LGmdRSneTABb4PDxh19gU0m3HrzMBhHdb0PMVe30auaA",
  "AQ.Ab8RN6LkXkG3e1NmSyVqg4gNZxyoqScfZ6puRQoNPfG1_ATdwA",
  "AQ.Ab8RN6ICLJIkOTKMqvGDZ2BDU73Y1wRT2DUKvpEE33sweQtzCQ",
  "AQ.Ab8RN6LL66PZZYYlFA3jBSt8Ycen2q8RfFolxpOwlQLb2rEr7Q",
  "AQ.Ab8RN6IGHyd9_t2zJcxMUuuh34rHo9s0yHaQHIOFkTxxeVkH7Q",
  "AQ.Ab8RN6JTxloZdtqgQQRIrFjd9uAincZ4zVaorRUPd3wQ_E4Awg",
  "AQ.Ab8RN6IG03xNb31OSVzYPyQcX1M6zrhEXm97ukLDberab9z5XA",
  "AQ.Ab8RN6JE_4J-gFzLQud0-ahwQdpVpNORLumRLJtC-xWix4gjPQ",
  "AQ.Ab8RN6LPtvpJb4fXJZzn3PZuoA20M2aNJMXFY5nK6rlGSMpR5A",
  "AQ.Ab8RN6Lfg4FmXNatHCzACCnvgmBMixSQrbMDmlbZ1LvMWiwx9A",
  "AQ.Ab8RN6Jma6y4KFA-EHKRf9cjLaRUuEXOaySCuqoQl7cKeZVFoQ",
  "AQ.Ab8RN6LuBjeCEgrEu1_FjBj4St8li671tMgFhJTOI-z9oMxufw",
  "AQ.Ab8RN6LvxCS_Wp1zZEaEk4zPPh5luZBD5WZffZQxR0RgSMACtA",
  "AQ.Ab8RN6LSuXLvOGVpJ5K2d9UR8aJnNLY02WaAlHXCJWncc8LSvg",
  "AQ.Ab8RN6LaUkZeiFV-ulUevli5Ru1_POSOiiOg-g1J_ZJmbfBA1w",
  "AQ.Ab8RN6K5IQnDPt4Vblc3BdC2TNOATYR3VzlqkXlQ9KqjFUDLzw",
  "AQ.Ab8RN6LZ0hvb0Wfaw7lZ3xfSEAb7_wAntMEXg0kyVtN9haHBOw",
  "AQ.Ab8RN6LO9A1pKAICIPOeuyDg46g3ZD0X-ef_1hBOhtyXYPdhfQ",
  "AQ.Ab8RN6Ix7KjIGQr-7Mj1FaJxWJUst6xlEz5nBuplddn1ZIq-Xg",
  "AQ.Ab8RN6JDcd4chKZZ5dqmyKvjzpt5PtbvAGUyERWRY7GpBOd78Q",
  "AQ.Ab8RN6KJLaMzzan5kKVW7_gOBehUgbpiTSGtzGkqVsNPKadTXg",
  "AQ.Ab8RN6IEkN4lpEeT1RBCOHPaykTH1xWSG55iR7enbogf6l4_pg",
  "AQ.Ab8RN6KjfbCDcsdXAl3jzpd34fqpHQgJB4tyqYFGc61Qva3q0A",
  "AQ.Ab8RN6LqRjHtrCPr8UVqCmaeDoWL8ZQVzQz6DP9jYtkkhub3Ow",
  "AQ.Ab8RN6liHVf05dtc63zPGNtT1Ca6nm8Q-_FEjrBCT_q2UKT4Ng",
  "AQ.Ab8RN6luJFvR8k182yvRv9Y15tlgWAepESeEgyOERk1yWIMPhg",
  "AQ.Ab8RN6KJ4BJPAbk1d8k0sVvDEsjQpo93UnUAlsLTSbmtOCbZxw",
  "AQ.Ab8RN6Jo8QzFoUwjRNqGBU3mxNOile6vitMSpiCfoB4v2vTtTw",
  "AQ.Ab8RN6J6czB932ci7SxRRffwh5NWdhMfcoPNplTGOg0-OBJmEA",
  "AQ.Ab8RN6LC0wWyONEvN-8BJez57idUDiJwK2peE7jfbuTRaLLDsQ",
  "AQ.Ab8RN6IHXInribXT94bBaw_b4ziKvdxcTJR-3BidkutTgVtUhw",
  "AQ.Ab8RN6JLdTPvOI3-CK6pnFGo7vin6jJBEGuF51LncRxaobChWQ",
  "AQ.Ab8RN6JYjL2h6VyZ-0GSa1yDrX5mMivgUCAJ_KPEcbbqZCs81g",
  "AQ.Ab8RN6IM8zlwJLa8o3NuxYhqLKi1zquoPOoe6x5TQjh9P-EyFg",
  "AQ.Ab8RN6LhgUBxfDpsPW2szq1gWbqFW-3u5sOlnas7nbnJJJEAbg",
  "AQ.Ab8RN6LWBfhnb0So_gusQLGR1mXRR4HQe3G2X_Q1zymO_z0QvQ",
  "AQ.Ab8RN6JJOFDtRXGzpTTHK5zRyBYMuZQs0wXYyr_Pi4JuiTCs6w",
  "AQ.Ab8RN6JKQDU8vJQJRMEvE8_8zRMMCXr8_StlM-qO3HYVNvcgng",
];
const FISH_KEYS = [
  "sk-fish-kJEzJUfpwQYPtM6gnbGEF13Yhs7lxtIms9BTDmM2XZ91jeIQ8",
  "sk-fish-qJHWfqTkGoNVTCsbUM3wvWtJZVOsQ6uMD49tXb1hcWy1gRQjL",
  "sk-fish-DU1VTZ0LHEj6NM9vTp5OEEe3uI4mIwUrDUVjXanci5y2A9Qdb",
  "sk-fish-Tekv630jKtnw4tiB4gdC1jzcVcfxISEsQK5wHC4roar0clWwH",
  "sk-fish-drQUATANDrngWCbDn2M7LKmyHswp8zEGuobQTZvkBrM1kCusL",
];
