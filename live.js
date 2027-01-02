/* Live chat umum + username */
const V = "13.5.1", BASE = `https://www.gstatic.com/firebasejs/${V}/`;
const ADMIN = "bagusaguskem@gmail.com";
const [{ getApps, getApp, initializeApp }, A, F] = await Promise.all([import(BASE + "firebase-app.js"), import(BASE + "firebase-auth.js"), import(BASE + "firebase-firestore.js")]);
// app Firebase dibuat oleh app4.js, tunggu sampai ada
for (let i = 0; !getApps().length && i < 100; i++) await new Promise((r) => setTimeout(r, 100));
const auth = A.getAuth(getApp()), db = F.getFirestore(getApp());

document.body.insertAdjacentHTML("beforeend", `
<button id="lcbuka" type="button" hidden>Live Chat</button>
<dialog id="lc" aria-label="Live Chat">
  <div id="lcprev" hidden></div>
  <header><b>Live Chat</b><button id="lcedit" type="button"></button></header>
  <div id="lcisi"></div>
  <form id="lcform"><label id="lcfoto" title="Kirim gambar (maks 2 MB)"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#c9a6ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/></svg><input id="lcfile" type="file" accept="image/*" hidden></label><input id="lcteks" maxlength="300" placeholder="Tulis pesan…" autocomplete="off"><button>Kirim</button></form>
</dialog>
<dialog id="nm" aria-label="Username">
  <form id="nmform"><b>Username lu</b><input id="nmisi" minlength="3" maxlength="20" pattern="[A-Za-z0-9_]+" placeholder="3-20 huruf, angka, atau _" autocomplete="off" required>
  <p id="nmerr" role="alert"></p><button>Simpan</button><button id="nmbatal" type="button">Nanti</button></form>
</dialog>`);
const $ = (id) => document.getElementById(id);
let user = null, nama = "", stop = null;

const bukaNama = () => { $("nmisi").value = nama; $("nmerr").textContent = ""; $("nm").showModal(); };

A.onAuthStateChanged(auth, async (u) => {
  user = u; nama = ""; tutup();
  $("lcbuka").hidden = true;
  if (!u || !u.emailVerified) { $("nm").close(); return; }
  try {
    const d = await F.getDoc(F.doc(db, "users", u.uid));
    nama = d.exists() ? d.data().nama : "";
    if (!nama) bukaNama(); else pakaiNama();
  } catch (e) { console.error("username", e); }
});

function pakaiNama() {
  $("lcedit").textContent = "✎ " + nama;
  const p = $("pname"); // nama akun di Setting ikut username
  if (p) p.value = nama;
}

$("nmbatal").onclick = () => $("nm").close();
$("nmform").onsubmit = async (ev) => {
  ev.preventDefault();
  const baru = $("nmisi").value.trim(), kecil = baru.toLowerCase(), lama = nama.toLowerCase();
  try {
    const ref = F.doc(db, "usernames", kecil);
    const ada = await F.getDoc(ref);
    if (ada.exists() && ada.data().uid !== user.uid) return void ($("nmerr").textContent = "Username sudah dipakai");
    const b = F.writeBatch(db);
    b.set(F.doc(db, "users", user.uid), { nama: baru }, { merge: true });
    if (!ada.exists()) b.set(ref, { uid: user.uid });
    if (lama && lama !== kecil) b.delete(F.doc(db, "usernames", lama));
    await b.commit();
    nama = baru; pakaiNama(); $("nm").close();
  } catch (e) { $("nmerr").textContent = "Gagal simpan: " + (e.code || e.message); }
};

