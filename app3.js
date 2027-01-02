
const $=id=>document.getElementById(id);
let dataSiap;window.L2C_DATA=new Promise(r=>dataSiap=r);
let S=[],admin=false,user=null,sel=null,toastT;
const slots=new Map,seen=new Set,calm=matchMedia("(prefers-reduced-motion: reduce)");
const toast=m=>{const t=$("toast");t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,3200)};
const warna=c=>/^#[0-9a-f]{6}$/i.test(c||"")?c:"#a65cff";
window.L2C_URLS=()=>S.flatMap(s=>[s.cardStillUrl,s.cardImageUrl]).filter(Boolean);

/* ---------------- kartu karakter (dari Firestore) ---------------- */
const io=new IntersectionObserver(es=>{es.forEach(e=>seen[e.isIntersecting?"add":"delete"](e.target));live()},{threshold:.15});
function buatSlot(n){
  const d=document.createElement("div");d.className="slot";
  d.innerHTML='<button type="button" class="card"><span class="deco"></span><img class="pic" alt=""><span class="info"><u></u><em></em><small></small></span></button>';
  const b=d.firstChild;b.style.setProperty("--d",n*80+"ms");
  b.onclick=()=>{sel=d.dataset.id;slots.forEach(x=>x.firstChild.classList.toggle("on",x===d));setTimeout(()=>openPop(d.dataset.id),170)};
  io.observe(b.querySelector(".pic"));
  return d;
}
function isiSlot(d,s){
  d.dataset.id=s.id;const b=d.firstChild;
  b.style.setProperty("--c",warna(s.themeColor));
  b.querySelector(".deco").dataset.j=s.nameJp||"";
  b.querySelector("u").textContent=(s.name||"").toUpperCase();
  b.querySelector("em").textContent=s.nameJp||"";
  const q=b.querySelector("small");q.textContent=s.quote||"";q.hidden=!s.quote;
  d.querySelector(".tools")?.remove();
  if(!admin)return;
  const t=document.createElement("div");t.className="tools";
  for(const[label,cls,fn]of[["Edit","edit",()=>bukaForm(s)],["Hapus","del",()=>hapus(s)]]){const x=document.createElement("button");x.type="button";x.textContent=label;x.className=cls;x.onclick=fn;t.append(x)}
  d.append(t);
}
function render(){
  const ada=new Set(S.map(s=>s.id));
  slots.forEach((d,id)=>{if(!ada.has(id)){io.unobserve(d.querySelector(".pic"));seen.delete(d.querySelector(".pic"));d.remove();slots.delete(id)}});
  S.forEach((s,n)=>{let d=slots.get(s.id);if(!d)slots.set(s.id,d=buatSlot(n));isiSlot(d,s);if($("grid").children[n]!==d)$("grid").insertBefore(d,$("grid").children[n]||null)});
  live();
}
/* gambar bergerak hanya untuk card yang terlihat */
function live(){
  const busy=window.L2CHOLD||$("pop").open||$("view")||calm.matches;
  S.forEach(s=>{const m=slots.get(s.id)?.querySelector(".pic");if(!m)return;
    const src=(!busy&&seen.has(m)?s.cardImageUrl:s.cardStillUrl||s.cardImageUrl)||"";if(src&&m.getAttribute("src")!==src)m.src=src});
}
addEventListener("l2c-ready",live);
const kosong=m=>{$("empty").textContent=m;$("empty").hidden=!m};

