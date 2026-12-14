// `npx cap sync` sonrası: kendi yerel eklentimizi (Kanal) Capacitor'ın iOS kayıt listesine ekler.
// Capacitor 8 iOS eklentileri capacitor.config.json → packageClassList'ten NSClassFromString ile yükler;
// cap sync bu listeyi yalnız npm eklentilerinden üretip her seferinde yeniden yazar.
const fs = require("fs");
const path = require("path");

const dosya = path.resolve(__dirname, "..", "ios", "App", "App", "capacitor.config.json");
if (!fs.existsSync(dosya)) { console.log("iOS yapılandırması yok, atlandı"); process.exit(0); }
const c = JSON.parse(fs.readFileSync(dosya, "utf8"));
c.packageClassList = c.packageClassList || [];
if (!c.packageClassList.includes("KanalPlugin")) c.packageClassList.push("KanalPlugin");
fs.writeFileSync(dosya, JSON.stringify(c, null, "\t") + "\n");
console.log("iOS eklentileri:", c.packageClassList.join(", "));