function tutup() { if (stop) stop(); stop = null; $("lc").close(); }
$("lc").addEventListener("close", () => { if (stop) stop(); stop = null; });
$("lcedit").onclick = bukaNama;
/* tab Chat di menu bawah */
const nav = document.querySelector("nav");
$("navh").insertAdjacentHTML("afterend", '<button id="navc" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H8l-6 4V5a2 2 0 0 1 2-2z"/></svg><span>Chat</span></button>');
const keluarChat = () => { tutup(); nav.classList.remove("mid"); $("navc").classList.remove("go"); };
["navh", "navs"].forEach((i) => $(i).addEventListener("click", keluarChat));
$("navc").onclick = () => {
  if (!user || !user.emailVerified) return $("login").open || bukaLogin();
  if (!nama) return bukaNama();
  if ($("lc").open) return;
  nav.classList.remove("right"); nav.classList.add("mid");
  ["navh", "navs"].forEach((i) => $(i).classList.remove("go"));
  $("navc").classList.add("go");
  $("lc").show();
  const q = F.query(F.collection(db, "livechat"), F.orderBy("waktu", "desc"), F.limit(30));
  stop = F.onSnapshot(q, (snap) => {
    const boleh = (m) => m.uid === user.uid || (user.email || "").toLowerCase() === ADMIN;
    $("lcisi").replaceChildren(...snap.docs.map((d) => {
      const m = d.data(), baris = document.createElement("p"), n = document.createElement("b"), t = document.createElement("span");
      n.textContent = m.nama; t.textContent = m.teks; // textContent: pesan orang gak pernah jadi HTML
      baris.append(n, t);
      if (typeof m.img === "string" && m.img.startsWith("data:image/jpeg;base64,")) {
        const g = document.createElement("img");
        g.src = m.img; g.alt = "Gambar dari " + m.nama;
        baris.append(g);
      }
      if (boleh(m)) {
        const x = document.createElement("button");
        x.type = "button"; x.textContent = "✕"; x.title = "Hapus";
        x.onclick = () => F.deleteDoc(d.ref).catch((e) => console.error(e));
        baris.append(x);
      }
      return baris;
    }));
    $("lcisi").scrollTop = 0; // pesan terbaru ada di atas
  }, (e) => { $("lcisi").textContent = "Gagal memuat: " + e.code; });
};

let gambar = "";
const buang = () => { gambar = ""; $("lcfile").value = ""; $("lcprev").hidden = true; $("lcprev").replaceChildren(); };
$("lcfile").onchange = async () => {
  const f = $("lcfile").files[0];
  if (!f) return;
  if (f.size > 2 * 1024 * 1024) { buang(); return toast("Gambar maksimal 2 MB"); }
  try {
    // <img> lebih tahan daripada createImageBitmap di sebagian HP
    const url = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(f); });
    const bmp = new Image();
    await new Promise((ok, no) => { bmp.onload = ok; bmp.onerror = () => no(new Error("decode")); bmp.src = url; });
    const k = Math.min(1, 800 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const x = c.getContext("2d");
    x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
    gambar = c.toDataURL("image/jpeg", 0.65);
  } catch (e) { console.error(e); const jenis = f.type || f.name.split(".").pop(); buang(); return toast("Gagal baca gambar (" + jenis + "). Coba screenshot dulu fotonya"); }
  const g = document.createElement("img"), b = document.createElement("button");
  g.src = gambar; g.alt = "Preview"; b.type = "button"; b.textContent = "✕ Batal"; b.onclick = buang;
  $("lcprev").replaceChildren(g, b); $("lcprev").hidden = false;
};

$("lcform").onsubmit = async (ev) => {
  ev.preventDefault();
  const teks = $("lcteks").value.trim(), img = gambar;
  if (!teks && !img) return;
  $("lcteks").value = "";
  const b = F.writeBatch(db);
  b.update(F.doc(db, "users", user.uid), { last: F.serverTimestamp() });
  b.set(F.doc(F.collection(db, "livechat")), { uid: user.uid, nama, teks, waktu: F.serverTimestamp(), ...(img && { img }) });
  buang();
  try { await b.commit(); }
  catch (e) { $("lcteks").value = teks; toast(e.code === "permission-denied" ? "Tunggu 3 detik sebelum kirim lagi" : "Gagal kirim: " + e.code); }
};