/* ---------------- dipanggil modul Firebase ---------------- */
/* ---------------- role & limit chat ---------------- */
const BATAS_CHAT=20; // samain dengan BATAS_CHAT di file karakter
let role="";
function tampilJatah(){
  let n=0;try{const j=JSON.parse(localStorage.getItem("l2c-jatah"));if(j&&j.d===new Date().toDateString())n=j.n}catch{}
  $("jatah").hidden=!!role;$("jatah").textContent=`Sisa chat hari ini: ${Math.max(BATAS_CHAT-n,0)}/${BATAS_CHAT}`;
}
addEventListener("storage",tampilJatah);setInterval(tampilJatah,30000);
const vipbox=document.createElement("section");vipbox.id="vipbox";vipbox.hidden=true;
vipbox.innerHTML='<h2>Kelola VIP</h2><input type="email" id="vipmail" placeholder="email Google orangnya" aria-label="Email VIP"><button type="button" id="vipadd">Beri VIP</button><span id="viplist"></span>';
$("setting").append(vipbox);
$("vipadd").onclick=async()=>{
  const e=$("vipmail").value.trim().toLowerCase();
  if(!/^[^\s@\/]+@[^\s@\/]+\.[^\s@\/]+$/.test(e))return toast("Email belum valid");
  try{await window.L2C_FB.beriVip(e);$("vipmail").value="";toast(e+" jadi VIP")}catch(err){toast("Gagal: "+(err.code||err.message))}
};
/* ---------------- beli VIP / request karakter ---------------- */
const PAKET={vip:["Upgrade Role VIP","Rp10.000"],req:["Request Karakter","Rp25.000"]};
let jenis="vip";
function bukaBeli(j){
  if(!user)return bukaLogin();
  if(j==="vip"&&role)return toast("Akun lu udah "+(role==="admin"?"Admin":"VIP"));
  jenis=j;$("bform").reset();$("bjudul").textContent=PAKET[j][0];$("bharga").textContent="Harga: "+PAKET[j][1];
  $("bemail").value=user.email;$("bmanfaat").hidden=j!=="vip";$("bnama").hidden=j!=="req";$("bnama").required=j==="req";$("beli").showModal();
}
$("bx").onclick=()=>$("beli").close();
async function kecilkan(file){
  const b=await createImageBitmap(file),k=Math.min(1,1000/Math.max(b.width,b.height)),c=document.createElement("canvas");
  c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);c.getContext("2d").drawImage(b,0,0,c.width,c.height);
  return c.toDataURL("image/jpeg",.7);
}
$("bform").onsubmit=async ev=>{
  ev.preventDefault();$("bkirim").disabled=true;$("bkirim").textContent="Mengirim…";
  try{
    const img=await kecilkan($("bfile").files[0]);
    await window.L2C_FB.bayar(jenis,{email:user.email,nama:jenis==="req"?$("bnama").value.trim():"",img});
    $("beli").close();toast("Terkirim, tunggu dicek admin");
  }catch(err){$("beli").close();toast(err.code==="permission-denied"?"Ditolak server: rules belum di-publish, atau bukti lu yang lama belum dicek.":"Gagal kirim: "+(err.code||err.message))}
  $("bkirim").disabled=false;$("bkirim").textContent="Kirim bukti";
};
for(const[j,q]of[["vip","Upgrade%20Role"],["req","Request%20Character"]]){
  const x=document.querySelector('a.set[href*="'+q+'"]');if(!x)continue;
  x.querySelector("small").textContent=PAKET[j][1];
  x.onclick=e=>{e.preventDefault();bukaBeli(j)};
}
const bayarbox=document.createElement("section");bayarbox.id="bayarbox";bayarbox.hidden=true;
$("setting").append(bayarbox);
window.L2CApp={
  setBayar(list){
    const h=document.createElement("h2");h.textContent="Pembayaran masuk ("+list.length+")";
    bayarbox.replaceChildren(h,...list.map(p=>{
      const d=document.createElement("div"),t=document.createElement("p"),i=document.createElement("img");
      t.textContent=PAKET[p.jenis]?.[0]+" "+PAKET[p.jenis]?.[1]+" · "+p.email+(p.nama?" · "+p.nama:"")+" · "+(p.createdAt?.toDate?.().toLocaleString("id-ID")||"");
      i.alt="Bukti bayar";i.src=String(p.img).startsWith("data:image/")?p.img:"";d.append(t,i);
      for(const[label,ok]of[["Terima",true],["Tolak",false]]){const x=document.createElement("button");x.type="button";x.textContent=label;
        x.onclick=()=>{if(x.dataset.yakin)return window.L2C_FB.putuskan(p,ok).catch(err=>toast("Gagal: "+(err.code||err.message)));x.dataset.yakin=1;x.textContent="Yakin "+label+"?"};d.append(x)}
      return d}));
  },
  setRole(r){
    role=r;try{r?localStorage.setItem("l2c-role",r):localStorage.removeItem("l2c-role")}catch{}
    document.querySelectorAll(".vvip").forEach(b=>{b.hidden=!r;b.lastChild.textContent=r==="admin"?"Admin":"VIP"});
    vipbox.hidden=bayarbox.hidden=r!=="admin";tampilJatah();
  },
  setVip(list){
    $("viplist").replaceChildren(...list.map(({id,email})=>{const d=document.createElement("div"),t=document.createElement("span"),x=document.createElement("button");t.textContent=email||id;x.type="button";x.textContent="Cabut";
      x.onclick=()=>window.L2C_FB.cabutVip(id).catch(err=>toast("Gagal: "+(err.code||err.message)));d.append(t,x);return d}));
  },
  setData(list){
    const waktu=x=>x.createdAt?.toMillis?.()??Number(x.createdAt)??0;
    S=list.slice().sort((a,b)=>(a.order??1e9)-(b.order??1e9)||(waktu(a)||0)-(waktu(b)||0));
    kosong(S.length?"":"Belum ada karakter.");render();dataSiap();
  },
  gagal(m){kosong(m);dataSiap()},
  setUser(u){
    user=u;
    admin=!!u&&u.emailVerified&&(u.email||"").toLowerCase()===ADMIN_EMAIL.trim().toLowerCase();
    $("add").hidden=!admin||!$("setting").hidden;
    $("out").textContent=u?"Logout":"Login dengan Google";
    $("smail").textContent=u?u.email:"Belum login";
    const a=$("ava"),n=$("pname");
    n.value=u?.displayName||u?.email?.split("@")[0]||"Guest";n.size=Math.max(n.value.length,2)+1;
    a.style.backgroundImage=u?.photoURL?`url("${encodeURI(u.photoURL)}")`:"";a.firstChild.textContent=u?.photoURL?"":(n.value[0]||"G").toUpperCase();
    if(!admin&&$("adm").open)$("adm").close();
    render();
  }
};
setTimeout(()=>{if(window.L2C_FB===undefined){window.L2CApp.gagal("Firebase belum termuat. Cek koneksi internet.")}},9000);

