// Hasilkan versi fail tunggal (semua imej & fon dalam base64) untuk dikongsi.
// Guna: node tools/build-inline.cjs   ->  dist/claude-untuk-zero.html
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
const MIME = { ".png":"image/png", ".jpg":"image/jpeg", ".jpeg":"image/jpeg", ".webp":"image/webp", ".woff2":"font/woff2" };
const dataUri = rel => { const f = path.join(ROOT, rel); return `data:${MIME[path.extname(f).toLowerCase()]};base64,` + fs.readFileSync(f).toString("base64"); };
let html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");

// 1) Fon
html = html.replace(/url\("(assets\/fonts\/[^"]+)"\)/g, (m, rel) => `url("${dataUri(rel)}")`);

// 2) Imej yang wujud (screenshot telefon, desktop, logo)
const map = {};
const add = rel => { if (fs.existsSync(path.join(ROOT, rel))) map[rel] = dataUri(rel); };
for (const sub of ["assets/screenshots/phone", "assets/screenshots/desktop"]) {
  const dir = path.join(ROOT, sub);
  if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) if (MIME[path.extname(f).toLowerCase()]) add(`${sub}/${f}`);
}
add("assets/logo.png");
const inject = `<script>window.__INLINE__=${JSON.stringify(map)};window.__INLINE_BUILD__=true;</script>\n<script>\n/* ====`;
html = html.replace("<script>\n/* ====", inject);

// 3) Dalam fail tunggal, fail yang tiada tidak dicuba (elak ralat 404)
html = html.replace("function probe(path){", "function probe(path){\n  if(window.__INLINE_BUILD__ && !INLINE[path]){ ASSET[path]=false; return Promise.resolve(false); }");

fs.mkdirSync(path.join(ROOT, "dist"), { recursive: true });
const out = path.join(ROOT, "dist", "claude-untuk-zero.html");
fs.writeFileSync(out, html);
console.log(`Siap: ${path.relative(ROOT, out)} (${(fs.statSync(out).size/1024).toFixed(0)} KB, ${Object.keys(map).length} imej)`);
