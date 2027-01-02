/* Kirim & cek kode OTP email. Butuh: FIREBASE_SERVICE_ACCOUNT, GMAIL_USER, GMAIL_APP_PASSWORD */
const { initializeApp, cert, getApps } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore } = require("firebase-admin/firestore");
const nodemailer = require("nodemailer");
const crypto = require("crypto");

const hash = (uid, kode) => crypto.createHash("sha256").update(uid + ":" + kode).digest("hex");

module.exports = async (req, res) => {
  const balas = (status, pesan) => res.status(status).json({ pesan });
  if (req.method !== "POST") return balas(405, "Metode salah");
  const { FIREBASE_SERVICE_ACCOUNT: sa, GMAIL_USER, GMAIL_APP_PASSWORD } = process.env;
  if (!sa || !GMAIL_USER || !GMAIL_APP_PASSWORD) return balas(500, "Environment Variables Vercel belum lengkap");
  if (!getApps().length) initializeApp({ credential: cert(JSON.parse(sa)) });
  const auth = getAuth(), db = getFirestore();

  let user;
  try { user = await auth.verifyIdToken((req.headers.authorization || "").replace(/^Bearer /, "")); }
  catch { return balas(401, "Login dulu"); }
  if (!/@gmail\.com$/i.test(user.email || "")) return balas(400, "Cuma bisa pakai @gmail.com");
  if (user.email_verified) return balas(200, "Sudah terverifikasi");

  const ref = db.doc("otp/" + user.uid), kini = Date.now();
  const masukan = String(req.body?.kode || "");

  if (!masukan) { // kirim kode
    const kode = String(crypto.randomInt(0, 1e6)).padStart(6, "0");
    const hari = new Date(kini).toISOString().slice(0, 10);
    const tolak = await db.runTransaction(async (t) => {
      const d = (await t.get(ref)).data() || {};
      const n = d.hari === hari ? d.n : 0;
      if (kini - (d.kirim || 0) < 60000) return "Tunggu 1 menit sebelum kirim ulang";
      if (n >= 5) return "Sudah 5 kali kirim, coba lagi besok";
      t.set(ref, { hash: hash(user.uid, kode), exp: kini + 600000, coba: 0, kirim: kini, hari, n: n + 1 });
      return "";
    });
    if (tolak) return balas(429, tolak);
    try {
      await nodemailer.createTransport({ service: "gmail", auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD } })
        .sendMail({ from: `Live2Chat <${GMAIL_USER}>`, to: user.email, subject: "Kode OTP Live2Chat",
          text: `Kode OTP lu: ${kode}\nBerlaku 10 menit. Jangan kasih ke siapa pun.` });
    } catch (e) { console.error(e); return balas(500, "Gagal kirim email"); }
    return balas(200, "Kode dikirim ke " + user.email + " (cek spam juga)");
  }

  const hasil = await db.runTransaction(async (t) => { // cek kode
    const d = (await t.get(ref)).data();
    if (!d || kini > d.exp) return "Kode kedaluwarsa, kirim ulang";
    if (d.coba >= 5) return "Terlalu banyak salah, kirim ulang";
    if (d.hash !== hash(user.uid, masukan)) { t.update(ref, { coba: d.coba + 1 }); return "Kode salah"; }
    t.update(ref, { exp: 0 });
    return "";
  });
  if (hasil) return balas(400, hasil);
  await auth.updateUser(user.uid, { emailVerified: true });
  return balas(200, "Berhasil");
};
