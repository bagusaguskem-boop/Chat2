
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
      daftar: (e, p) => A.createUserWithEmailAndPassword(auth, e, p),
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
    let stops = [];
    A.onAuthStateChanged(auth, (u) => {
      window.L2CApp.setUser(u);
      stops.forEach((f) => f()); stops = [];
      window.L2CApp.setVip([]); window.L2CApp.setBayar([]); window.L2CApp.setRole("");
      if (!u) return;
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
