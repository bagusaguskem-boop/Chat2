
const V = "13.5.1", BASE = `https://www.gstatic.com/firebasejs/${V}/`;
if (firebaseConfig.apiKey.startsWith("YOUR_")) {
  window.L2C_FB = null;
  window.L2CApp.gagal("Isi firebaseConfig di index.html dulu, baru daftar karakter muncul.");
} else {
  try {
    const [{ initializeApp }, A, F] = await Promise.all([import(BASE + "firebase-app.js"), import(BASE + "firebase-auth.js"), import(BASE + "firebase-firestore.js")]);
    const app = initializeApp(firebaseConfig), auth = A.getAuth(app), db = F.getFirestore(app);
    const col = F.collection(db, "characters");
    window.L2C_FB = {
      masuk: () => A.signInWithRedirect(auth, new A.GoogleAuthProvider()),
      keluar: () => A.signOut(auth),
      token: () => auth.currentUser?.getIdToken(),
      daftar: async (e, p) => { const c = await A.createUserWithEmailAndPassword(auth, e, p); await cekVerifikasi(c.user); return c; },
      login: (e, p) => A.signInWithEmailAndPassword(auth, e, p),
      simpan: (id, d) => id ? F.updateDoc(F.doc(db, "characters", id), d) : F.addDoc(col, { ...d, createdAt: F.serverTimestamp() }),
      hapus: (id) => F.deleteDoc(F.doc(db, "characters", id)),
      beriVip: (e) => F.setDoc(F.doc(db, "vip", e), { createdAt: F.serverTimestamp() }),
      cabutVip: (e) => F.deleteDoc(F.doc(db, "vip", e)),
      bayar: (jenis, d) => F.setDoc(F.doc(db, "bayar", auth.currentUser.uid + "_" + jenis), { ...d, jenis, uid: auth.currentUser.uid, createdAt: F.serverTimestamp() }),
      putuskan: async (p, ok) => {
        if (ok && p.jenis === "vip") await F.setDoc(F.doc(db, "vip", p.uid), { email: p.email, createdAt: F.serverTimestamp() });
        await F.deleteDoc(F.doc(db, "bayar", p.id));
      },
    };
    // VIP lewat email cuma kebaca kalau emailnya sudah diverifikasi
    async function cekVerifikasi(u) {
      try {
        await u.reload();
        if (u.emailVerified) { await u.getIdToken(true); location.reload(); return; }
        const tanda = "l2c-verif-" + u.uid;
        if (sessionStorage.getItem(tanda)) return;
        sessionStorage.setItem(tanda, "1");
        await A.sendEmailVerification(u);
        toast("Cek inbox/spam, klik link verifikasi, lalu buka ulang web ini");
      } catch (e) { console.error("verifikasi", e); }
    }
    /* riwayat chat disimpan per akun: riwayat/{uid}/chat/{kunci} */
    const KUNCI = /^[a-z]+-chat-v1$/;
    let pemilik = null;
    const tunda = {};
    const cap = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return s.length + ":" + h; };
    const dok = (uid, k) => F.doc(db, "riwayat", uid, "chat", k);
    async function dorong(uid, k) {
      const v = localStorage.getItem(k);
      if (v === null) { await F.deleteDoc(dok(uid, k)); localStorage.removeItem("l2c-sync-" + k); return; }
      if (new Blob([v]).size > 900000) return; // batas 1 dokumen Firestore
      await F.setDoc(dok(uid, k), { s: v, waktu: F.serverTimestamp() });
      localStorage.setItem("l2c-sync-" + k, cap(v));
    }
    async function tarikRiwayat(uid) {
      const lama = localStorage.getItem("l2c-pemilik");
      if (lama && lama !== uid) // ganti akun: riwayat akun sebelumnya jangan ikut
        Object.keys(localStorage).filter((k) => KUNCI.test(k)).forEach((k) => { localStorage.removeItem(k); localStorage.removeItem("l2c-sync-" + k); });
      const q = await F.getDocs(F.collection(db, "riwayat", uid, "chat"));
      localStorage.setItem("l2c-pemilik", uid);
      const awan = Object.fromEntries(q.docs.map((d) => [d.id, d.data().s]));
      const semua = new Set([...Object.keys(awan), ...Object.keys(localStorage)].filter((k) => KUNCI.test(k)));
      for (const k of semua) {
        const v = localStorage.getItem(k), tanda = localStorage.getItem("l2c-sync-" + k);
        if (v !== null && cap(v) !== tanda) await dorong(uid, k);           // ada chat baru di HP ini
        else if (k in awan) { localStorage.setItem(k, awan[k]); localStorage.setItem("l2c-sync-" + k, cap(awan[k])); }
        else { localStorage.removeItem(k); localStorage.removeItem("l2c-sync-" + k); } // sudah direset di HP lain
      }
      pemilik = uid;
    }
    addEventListener("storage", (e) => {
      if (!pemilik || !KUNCI.test(e.key || "")) return;
      const uid = pemilik;
      clearTimeout(tunda[e.key]);
      tunda[e.key] = setTimeout(() => dorong(uid, e.key).catch((x) => console.error("riwayat", x)), 1500);
    });
    let stops = [];
    A.onAuthStateChanged(auth, (u) => {
      window.L2CApp.setUser(u);
      window.L2C_SYNC = u ? tarikRiwayat(u.uid).catch((e) => console.error("riwayat", e)) : null;
      if (!u) pemilik = null;
      stops.forEach((f) => f()); stops = [];
      window.L2CApp.setVip([]); window.L2CApp.setBayar([]); window.L2CApp.setRole("");
      if (!u) return;
      if (!u.emailVerified) cekVerifikasi(u);
      const email = u.emailVerified ? (u.email || "").toLowerCase() : "";
      const gagal = (e) => console.error("vip", e);
      if (email === ADMIN_EMAIL.toLowerCase()) {
        window.L2CApp.setRole("admin");
        stops.push(F.onSnapshot(F.collection(db, "vip"), (q) => window.L2CApp.setVip(q.docs.map((x) => ({ id: x.id, email: x.data().email }))), gagal));
        stops.push(F.onSnapshot(F.collection(db, "bayar"), (q) => window.L2CApp.setBayar(q.docs.map((x) => ({ ...x.data(), id: x.id }))), gagal));
        return;
      }
      const punya = {};
      for (const id of [u.uid, email].filter(Boolean)) {
        stops.push(F.onSnapshot(F.doc(db, "vip", id), (d) => { punya[id] = d.exists(); window.L2CApp.setRole(Object.values(punya).some(Boolean) ? "vip" : ""); }, gagal));
      }
    });
    A.getRedirectResult(auth)
      .then((r) => { if (r?.user) alert("Login berhasil: " + r.user.email); })
      .catch((e) => alert("Login gagal: " + (e.code || e.message)));
    F.onSnapshot(col, (snap) => window.L2CApp.setData(snap.docs.map((x) => ({ ...x.data(), id: x.id }))),
      (e) => window.L2CApp.gagal("Gagal ambil daftar karakter: " + e.code));
  } catch (e) {
    console.error(e);
    window.L2CApp.gagal("Firebase gagal dimuat. Cek koneksi dan firebaseConfig.");
  }
}
