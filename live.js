/* Live chat umum + username */
const V = "13.5.1", BASE = `https://www.gstatic.com/firebasejs/${V}/`;
const ADMIN = "bagusaguskem@gmail.com";
const [{ getApps, getApp, initializeApp }, A, F] = await Promise.all([import(BASE + "firebase-app.js"), import(BASE + "firebase-auth.js"), import(BASE + "firebase-firestore.js")]);
// app Firebase dibuat oleh app4.js, tunggu sampai ada
for (let i = 0; !getApps().length && i < 100; i++) await new Promise((r) => setTimeout(r, 100));
const auth = A.getAuth(getApp()), db = F.getFirestore(getApp());

document.body.insertAdjacentHTML("beforeend", `
<button id="lcbuka" type="button" hidden>💬 Live Chat</button>
<dialog id="lc" aria-label="Live Chat">
  <header><b>Live Chat</b><button id="lcedit" type="button"></button><button id="lctutup" type="button" aria-label="Tutup">✕</button></header>
  <div id="lcisi"></div>
  <form id="lcform"><input id="lcteks" maxlength="300" placeholder="Tulis pesan…" autocomplete="off" required><button>Kirim</button></form>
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
  $("lcbuka").hidden = !u || !u.emailVerified;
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
$("lctutup").onclick = tutup;
$("lc").addEventListener("close", () => { if (stop) stop(); stop = null; });
$("lcedit").onclick = bukaNama;
$("lcbuka").onclick = () => {
  if (!nama) return bukaNama();
  $("lc").showModal();
  const q = F.query(F.collection(db, "livechat"), F.orderBy("waktu", "desc"), F.limit(50));
  stop = F.onSnapshot(q, (snap) => {
    const boleh = (m) => m.uid === user.uid || (user.email || "").toLowerCase() === ADMIN;
    $("lcisi").replaceChildren(...snap.docs.slice().reverse().map((d) => {
      const m = d.data(), baris = document.createElement("p"), n = document.createElement("b"), t = document.createElement("span");
      n.textContent = m.nama; t.textContent = m.teks; // textContent: pesan orang gak pernah jadi HTML
      baris.append(n, t);
      if (boleh(m)) {
        const x = document.createElement("button");
        x.type = "button"; x.textContent = "✕"; x.title = "Hapus";
        x.onclick = () => F.deleteDoc(d.ref).catch((e) => console.error(e));
        baris.append(x);
      }
      return baris;
    }));
    $("lcisi").scrollTop = $("lcisi").scrollHeight;
  }, (e) => { $("lcisi").textContent = "Gagal memuat: " + e.code; });
};

$("lcform").onsubmit = async (ev) => {
  ev.preventDefault();
  const teks = $("lcteks").value.trim();
  if (!teks) return;
  $("lcteks").value = "";
  const b = F.writeBatch(db);
  b.update(F.doc(db, "users", user.uid), { last: F.serverTimestamp() });
  b.set(F.doc(F.collection(db, "livechat")), { uid: user.uid, nama, teks, waktu: F.serverTimestamp() });
  try { await b.commit(); }
  catch (e) { $("lcteks").value = teks; toast(e.code === "permission-denied" ? "Tunggu 3 detik sebelum kirim lagi" : "Gagal kirim: " + e.code); }
};