/* ---------------- form admin ---------------- */
const KOLOM=["name","nameJp","quote","themeColor","cardImageUrl","cardStillUrl","htmlUrl","order"];
let editId=null;
function bukaForm(s){
  editId=s?.id||null;$("aform").reset();$("aerr").textContent="";
  $("atitle").textContent=s?"Edit "+s.name:"Tambah Waifu";
  if(s)for(const k of KOLOM)$("f-"+k).value=k==="themeColor"?warna(s[k]):s[k]??"";
  else $("f-order").value=S.reduce((m,x)=>Math.max(m,+x.order||0),0)+1;
  $("adm").showModal();
}
$("add").onclick=()=>bukaForm();
$("acancel").onclick=()=>$("adm").close();
$("aform").onsubmit=async e=>{
  e.preventDefault();
  const d={};for(const k of KOLOM)d[k]=$("f-"+k).value.trim();
  d.order=Number(d.order)||0;
  const b=$("aform").querySelector(".simpan");b.disabled=true;$("aerr").textContent="";
  try{await window.L2C_FB.simpan(editId,d);$("adm").close();toast("Tersimpan")}
  catch(err){$("aerr").textContent="Gagal simpan: "+(err.code||err.message)}
  finally{b.disabled=false}
};
async function hapus(s){
  if(!confirm("Hapus "+s.name+"?"))return;
  try{await window.L2C_FB.hapus(s.id);toast(s.name+" dihapus")}catch(err){toast("Gagal hapus: "+(err.code||err.message))}
}

/* ---------------- menu bawah & pengaturan ---------------- */
const tab=set=>{["prof","title","grid"].forEach(i=>$(i).hidden=set);$("empty").hidden=set||!$("empty").textContent;$("add").hidden=set||!admin;$("setting").hidden=!set;$("navs").className=set?"go":"";$("navh").className=set?"":"go";
  document.querySelector("nav").classList.toggle("right",set);
  const still=calm.matches;
  if(!still)(set?["setting"]:["prof","title","grid"]).forEach(i=>$(i).animate([{opacity:0,transform:`translateX(${set?40:-40}px)`},{opacity:1,transform:"none"}],{duration:320,easing:"ease-out"}));
  $(set?"navs":"navh").animate([{scale:1},{scale:.9},{scale:1}],{duration:still?0:250})};
