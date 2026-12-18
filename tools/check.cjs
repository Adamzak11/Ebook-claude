// Semakan automatik e-book dengan Playwright.
// Guna: node tools/check.cjs [folderRoot] [folderOutput] [failHtml]
//   folderRoot  : folder yang ada index.html + assets/ (lalai: folder repo)
//   folderOutput: tempat simpan screenshot semakan (lalai: ./_semakan)
//   failHtml    : fail HTML untuk diuji (lalai: index.html)
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(process.argv[2] || path.join(__dirname, ".."));
const OUT = path.resolve(process.argv[3] || path.join(ROOT, "_semakan"));
const FILE = process.argv[4] || "index.html";
const TYPES = { ".html":"text/html; charset=utf-8", ".png":"image/png", ".jpg":"image/jpeg", ".woff2":"font/woff2", ".js":"text/javascript" };

function serve(){
  return new Promise(res=>{
    const srv = http.createServer((req,resp)=>{
      const p = path.join(ROOT, decodeURIComponent(req.url.split("?")[0].split("#")[0]));
      if(!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()){ resp.writeHead(404); resp.end(); return; }
      resp.writeHead(200, {"Content-Type": TYPES[path.extname(p)] || "application/octet-stream"});
      fs.createReadStream(p).pipe(resp);
    }).listen(0, "127.0.0.1", ()=>res(srv));
  });
}

