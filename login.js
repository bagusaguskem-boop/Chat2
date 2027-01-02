/* Login email + password, verifikasi pakai OTP */
const BASE = "https://www.gstatic.com/firebasejs/13.5.1/";
const [{ getApps, getApp }, A] = await Promise.all([import(BASE + "firebase-app.js"), import(BASE + "firebase-auth.js")]);
for (let i = 0; !getApps().length && i < 100; i++) await new Promise((r) => setTimeout(r, 100));
const auth = A.getAuth(getApp());
const $ = (id) => document.getElementById(id);

const logo = $("logo")?.cloneNode(true);
$("lform").insertAdjacentHTML("afterbegin", `<p id="lsub">Masuk buat ngobrol sama karakter favorit lu</p>
<span id="latau">atau</span>
<input id="lemail" type="email" placeholder="Gmail" autocomplete="email" required>
<input id="lpass" type="password" placeholder="Password (min. 6)" autocomplete="current-password" minlength="6" required>
<button id="lmasuk">Masuk</button><button id="ldaftar" type="button">Daftar</button><button id="llupa" type="button">Lupa password</button>`);
if (logo) $("lform").prepend(logo);
document.body.insertAdjacentHTML("beforeend", `
<dialog id="otp" aria-label="Verifikasi"><form id="oform"><b>Masukin kode OTP</b><p id="opesan" role="status"></p>
<input id="okode" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" placeholder="6 angka" autocomplete="one-time-code" required>
<button>Verifikasi</button><button id="oulang" type="button">Kirim ulang</button><button id="okeluar" type="button">Keluar</button></form></dialog>`);

const pesan = { "auth/invalid-credential": "Email atau password salah", "auth/email-already-in-use": "Email sudah terdaftar",
  "auth/weak-password": "Password terlalu pendek", "auth/too-many-requests": "Kebanyakan coba, tunggu sebentar" };
const gagal = (e) => ($("lerr").textContent = pesan[e.code] || e.code || e.message);
const email = () => $("lemail").value.trim().toLowerCase();

$("lform").onsubmit = (ev) => { ev.preventDefault(); A.signInWithEmailAndPassword(auth, email(), $("lpass").value).then(() => $("login").close(), gagal); };
$("ldaftar").onclick = () => {
  if (!$("lform").reportValidity()) return;
  if (!email().endsWith("@gmail.com")) return void ($("lerr").textContent = "Daftar cuma bisa pakai @gmail.com");
  A.createUserWithEmailAndPassword(auth, email(), $("lpass").value).then(() => $("login").close(), gagal);
};
$("llupa").onclick = () => {
  if (!email()) return void ($("lerr").textContent = "Isi Gmail dulu");
  A.sendPasswordResetEmail(auth, email()).then(() => ($("lerr").textContent = "Link reset dikirim, cek inbox/spam"), gagal);
};

async function otp(kode) {
  $("opesan").textContent = "Tunggu…";
  try {
    const r = await fetch("/api/otp", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + (await auth.currentUser.getIdToken()) }, body: JSON.stringify({ kode }) });
    const d = await r.json();
    $("opesan").textContent = d.pesan;
    if (r.ok && (kode || d.pesan === "Sudah terverifikasi")) {
      await auth.currentUser.reload(); await auth.currentUser.getIdToken(true); location.reload();
    }
  } catch { $("opesan").textContent = "Gagal menghubungi server"; }
}
$("oform").onsubmit = (ev) => { ev.preventDefault(); otp($("okode").value); };
$("oulang").onclick = () => otp();
$("okeluar").onclick = () => A.signOut(auth);
$("otp").addEventListener("cancel", (e) => e.preventDefault());

A.onAuthStateChanged(auth, (u) => {
  if (!u || u.emailVerified) return void $("otp").close();
  $("login").close();
  if (!$("otp").open) { $("otp").showModal(); otp(); }
});