$("navh").onclick=()=>tab(false);$("navs").onclick=()=>tab(true);
$("navs").addEventListener("click",()=>{const a=$("ava"),b=$("sava");b.style.backgroundImage=a.style.backgroundImage;b.textContent=a.style.backgroundImage?"":($("pname").value.trim()[0]||"G").toUpperCase();$("sname").textContent=$("pname").value;$("setting").scrollTop=0});
/* ---------------- login / daftar ---------------- */
let daftar=false;
const bukaLogin=()=>{$("lerr").textContent="";$("login").showModal()};
$("lx").onclick=()=>$("login").close();
const PESAN={"auth/email-already-in-use":"Email ini udah terdaftar. Sign In aja, atau pakai Google.","auth/invalid-credential":"Email atau password salah.","auth/weak-password":"Password minimal 6 karakter.","auth/operation-not-allowed":"Login email belum dinyalakan di Firebase.","auth/too-many-requests":"Terlalu banyak percobaan, coba lagi nanti."};
$("lgg").onclick=()=>window.L2C_FB?.masuk().catch(err=>$("lerr").textContent="Gagal: "+(err.code||err.message));
$("out").onclick=async()=>{
  if(!window.L2C_FB)return toast("Firebase belum diisi di index.html");
  try{if(user)await window.L2C_FB.keluar();else bukaLogin()}
  catch(e){alert("Login gagal: "+(e.code||e.message)+"\nAlamat: "+location.host)}
};
$("bell").onclick=()=>{const b=$("bell");b.classList.add("seen");const h=$("hint");h.textContent="Belum ada notifikasi baru";h.hidden=false;clearTimeout(b.t);b.t=setTimeout(()=>h.hidden=true,2200)};
$("pfile").onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{const a=$("ava");a.style.backgroundImage=`url(${r.result})`;a.firstChild.textContent=""};r.readAsDataURL(f)};
$("trans").onclick=e=>{const b=e.currentTarget;const on=b.getAttribute("aria-checked")!=="true";b.setAttribute("aria-checked",on);$("tlang").disabled=!on;saveLang()};
document.querySelectorAll(".pick").forEach(r=>r.onclick=()=>{const v=r.querySelector("small");$("stitle").textContent=r.dataset.t;$("opts").replaceChildren(...["Indonesia","日本語","English"].map(t=>{const b=document.createElement("button");b.textContent=t;b.className=t===v.textContent?"go":"";b.onclick=()=>{v.textContent=t;saveLang();$("sheet").close()};return b}));$("sheet").showModal()});
["contextmenu","dragstart"].forEach(t=>addEventListener(t,e=>{if(!e.target.closest?.("input,textarea"))e.preventDefault()},true));
const LANG=()=>({chat:$("lang").querySelector("small").textContent,voice:$("voice").querySelector("small").textContent,tr:$("trans").getAttribute("aria-checked")==="true",to:$("tlang").querySelector("small").textContent});
const saveLang=()=>{try{localStorage.setItem("l2c-lang",JSON.stringify(LANG()))}catch{}};
const muatLang=()=>{try{const v=JSON.parse(localStorage.getItem("l2c-lang"));if(v){$("lang").querySelector("small").textContent=v.chat;$("voice").querySelector("small").textContent=v.voice;$("tlang").querySelector("small").textContent=v.to;$("trans").setAttribute("aria-checked",v.tr);$("tlang").disabled=!v.tr}}catch{}};muatLang();
// bahasa diganti dari menu di dalam chat -> Setting ikut berubah
addEventListener("storage",e=>{if(e.key==="l2c-lang")muatLang()});
$("sheet").onclick=e=>{if(e.target===$("sheet"))$("sheet").close()};