// Audit dijalankan di dalam pelayar untuk slide semasa
function audit(mode){
  const ALLOW_SMALL = [".kicker",".credit",".pageno",".chap-label",".ph",".day small",".lab",".builder label",".opt-tag",".seg sup","#laras",".tn",".toc"];
  const issues = [];
  const page = document.querySelector("#card .page");
  const pr = page.getBoundingClientRect();
  if(page.scrollHeight > page.clientHeight + 1) issues.push(`limpah menegak ${page.scrollHeight - page.clientHeight}px`);
  if(page.scrollWidth > page.clientWidth + 1) issues.push(`limpah melintang ${page.scrollWidth - page.clientWidth}px`);
  const de = document.documentElement;
  if(de.scrollHeight > innerHeight + 1 || de.scrollWidth > innerWidth + 1) issues.push("dokumen boleh di-scroll");
  const cs = getComputedStyle(page);
  const box = { l: pr.left + parseFloat(cs.paddingLeft) - 2, r: pr.right - parseFloat(cs.paddingRight) + 2, t: pr.top + parseFloat(cs.paddingTop) - 2, b: pr.bottom - parseFloat(cs.paddingBottom) + 2 };
  const name = el => (el.className && typeof el.className === "string" ? "." + el.className.split(" ")[0] : el.tagName.toLowerCase()) + ` "${(el.textContent||"").trim().slice(0,30)}"`;
  // elemen keluar dari kawasan kandungan
  for(const el of page.querySelectorAll(".slide *")){
    if(el.closest("svg") || el.closest(".deco")) continue;
    if(el.closest(".shot") && (el.classList.contains("mk"))) continue;
    const r = el.getBoundingClientRect(); if(!r.width || !r.height) continue;
    if(r.left < box.l || r.right > box.r || r.top < box.t || r.bottom > box.b){ issues.push(`keluar bingkai: ${name(el)} [${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}]`); break; }
  }
  // teks terpotong dalam kotak
  for(const el of page.querySelectorAll(".slide *")){
    const st = getComputedStyle(el);
    if((st.overflow !== "visible" || st.textOverflow === "ellipsis") && el.scrollHeight > el.clientHeight + 2 && el.textContent.trim() && !el.classList.contains("shot") && !el.classList.contains("sr"))
      issues.push(`teks terpotong: ${name(el)}`);
  }
  // blok teks bertindih
  const blocks = [...page.querySelectorAll(".s-title,.s-body,.analogy,.legend,.items,.steps,.promptbox,.cmp,.why,.note,.gloss,.days,.daycount,.formula,.builder,.toc,.kicker,.lnk,.shot .dev,.cv-text,.faq-q,.ch-num,.ch-text,.cv-art svg")].filter(e=>e.getBoundingClientRect().height>0);
  for(let a=0;a<blocks.length;a++) for(let b=a+1;b<blocks.length;b++){
    const A=blocks[a], B=blocks[b]; if(A.contains(B)||B.contains(A)) continue;
    const r1=A.getBoundingClientRect(), r2=B.getBoundingClientRect();
    const ox=Math.min(r1.right,r2.right)-Math.max(r1.left,r2.left), oy=Math.min(r1.bottom,r2.bottom)-Math.max(r1.top,r2.top);
    if(ox>2 && oy>2) issues.push(`bertindih: ${name(A)} / ${name(B)}`);
  }
  // fon & kontras
  const lum = c => { const m=c.match(/[\d.]+/g).map(Number); const f=v=>{v/=255; return v<=.03928? v/12.92 : Math.pow((v+.055)/1.055,2.4);}; return {L:.2126*f(m[0])+.7152*f(m[1])+.0722*f(m[2]), a: m[3]==null?1:m[3]}; };
  const bgOf = el => { for(let e=el;e;e=e.parentElement){ const b=getComputedStyle(e).backgroundColor; const l=lum(b); if(l.a>0.5) return b; } return "rgb(250,249,245)"; };
  const seen = new Set(); let minFs = 99;
  const walker = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){
    const n = walker.currentNode; if(!n.textContent.trim()) continue;
    const el = n.parentElement; if(seen.has(el) || el.closest(".sr,svg")) continue; seen.add(el);
    const st = getComputedStyle(el); const fs = parseFloat(st.fontSize);
    if(mode==="p" && fs < 18 && !ALLOW_SMALL.some(q=>el.closest(q))) issues.push(`fon kecil ${fs}px: ${name(el)}`);
    if(!ALLOW_SMALL.some(q=>el.closest(q))) minFs = Math.min(minFs, fs);
    const fg = lum(st.color), bg = lum(bgOf(el));
    const ratio = (Math.max(fg.L,bg.L)+.05)/(Math.min(fg.L,bg.L)+.05);
    const big = fs >= 24 || (fs >= 18.66 && parseInt(st.fontWeight) >= 700);
    if(ratio < (big ? 3 : 4.5)) issues.push(`kontras ${ratio.toFixed(2)} (${fs}px ${st.fontWeight}): ${name(el)}`);
  }
  // sasaran sentuh (telefon)
  if(mode==="p"){
    for(const b of document.querySelectorAll("#app button, #app a, #app input")){
      if(b.hidden || b.closest("[hidden]")) continue;
      const r=b.getBoundingClientRect(); if(!r.width) continue;
      if(r.width < 44 || r.height < 44) issues.push(`butang kecil ${Math.round(r.width)}x${Math.round(r.height)}: ${name(b)}`);
    }
  }
  // nisbah gambar
  for(const im of page.querySelectorAll(".shot img")){
    const r = im.getBoundingClientRect();
    const want = im.naturalWidth/im.naturalHeight, got = r.width/r.height;
    if(Math.abs(want-got)/want > 0.015) issues.push(`nisbah gambar berubah ${want.toFixed(3)} -> ${got.toFixed(3)}`);
  }
  const words = page.innerText.replace(/SALIN|Bab \d+/g,"").split(/\s+/).filter(w=>/[A-Za-z0-9]/.test(w)).length;
  return { issues, words, minFs };
}

