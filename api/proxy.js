// Perantara ke Gemini & Fish Audio. Key dibaca dari Environment Variables Vercel.
const FIREBASE_WEB_KEY = "AIzaSyDxnz5SQ1WKJtr1R3DHBbO_YsYfE57dwtY";

const { initializeApp, cert, getApps } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore } = require("firebase-admin/firestore");

const ADMIN_EMAIL = "bagusaguskem@gmail.com";
const BATAS_AKUN = 20; // chat per akun per hari

const daftar = (s) => (s || "").split(/[\s,]+/).filter(Boolean);
const gagal = (res, status, message) => res.status(status).json({ error: { message } });

function firebase() {
  if (!getApps().length) initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
  return { auth: getAuth(), db: getFirestore() };
}

// Pesan satu jatah di akun. Balikin fungsi buat batalin, atau null kalau habis.
async function pakaiJatah(db, jenis, uid) {
  const hari = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); // reset jam 00.00 WIB
  const ref = db.doc(`jatah/${hari}_${jenis}_${uid}`);
  const ubah = (delta) => db.runTransaction(async (t) => {
    const snap = await t.get(ref);
    const n = snap.exists ? snap.data().n : 0;
    if (delta > 0 && n >= BATAS_AKUN) return false;
    t.set(ref, { n: Math.max(n + delta, 0) });
    return true;
  });
  return (await ubah(1)) ? () => ubah(-1) : null;
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return gagal(res, 405, "Pakai POST");
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) return gagal(res, 424, "FIREBASE_SERVICE_ACCOUNT belum diisi di Vercel");
  const { auth, db } = firebase();
  let user;
  try { user = await auth.verifyIdToken((req.headers.authorization || "").replace(/^Bearer /, "")); }
  catch { return gagal(res, 400, "Login dulu"); }
  const email = user.email_verified ? (user.email || "").toLowerCase() : "";

  const { t, m } = req.query;
  const gemini = t === "gemini";
  if (!gemini && t !== "fish") return gagal(res, 400, "Permintaan tidak dikenal");
  if (gemini && !/^[\w.-]+$/.test(m || "")) return gagal(res, 400, "Model tidak valid");
  const nama = gemini ? "GEMINI_KEYS" : "FISH_KEYS";
  const keys = daftar(process.env[nama]);
  if (!keys.length) return gagal(res, 424, nama + " belum diisi di Vercel");

  const url = gemini
    ? "https://generativelanguage.googleapis.com/v1beta/models/" + m + ":generateContent"
    : "https://api.fish.audio/v1/tts";
  const mulai = Math.floor(Math.random() * keys.length);
  let status = 424, pesan = "";

  // VIP & admin bebas limit
  let bebas = email === ADMIN_EMAIL;
  if (!bebas) {
    const ids = [user.uid, email].filter(Boolean);
    bebas = (await db.getAll(...ids.map((id) => db.doc("vip/" + id)))).some((d) => d.exists);
  }
  let batal = null;
  if (!bebas) {
    if (!email) return gagal(res, 424, "Verifikasi email dulu (cek inbox/spam), lalu buka ulang web.");
    // chat, transkrip suara, dan TTS dihitung terpisah biar 1 chat gak kepotong 3x
    const jenis = !gemini ? "tts" : JSON.stringify(req.body || {}).includes('"inlineData"') ? "audio" : "chat";
    batal = await pakaiJatah(db, jenis, user.uid);
    if (!batal) return gagal(res, 424, "Jatah hari ini habis (20/hari). Upgrade VIP biar bebas limit.");
  }

  for (let n = 0; n < keys.length; n++) {
    const key = keys[(mulai + n) % keys.length];
    const headers = { "Content-Type": "application/json" };
    if (gemini) headers["x-goog-api-key"] = key;
    else { headers.Authorization = "Bearer " + key; headers.model = req.headers.model || "s3-pro"; }

    const r = await fetch(url, { method: "POST", headers, body: JSON.stringify(req.body) });
    if (r.ok) {
      res.setHeader("Content-Type", r.headers.get("content-type") || "application/octet-stream");
      return res.status(200).send(Buffer.from(await r.arrayBuffer()));
    }
    status = r.status;
    pesan = (await r.text()).slice(0, 300);
    const gantiKey = [401, 402, 403, 429].includes(status) || status >= 500 || (status === 400 && /API key/i.test(pesan));
    if (!gantiKey) break;
  }
  if (batal) await batal(); // gagal, jatah dikembaliin
  // 424 supaya web menampilkan pesan aslinya
  return gagal(res, 424, "Server AI " + status + ": " + pesan.replace(/API key/gi, "kunci"));
};