/* ---------------- buka karakter di iframe + kirim key ---------------- */
let chat=null; // {frame, origin, target, izin}
function openChar(s){
  closeChar();
  let u;try{u=new URL(s.htmlUrl,location.href)}catch{return toast("htmlUrl tidak valid")}
  if(!["https:","http:","file:"].includes(u.protocol))return toast("htmlUrl tidak valid");
  u.hash="l2c="+encodeURIComponent(JSON.stringify(LANG()));
  const v=document.createElement("div");v.id="view";
  v.innerHTML='<iframe allow="autoplay; microphone; clipboard-write"></iframe><button aria-label="Kembali ke Home"><svg width="1.15em" height="1.15em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.2em"><path d="M19 12H5M11 6l-6 6 6 6"/></svg> Home</button>';
  const f=v.querySelector("iframe");f.title="Chat "+s.name;
  const muat=document.createElement("div"),sisa=document.createElement("button");
  muat.className="muat";muat.textContent="Memuat "+s.name+"…";
  sisa.type="button";sisa.className="sisa";sisa.onclick=()=>{if(!role)bukaBeli("vip")};
  v.append(muat,sisa);tampilSisa(sisa);
  // tunggu riwayat dari akun dulu (maksimal 4 detik) biar gak ketimpa
  Promise.race([window.L2C_SYNC,new Promise(r=>setTimeout(r,4000))]).then(()=>{f.onload=()=>{muat.remove();mintaLogin(f,s,!user)};f.src=u.href});
  v.querySelector("button").onclick=closeChar;document.body.append(v);
  const file=u.protocol==="file:";
  chat={frame:f,origin:file?"null":u.origin,target:file?"*":u.origin,izin:u.origin===location.origin||ALLOWED_CHAR_ORIGINS.includes(u.origin)};
}
// boleh buka chat tanpa login; login baru diminta pas kirim pesan
function mintaLogin(f,s,tamu){
  f.contentDocument?.addEventListener("submit",async e=>{
    if(user&&!tamu)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(!user)return bukaLogin();
    // baru login: muat ulang biar riwayat akun kebawa, ketikan tetap ada
    const teks=f.contentDocument.getElementById("input")?.value||"";
    await window.L2C_SYNC;openChar(s);
    const baru=$("view").querySelector("iframe");
    baru.addEventListener("load",()=>{const i=baru.contentDocument.getElementById("input");if(i)i.value=teks;toast("Login berhasil, tekan kirim lagi")});
  },true);
}
// panggilan Gemini & Fish dari halaman karakter dibelokkan ke server sendiri
function lewatServer(w){
  const asli=w.fetch.bind(w);
  w.fetch=async(url,o={})=>{
    const u=String(url),m=u.match(/^https:\/\/generativelanguage\.googleapis\.com\/v1beta\/models\/([\w.-]+):generateContent/);
    if(!m&&!u.startsWith("https://api.fish.audio/v1/tts"))return asli(url,o);
    const headers={"Content-Type":"application/json",Authorization:"Bearer "+(await window.L2C_FB.token()||"")};
    if(!m)headers.model=o.headers?.model||"";
    return fetch("/api/proxy?t="+(m?"gemini&m="+m[1]:"fish"),{method:"POST",headers,body:o.body,signal:o.signal});
  };
}
function closeChar(){mic?.stop();chat=null;$("view")?.remove()}
let mic=null;
addEventListener("message",async e=>{
  const c=chat,w=c?.frame.contentWindow;
  if(!w||e.source!==w||e.origin!==c.origin)return;
  const say=m=>w.postMessage(m,c.target);
  if(e.data?.l2c==="ready"){
    if(!c.izin)return toast("Alamat karakter belum ada di ALLOWED_CHAR_ORIGINS, API key tidak dikirim.");
    lewatServer(w);say({l2c:"config",gemini:GEMINI_KEYS,fish:FISH_KEYS,user:user?{name:user.displayName,email:user.email}:null});return}
  if(e.data?.l2c==="upgrade"){popHabis();return}
  if(e.data?.l2c==="mic-stop"){mic?.stop();return}
  if(e.data?.l2c!=="mic-start"||mic||!c.izin)return;
  if(!user){say({l2c:"mic-fail",msg:"Login dulu buat kirim pesan."});bukaLogin();return}
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){say({l2c:"mic-fail",msg:"Browser ini belum bisa pakai mikrofon."});return}
  try{
    const st=await navigator.mediaDevices.getUserMedia({audio:true}),end=()=>st.getTracks().forEach(t=>t.stop());
    if(chat!==c){end();return}
    const r=new MediaRecorder(st),chunks=[],t=setTimeout(()=>r.state==="recording"&&r.stop(),30000);
    r.ondataavailable=ev=>chunks.push(ev.data);
    r.onstop=()=>{clearTimeout(t);end();mic=null;if(chat===c)say({l2c:"mic-data",blob:new Blob(chunks,{type:r.mimeType})})};
    r.start();mic=r;say({l2c:"mic-on"});
  }catch{say({l2c:"mic-fail",msg:"Izin mikrofon ditolak atau tidak tersedia."})}
});