(async()=>{
  const srv = await serve();
  const base = `http://127.0.0.1:${srv.address().port}/${FILE}`;
  const browser = await chromium.launch();
  fs.mkdirSync(OUT, { recursive: true });
  const report = { failures: [], notes: [] };
  const VPS = [ { name:"telefon", mode:"p", viewport: process.env.PHONE_VP ? {width:+process.env.PHONE_VP.split("x")[0], height:+process.env.PHONE_VP.split("x")[1]} : {width:390,height:844}, hasTouch:true, isMobile:true },
                { name:"desktop", mode:"d", viewport:{width:1280,height:720} } ];
  for(const vp of VPS){
    const ctx = await browser.newContext({ viewport: vp.viewport, deviceScaleFactor: 1, hasTouch: !!vp.hasTouch, isMobile: !!vp.isMobile, reducedMotion: "reduce" });
    await ctx.grantPermissions(["clipboard-read","clipboard-write"], { origin: base.replace(/\/[^/]*$/,"") });
    const pg = await ctx.newPage();
    const errs = [];
    pg.on("console", m=>{ if(m.type()==="error" || m.type()==="warning") errs.push(`${m.type()}: ${m.text()}`); });
    pg.on("pageerror", e=>errs.push("pageerror: "+e.message));
    pg.on("requestfailed", r=>{ if(!/screenshots|logo\.png/.test(r.url())) errs.push("requestfailed: "+r.url()); });
    await pg.goto(base + "#1");
    await pg.waitForFunction(()=>document.documentElement.dataset.ready==="1");
    await pg.evaluate(()=>document.fonts.ready);
    const N = await pg.evaluate(()=>window.__ebook.N);
    const dir = path.join(OUT, vp.name); fs.mkdirSync(dir, { recursive: true });
    let maxWords = 0;
    for(let i=0;i<N;i++){
      await pg.evaluate(i=>window.__ebook.show(i,false), i);
      await pg.evaluate(()=>Promise.all([...document.querySelectorAll("#card img")].map(im=>im.decode().catch(()=>{}))));
      const r = await pg.evaluate(audit, vp.mode);
      await pg.screenshot({ path: path.join(dir, String(i+1).padStart(3,"0")+".png") });
      r.issues.forEach(x=>report.failures.push(`[${vp.name}] slide ${i+1}: ${x}`));
      if(r.words > 48) report.notes.push(`[${vp.name}] slide ${i+1}: ${r.words} patah perkataan`);
      maxWords = Math.max(maxWords, r.words);
    }
    report.notes.push(`[${vp.name}] ${N} slide ditangkap. Perkataan maksimum satu slide: ${maxWords}`);

    // --- Butang SALIN ---
    const pi = await pg.evaluate(()=>window.__ebook.SLIDES.findIndex(s=>s.type==="prompt" && s.prompt));
    await pg.evaluate(i=>window.__ebook.show(i,false), pi);
    const expected = await pg.getAttribute("#card .copy", "data-copy");
    await pg.click("#card .copy");
    await pg.waitForTimeout(150);
    const got = await pg.evaluate(()=>navigator.clipboard.readText());
    const label = await pg.textContent("#card .copy span");
    if(got !== expected) report.failures.push(`[${vp.name}] SALIN gagal: papan klip = "${got.slice(0,40)}"`);
    else report.notes.push(`[${vp.name}] SALIN OK (label: ${label})`);
    // pembina arahan
    const bi = await pg.evaluate(()=>window.__ebook.SLIDES.findIndex(s=>s.builder));
    await pg.evaluate(i=>window.__ebook.show(i,false), bi);
    await pg.fill('#card input[data-b="S"]', "Jadi cikgu Sains");
    await pg.fill('#card input[data-b="T"]', "Terangkan pelangi");
    await pg.click("#card [data-copy-builder]");
    await pg.waitForTimeout(150);
    const gotB = await pg.evaluate(()=>navigator.clipboard.readText());
    if(gotB !== "Jadi cikgu Sains. Terangkan pelangi.") report.failures.push(`[${vp.name}] SALIN pembina gagal: "${gotB}"`);
    else report.notes.push(`[${vp.name}] SALIN pembina arahan OK`);
    await pg.evaluate(()=>localStorage.clear());

    // --- Navigasi ---
    await pg.evaluate(()=>window.__ebook.show(3,false));
    if(vp.mode==="p"){
      await pg.evaluate(()=>{ const st=document.querySelector("#stage"); const mk=(x)=>new Touch({identifier:1,target:st,clientX:x,clientY:400});
        st.dispatchEvent(new TouchEvent("touchstart",{changedTouches:[mk(330)],touches:[mk(330)],bubbles:true}));
        st.dispatchEvent(new TouchEvent("touchend",{changedTouches:[mk(150)],touches:[],bubbles:true})); });
      let c = await pg.evaluate(()=>window.__ebook.cur);
      if(c!==4) report.failures.push(`[telefon] leret kiri tidak ke halaman seterusnya (cur=${c})`); else report.notes.push("[telefon] leret OK");
      await pg.touchscreen.tap(vp.viewport.width - 10, 420);
      c = await pg.evaluate(()=>window.__ebook.cur);
      if(c!==5) report.failures.push(`[telefon] ketik tepi kanan gagal (cur=${c})`);
      await pg.touchscreen.tap(8, 420);
      c = await pg.evaluate(()=>window.__ebook.cur);
      if(c!==4) report.failures.push(`[telefon] ketik tepi kiri gagal (cur=${c})`); else report.notes.push("[telefon] ketik tepi OK");
    } else {
      await pg.keyboard.press("ArrowRight"); await pg.keyboard.press("ArrowRight"); await pg.keyboard.press("ArrowLeft");
      const c = await pg.evaluate(()=>window.__ebook.cur);
      if(c!==4) report.failures.push(`[desktop] anak panah gagal (cur=${c})`); else report.notes.push("[desktop] anak panah OK");
    }
    await pg.click("#bToc");
    await pg.click('#drawerList button:has-text("Lampir")');
    const c7 = await pg.evaluate(()=>{ const s=window.__ebook.SLIDES[window.__ebook.cur]; return s.type+":"+s.ch; });
    if(c7!=="chapter:7") report.failures.push(`[${vp.name}] Kandungan lompat gagal (${c7})`); else report.notes.push(`[${vp.name}] lompat bab melalui Kandungan OK`);
    await pg.click("#bNext"); await pg.click("#bPrev");

    // --- Animasi selak (tanpa reduced-motion) ---
    await pg.emulateMedia({ reducedMotion: "no-preference" });
    for(let k=0;k<5;k++){ await pg.click("#bNext"); await pg.waitForTimeout(90); }
    await pg.click("#bPrev");
    await pg.waitForTimeout(260);
    await pg.screenshot({ path: path.join(OUT, `animasi-${vp.name}.png`) });
    await pg.waitForTimeout(800);
    const pages = await pg.evaluate(()=>document.querySelectorAll("#card .page").length);
    if(pages!==1) report.failures.push(`[${vp.name}] selepas animasi ada ${pages} halaman`); else report.notes.push(`[${vp.name}] animasi selak OK`);

    // --- Zum screenshot ---
    const si = await pg.evaluate(()=>window.__ebook.SLIDES.findIndex(s=>s.type==="shot"));
    await pg.evaluate(i=>window.__ebook.show(i,false), si);
    await pg.click("#card .shot");
    const zoomOpen = await pg.evaluate(()=>!document.querySelector("#zoom").hidden);
    await pg.screenshot({ path: path.join(OUT, `zum-${vp.name}.png`) });
    await pg.click("#zoom");
    if(!zoomOpen) report.failures.push(`[${vp.name}] zum tidak dibuka`);

    // --- PDF ---
    if(vp.mode==="d"){
      await pg.evaluate(()=>{ window.dispatchEvent(new Event("beforeprint")); });
      await pg.evaluate(()=>Promise.all([...document.querySelectorAll("#print img")].map(im=>im.decode().catch(()=>{}))));
      const pdf = await pg.pdf({ preferCSSPageSize: true, printBackground: true });
      const pdfPages = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
      fs.writeFileSync(path.join(OUT, "ujian.pdf"), pdf);
      if(pdfPages !== N) report.failures.push(`[PDF] ${pdfPages} halaman, sepatutnya ${N}`); else report.notes.push(`[PDF] ${pdfPages} halaman, satu slide satu halaman OK`);
    }
    errs.forEach(e=>report.failures.push(`[${vp.name}] console ${e}`));
    await ctx.close();
  }
  await browser.close(); srv.close();
  console.log("\n=== NOTA ==="); report.notes.forEach(n=>console.log(" -", n));
  console.log(`\n=== MASALAH (${report.failures.length}) ===`); report.failures.forEach(f=>console.log(" x", f));
  fs.writeFileSync(path.join(OUT, "laporan.json"), JSON.stringify(report, null, 2));
  process.exitCode = report.failures.length ? 1 : 0;
})();
