
(()=>{
const LAMA_LOGO=3800,LAMA_BAR=2800; // ms
const el=document.getElementById("splash"),bar=el.querySelector(".bar b"),root=document.documentElement;
root.classList.add("boot");window.L2CHOLD=true;
let mulai=0,siap=0,tampil=0;
const loading=()=>{if(mulai)return;mulai=performance.now();el.classList.add("load")};
const t=setTimeout(loading,LAMA_LOGO);el.onclick=loading;
const frame=()=>new Promise(r=>requestAnimationFrame(r));
addEventListener("load",async()=>{
  // siapkan semua gambar home sebelum ditampilkan
  await Promise.race([window.L2C_DATA,new Promise(r=>setTimeout(r,6000))]);
  const urls=window.L2C_URLS?.()||[];let n=0;if(!urls.length)siap=.9;
  const semua=Promise.all(urls.map(u=>{const m=new Image();m.src=u;return m.decode().catch(()=>{}).then(()=>{siap=++n/urls.length*.9})}));
  const batas=new Promise(r=>setTimeout(r,8000));
  await Promise.race([Promise.all([semua,document.fonts.ready]),batas]);
  await frame();await frame();siap=1;
});
const selesai=()=>{
  el.classList.add("out");root.classList.remove("boot");
  setTimeout(()=>el.remove(),650);
  // gambar bergerak baru jalan setelah kartu selesai masuk
  setTimeout(()=>{window.L2CHOLD=false;dispatchEvent(new Event("l2c-ready"))},1300);
};
(function gerak(now){
  if(mulai){
    const target=Math.min(siap,Math.max(0,(now-mulai)/LAMA_BAR))*100;
    tampil+=(target-tampil)*.12;if(target===100&&tampil>99.4)tampil=100;
    bar.style.width=tampil+"%";
    if(tampil===100){clearTimeout(t);setTimeout(selesai,350);return}
  }
  requestAnimationFrame(gerak);
})(0);
})();