/* ---------------- panel karakter ---------------- */
let pick=null,closing=false;
new MutationObserver(live).observe(document.body,{childList:true});
function openPop(id){const p=$("pop"),s=S.find(x=>x.id===id);if(!s||p.open)return;pick=s;closing=false;p.className="";p.style.transform="";
  p.style.setProperty("--c",warna(s.themeColor));$("pn").textContent=(s.name||"").toUpperCase();$("pj").textContent=s.nameJp||"";
  $("pimg").src=(calm.matches?s.cardStillUrl||s.cardImageUrl:s.cardImageUrl)||"";p.showModal();live()}
function closePop(then){const p=$("pop");if(!p.open||closing)return;closing=true;p.classList.add("bye");setTimeout(()=>{p.close();p.classList.remove("bye");p.style.transform="";closing=false;then?.();live()},calm.matches?0:240)}
$("pno").onclick=()=>closePop();
$("pgo").onclick=()=>closePop(()=>openChar(pick));
$("pop").addEventListener("cancel",e=>{e.preventDefault();closePop()});
$("pop").onclick=e=>{if(e.target===$("pop")&&e.clientY<$("pop").getBoundingClientRect().top)closePop()};
let y0=null;
$("pop").addEventListener("pointerdown",e=>{if(e.target.closest("button"))return;y0=e.clientY;$("pop").setPointerCapture(e.pointerId)});
$("pop").addEventListener("pointermove",e=>{if(y0!==null)$("pop").style.transform=`translateY(${Math.max(0,e.clientY-y0)}px)`});
for(const t of["pointerup","pointercancel"])$("pop").addEventListener(t,e=>{if(y0===null)return;const d=e.clientY-y0;y0=null;if(d>80)closePop();else $("pop").style.transform=""});
$("pop").style.touchAction="none";
/* riak saat tombol disentuh */
addEventListener("pointerdown",e=>{const b=e.target.closest?.("#grid .card,.act button,nav button,#bell");if(!b||calm.matches)return;const r=b.getBoundingClientRect(),w=document.createElement("span"),d=document.createElement("i");w.className="rp";d.style.left=e.clientX-r.left+"px";d.style.top=e.clientY-r.top+"px";w.append(d);if(getComputedStyle(b).position==="static")b.style.position="relative";b.append(w);setTimeout(()=>w.remove(),600)});

/* ---------------- popup jatah habis ---------------- */
function popHabis(){
  if($("habis"))return;
  const d=document.createElement("dialog");d.id="habis";d.setAttribute("aria-label","Jatah chat habis");
  d.innerHTML='<b>Jatah chat hari ini habis</b><p>Akun biasa dapet 20 chat per hari. Besok keisi lagi, atau upgrade VIP biar chat tanpa batas.</p><button type="button" id="hup">Upgrade VIP</button><button type="button" id="hnanti">Nanti aja</button>';
  document.body.append(d);
  d.addEventListener("close",()=>d.remove());
  $("hnanti").onclick=()=>d.close();
  $("hup").onclick=()=>{d.close();closeChar();bukaBeli("vip")};
  d.showModal();
}
/* ---------------- sisa jatah chat di halaman karakter ---------------- */
function tampilSisa(el=document.querySelector("#view .sisa")){
  if(!el)return;
  let n=0;
  try{const j=JSON.parse(localStorage.getItem("l2c-jatah"));if(j&&j.d===new Date().toDateString())n=j.n}catch{}
  const sisa=Math.max(20-n,0);
  el.hidden=!!role;
  el.textContent=sisa?"Sisa chat "+sisa+"/20":"Jatah habis · Upgrade VIP";
}
addEventListener("storage",e=>{if(e.key==="l2c-jatah"||e.key==="l2c-role")setTimeout(tampilSisa)});
