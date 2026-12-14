// mobil/ (tek kaynak) → uygulama/www (Capacitor'ın paketlediği klasör). Tanıtım sayfası paketlenmez.
const fs = require("fs");
const path = require("path");

const kaynak = path.resolve(__dirname, "..", "..", "mobil");
const hedef = path.resolve(__dirname, "..", "www");
const DISLA = new Set([]);   // ilk sürüm: NOC bağlantısı gelene kadar örnek veriyle (demo.js)

fs.rmSync(hedef, { recursive: true, force: true });
fs.mkdirSync(hedef, { recursive: true });
for (const ad of fs.readdirSync(kaynak)) {
  if (DISLA.has(ad) || ad.startsWith("taslak")) continue;
  fs.cpSync(path.join(kaynak, ad), path.join(hedef, ad), { recursive: true });
}
// Capacitor çekirdeği (window.Capacitor.registerPlugin) — yoksa yerel eklentilere erişilemez
fs.copyFileSync(require.resolve("@capacitor/core/dist/capacitor.js"), path.join(hedef, "capacitor.js"));

console.log("www hazır:", fs.readdirSync(hedef).join(", "));
