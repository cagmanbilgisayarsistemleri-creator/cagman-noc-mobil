/* BROSTECH NOC — iPhone uygulaması.
   Telefon doğrudan NOC merkezine (kendi sunucunuzda açılan port) sertifika sabitlemeli HTTPS ile bağlanır; yapay zekâ kullanılmaz.
   Ekranlar: Durum · Alarmlar · Destek (+ sohbet) · Müşteriler (+ bilgisayar ve işlemler). */
(function () {
  "use strict";
  var $ = function (s, k) { return (k || document).querySelector(s); };
  var $$ = function (s, k) { return Array.prototype.slice.call((k || document).querySelectorAll(s)); };
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function simdi() { return Math.floor(Date.now() / 1000); }
  function once(ts) {
    var f = simdi() - ts;
    if (f < 60) return "şimdi";
    if (f < 3600) return Math.floor(f / 60) + " dk";
    if (f < 86400) return Math.floor(f / 3600) + " sa";
    return Math.floor(f / 86400) + " gün";
  }
  var NOC = window.NOC || { yerli: false };
  var DEMO_MOD = !NOC.yerli;      // tarayıcıda (tasarım / ekran görüntüsü) örnek veri; iPhone'da gerçek merkez

  /* ---------------------------------------------------------------- simgeler */
  var IK = {
    ok: '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
    tik: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    uyari: '<svg viewBox="0 0 24 24"><path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17.5v.01"/></svg>',
    kapali: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/><circle cx="12" cy="12" r="9"/></svg>',
    sunucu: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="7" rx="2"/><rect x="4" y="13" width="16" height="7" rx="2"/><path d="M8 7.5h.01M8 16.5h.01"/></svg>',
    pc: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
    oynat: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
    saat: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    wifi: '<svg viewBox="0 0 24 24"><path d="M2 9a15 15 0 0 1 20 0"/><path d="M5.5 12.5a10 10 0 0 1 13 0"/><path d="M9 16a5 5 0 0 1 6 0"/><circle cx="12" cy="19.5" r="1"/></svg>',
    yazici: '<svg viewBox="0 0 24 24"><path d="M7 8V3h10v5"/><rect x="3" y="8" width="18" height="9" rx="2"/><path d="M7 14h10v7H7z"/></svg>',
    kamera: '<svg viewBox="0 0 24 24"><path d="M3 7h12v10H3z"/><path d="M15 10l6-3v10l-6-3"/></svg>',
    ag: '<svg viewBox="0 0 24 24"><rect x="3" y="14" width="18" height="6" rx="2"/><path d="M7 17h.01M11 17h.01M12 14V8M8 8h8M12 8V4"/></svg>',
    apple: '<svg viewBox="0 0 24 24"><rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18h2"/></svg>',
    kopya: '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/></svg>',
    disari: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
    yenile: '<svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>',
    guc: '<svg viewBox="0 0 24 24"><path d="M12 3v9"/><path d="M6.3 7.3a8 8 0 1 0 11.4 0"/></svg>',
    iptal: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/></svg>',
    yedek: '<svg viewBox="0 0 24 24"><path d="M4 7c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z"/><path d="M4 7v10c0 1.7 3.6 3 8 3s8-1.3 8-3V7"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg>',
    mesaj: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/></svg>',
    gonder: '<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    yuz: '<svg viewBox="0 0 24 24"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M9 9.5v1M15 9.5v1M12 10v3h-1M9.5 15.5c1.4 1 3.6 1 5 0"/></svg>',
    musteri: '<svg viewBox="0 0 24 24"><path d="M4 21V7l8-4 8 4v14"/><path d="M9 21v-6h6v6"/></svg>',
    ayar: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>',
    kilit: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    ay: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
    baglanti: '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
    telefon: '<svg viewBox="0 0 24 24"><rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/></svg>',
    sw: '<svg viewBox="0 0 24 24"><rect x="2.5" y="7" width="19" height="10" rx="2"/><path d="M6 11h1M9 11h1M12 11h1M15 11h1M6 14h1M9 14h1M12 14h1M15 14h1"/></svg>',
    kalkan: '<svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/></svg>',
    wifi: '<svg viewBox="0 0 24 24"><path d="M2 8.5a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0"/><path d="M12 19h.01"/></svg>',
    kamera: '<svg viewBox="0 0 24 24"><path d="M3 7h12v10H3z"/><path d="M15 10l6-3v10l-6-3"/></svg>',
    yazici: '<svg viewBox="0 0 24 24"><path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/></svg>',
    simsek: '<svg viewBox="0 0 24 24"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>',
    zil: '<svg viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 21h4"/></svg>'
  };
  var RENK = ["#0ea5c6", "#8b5cf6", "#f97316", "#10b981", "#e11d48", "#2563eb", "#ca8a04"];
  function basHarf(ad) { return String(ad || "?").split(/\s+/).filter(Boolean).slice(0, 2).map(function (s) { return s[0]; }).join("").toLocaleUpperCase("tr"); }
  function renk(ad) { var h = 0; String(ad).split("").forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) >>> 0; }); return RENK[h % RENK.length]; }
  var DURUM = { k: "kritik", u: "uyari", ok: "ok", b: "yok", p: "yok" };

  /* ---------------------------------------------------------------- veri */
  var D = window.DEMO;
  var Veri = NOC.yerli ? NOC.veri : {
    ozet: function () { return Promise.resolve({ musteriler: D.musteriler, alarmlar: D.alarmlar, destek: D.destek }); },
    agBilgi: function () { return Promise.resolve({ ip: "192.168.1.57", maske: "255.255.255.0", ag: "192.168.1.0/24", adet: 253 }); },
    agTara: function (ilerle) {
      var asamalar = [[8, "ping"], [30, "yoklama"], [60, "yoklama"], [80, "portlar"], [92, "adlar"], [100, "bitti"]];
      return asamalar.reduce(function (p, a) { return p.then(function () { return new Promise(function (r) { setTimeout(function () { ilerle(a[0], a[1]); r(); }, 260); }); }); }, Promise.resolve())
        .then(function () {
          return { ip: "192.168.1.57", maske: "255.255.255.0", ag: "192.168.1.0/24", sure: 14820, cihazlar: [
            { ip: "192.168.1.1", ping: true, portlar: [53, 80, 443], dns: "modem.home" },
            { ip: "192.168.1.2", ping: true, portlar: [22, 80, 443], dns: "sw-cekirdek" },
            { ip: "192.168.1.10", ping: true, portlar: [53, 88, 135, 139, 445, 3389].filter(function (x) { return x !== 88 && x !== 135; }), dns: "DC01.ornek.local" },
            { ip: "192.168.1.11", ping: true, portlar: [139, 445, 1433, 3389], dns: "SQLSERVER.ornek.local" },
            { ip: "192.168.1.25", ping: false, portlar: [80, 443, 515, 631, 9100], bonjour: "HP LaserJet Pro M404", hizmet: "_ipp._tcp." },
            { ip: "192.168.1.31", ping: true, portlar: [80, 554, 8000], dns: "" },
            { ip: "192.168.1.32", ping: true, portlar: [80, 554, 37777] },
            { ip: "192.168.1.40", ping: true, portlar: [80, 443, 5000, 5001], bonjour: "DS920 Yedek", hizmet: "_smb._tcp." },
            { ip: "192.168.1.62", ping: true, portlar: [139, 445, 3389], dns: "MUHASEBE-02.ornek.local" },
            { ip: "192.168.1.63", ping: true, portlar: [139, 445], dns: "ERKAP-PC.ornek.local" },
            { ip: "192.168.1.88", ping: true, portlar: [], bonjour: "Toplantı Odası TV", hizmet: "_airplay._tcp." },
            { ip: "192.168.1.120", ping: true, portlar: [] }] };
        });
    },
    panoEk: function () {
      var pc = [], ad = {};
      D.musteriler.forEach(function (m) { ad[m.id] = m.ad; });
      Object.keys(D.istemciler).forEach(function (mid) {
        D.istemciler[mid].forEach(function (b) {
          pc.push({ id: b.id, ad: b.ad, musteri_ad: ad[mid] || "", sunucu: b.tur === "sunucu", canli: !!b.canli, son: b.son, disk: b.disk, sorun: !!b.sorun, kullanici: b.kullanici });
        });
      });
      var t = Math.floor(Date.now() / 1000);
      return Promise.resolve({ pc: pc,
        sureler: [{ ad: "ornekbeton.com.tr", tur: "SSL sertifikası", musteri_ad: "Örnek Beton A.Ş.", kalan: 6 },
                  { ad: "Microsoft 365 aboneliği", tur: "Lisans", musteri_ad: "Akın Hidrolik", kalan: 21 }],
        olaylar: [{ ts: t - 360, seviye: "kritik", mesaj: "DC01 erişilemiyor", musteri_ad: "Örnek Beton A.Ş." },
                  { ts: t - 2400, seviye: "uyari", mesaj: "SQL yedeği 31 saattir alınmadı", musteri_ad: "Deniz Bağlantı Elemanları" },
                  { ts: t - 4100, seviye: "bilgi", mesaj: "Logo hizmetleri başlatıldı (telefon)", musteri_ad: "Örnek Beton A.Ş." },
                  { ts: t - 7300, seviye: "uyari", mesaj: "Disk C: %91 dolu", musteri_ad: "Akın Hidrolik" },
                  { ts: t - 9800, seviye: "bilgi", mesaj: "Düzeldi: WAN gecikmesi normale döndü", musteri_ad: "Deniz Bağlantı Elemanları" }] });
    },
    alarmlar: function () { return Promise.resolve(D.alarmlar); },
    alarmOnayla: function (anahtarlar) {
      D.alarmlar.forEach(function (a) { if (anahtarlar.indexOf(a.anahtar) >= 0) a.onay = 1; });
      return Promise.resolve();
    },
    destek: function () { return Promise.resolve(D.destek); },
    mesajlar: function (did) {
      var d = D.destek.filter(function (x) { return x.id === did; })[0];
      return Promise.resolve({ istek: d, mesajlar: D.mesajlar[did] || [] });
    },
    mesajGonder: function (did, metin) {
      (D.mesajlar[did] = D.mesajlar[did] || []).push({ yon: "teknik", yazan: D.personel.ad, metin: metin, ts: simdi() });
      return Promise.resolve();
    },
    destekKapat: function (did) { D.destek.forEach(function (x) { if (x.id === did) x.durum = "kapali"; }); return Promise.resolve(); },
    musteriler: function () { return Promise.resolve(D.musteriler); },
    istemciler: function (mid) { return Promise.resolve(D.istemciler[mid] || []); },
    ara: function (q) {
      q = q.toLocaleLowerCase("tr");
      var uy = function (x) { return [x.ad, x.ip, x.kullanici].some(function (v) { return v && String(v).toLocaleLowerCase("tr").indexOf(q) >= 0; }); };
      var ad = {}; D.musteriler.forEach(function (m) { ad[m.id] = m.ad; });
      var c = [], p = [];
      Object.keys(D.cihazlar).forEach(function (k) { D.cihazlar[k].forEach(function (x) { if (uy(x)) c.push(Object.assign({ musteri_ad: ad[k] }, x)); }); });
      Object.keys(D.istemciler).forEach(function (k) { D.istemciler[k].forEach(function (x) { if (uy(x)) p.push(Object.assign({ musteri_ad: ad[k] }, x)); }); });
      return Promise.resolve({ musteriler: D.musteriler.filter(uy), cihazlar: c, istemciler: p });
    },
    istemci: function (iid) { return Promise.resolve(D.istemci[iid] || D.istemci[102]); },
    cihazlar: function (mid) { return Promise.resolve(D.cihazlar[mid] || []); },
    cihaz: function (cid) { var c = null; Object.keys(D.cihazlar).forEach(function (k) { D.cihazlar[k].forEach(function (x) { if (x.id === cid) c = x; }); }); return Promise.resolve(c); },
    portlar: function (cid) { return Promise.resolve(D.portlar[cid] || []); },
    portIslem: function (cid, no, islem) {
      (D.portlar[cid] || []).forEach(function (p) { if (p.no === no) { if (islem === "kapat") { p.admin = 2; p.oper = 2; } if (islem === "ac") { p.admin = 1; } } });
      return new Promise(function (r) { setTimeout(r, 400); });
    },
    komut: function () { return new Promise(function (r) { setTimeout(r, 400); }); }
  };

  /* ---------------------------------------------------------------- gezinme */
  var yigin = [];           // [{ad, arg}]
  var sekme = "durum";
  var BASLIK = { durum: "Durum", alarm: "Alarmlar", destek: "Destek", musteri: "Müşteriler" };

  function git(ad, arg, ekle) {
    if (ekle) yigin.push({ ad: ad, arg: arg }); else yigin = [{ ad: ad, arg: arg }];
    ciz();
  }
  function geri() { if (yigin.length > 1) { yigin.pop(); ciz(); } }
  function baslik(b, alt) { $("#baslik").textContent = b; $("#altBaslik").textContent = alt || ""; }

  var cizNo = 0;          // geç gelen veri, o arada açılmış başka ekranın üstüne yazmasın
  function guncel(no) { return no === cizNo; }
  function ciz() {
    cizNo++;
    var u = yigin[yigin.length - 1];
    $("#geri").classList.toggle("gizli", yigin.length < 2);
    $("#ekran").classList.remove("sohbet-ekrani");
    var y = $(".yazma"); if (y) y.remove();
    $("#sekmeler").classList.remove("gizli");
    $("#ust").classList.remove("gizli");
    $("#ekran").classList.remove("eslesme-ekrani");
    $("#ayarAc").classList.toggle("gizli", yigin.length > 1);
    $("#araAc").classList.toggle("gizli", yigin.length > 1);
    window.scrollTo(0, 0);
    EKRAN[u.ad](u.arg);
  }
  $("#geri").addEventListener("click", geri);
  $("#ayarAc").addEventListener("click", function () { git("ayarlar", null, true); });
  $("#araAc").addEventListener("click", function () { git("ara", null, true); });
  $$("#sekmeler button").forEach(function (b) {
    b.addEventListener("click", function () {
      sekme = b.dataset.s;
      $$("#sekmeler button").forEach(function (x) { x.classList.toggle("on", x === b); });
      git(sekme);
    });
  });

  function rozetler() {
    function yaz(al, de) {
      var a = al.filter(function (x) { return !x.onay; }).length;
      var d = de.filter(function (x) { return x.durum === "acik" && !x.yanit; }).length;
      $("#rAlarm").textContent = a; $("#rAlarm").classList.toggle("gizli", !a);
      $("#rDestek").textContent = d; $("#rDestek").classList.toggle("gizli", !d);
    }
    if (DEMO_MOD) return yaz(D.alarmlar, D.destek);
    Promise.all([Veri.alarmlar(), Veri.destek()]).then(function (r) { yaz(r[0], r[1]); }, function () {});
  }

  /* ---------------------------------------------------------------- parçalar */
  function kivilcim(dizi, sinif, w, h) {
    if (!dizi || dizi.length < 2) return "";
    var en = Math.max.apply(null, dizi) || 1; w = w || 64; h = h || 22;
    var d = dizi.map(function (v, i) { return (i ? "L" : "M") + (i * w / (dizi.length - 1)).toFixed(1) + " " + (h - 2 - v / en * (h - 4)).toFixed(1); }).join(" ");
    var renkler = { k: "var(--kirmizi)", u: "var(--sari)" };
    return '<svg class="mini-grafik" viewBox="0 0 ' + w + " " + h + '" preserveAspectRatio="none"><path d="' + d + '" stroke="' + (renkler[sinif] || "var(--cyan)") + '"/></svg>';
  }
  function alarmSimge(a) { return /erişilemiyor/i.test(a.mesaj) ? IK.kapali : IK.uyari; }
  function alarmSatiri(a) {
    var sev = a.seviye === "kritik" ? "kritik" : "uyari";
    return '<div class="kaydir' + (a.onay ? " onayli" : "") + '" data-anahtar="' + esc(a.anahtar) + '">' +
      '<div class="arka">' + IK.tik + 'Onayla</div>' +
      '<div class="on-yuz"><div class="satir" data-alarm="' + esc(a.anahtar) + '"><span class="simge s-' + sev + '">' + alarmSimge(a) + '</span>' +
      '<div class="govde"><div class="bas">' + esc(a.cihaz_ad) + ' <span style="font-weight:400;color:var(--soluk)">· ' + esc(a.musteri_ad) + '</span></div>' +
      '<div class="alt2">' + esc(a.mesaj) + "</div>" +
      '<div class="alarm-sure" style="margin-top:3px">' + once(a.baslangic) + (a.onay ? " · onaylandı" : " önce başladı") + "</div></div>" +
      (a.onay ? "" : '<button class="onay-dugme" data-onayla="' + esc(a.anahtar) + '" aria-label="Onayla">' + IK.tik + "</button>") +
      "</div></div></div>";
  }
  function bekleme(d) {
    if (d.durum !== "acik") return '<span class="bekle n">' + once(d.son_ts) + "</span>";
    var f = (simdi() - d.son_ts) / 60;
    if (d.yanit && d.son_yon !== "musteri") return '<span class="bekle n">' + once(d.son_ts) + "</span>";
    return '<span class="bekle ' + (f > 60 ? "k" : f > 15 ? "y" : "n") + '">' + once(d.son_ts) + "</span>";
  }
  function destekSatiri(d) {
    return '<button class="satir" data-destek="' + d.id + '">' +
      '<span class="avatar" style="background:' + renk(d.kullanici) + '">' + esc(basHarf(d.kullanici)) + (d.okunmadi ? '<i class="yeni"></i>' : "") + "</span>" +
      '<div class="govde"><div class="bas">' + esc(d.konu) + "</div>" +
      '<div class="alt">' + esc(d.musteri_ad) + " · " + esc(d.bilgisayar) + "</div>" +
      '<div class="alt" style="margin-top:2px">' + (d.durum === "acik" ? (d.yanit ? '<span class="cip c-ok">yanıtlandı</span>' : '<span class="cip c-uyari">yanıt bekliyor</span>') : '<span class="cip c-soluk">çözüldü</span>') + " #" + d.id + "</div></div>" +
      '<div class="sag">' + bekleme(d) + "</div></button>";
  }
  function musteriSatiri(m) {
    var sinif = DURUM[m.durum] || "yok";
    var alt = m.alarm_kritik ? m.alarm_kritik + " kritik" + (m.alarm_uyari ? " · " + m.alarm_uyari + " uyarı" : "")
      : m.alarm_uyari ? m.alarm_uyari + " uyarı" : m.cihaz + " cihaz" + (m.istemci ? " · " + m.istemci + " bilgisayar" : "") + " · sorun yok";
    return '<button class="satir" data-musteri="' + m.id + '"><span class="nokta n-' + sinif + '"></span>' +
      '<div class="govde"><div class="bas">' + esc(m.ad) + '</div><div class="alt">' + esc(m.son_olay && m.durum !== "ok" ? m.son_olay.mesaj : alt) + "</div></div>" +
      kivilcim(m.kivilcim, m.durum) + IK.ok.replace("<svg", '<svg class="ok-sag"') + "</button>";
  }

  /* ---------------------------------------------------------------- ekranlar */
  /* Alt sekmeyi değiştir (panodaki kutulardan) */
  function sekmeAc(ad) {
    sekme = ad;
    $$("#sekmeler button").forEach(function (x) { x.classList.toggle("on", x.dataset.s === ad); });
    git(ad);
  }

  /* Durum panosu ek bölümleri: bilgisayar/sunucu, yaklaşan süreler, son olaylar */
  function panoEkCiz(no) {
    var yer = $("#panoEk");
    if (!yer || !Veri.panoEk) return;
    Veri.panoEk().then(function (e) {
      if (!guncel(no) || !$("#panoEk")) return;
      var h = "";
      if (e.pc && e.pc.length) {
        var acik = e.pc.filter(function (b) { return b.canli; }).length;
        var sunucular = e.pc.filter(function (b) { return b.sunucu; });
        var kapaliSunucu = sunucular.filter(function (b) { return !b.canli && b.son && Date.now() / 1000 - b.son < 30 * 86400; });   // 30 günden eski: kaldırılmış sayılır
        var diskDolu = e.pc.filter(function (b) { return b.canli && b.disk >= 90; }).sort(function (a, b) { return b.disk - a.disk; });
        var pcKutu = $("#pPc");
        if (pcKutu) pcKutu.innerHTML = "<b>" + acik + "<em>/" + e.pc.length + "</em></b><span>Çevrimiçi PC</span>";
        function olcu(ad, deger, toplam, metin, renk) {
          var y = toplam ? Math.round(deger / toplam * 100) : 0;
          return '<div class="p-olcu"><div class="p-olcu-ust"><span>' + ad + "</span><b" + (renk ? ' class="c-' + renk + '"' : "") + ">" + metin + "</b></div>" +
            '<div class="p-olcu-iz"><i class="' + (renk ? "o-" + renk : "o-ok") + '" style="width:' + y + '%"></i></div></div>';
        }
        h += '<div class="p-bolum"><span>Altyapı</span></div><div class="kart p-altyapi">' +
          olcu("Bilgisayarlar çevrimiçi", acik, e.pc.length, acik + " / " + e.pc.length, "") +
          olcu("Sunucular çalışıyor", sunucular.length - kapaliSunucu.length, sunucular.length || 1, (sunucular.length - kapaliSunucu.length) + " / " + sunucular.length, kapaliSunucu.length ? "k" : "") +
          olcu("Disk %90 üstü", diskDolu.length, Math.max(1, acik), String(diskDolu.length), diskDolu.length ? "u" : "");
        var liste = kapaliSunucu.map(function (b) { return [b, "k", "Sunucu rapor göndermiyor", once(b.son)]; })
          .concat(diskDolu.slice(0, 4).map(function (b) { return [b, "u", "Disk %" + Math.round(b.disk) + " dolu", ""]; }));
        if (liste.length) h += '<div class="p-altyapi-liste">' + liste.slice(0, 6).map(function (x) {
          var b = x[0];
          return '<button class="satir p-musteri" data-pc="' + b.id + '"><span class="p-cubuk c-' + x[1] + '"></span>' +
            '<div class="govde"><div class="bas">' + esc(b.ad) + ' <span class="ince">· ' + esc(b.musteri_ad) + "</span></div>" +
            '<div class="alt">' + esc(x[2]) + "</div></div>" + (x[3] ? '<div class="p-sag"><small>' + x[3] + "</small></div>" : "") +
            IK.ok.replace("<svg", '<svg class="ok-sag"') + "</button>";
        }).join("") + "</div>";
        h += "</div>";
      }
      if (e.sureler && e.sureler.length) {
        h += '<div class="p-bolum"><span>Yaklaşan süreler <em>' + e.sureler.length + '</em></span></div><div class="kart liste p-liste">' + e.sureler.slice(0, 5).map(function (x) {
          var r = x.kalan <= 7 ? "k" : "u", y = Math.max(4, Math.min(100, (30 - Math.max(0, x.kalan)) / 30 * 100));
          return '<div class="satir p-sure"><div class="govde"><div class="bas">' + esc(x.ad) + '</div><div class="alt">' + esc(x.tur) + (x.musteri_ad ? " · " + esc(x.musteri_ad) : "") + "</div>" +
            '<div class="p-olcu-iz ince"><i class="o-' + r + '" style="width:' + y.toFixed(0) + '%"></i></div></div>' +
            '<div class="p-gun c-' + r + '"><b>' + (x.kalan < 0 ? "!" : x.kalan) + "</b><small>" + (x.kalan < 0 ? "doldu" : "gün") + "</small></div></div>";
        }).join("") + "</div>";
      }
      if (e.olaylar && e.olaylar.length) {
        h += '<div class="p-bolum"><span>Son olaylar</span><button data-hizli="alarm" data-arg="hepsi">Geçmiş</button></div><div class="kart p-akis">' + e.olaylar.slice(0, 8).map(function (o) {
          var r = o.seviye === "kritik" ? "k" : o.seviye === "uyari" ? "u" : "ok";
          var z = new Date(o.ts * 1000), ss = z.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
          var bugun = new Date().toDateString() === z.toDateString();
          return '<div class="p-olay"><time>' + (bugun ? ss : z.toLocaleDateString("tr-TR", { day: "2-digit", month: "2-digit" })) + '</time><span class="p-isaret c-' + r + '"></span>' +
            '<div class="govde"><div class="bas">' + esc(o.mesaj) + '</div><div class="alt">' + (o.musteri_ad ? esc(o.musteri_ad) + " · " : "") + once(o.ts) + "</div></div></div>";
        }).join("") + "</div>";
      }
      yer.innerHTML = h;
      $$("#panoEk [data-hizli]").forEach(function (b) {
        b.addEventListener("click", function (ev) { ev.stopPropagation(); alarmSuzgec = b.dataset.arg || "acik"; sekmeAc(b.dataset.hizli); });
      });
    }).catch(function () {});
  }

  /* Aşağı çekince yenile + Durum ekranında 30 sn'de bir kendiliğinden */
  function tazele() {
    var u = yigin[yigin.length - 1];
    if (!u || u.ad === "eslestir" || u.ad === "sohbet") return;
    cizNo++;
    EKRAN[u.ad](u.arg);
  }
  (function () {
    var bas = null, fark = 0, gosterge = document.createElement("div");
    gosterge.id = "cekYenile"; gosterge.innerHTML = IK.yenile; document.body.appendChild(gosterge);
    document.addEventListener("touchstart", function (e) {
      bas = (window.scrollY <= 0 && !document.body.classList.contains("kilitli") && !e.target.closest(".kaydir,.sayfa-alt,input,textarea")) ? e.touches[0].clientY : null; fark = 0;
    }, { passive: true });
    document.addEventListener("touchmove", function (e) {
      if (bas == null) return;
      fark = Math.max(0, Math.min(120, e.touches[0].clientY - bas));
      gosterge.style.transform = "translate(-50%," + (fark * 0.6 - 40) + "px) rotate(" + fark * 3 + "deg)";
      gosterge.style.opacity = Math.min(1, fark / 70);
    }, { passive: true });
    document.addEventListener("touchend", function () {
      if (bas != null && fark > 80) { gosterge.classList.add("donuyor"); tazele(); setTimeout(function () { gosterge.classList.remove("donuyor"); }, 700); }
      gosterge.style.transform = ""; gosterge.style.opacity = ""; bas = null; fark = 0;
    });
    setInterval(function () {
      var u = yigin[yigin.length - 1];
      if (u && u.ad === "durum" && document.visibilityState === "visible" && !document.body.classList.contains("kilitli") && $("#perde").classList.contains("gizli")) tazele();
    }, 30000);
  })();

  var EKRAN = {};

  EKRAN.durum = function () {
    var no = cizNo;
    var onceki = $("#altBaslik") ? $("#altBaslik").textContent : "";
    baslik("BROSTECH NOC", onceki.indexOf("Güncellendi") === 0 ? onceki : "Yükleniyor…");
    Veri.ozet().then(function (o) {
      if (!guncel(no)) return;
      var saat = new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
      $("#altBaslik").textContent = "Güncellendi " + saat;
      var m = o.musteriler, n = m.length;
      var k = m.filter(function (x) { return x.durum === "k"; }).length, u = m.filter(function (x) { return x.durum === "u"; }).length, t = n - k - u;
      var acikAlarm = o.alarmlar.filter(function (a) { return !a.onay; });
      var kritikAlarm = acikAlarm.filter(function (a) { return a.seviye === "kritik"; });
      var uyariSay = acikAlarm.length - kritikAlarm.length;
      var bekleyen = o.destek.filter(function (d) { return d.durum === "acik" && !d.yanit; });
      var sira = { k: 0, u: 1, ok: 2 };
      var sirali = m.slice().sort(function (a, b) {
        return (sira[a.durum] === undefined ? 3 : sira[a.durum]) - (sira[b.durum] === undefined ? 3 : sira[b.durum]) ||
          ((b.son_olay || {}).ts || 0) - ((a.son_olay || {}).ts || 0) || String(a.ad).localeCompare(String(b.ad), "tr");
      });
      var sorunlu = sirali.filter(function (x) { return x.durum === "k" || x.durum === "u"; });
      var alarmSay = {};
      acikAlarm.forEach(function (a) { var key = a.musteri_id || a.musteri_ad; alarmSay[key] = (alarmSay[key] || 0) + 1; });
      var seviye = k ? "kritik" : u ? "uyari" : "ok";
      var oran = n ? t / n : 1;

      // ---- 1) durum konsolu: sağlık halkası + özet + müşteri haritası
      var R = 46, C = 2 * Math.PI * R;
      function yay(adet, renk, bas_) {
        if (!adet || !n) return "";
        var uz = C * adet / n, bosluk = n > 1 ? 2.5 : 0;
        return '<circle cx="56" cy="56" r="' + R + '" stroke="' + renk + '" stroke-dasharray="' + Math.max(0.1, uz - bosluk).toFixed(2) + " " + C.toFixed(2) +
          '" stroke-dashoffset="' + (-C * bas_ / n).toFixed(2) + '"/>';
      }
      var halka = '<svg class="p-halka" viewBox="0 0 112 112"><circle class="iz" cx="56" cy="56" r="' + R + '"/>' +
        '<g transform="rotate(-90 56 56)">' + yay(k, "var(--kirmizi)", 0) + yay(u, "var(--sari)", k) + yay(t, "var(--yesil)", k + u) + "</g></svg>";
      var baslikMetin = k ? (k === 1 ? "1 müşteride kritik sorun" : k + " müşteride kritik sorun") : u ? u + " müşteride uyarı" : "Tüm sistemler çalışıyor";
      var detay = [];
      if (k) detay.push('<span class="d-k">' + k + " kritik</span>");
      if (u) detay.push('<span class="d-u">' + u + " uyarı</span>");
      detay.push('<span class="d-ok">' + t + " sorunsuz</span>");

      var h = '<section class="p-konsol p-' + seviye + '">' +
        '<div class="p-ust"><div class="p-halka-kap">' + halka + '<div class="p-halka-ic"><b>' + Math.round(oran * 100) + "<em>%</em></b><small>sağlıklı</small></div></div>" +
        '<div class="p-ozet"><div class="p-canli"><i></i>CANLI · ' + saat + "</div><h2>" + baslikMetin + '</h2><p class="p-detay">' + detay.join("") + "</p>" +
        '<p class="p-alt">' + n + " müşteri izleniyor</p></div></div>";
      if (n) h += '<div class="p-harita-bas"><span>Müşteri haritası</span><button data-git="musteri">Tümü</button></div><div class="p-harita">' +
        sirali.slice(0, n > 24 ? 23 : 24).map(function (x) {
          var c = x.durum === "k" ? "k" : x.durum === "u" ? "u" : x.durum === "ok" ? "ok" : "yok";
          return '<button class="p-hucre h-' + c + '" data-musteri="' + x.id + '" aria-label="' + esc(x.ad) + '">' + esc(basHarf(x.ad)) + "</button>";
        }).join("") + (n > 24 ? '<button class="p-hucre h-daha" data-git="musteri">+' + (n - 23) + "</button>" : "") + "</div>";
      h += "</section>";

      // ---- 2) gösterge şeridi: dört sayaç tek yüzeyde
      function sayac(hedef, arg, sayi, ad, renk) {
        return '<button class="p-sayac' + (sayi ? " s-" + renk : "") + '" data-hizli="' + hedef + '" data-arg="' + arg + '"><b>' + sayi + "</b><span>" + ad + "</span></button>";
      }
      h += '<div class="p-serit">' + sayac("alarm", "kritik", kritikAlarm.length, "Kritik", "k") + sayac("alarm", "acik", uyariSay, "Uyarı", "u") +
        sayac("destek", "", bekleyen.length, "Destek", "b") + '<div class="p-sayac p-pc" id="pPc"><b>–</b><span>Çevrimiçi PC</span></div></div>';

      // ---- 3) iş kuyruğu: kritik alarmlar + yanıt bekleyen destek
      var kuyruk = kritikAlarm.length + bekleyen.length;
      if (kuyruk) {
        h += '<div class="p-bolum"><span>İlgilenilecekler <em>' + kuyruk + "</em></span>" + (kritikAlarm.length > 3 ? '<button data-hizli="alarm" data-arg="kritik">Tüm alarmlar</button>' : "") + "</div>";
        if (kritikAlarm.length) h += '<div class="kart liste p-liste p-ray-k">' + kritikAlarm.slice(0, 3).map(alarmSatiri).join("") + "</div>";
        if (bekleyen.length) h += '<div class="kart liste p-liste p-ray-b"' + (kritikAlarm.length ? ' style="margin-top:8px"' : "") + ">" + bekleyen.slice(0, 3).map(destekSatiri).join("") +
          (bekleyen.length > 3 ? '<button class="satir daha" data-git="destek">+' + (bekleyen.length - 3) + " istek daha</button>" : "") + "</div>";
      }

      // ---- 4) dikkat isteyen müşteriler
      if (sorunlu.length) h += '<div class="p-bolum"><span>Dikkat isteyen müşteriler <em>' + sorunlu.length + '</em></span><button data-git="musteri">Tümü</button></div><div class="kart liste p-liste">' +
        sorunlu.slice(0, 6).map(function (x) {
          var s2 = x.durum === "k" ? "k" : "u", say = alarmSay[x.id] || alarmSay[x.ad] || 0;
          return '<button class="satir p-musteri" data-musteri="' + x.id + '"><span class="p-cubuk c-' + s2 + '"></span>' +
            '<div class="govde"><div class="bas">' + esc(x.ad) + '</div><div class="alt">' + esc(x.son_olay ? x.son_olay.mesaj : (s2 === "k" ? "Kritik durum" : "Uyarı var")) + "</div></div>" +
            '<div class="p-sag">' + (say ? '<b class="c-' + s2 + '">' + say + " alarm</b>" : "") + "<small>" + (x.son_olay ? once(x.son_olay.ts) : "") + "</small></div>" +
            IK.ok.replace("<svg", '<svg class="ok-sag"') + "</button>";
        }).join("") + (sorunlu.length > 6 ? '<button class="satir daha" data-git="musteri">+' + (sorunlu.length - 6) + " müşteri daha</button>" : "") + "</div>";

      if (!kuyruk && !sorunlu.length)
        h += '<div class="p-sakin">' + IK.tik + "<b>Bekleyen iş yok</b><small>Yeni alarm ya da destek isteği gelince bildirim alırsınız</small></div>";
      h += '<div id="panoEk"></div><div class="alt-not">Aşağı çekerek yenileyin · 30 sn\'de bir kendiliğinden yenilenir</div>';

      $("#ekran").innerHTML = h;
      panoEkCiz(no);
      $$("[data-hizli]").forEach(function (b) {
        b.addEventListener("click", function (e) {
          e.stopPropagation();
          if (b.dataset.hizli === "alarm") alarmSuzgec = b.dataset.arg || "acik";
          sekmeAc(b.dataset.hizli);
        });
      });
      kaydirmaKur();
      rozetler();
    });
  };

  /* ================================================================ AĞ TARAMA (bulunulan Wi-Fi ağı) */
  var PORT_AD = { 21: "FTP", 22: "SSH", 23: "Telnet", 53: "DNS", 80: "Web (HTTP)", 139: "NetBIOS", 443: "Web (HTTPS)", 445: "Dosya paylaşımı (SMB)",
    515: "Yazıcı (LPD)", 554: "Kamera yayını (RTSP)", 631: "Yazıcı (IPP)", 1433: "SQL Server", 3306: "MySQL", 3389: "Uzak masaüstü (RDP)",
    5000: "NAS / Web", 5001: "NAS / Web (HTTPS)", 5900: "VNC", 8000: "Kamera / Web", 8080: "Web (8080)", 8291: "MikroTik Winbox",
    8443: "Web (8443)", 9100: "Yazıcı (RAW)", 34567: "DVR / NVR", 37777: "Dahua NVR / kamera" };
  var AG_TUR = { yazici: ["Yazıcı", "yazici"], kamera: ["Kamera / NVR", "kamera"], pc: ["Bilgisayar / sunucu", "pc"], ag: ["Ağ cihazı", "ag"],
    nas: ["NAS / depolama", "sunucu"], apple: ["Telefon / TV", "apple"], web: ["Web arayüzlü", "disari"], diger: ["Diğer", "wifi"] };
  function agTur(c, bilgi) {
    var p = c.portlar || [], h = c.hizmet || "", var_ = function (x) { return p.indexOf(x) >= 0; };
    if (/ipp|printer|pdl|scanner/.test(h) || var_(9100) || var_(515) || var_(631)) return "yazici";
    if (var_(554) || var_(37777) || var_(34567)) return "kamera";
    if (var_(5000) || var_(5001) || /afpovertcp/.test(h)) return "nas";
    if (var_(3389) || var_(445) || var_(139) || var_(1433) || /workstation|smb/.test(h)) return "pc";
    if (var_(8291) || var_(53) || var_(23) || (var_(22) && (var_(80) || var_(443)))) return "ag";
    if (/airplay|raop|companion|googlecast|hap/.test(h)) return "apple";
    if (var_(80) || var_(443) || var_(8080) || var_(8443) || var_(8000)) return "web";
    return "diger";
  }
  function agGecit(c, bilgi) {
    var son = +String(c.ip).split(".")[3];
    return (son === 1 || son === 254) && ((c.portlar || []).indexOf(53) >= 0 || (c.portlar || []).indexOf(80) >= 0 || (c.portlar || []).indexOf(443) >= 0);
  }
  function agAd(c) { return c.bonjour || (c.dns ? String(c.dns).replace(/\.(local|home|lan)$/i, "") : ""); }
  function ipSayi(ip) { return String(ip).split(".").reduce(function (t, x) { return t * 256 + (+x); }, 0); }
  function webAdresi(c) {
    var p = c.portlar || [];
    if (p.indexOf(443) >= 0) return "https://" + c.ip;
    if (p.indexOf(80) >= 0) return "http://" + c.ip;
    if (p.indexOf(8443) >= 0) return "https://" + c.ip + ":8443";
    if (p.indexOf(8080) >= 0) return "http://" + c.ip + ":8080";
    if (p.indexOf(5001) >= 0) return "https://" + c.ip + ":5001";
    if (p.indexOf(5000) >= 0) return "http://" + c.ip + ":5000";
    if (p.indexOf(8000) >= 0) return "http://" + c.ip + ":8000";
    return "";
  }
  var AG = { sonuc: null, suz: "hepsi", ara: "", calisiyor: false };
  try { AG.sonuc = JSON.parse(localStorage.getItem("noc.ag_son") || "null"); } catch (e) { AG.sonuc = null; }

  EKRAN.agtara = function () {
    var no = cizNo;
    baslik("Ağ tarama", "Bulunduğunuz Wi-Fi ağı");
    var agBilgi = DEMO_MOD ? Veri.agBilgi() : NOC.agBilgi();
    agBilgi.then(function (b) { if (guncel(no)) agCiz(b, null); }, function (e) { if (guncel(no)) agCiz(null, e); });
  };

  function agCiz(b, hata) {
    var s = AG.sonuc, ayni = s && b && s.ag === b.ag;
    var h = '<div class="kart ag-kart"><div class="ag-ust"><span class="simge s-bilgi">' + IK.wifi + "</span><div><h2>" +
      (b ? "Wi-Fi ağı " + esc(b.ag) : "Wi-Fi bağlantısı yok") + "</h2><p>" +
      (b ? "Bu telefon " + esc(b.ip) + " · " + b.adet + " adres taranır" : esc((hata && hata.message) || "Telefonu taramak istediğiniz ağın Wi-Fi'ına bağlayın")) + "</p></div></div>";
    if (b) h += '<div class="ag-bilgi"><div><small>Telefon</small><b>' + esc(b.ip) + '</b></div><div><small>Maske</small><b>/' + esc(String(b.ag).split("/")[1] || "") + " · " + esc(String(b.maske).split(".").pop()) +
      '</b></div><div><small>Son tarama</small><b>' + (ayni ? once(Math.floor(s.zaman / 1000)) : "—") + "</b></div></div>";
    h += '<div id="agIlerle" class="' + (AG.calisiyor ? "" : "gizli") + '"><div class="ag-ilerleme"><i id="agCubuk"></i></div><div class="ag-asama" id="agAsama">Başlıyor…</div></div>' +
      '<button class="d-ana" id="agBasla" style="width:100%"' + (b && !AG.calisiyor ? "" : " disabled") + ">" + IK.wifi +
      (AG.calisiyor ? "Taranıyor…" : ayni ? "Yeniden tara" : "Taramayı başlat") + "</button></div>";
    h += '<div id="agSonuc"></div>';
    $("#ekran").innerHTML = h;
    var d = $("#agBasla");
    if (d) d.addEventListener("click", function () { agBaslat(b); });
    if (s) agListe(ayni ? "" : "Önceki tarama: " + esc(s.ag) + " · " + once(Math.floor(s.zaman / 1000)));
  }

  var AG_ASAMA = { ping: "Ping gönderiliyor…", yoklama: "Cihazlar yoklanıyor…", portlar: "Açık portlara bakılıyor…", adlar: "Cihaz adları alınıyor…", bitti: "Tamamlandı" };
  function agBaslat(b) {
    if (AG.calisiyor) return;
    AG.calisiyor = true;
    var no = cizNo;
    $("#agIlerle").classList.remove("gizli");
    var d = $("#agBasla"); d.disabled = true; d.innerHTML = IK.wifi + "Taranıyor…";
    var ilerle = function (y, a) {
      var c = $("#agCubuk"), t = $("#agAsama");
      if (c) c.style.width = Math.min(100, y) + "%";
      if (t) t.textContent = (AG_ASAMA[a] || "Taranıyor…") + " %" + Math.min(100, y);
    };
    var is = DEMO_MOD ? Veri.agTara(ilerle) : NOC.agTara(ilerle);
    is.then(function (r) {
      r.zaman = Date.now();
      AG.sonuc = r; AG.suz = "hepsi"; AG.ara = "";
      try { localStorage.setItem("noc.ag_son", JSON.stringify(r)); } catch (e) { /* yer yoksa yalnız bellekte */ }
      AG.calisiyor = false;
      serit(r.cihazlar.length + " cihaz bulundu · " + Math.round(r.sure / 1000) + " sn");
      if (guncel(no)) agCiz(b, null);
    }, function (e) {
      AG.calisiyor = false;
      if (guncel(no)) { agCiz(b, null); }
      hataGoster(e);
    });
  }

  function agListe(not) {
    var s = AG.sonuc, yer = $("#agSonuc");
    if (!s || !yer) return;
    var sayi = { hepsi: s.cihazlar.length };
    s.cihazlar.forEach(function (c) { var t = agTur(c); sayi[t] = (sayi[t] || 0) + 1; });
    var q = AG.ara.toLowerCase();
    var goster = s.cihazlar.filter(function (c) {
      if (AG.suz !== "hepsi" && agTur(c) !== AG.suz) return false;
      if (!q) return true;
      return (c.ip + " " + (c.dns || "") + " " + (c.bonjour || "") + " " + AG_TUR[agTur(c)][0]).toLowerCase().indexOf(q) >= 0;
    }).sort(function (a, b) { return ipSayi(a.ip) - ipSayi(b.ip); });
    var h = (not ? '<div class="ag-not" style="margin-top:14px">' + not + "</div>" : "") +
      '<div class="ag-ozet"><span><b>' + s.cihazlar.length + " cihaz</b> · " + esc(s.ag) + " · " + Math.round(s.sure / 1000) + ' sn</span><button id="agPaylas">Paylaş</button></div>' +
      '<input class="ara" id="agAra" placeholder="IP, ad ya da tür ara" value="' + esc(AG.ara) + '" autocomplete="off" autocapitalize="off" spellcheck="false" style="margin-bottom:10px">' +
      '<div class="ag-suzgec">' + ["hepsi", "pc", "ag", "yazici", "kamera", "nas", "web", "apple", "diger"].filter(function (t) { return t === "hepsi" || sayi[t]; }).map(function (t) {
        return '<button data-agsuz="' + t + '"' + (AG.suz === t ? ' class="on"' : "") + ">" + (t === "hepsi" ? "Tümü" : AG_TUR[t][0]) + "<em>" + sayi[t] + "</em></button>";
      }).join("") + "</div>";
    h += goster.length ? '<div class="kart liste">' + goster.map(function (c) {
      var t = agTur(c), ad = agAd(c), gecit = agGecit(c);
      return '<button class="satir ag-satir" data-agip="' + esc(c.ip) + '"><span class="simge s-' + (t === "diger" ? "soluk" : "bilgi") + '">' + IK[AG_TUR[t][1]] + "</span>" +
        '<div class="govde"><div class="bas"><span class="ip">' + esc(c.ip) + "</span>" + (gecit ? '<span class="ag-etiket">ağ geçidi</span>' : "") + "</div>" +
        '<div class="alt">' + esc(ad || AG_TUR[t][0]) + "</div>" +
        ((c.portlar || []).length ? '<div class="portlar">' + c.portlar.slice(0, 6).map(function (p) {
          return '<span class="port-cip' + ([80, 443, 8080, 8443, 5000, 5001, 8000].indexOf(p) >= 0 ? " web" : "") + '">' + p + "</span>";
        }).join("") + (c.portlar.length > 6 ? '<span class="port-cip">+' + (c.portlar.length - 6) + "</span>" : "") + "</div>" : "") +
        "</div>" + IK.ok.replace("<svg", '<svg class="ok-sag"') + "</button>";
    }).join("") + "</div>" : '<div class="kart bos">Bu süzgeçte cihaz yok</div>';
    h += '<div class="ag-not">Tarama telefonda yapılır, sonuç NOC\'a gönderilmez. Ping ve port yanıtı vermeyen cihazlar (ör. güvenlik duvarı açık bilgisayarlar) listede çıkmayabilir.</div>';
    yer.innerHTML = h;
    var ara = $("#agAra");
    ara.addEventListener("input", function () {
      AG.ara = ara.value; var konum = ara.selectionStart;
      agListe(not); var y = $("#agAra"); y.focus(); try { y.setSelectionRange(konum, konum); } catch (e) { /* */ }
    });
    $$("[data-agsuz]").forEach(function (x) { x.addEventListener("click", function () { AG.suz = x.dataset.agsuz; agListe(not); }); });
    $$("[data-agip]").forEach(function (x) { x.addEventListener("click", function () { agDetay(x.dataset.agip); }); });
    $("#agPaylas").addEventListener("click", function () {
      var metin = "Ağ taraması " + s.ag + " · " + new Date(s.zaman).toLocaleString("tr-TR") + "\n" + s.cihazlar.slice().sort(function (a, b) { return ipSayi(a.ip) - ipSayi(b.ip); }).map(function (c) {
        return c.ip + "\t" + (agAd(c) || AG_TUR[agTur(c)][0]) + ((c.portlar || []).length ? "\t" + c.portlar.join(",") : "");
      }).join("\n");
      if (navigator.share) navigator.share({ title: "Ağ taraması " + s.ag, text: metin }).catch(function () {});
      else kopyala(metin, "Liste kopyalandı");
    });
  }

  function kopyala(metin, mesaj) {
    var bitti = function () { serit(mesaj || "Kopyalandı"); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(metin).then(bitti, function () { eskiKopya(metin); bitti(); });
    else { eskiKopya(metin); bitti(); }
  }
  function eskiKopya(metin) {
    var t = document.createElement("textarea"); t.value = metin; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
    document.body.appendChild(t); t.select(); try { document.execCommand("copy"); } catch (e) { /* */ } t.remove();
  }

  function agDetay(ip) {
    var c = (AG.sonuc && AG.sonuc.cihazlar || []).filter(function (x) { return x.ip === ip; })[0];
    if (!c) return;
    var t = agTur(c), web = webAdresi(c);
    $("#sayfaAlt").innerHTML = '<div class="ag-detay"><div class="sa-simge s-bilgi">' + IK[AG_TUR[t][1]] + "</div><h3>" + esc(agAd(c) || c.ip) + "</h3>" +
      "<p>" + esc(AG_TUR[t][0]) + (agGecit(c) ? " · büyük olasılıkla ağ geçidi (modem)" : "") + "</p>" +
      "<dl><dt>IP adresi</dt><dd>" + esc(c.ip) + "</dd>" + (c.dns ? "<dt>DNS adı</dt><dd>" + esc(c.dns) + "</dd>" : "") +
      (c.bonjour ? "<dt>Yayınladığı ad</dt><dd>" + esc(c.bonjour) + "</dd>" : "") +
      "<dt>Ping</dt><dd>" + (c.ping ? "yanıt veriyor" : "yanıt vermiyor (portla bulundu)") + "</dd></dl>" +
      ((c.portlar || []).length ? '<div class="port-liste">' + c.portlar.map(function (p) { return "<div><span>" + esc(PORT_AD[p] || "Port") + "</span><b>" + p + "</b></div>"; }).join("") + "</div>"
        : '<p style="margin-top:0">Açık port bulunmadı.</p>') +
      '<div class="dugmeler">' + (web ? '<button class="d-ana" id="agWeb">' + IK.disari + "Web arayüzünü aç</button>" : "") +
      '<button class="d-ikinci" id="agKopya">' + IK.kopya + "IP'yi kopyala</button>" +
      '<button class="d-ikinci" id="agKapat">Kapat</button></div></div>';
    $("#perde").classList.remove("gizli");
    var kapat = function () { $("#perde").classList.add("gizli"); };
    $("#agKapat").onclick = kapat;
    $("#perde").onclick = function (e) { if (e.target.id === "perde") kapat(); };
    $("#agKopya").onclick = function () { kopyala(c.ip, c.ip + " kopyalandı"); };
    if (web) $("#agWeb").onclick = function () { kapat(); window.location.href = web; };   // uygulama dışı adres Safari'de açılır
  }

  var alarmSuzgec = "acik";
  EKRAN.alarm = function () {
    var no = cizNo;
    baslik("Alarmlar");
    Veri.alarmlar().then(function (l) {
      if (!guncel(no)) return;
      var acik = l.filter(function (a) { return !a.onay; });
      var goster = alarmSuzgec === "acik" ? acik : alarmSuzgec === "kritik" ? l.filter(function (a) { return a.seviye === "kritik"; }) : l;
      $("#altBaslik").textContent = acik.length + " onay bekliyor · sola kaydırıp onaylayın";
      $("#ekran").innerHTML =
        '<div class="parcali">' + [["acik", "Açık", acik.length], ["kritik", "Kritik", l.filter(function (a) { return a.seviye === "kritik"; }).length], ["hepsi", "Tümü", l.length]]
          .map(function (s) { return '<button data-suz="' + s[0] + '"' + (s[0] === alarmSuzgec ? ' class="on"' : "") + ">" + s[1] + "<em>" + s[2] + "</em></button>"; }).join("") + "</div>" +
        (goster.length ? '<div class="kart liste">' + goster.map(alarmSatiri).join("") + "</div>" : '<div class="kart bos">' + IK.tik + "Onay bekleyen alarm yok</div>") +
        (acik.length > 1 ? '<div style="margin-top:14px"><button class="d-ikinci" style="width:100%" id="hepsiniOnayla">Tümünü onayla (' + acik.length + ")</button></div>" : "");
      $$("[data-suz]").forEach(function (b) { b.addEventListener("click", function () { alarmSuzgec = b.dataset.suz; EKRAN.alarm(); }); });
      kaydirmaKur();
      var h = $("#hepsiniOnayla");
      if (h) h.addEventListener("click", function () {
        Veri.alarmOnayla(acik.map(function (a) { return a.anahtar; })).then(function () { serit(acik.length + " alarm onaylandı"); EKRAN.alarm(); rozetler(); });
      });
      rozetler();
    });
  };

  function kaydirmaKur() {
    $$(".kaydir").forEach(function (k) {
      if (k.classList.contains("onayli")) return;
      var yuz = $(".on-yuz", k), bx = 0, dx = 0, aktif = false;
      k.addEventListener("touchstart", function (e) { bx = e.touches[0].clientX; dx = 0; aktif = true; yuz.style.transition = "none"; }, { passive: true });
      k.addEventListener("touchmove", function (e) { if (!aktif) return; dx = Math.min(0, e.touches[0].clientX - bx); yuz.style.transform = "translateX(" + dx + "px)"; }, { passive: true });
      k.addEventListener("touchend", function () {
        aktif = false; yuz.style.transition = "";
        if (dx < -110) {
          yuz.style.transform = "translateX(-100%)";
          Veri.alarmOnayla([k.dataset.anahtar]).then(function () { rozetler(); setTimeout(function () { serit("Alarm onaylandı"); ciz(); }, 220); });
        } else yuz.style.transform = "";
      });
    });
  }

  var destekSuzgec = "acik";
  EKRAN.destek = function () {
    var no = cizNo;
    baslik("Destek");
    Veri.destek().then(function (l) {
      if (!guncel(no)) return;
      var acik = l.filter(function (d) { return d.durum === "acik"; });
      var goster = destekSuzgec === "acik" ? acik : destekSuzgec === "bekleyen" ? acik.filter(function (d) { return !d.yanit; }) : l;
      $("#altBaslik").textContent = acik.length + " açık istek";
      $("#ekran").innerHTML =
        '<div class="parcali">' + [["acik", "Açık", acik.length], ["bekleyen", "Yanıt bekleyen", acik.filter(function (d) { return !d.yanit; }).length], ["hepsi", "Tümü", l.length]]
          .map(function (s) { return '<button data-suz="' + s[0] + '"' + (s[0] === destekSuzgec ? ' class="on"' : "") + ">" + s[1] + "<em>" + s[2] + "</em></button>"; }).join("") + "</div>" +
        (goster.length ? '<div class="kart liste">' + goster.map(destekSatiri).join("") + "</div>" : '<div class="kart bos">' + IK.tik + "Bekleyen destek isteği yok</div>");
      $$("[data-suz]").forEach(function (b) { b.addEventListener("click", function () { destekSuzgec = b.dataset.suz; EKRAN.destek(); }); });
      rozetler();
    });
  };

  var HAZIR = ["Merhaba, bakıyorum 👋", "Bağlanıyorum, Alpemix kimliğinizi yazar mısınız?", "Sorun giderildi, kontrol eder misiniz?", "Bilgisayarı yeniden başlatır mısınız?", "Birazdan dönüyorum"];
  EKRAN.sohbet = function (did) {
    var no = cizNo;
    Veri.mesajlar(did).then(function (r) {
      if (!guncel(no)) return;
      var d = r.istek;
      d.okunmadi = false;
      baslik(d.kullanici, d.musteri_ad + " · " + d.bilgisayar);
      $("#sekmeler").classList.add("gizli");
      $("#ekran").classList.add("sohbet-ekrani");
      var h = '<div class="kart sohbet-bilgi"><span class="simge s-bilgi">' + IK.pc + '</span><div class="govde"><b>' + esc(d.bilgisayar) + "</b><br>#" + d.id + " · " + esc(d.konu) + "</div>" +
        '<button class="kucuk-dugme" data-pc="102">Bilgisayar</button></div>' +
        '<div class="tarih-ayrac">' + new Date(d.ts * 1000).toLocaleString("tr-TR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) + "</div>" +
        '<div class="kart ilk-istek"><small>Destek isteği · ' + esc(d.kullanici) + "</small>" + esc(d.metin) +
        (d.ekran ? '<div class="ekran-goruntusu" style="height:150px;background:linear-gradient(135deg,#1e293b,#0f172a);display:grid;place-items:center;color:var(--soluk);font-size:13px">Ekran görüntüsü · dokunun</div>' : "") + "</div>";
      var onceki = "";
      r.mesajlar.forEach(function (m) {
        var biz = m.yon === "teknik";
        h += '<div class="balon-satir ' + (biz ? "biz" : "musteri") + '" style="flex-direction:column;align-items:' + (biz ? "flex-end" : "flex-start") + '">' +
          (m.yazan !== onceki && !biz ? '<div class="yazan">' + esc(m.yazan) + "</div>" : "") +
          '<div class="balon">' + esc(m.metin) + "<small>" + new Date(m.ts * 1000).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }) + (biz ? " · " + esc(m.yazan.split(" ")[0]) : "") + "</small></div></div>";
        onceki = m.yazan;
      });
      if (d.durum === "acik") h += '<div style="text-align:center;margin:16px 0 4px"><button class="kucuk-dugme" id="cozuldu" style="background:var(--yesil-z);color:var(--yesil)">✓ Çözüldü olarak kapat</button></div>';
      $("#ekran").innerHTML = h;
      var yaz = document.createElement("div");
      yaz.className = "yazma";
      yaz.innerHTML = '<div class="hazir">' + HAZIR.map(function (t) { return "<button>" + esc(t) + "</button>"; }).join("") + "</div>" +
        '<div class="yazma-satir"><textarea rows="1" placeholder="Müşteriye yazın" id="yazi"></textarea><button class="gonder" id="gonder" aria-label="Gönder">' + IK.gonder + "</button></div>";
      document.body.appendChild(yaz);
      $$(".hazir button", yaz).forEach(function (b) { b.addEventListener("click", function () { $("#yazi").value = b.textContent; $("#yazi").focus(); }); });
      $("#gonder").addEventListener("click", function () {
        var t = $("#yazi").value.trim(); if (!t) return;
        Veri.mesajGonder(did, t).then(function () { d.yanit = 1; EKRAN.sohbet(did); setTimeout(function () { window.scrollTo(0, document.body.scrollHeight); }, 30); });
      });
      var c = $("#cozuldu");
      if (c) c.addEventListener("click", function () {
        onaySor({ simge: IK.tik, renk: "ok", baslik: "İstek kapatılsın mı?", metin: "#" + d.id + " çözüldü olarak kapatılır; müşterinin destek penceresinde de kapanır.", hedef: d.musteri_ad + " · " + d.bilgisayar, dugme: "Çözüldü olarak kapat" })
          .then(function (e) { if (e) Veri.destekKapat(did).then(function () { serit("#" + did + " kapatıldı"); geri(); }); });
      });
      $("[data-pc]").addEventListener("click", function () { git("pc", 102, true); });
      setTimeout(function () { window.scrollTo(0, document.body.scrollHeight); }, 30);
    });
  };

  EKRAN.alarmDetay = function (anahtar) {
    var no = cizNo;
    Veri.alarmlar().then(function (l) {
      if (!guncel(no)) return;
      var a = l.filter(function (x) { return x.anahtar === anahtar; })[0];
      if (!a) { geri(); return; }
      var sev = a.seviye === "kritik" ? "kritik" : "uyari";
      baslik(a.cihaz_ad, a.musteri_ad);
      var sureDk = Math.max(1, Math.round((simdi() - a.baslangic) / 60));
      var olaylar = [
        { r: "var(--" + (sev === "kritik" ? "kirmizi" : "sari") + ")", m: a.mesaj, z: once(a.baslangic) + " önce · alarm açıldı" },
        { r: "var(--silik)", m: "Telefona bildirim gönderildi", z: once(a.baslangic - 30) + " önce" },
        { r: "var(--silik)", m: "Önceki yoklama başarılı", z: once(a.baslangic + 60 * 5) + " önce" }
      ];
      if (a.onay) olaylar.unshift({ r: "var(--yesil)", m: "Onaylandı · " + esc(D.personel.ad), z: "az önce" });
      $("#ekran").innerHTML =
        '<div class="kart alarm-kart"><div class="ust-sira"><span class="simge s-' + sev + '">' + alarmSimge(a) + "</span>" +
        '<span class="cip c-' + sev + '">' + (sev === "kritik" ? "Kritik" : "Uyarı") + "</span>" + (a.onay ? '<span class="cip c-ok">Onaylandı</span>' : "") + "</div>" +
        "<h2>" + esc(a.mesaj) + "</h2><p>" + sureDk + " dakikadır sürüyor</p></div>" +
        '<div class="bolum">Ayrıntı</div><div class="kart">' +
        '<div class="bilgi-satir"><span>Cihaz</span><b>' + esc(a.cihaz_ad) + "</b></div>" +
        '<div class="bilgi-satir"><span>IP adresi</span><b>' + esc(a.cihaz_ip) + "</b></div>" +
        '<div class="bilgi-satir"><span>Müşteri</span><b>' + esc(a.musteri_ad) + "</b></div>" +
        '<div class="bilgi-satir"><span>Başlangıç</span><b>' + new Date(a.baslangic * 1000).toLocaleString("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) + "</b></div></div>" +
        '<div class="bolum">Geçmiş</div><div class="kart zaman-cizgisi">' + olaylar.map(function (o) {
          return '<div class="zc"><i style="background:' + o.r + '"></i><div>' + o.m + "<small>" + o.z + "</small></div></div>";
        }).join("") + "</div>" +
        '<div class="alt-dugmeler">' + (a.onay ? "" : '<button class="d-ana" id="adOnayla">' + IK.tik + "Alarmı onayla</button>") +
        '<button class="d-ikinci" data-musteri="' + a.musteri_id + '">Müşteriye git</button></div>';
      var b = $("#adOnayla");
      if (b) b.addEventListener("click", function () {
        Veri.alarmOnayla([a.anahtar]).then(function () { serit("Alarm onaylandı"); rozetler(); EKRAN.alarmDetay(anahtar); });
      });
    });
  };

  /* ayarlar: telefonda saklanır; bağlantı kurulunca bildirim tercihleri NOC'a da gönderilir */
  var AYAR_VARSAYILAN = { kritik: true, uyari: true, destek: true, mesaj: true, sonuc: true, sessiz: true, faceid: true };
  function ayarlar() { try { return Object.assign({}, AYAR_VARSAYILAN, JSON.parse(localStorage.getItem("noc.ayar") || "{}")); } catch (e) { return Object.assign({}, AYAR_VARSAYILAN); } }
  function ayarYaz(a) { localStorage.setItem("noc.ayar", JSON.stringify(a)); }
  function temaUygula() {
    var t = localStorage.getItem("noc.tema") || "oto";
    document.documentElement.dataset.tema = t === "oto" ? (matchMedia("(prefers-color-scheme: light)").matches ? "acik" : "koyu") : t;
  }
  matchMedia("(prefers-color-scheme: light)").addEventListener("change", temaUygula);

  EKRAN.ayarlar = function () {
    baslik("Ayarlar");
    $("#sekmeler").classList.add("gizli");
    var a = ayarlar(), tema = localStorage.getItem("noc.tema") || "oto";
    function anahtar(k, ad, alt) {
      return '<button class="satir" data-anahtar-ayar="' + k + '"><div class="govde"><div class="bas">' + ad + "</div>" + (alt ? '<div class="alt">' + alt + "</div>" : "") +
        '</div><span class="anahtar' + (a[k] ? " acik" : "") + '"></span></button>';
    }
    $("#ekran").innerHTML =
      '<div class="kart cihaz-kart"><span class="simge s-ok">' + IK.baglanti + '</span><div class="govde"><b>BROSTECH NOC merkezi</b><small>' +
      (DEMO_MOD ? "Örnek veriyle çalışıyor · henüz eşleştirilmedi" : (function (b) {
        var ic = (b.ic || []).filter(function (a) { return a !== b.adres; });
        return esc(b.adres || "") + " · bağlı" + (ic.length ? "<br>Ofis içi: " + esc(ic.join(", ")) : "") +
          (b.son && b.son !== b.adres ? "<br>Şu an: " + esc(b.son) : "");
      })(NOC.bag() || {})) + "</small></div>" +
      '<button class="kucuk-dugme" data-git-ic="eslestir">' + (DEMO_MOD ? "Eşleştir" : "Değiştir") + "</button></div>" +
      '<div class="bolum">Bildirimler</div><div class="kart liste duz ayar-liste">' +
      anahtar("kritik", "Kritik alarmlar", "Cihaz erişilemiyor, hizmet durdu") +
      anahtar("uyari", "Uyarılar", "Disk, işlemci, yedek gecikmesi") +
      anahtar("destek", "Yeni destek isteği") +
      anahtar("mesaj", "Müşteri mesajları") +
      anahtar("sonuc", "İşlem sonuçları", "Hizmet başlatma, yeniden başlatma") + "</div>" +
      '<div class="kart liste duz ayar-liste" style="margin-top:10px">' + anahtar("sessiz", "Gece sessiz", "23:00–07:00 arası yalnız kritik alarmlar sesli gelir") + "</div>" +
      '<div class="bolum">Görünüm</div><div class="parcali" style="margin-bottom:0">' + [["oto", "Otomatik"], ["acik", "Açık"], ["koyu", "Koyu"]].map(function (x) {
        return '<button data-tema="' + x[0] + '"' + (x[0] === tema ? ' class="on"' : "") + ">" + x[1] + "</button>";
      }).join("") + '</div><div class="ayar-not">Otomatik: iPhone\'un açık/koyu ayarına uyar.</div>' +
      '<div class="bolum">Güvenlik</div><div class="kart liste duz ayar-liste">' + anahtar("faceid", "Uygulamayı Face ID ile aç") +
      '<div class="satir"><div class="govde"><div class="bas">Riskli işlemlerde Face ID</div><div class="alt">Yeniden başlatma her zaman onay ister</div></div><span class="deger">Her zaman</span></div></div>' +
      '<div class="kart liste duz ayar-liste" style="margin-top:22px"><button class="satir tehlike-satir" id="ayir">Bu telefonun bağlantısını kaldır</button></div>' +
      '<div class="surum">BROSTECH NOC · sürüm 1.0 · yapay zekâ kullanmaz</div>';
    $$("[data-anahtar-ayar]").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.dataset.anahtarAyar, x = ayarlar(); x[k] = !x[k]; ayarYaz(x);
        $(".anahtar", b).classList.toggle("acik", x[k]);
        if (!DEMO_MOD && k !== "faceid") NOC.tercih({ kritik: x.kritik, uyari: x.uyari, destek: x.destek, mesaj: x.mesaj, sonuc: x.sonuc, sessiz: x.sessiz }).catch(hataGoster);
      });
    });
    $$("[data-tema]").forEach(function (b) {
      b.addEventListener("click", function () {
        localStorage.setItem("noc.tema", b.dataset.tema); temaUygula();
        $$("[data-tema]").forEach(function (x) { x.classList.toggle("on", x === b); });
      });
    });
    $("[data-git-ic]").addEventListener("click", function () { git("eslestir", null, true); });
    $("#ayir").addEventListener("click", function () {
      onaySor({ simge: IK.telefon, renk: "kritik", baslik: "Bağlantı kaldırılsın mı?", metin: "Bu telefon NOC'tan ayrılır, bildirim gelmez. Yeniden bağlanmak için yeni eşleştirme kodu gerekir.", dugme: "Bağlantıyı kaldır", tehlike: true })
        .then(function (e) { if (!e) return; (DEMO_MOD ? Promise.resolve() : NOC.cikis()).then(function () { serit("Bağlantı kaldırıldı"); git("eslestir"); }); });
    });
  };

  EKRAN.eslestir = function () {
    $("#ust").classList.add("gizli");
    $("#sekmeler").classList.add("gizli");
    $("#ekran").classList.add("eslesme-ekrani");
    var adres = localStorage.getItem("noc.adres") || "";
    $("#ekran").innerHTML = '<div class="eslesme">' +
      '<img class="logo" src="simge.png" alt="">' +
      "<h1>BROSTECH NOC'a bağlan</h1>" +
      '<p class="giris-not">Alarmlar, destek istekleri ve işlem sonuçları bu telefona bildirim olarak gelir.</p>' +
      '<div class="alan"><label for="esAdres">Merkez adresi</label><input id="esAdres" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="203.0.113.10:5543" value="' + esc(adres) + '"></div>' +
      '<div class="alan"><label>Eşleştirme kodu</label><div class="kod-kutular" id="kodKutu">' +
      [0, 1, 2, 3].map(function () { return "<span></span>"; }).join("") + "<em></em>" + [0, 1, 2, 3].map(function () { return "<span></span>"; }).join("") +
      '<input id="esKod" inputmode="numeric" autocomplete="one-time-code" maxlength="8" aria-label="Eşleştirme kodu"></div><small>Kod 10 dakika geçerlidir.</small></div>' +
      '<button class="d-ana" id="esBaglan">Bağlan</button>' +
      '<div class="yardim"><div class="bolum" style="margin-top:0">Kod nereden alınır?</div><div class="kart adimlar">' +
      '<div class="adim"><b>1</b><div>Bilgisayardan <strong>NOC paneline</strong> girin.</div></div>' +
      '<div class="adim"><b>2</b><div><strong>Ayarlar → Mobil uygulama</strong> bölümünde <strong>Kod üret</strong>\'e basın.</div></div>' +
      '<div class="adim"><b>3</b><div>Ekrandaki adresi ve 8 haneli kodu buraya yazın.</div></div></div></div></div>';
    var kutular = $$("#kodKutu span"), giris = $("#esKod");
    function kodGoster() {
      var v = giris.value.replace(/\D/g, "").slice(0, 8); giris.value = v;
      kutular.forEach(function (k, i) { k.textContent = v[i] || ""; k.classList.toggle("dolu", !!v[i]); k.classList.toggle("imlec", document.activeElement === giris && i === v.length); });
    }
    ["input", "focus", "blur"].forEach(function (o) { giris.addEventListener(o, kodGoster); });
    if (/[?&]kod=/.test(location.search)) { giris.value = location.search.match(/kod=(\d+)/)[1]; $("#esAdres").value = "203.0.113.10:5543"; }
    kodGoster();
    $("#esBaglan").addEventListener("click", function () {
      if (!/^[\w.-]+(:\d+)?$/.test($("#esAdres").value.trim())) { serit("Merkez adresini IP:port olarak yazın"); return; }
      if (giris.value.length !== 8) { serit("8 haneli kodu yazın"); return; }
      localStorage.setItem("noc.adres", $("#esAdres").value.trim());
      if (DEMO_MOD) { serit("Tarayıcıda örnek veriyle çalışıyor"); return; }
      var d = $("#esBaglan"); d.disabled = true; d.textContent = "Bağlanıyor…";
      NOC.eslestir($("#esAdres").value.trim(), giris.value).then(function (r) {
        serit(r.bio ? "Bağlandı · riskli işlemler Face ID ister" : "Bağlandı · bu telefonda Face ID yok, riskli işlemler yapılamaz");
        baslat();
      }, function (e) { d.disabled = false; d.textContent = "Bağlan"; hataGoster(e); });
    });
  };

  EKRAN.musteri = function () {
    var no = cizNo;
    baslik("Müşteriler");
    Veri.musteriler().then(function (l) {
      if (!guncel(no)) return;
      $("#altBaslik").textContent = l.length + " müşteri";
      $("#ekran").innerHTML = '<input class="ara" type="search" placeholder="Müşteri ara" id="mAra">' +
        '<div class="kart liste" id="mListe">' + l.map(musteriSatiri).join("") + "</div>";
      $("#mAra").addEventListener("input", function (e) {
        var q = e.target.value.toLocaleLowerCase("tr");
        $("#mListe").innerHTML = l.filter(function (m) { return m.ad.toLocaleLowerCase("tr").indexOf(q) >= 0; }).map(musteriSatiri).join("");
      });
    });
  };

  /* ---------------------------------------------------------------- tek kutudan arama */
  var araMetni = "";
  function sonAramalar() { try { return JSON.parse(localStorage.getItem("noc.son_ara") || "[]"); } catch (e) { return []; } }
  function aramaKaydet(q) {
    var l = sonAramalar().filter(function (x) { return x.toLocaleLowerCase("tr") !== q.toLocaleLowerCase("tr"); });
    l.unshift(q); localStorage.setItem("noc.son_ara", JSON.stringify(l.slice(0, 6)));
  }
  function araSatiri(tur, x) {
    var s2, simge, alt, veri;
    if (tur === "m") { s2 = "bilgi"; simge = IK.musteri; alt = "Müşteri"; veri = 'data-musteri="' + x.id + '"'; }
    else if (tur === "c") {
      s2 = x.durum === "down" ? "kritik" : "ok"; simge = IK[CIHAZ_SIMGE[x.tur]] || IK.sunucu;
      alt = [x.musteri_ad, x.ip, x.durum === "down" ? "erişilemiyor" : ""].filter(Boolean).join(" · "); veri = 'data-cihaz="' + x.id + '"';
    } else {
      s2 = x.canli ? "ok" : "kritik"; simge = x.tur === "sunucu" ? IK.sunucu : IK.pc;
      alt = [x.musteri_ad, x.kullanici || x.ip, x.canli ? "" : "rapor yok"].filter(Boolean).join(" · "); veri = 'data-pc="' + x.id + '"';
    }
    return '<button class="satir" ' + veri + '><span class="simge s-' + s2 + '">' + simge + "</span>" +
      '<div class="govde"><div class="bas">' + esc(x.ad) + '</div><div class="alt">' + esc(alt) + "</div></div>" +
      IK.ok.replace("<svg", '<svg class="ok-sag"') + "</button>";
  }
  EKRAN.ara = function () {
    baslik("Ara", "Müşteri, cihaz, IP, bilgisayar, kullanıcı");
    $("#ekran").innerHTML = '<input class="ara ara-buyuk" type="search" id="gAra" placeholder="Ad, IP ya da kullanıcı" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">' +
      '<div id="gSonuc"></div>';
    var kutu = $("#gAra"), zaman = null, sira = 0;
    function bos() {
      var son = sonAramalar();
      $("#gSonuc").innerHTML = son.length
        ? '<div class="bolum">Son aramalar</div><div class="cipler">' + son.map(function (q) { return '<button class="cip-dugme" data-sonara="' + esc(q) + '">' + esc(q) + "</button>"; }).join("") + "</div>"
        : '<div class="kart bos">Müşteri adı, cihaz adı, IP adresi, bilgisayar adı ya da oturum açan kullanıcıyı yazın.</div>';
      $$("[data-sonara]").forEach(function (b) { b.addEventListener("click", function () { kutu.value = b.dataset.sonara; calis(); }); });
    }
    function calis() {
      var q = kutu.value.trim(); araMetni = kutu.value;
      if (q.length < 2) { bos(); return; }
      var no = ++sira;
      $("#gSonuc").innerHTML = '<div class="kart bos">Aranıyor…</div>';
      Veri.ara(q).then(function (r) {
        if (no !== sira || !document.body.contains(kutu)) return;
        var h = "", say = r.musteriler.length + r.cihazlar.length + r.istemciler.length;
        if (r.musteriler.length) h += '<div class="bolum">Müşteriler</div><div class="kart liste">' + r.musteriler.map(function (x) { return araSatiri("m", x); }).join("") + "</div>";
        if (r.cihazlar.length) h += '<div class="bolum">Cihazlar</div><div class="kart liste">' + r.cihazlar.map(function (x) { return araSatiri("c", x); }).join("") + "</div>";
        if (r.istemciler.length) h += '<div class="bolum">Bilgisayarlar</div><div class="kart liste">' + r.istemciler.map(function (x) { return araSatiri("p", x); }).join("") + "</div>";
        $("#gSonuc").innerHTML = say ? h : '<div class="kart bos">“' + esc(q) + '” için sonuç yok</div>';
        if (say) aramaKaydet(q);
      }, function (e) { if (no === sira) { $("#gSonuc").innerHTML = ""; hataGoster(e); } });
    }
    kutu.addEventListener("input", function () { clearTimeout(zaman); zaman = setTimeout(calis, 280); });
    kutu.addEventListener("keydown", function (e) { if (e.key === "Enter") { clearTimeout(zaman); kutu.blur(); calis(); } });
    kutu.value = araMetni;
    if (araMetni.trim().length >= 2) calis(); else { bos(); setTimeout(function () { kutu.focus(); }, 80); }
  };

  var CIHAZ_SIMGE = { "switch": "sw", firewall: "kalkan", ap: "wifi", kamera: "kamera", yazici: "yazici", sunucu: "sunucu" };
  var CIHAZ_TUR = { "switch": "Switch", firewall: "Güvenlik duvarı", ap: "Kablosuz erişim", kamera: "Kamera", yazici: "Yazıcı", sunucu: "Sunucu" };
  function cihazSatiri(c) {
    var s2 = c.durum === "down" ? "kritik" : c.uyari ? "uyari" : "ok";
    var alt = c.durum === "down" ? "Erişilemiyor · " + once(c.son) + " önce" : (c.uyari ? c.uyari + " · " : "") + c.ip + " · " + String(c.gecikme).replace(".", ",") + " ms";
    return '<button class="satir" data-cihaz="' + c.id + '"><span class="simge s-' + s2 + '">' + (IK[CIHAZ_SIMGE[c.tur]] || IK.sunucu) + "</span>" +
      '<div class="govde"><div class="bas">' + esc(c.ad) + '</div><div class="alt">' + esc(alt) + "</div></div>" +
      IK.ok.replace("<svg", '<svg class="ok-sag"') + "</button>";
  }
  function pcSatiri(p) {
    var s2 = !p.canli ? "kritik" : p.sorun ? "uyari" : "ok";
    return '<button class="satir" data-pc="' + p.id + '"><span class="simge s-' + s2 + '">' + (p.tur === "sunucu" ? IK.sunucu : IK.pc) + "</span>" +
      '<div class="govde"><div class="bas">' + esc(p.ad) + '</div><div class="alt">' + (p.canli ? "İşlemci %" + p.cpu + " · Bellek %" + p.ram + (p.kullanici ? " · " + esc(p.kullanici) : "") : "Rapor yok · " + once(p.son) + " önce") + "</div></div>" +
      IK.ok.replace("<svg", '<svg class="ok-sag"') + "</button>";
  }
  var musteriSekme = {};
  EKRAN.musteriDetay = function (mid) {
    var no = cizNo;
    Promise.all([Veri.musteriler(), Veri.istemciler(mid), Veri.alarmlar(), Veri.cihazlar(mid)]).then(function (r) {
      if (!guncel(no)) return;
      var m = r[0].filter(function (x) { return x.id === mid; })[0], pcler = r[1], cihazlar = r[3].slice();
      var alarmlar = r[2].filter(function (a) { return a.musteri_id === mid && !a.onay; });
      var sinif = DURUM[m.durum] || "yok";
      var sira = { down: 0 };
      cihazlar.sort(function (a, b) { return ((a.durum === "down" ? 0 : a.uyari ? 1 : 2) - (b.durum === "down" ? 0 : b.uyari ? 1 : 2)) || a.ad.localeCompare(b.ad, "tr"); });
      pcler = pcler.slice().sort(function (a, b) { return ((!a.canli ? 0 : a.sorun ? 1 : 2) - (!b.canli ? 0 : b.sorun ? 1 : 2)); });
      var sek = musteriSekme[mid] || "cihaz";
      baslik(m.ad, m.cihaz + " cihaz" + (m.istemci ? " · " + m.istemci + " bilgisayar" : ""));
      var h = '<div class="kart baslik-kart"><div class="buyuk s-' + (sinif === "yok" ? "bilgi" : sinif) + '">' + esc(basHarf(m.ad)) + "</div>" +
        "<div><h2>" + esc(m.ad) + "</h2><p>" + (m.durum === "ok" ? "Tüm sistemler çalışıyor" : (m.alarm_kritik ? m.alarm_kritik + " kritik · " : "") + m.alarm_uyari + " uyarı") + "</p></div></div>";
      if (alarmlar.length) h += '<div class="bolum">Açık alarmlar</div><div class="kart liste">' + alarmlar.map(alarmSatiri).join("") + "</div>";
      var dc = cihazlar.filter(function (c) { return c.durum === "down"; }).length, dp = pcler.filter(function (p) { return !p.canli; }).length;
      h += '<div class="parcali" style="margin-top:22px">' +
        '<button data-msek="cihaz"' + (sek === "cihaz" ? ' class="on"' : "") + ">Cihazlar<em>" + cihazlar.length + "</em></button>" +
        '<button data-msek="pc"' + (sek === "pc" ? ' class="on"' : "") + ">Bilgisayarlar<em>" + pcler.length + "</em></button></div>";
      if (sek === "cihaz") {
        h += cihazlar.length ? '<div class="kart liste">' + cihazlar.map(cihazSatiri).join("") + "</div>" + (dc ? '<div class="ayar-not">' + dc + " cihaz erişilemiyor, listenin başında.</div>" : "")
          : '<div class="kart bos">Bu müşteride izlenen ağ cihazı yok</div>';
      } else {
        h += pcler.length ? '<div class="kart liste">' + pcler.map(pcSatiri).join("") + "</div>" + (dp ? '<div class="ayar-not">' + dp + " bilgisayar rapor göndermiyor.</div>" : "")
          : '<div class="kart bos">Bu müşteride istemci ajanı kurulu bilgisayar yok</div>';
      }
      $("#ekran").innerHTML = h;
      $$("[data-msek]").forEach(function (b) { b.addEventListener("click", function () { musteriSekme[mid] = b.dataset.msek; EKRAN.musteriDetay(mid); }); });
      kaydirmaKur();
    });
  };

  /* cihaz ayrıntısı: switch'te ön panel gibi port görünümü; porta dokununca ayrıntı ve işlemler */
  EKRAN.cihaz = function (cid) {
    var no = cizNo;
    Promise.all([Veri.cihaz(cid), Veri.portlar(cid)]).then(function (r) {
      if (!guncel(no)) return;
      var c = r[0], portlar = r[1];
      if (!c) { geri(); return; }
      var s2 = c.durum === "down" ? "kritik" : c.uyari ? "uyari" : "ok";
      baslik(c.ad, (CIHAZ_TUR[c.tur] || "Cihaz") + " · " + c.ip);
      function kutu(ad, deger, alt) { return '<div class="kart olcum"><span>' + ad + "</span><b>" + deger + "</b>" + (alt ? '<small class="olcum-alt">' + alt + "</small>" : "") + "</div>"; }
      var h = '<div class="kart baslik-kart"><div class="buyuk s-' + s2 + '">' + (IK[CIHAZ_SIMGE[c.tur]] || IK.sunucu) + "</div><div><h2>" + esc(c.ad) + "</h2><p>" +
        esc(c.model || "") + (c.uptime ? " · açık " + esc(c.uptime) : "") + "</p></div></div>";
      if (c.durum === "down") {
        h += '<div class="kart uyari-kart k">' + IK.kapali + "<div><b>Erişilemiyor</b><span>" + once(c.son) + " önce yanıt vermeyi kesti.</span></div></div>";
        if (c.bagli) h += '<div class="bolum">Bağlı olduğu port</div><div class="kart liste"><button class="satir" data-git-port="' + c.bagli.cihaz + "/" + c.bagli.port + '"><span class="simge s-kritik port-no">' + c.bagli.port +
          '</span><div class="govde"><div class="bas">' + esc(c.bagli.ad) + " · Port " + c.bagli.port + '</div><div class="alt">PoE 0 W · buradan yeniden başlatabilirsin</div></div>' + IK.ok.replace("<svg", '<svg class="ok-sag"') + "</button></div>";
      } else {
        h += '<div class="olcumler">' + kutu("Gecikme", String(c.gecikme).replace(".", ",") + "<em>ms</em>") +
          (c.port_toplam ? kutu("Portlar", c.port_acik + "<em>/" + c.port_toplam + "</em>", "açık") : kutu("Durum", "Açık")) +
          kutu(c.tur === "ap" ? "Kablosuz" : "Trafik", c.tur === "ap" ? "14<em>istemci</em>" : esc((c.trafik || "—").split(" ")[0]) + "<em>" + esc((c.trafik || "").split(" ").slice(1).join(" ")) + "</em>") + "</div>";
        if (c.uyari) h += '<div class="kart uyari-kart y" style="margin-top:10px">' + IK.uyari + "<div><b>" + esc(c.uyari) + "</b></div></div>";
        h += '<div class="bolum">Son 24 saat gecikme</div><div class="kart grafik-kart">' + kivilcim(c.kivilcim, s2 === "uyari" ? "u" : "", 340, 64) + '<div class="grafik-eksen"><span>24 sa önce</span><span>şimdi</span></div></div>';
      }
      if (portlar.length) {
        var bakir = portlar.filter(function (p) { return p.no <= 24; }), sfp = portlar.filter(function (p) { return p.no > 24; });
        function hucre(p) {
          var d = p.admin === 2 ? "kapali" : p.hata ? "hata" : p.oper === 1 ? (p.uplink ? "uplink" : "acik") : p.alias && p.alias !== "Kullanılmıyor" ? "kayip" : "bos";
          var hiz = p.admin === 2 ? "kapalı" : p.oper === 1 ? (p.hiz >= 1000 ? p.hiz / 1000 + "G" : p.hiz + "M") : "—";
          return '<button class="port p-' + d + '" data-port="' + p.no + '" aria-label="' + esc(p.ad + (p.alias ? " " + p.alias : "")) + '"><b>' + p.no + "</b><small>" + hiz + "</small>" + (p.poe ? '<i title="PoE"></i>' : "") + "</button>";
        }
        h += '<div class="bolum">Portlar<span class="bolum-sag">' + portlar.filter(function (p) { return p.oper === 1; }).length + " / " + portlar.length + ' bağlı</span></div><div class="kart on-panel">' +
          '<div class="port-izgara">' + bakir.map(hucre).join("") + "</div>" +
          (sfp.length ? '<div class="sfp-baslik">SFP</div><div class="port-izgara">' + sfp.map(hucre).join("") + "</div>" : "") + "</div>" +
          '<div class="lejant"><span><i class="p-acik"></i>Bağlı</span><span><i class="p-uplink"></i>Ana bağlantı</span><span><i class="p-hata"></i>Hata</span><span><i class="p-kapali"></i>Kapalı</span><span><i class="p-kayip"></i>Bağlantı yok</span><span><i class="p-bos"></i>Boş</span><span><i class="poe-n"></i>PoE</span></div>';
        var dikkat = portlar.filter(function (p) { return p.hata || p.admin === 2 || (p.poe === 0 && p.alias); });
        if (dikkat.length) h += '<div class="bolum">Dikkat isteyen portlar</div><div class="kart liste">' + dikkat.map(function (p) {
          var d = p.hata ? ["uyari", "Hata artışı · " + p.hiz + " Mb/sn'ye düşmüş"] : p.admin === 2 ? ["bilgi", "Elle kapatılmış"] : ["kritik", "Bağlı cihaz yanıt vermiyor · PoE 0 W"];
          return '<button class="satir" data-port="' + p.no + '"><span class="simge s-' + d[0] + ' port-no">' + p.no + '</span><div class="govde"><div class="bas">' + esc(p.alias || p.ad) + '</div><div class="alt">' + d[1] + "</div></div>" + IK.ok.replace("<svg", '<svg class="ok-sag"') + "</button>";
        }).join("") + "</div>";
      }
      $("#ekran").innerHTML = h;
      $$("[data-git-port]").forEach(function (b) {
        b.addEventListener("click", function () { var x = b.dataset.gitPort.split("/"); git("cihaz", +x[0], true); setTimeout(function () { var q = $('[data-port="' + x[1] + '"]'); if (q) q.click(); }, 150); });
      });
      $$("[data-port]").forEach(function (b) { b.addEventListener("click", function () { portAc(c, portlar.filter(function (p) { return p.no === +b.dataset.port; })[0]); }); });
    });
  };

  function portAc(c, p) {
    var durum = p.admin === 2 ? ["c-soluk", "Kapatılmış"] : p.hata ? ["c-uyari", "Hata var"] : p.oper === 1 ? ["c-ok", "Bağlı"] : p.alias ? ["c-kritik", "Bağlantı yok"] : ["c-soluk", "Boş"];
    var satirlar = [["Hız", p.oper === 1 ? p.hiz + " Mb/sn" : "—"], ["Kullanım", p.kul != null ? "%" + p.kul : "—"], ["Bağlı cihaz (MAC)", p.mac ? p.mac + " adres" : "—"]];
    if (p.poe != null) satirlar.splice(1, 0, ["PoE gücü", String(p.poe).replace(".", ",") + " W"]);
    var islem = "";
    if (p.uplink) islem = '<div class="kart koruma">' + IK.kalkan + "<span>Ana bağlantı portu. Kapatılırsa switch'e erişim kopar; telefondan kapatılamaz.</span></div>";
    else {
      if (p.poe != null) islem += '<button class="d-ana" data-pis="poe_reset">' + IK.simsek + "PoE'yi yeniden başlat</button>";
      islem += p.admin === 2 ? '<button class="d-ikinci" data-pis="ac">Portu aç</button>' : '<button class="d-ikinci kirmizi-yazi" data-pis="kapat">Portu kapat</button>';
    }
    $("#sayfaAlt").innerHTML = '<div class="port-bas"><span class="port-buyuk">' + p.no + "</span><div><h3 style=\"text-align:left\">" + esc(p.alias || p.ad) + "</h3><p style=\"text-align:left;margin-top:2px\">" + esc(c.ad) + " · " + esc(p.ad) + "</p></div>" +
      '<span class="cip ' + durum[0] + '" style="margin-left:auto">' + durum[1] + "</span></div>" +
      '<div class="kart" style="margin-top:14px">' + satirlar.map(function (x) { return '<div class="bilgi-satir"><span>' + x[0] + "</span><b>" + x[1] + "</b></div>"; }).join("") + "</div>" +
      '<div class="dugmeler">' + islem + '<button class="d-ikinci" id="portKapat">Kapat</button></div>';
    $("#perde").classList.remove("gizli");
    function kapat() { $("#perde").classList.add("gizli"); }
    $("#portKapat").onclick = kapat;
    $("#perde").onclick = function (e) { if (e.target.id === "perde") kapat(); };
    $$("[data-pis]", $("#sayfaAlt")).forEach(function (b) {
      b.onclick = function () {
        var i = b.dataset.pis;
        var t = {
          poe_reset: { simge: IK.simsek, renk: "uyari", baslik: "PoE yeniden başlatılsın mı?", metin: (p.alias || p.ad) + " birkaç saniye elektriksiz kalıp yeniden açılır. Kamera ve erişim noktalarını kurtarmanın en hızlı yolu.", dugme: "Yeniden başlat" },
          kapat: { simge: IK.iptal, renk: "kritik", baslik: "Port kapatılsın mı?", metin: (p.alias || p.ad) + " ağdan tamamen ayrılır; siz açana kadar kapalı kalır.", dugme: "Portu kapat", tehlike: true, faceid: true },
          ac: { simge: IK.oynat, renk: "ok", baslik: "Port açılsın mı?", metin: (p.alias || p.ad) + " yeniden ağa bağlanır.", dugme: "Portu aç" }
        }[i];
        t.hedef = c.ad + " · " + p.ad;
        onaySor(t).then(function (e) {
          if (!e) return;
          Veri.portIslem(c.id, p.no, i).then(function () { serit(i === "poe_reset" ? "PoE yeniden başlatıldı · cihaz 1-2 dakikada açılır" : i === "kapat" ? "Port kapatıldı" : "Port açıldı"); ciz(); });
        });
      };
    });
  }

  EKRAN.pc = function (iid) {
    var no = cizNo;
    Veri.istemci(iid).then(function (p) {
      if (!guncel(no)) return;
      baslik(p.ad, p.musteri_ad + " · " + p.ip);
      function olcum(ad, v) { var s = v >= 90 ? "k" : v >= 75 ? "y" : ""; return '<div class="kart olcum"><span>' + ad + "</span><b>%" + v + '</b><div class="cubuk"><i class="' + s + '" style="width:' + v + '%"></i></div></div>'; }
      var h = '<div class="kart baslik-kart"><div class="buyuk s-bilgi">' + (p.tur === "sunucu" ? IK.sunucu : IK.pc) + "</div><div><h2>" + esc(p.ad) + "</h2><p>" + esc(p.isletim) + " · açık " + esc(p.acik_kalma) + "</p></div></div>" +
        '<div class="olcumler">' + olcum("İşlemci", p.cpu) + olcum("Bellek", p.ram) + olcum("Disk", p.disk) + "</div>";
      if (p.sorunlar.length) h += '<div class="bolum">Sorunlar</div><div class="kart">' + p.sorunlar.map(function (s) { return '<div class="sorun"><span class="nokta n-' + (s.s === "kritik" ? "kritik" : "uyari") + '"></span>' + esc(s.m) + "</div>"; }).join("") + "</div>";
      h += '<div class="bolum">İşlemler</div><div class="islemler">';
      p.gruplar.forEach(function (g) {
        var yedek = g.tur === "Acronis";
        if (g.duran.length) h += '<button class="kart islem" data-islem="baslat" data-tur="' + g.tur + '"><span class="simge ' + (yedek ? "s-mor" : "s-ok") + '">' + (yedek ? IK.yedek : IK.oynat) + "</span>" +
          '<div class="govde"><div class="bas">' + (yedek ? "Yedekleme hizmetlerini başlat" : "Duran Logo hizmetlerini başlat") + '</div><div class="alt">' + esc(g.duran.join(", ")) + "</div></div>" + IK.ok.replace("<svg", '<svg class="ok-sag"') + "</button>";
        if (!yedek && g.calisan.length) h += '<button class="kart islem" data-islem="yeniden" data-tur="Logo"><span class="simge s-bilgi">' + IK.yenile + "</span>" +
          '<div class="govde"><div class="bas">Logo hizmetlerini yeniden başlat</div><div class="alt">' + g.calisan.length + " çalışan hizmet · kullanıcılar kısa süre kopabilir</div></div>" + IK.ok.replace("<svg", '<svg class="ok-sag"') + "</button>";
      });
      h += '<button class="kart islem tehlike" data-islem="restart"><span class="simge s-kritik">' + IK.guc + '</span><div class="govde"><div class="bas">Yeniden başlat</div><div class="alt">60 sn sonra · kullanıcıya uyarı gösterilir</div></div>' + IK.ok.replace("<svg", '<svg class="ok-sag"') + "</button>" +
        '<button class="kart islem" data-islem="iptal"><span class="simge s-uyari">' + IK.iptal + '</span><div class="govde"><div class="bas">Yeniden başlatmayı iptal et</div><div class="alt">Zamanlanmış yeniden başlatmayı durdurur</div></div>' + IK.ok.replace("<svg", '<svg class="ok-sag"') + "</button></div>";
      $("#ekran").innerHTML = h;
      $$("[data-islem]").forEach(function (b) {
        b.addEventListener("click", function () {
          var i = b.dataset.islem, g = p.gruplar.filter(function (x) { return x.tur === b.dataset.tur; })[0];
          var t = {
            baslat: { simge: b.dataset.tur === "Acronis" ? IK.yedek : IK.oynat, renk: b.dataset.tur === "Acronis" ? "mor" : "ok", baslik: b.dataset.tur === "Acronis" ? "Yedekleme hizmetleri başlatılsın mı?" : "Logo hizmetleri başlatılsın mı?", metin: g && g.duran.join(", "), dugme: "Başlat" },
            yeniden: { simge: IK.yenile, renk: "bilgi", baslik: "Logo hizmetleri yeniden başlatılsın mı?", metin: "Logo kullanıcıları birkaç saniye bağlantısını kaybedebilir.", dugme: "Yeniden başlat" },
            restart: { simge: IK.guc, renk: "kritik", baslik: p.ad + " yeniden başlatılsın mı?", metin: "Kullanıcıya “1 dakika içinde yeniden başlatılacak, çalışmanızı kaydedin” uyarısı gösterilir.", dugme: "Yeniden başlat", tehlike: true, faceid: true },
            iptal: { simge: IK.iptal, renk: "uyari", baslik: "Zamanlanmış yeniden başlatma iptal edilsin mi?", dugme: "İptal et" }
          }[i];
          t.hedef = p.musteri_ad + " · " + p.ad;
          onaySor(t).then(function (e) {
            if (!e) return;
            Veri.komut(iid, i, b.dataset.tur).then(function () { serit("Gönderildi · ajan bir dakika içinde uygular, sonuç bildirim olarak gelecek"); }, hataGoster);
          });
        });
      });
    });
  };

  /* ---------------------------------------------------------------- olay yönlendirme */
  document.addEventListener("click", function (e) {
    var o = e.target.closest("[data-onayla]");
    if (o) {
      e.stopPropagation();
      var k = o.dataset.onayla, satir = o.closest(".kaydir");
      if (satir) { $(".on-yuz", satir).style.transform = "translateX(-100%)"; }
      Veri.alarmOnayla([k]).then(function () { rozetler(); setTimeout(function () { serit("Alarm onaylandı"); ciz(); }, 220); });
      return;
    }
    var al = e.target.closest("[data-alarm]");
    if (al && !al.closest(".sayfa-alt")) { git("alarmDetay", al.dataset.alarm, true); return; }
    var cz = e.target.closest("[data-cihaz]");
    if (cz && !cz.closest(".sayfa-alt")) { git("cihaz", +cz.dataset.cihaz, true); return; }
    var t = e.target.closest("[data-git],[data-musteri],[data-destek],[data-pc]");
    if (!t || t.closest(".sayfa-alt")) return;
    if (t.dataset.git) { $$("#sekmeler button").forEach(function (x) { x.classList.toggle("on", x.dataset.s === t.dataset.git); }); git(t.dataset.git); }
    else if (t.dataset.musteri) git("musteriDetay", +t.dataset.musteri, true);
    else if (t.dataset.destek) git("sohbet", +t.dataset.destek, true);
    else if (t.dataset.pc && !t.id) git("pc", +t.dataset.pc, true);
  });

  /* ---------------------------------------------------------------- onay sayfası ve şerit */
  function onaySor(o) {
    return new Promise(function (coz) {
      $("#sayfaAlt").innerHTML = '<div class="sa-simge s-' + o.renk + '">' + o.simge + "</div><h3>" + esc(o.baslik) + "</h3>" + (o.metin ? "<p>" + esc(o.metin) + "</p>" : "") +
        (o.hedef ? '<div class="kart hedef"><span class="simge s-bilgi" style="width:28px;height:28px">' + IK.musteri + "</span>" + esc(o.hedef) + "</div>" : "") +
        '<div class="dugmeler"><button class="d-ana' + (o.tehlike ? " tehlike" : "") + '" id="saEvet">' + (o.faceid ? IK.yuz : "") + esc(o.dugme) + '</button><button class="d-ikinci" id="saHayir">Vazgeç</button></div>';
      $("#perde").classList.remove("gizli");
      function kapat(s) { $("#perde").classList.add("gizli"); coz(s); }
      $("#saEvet").onclick = function () { kapat(true); };
      $("#saHayir").onclick = function () { kapat(false); };
      $("#perde").onclick = function (e) { if (e.target.id === "perde") kapat(false); };
    });
  }
  var seritZaman;
  function serit(m) {
    var s = $("#serit");
    s.innerHTML = IK.tik + "<span>" + esc(m) + "</span>";
    s.classList.remove("gizli");
    clearTimeout(seritZaman); seritZaman = setTimeout(function () { s.classList.add("gizli"); }, 3200);
  }

  function hataGoster(e) {
    var m = (e && e.message) || "Bir sorun oluştu";
    if (m === "Vazgeçildi") return;
    serit(m);
    $("#serit").classList.add("hata"); setTimeout(function () { $("#serit").classList.remove("hata"); }, 3400);
  }
  /* bildirime dokununca ilgili ekran */
  function hedefAc(h, ey) {
    ey = ey || {};
    var ek = ey.ek || {};
    if (ey.id === "hizmet" && ek.hizmet) h = "pc/" + ek.hizmet.iid;
    var a = String(h || "").split("/");
    if (a[0] === "sohbet") { sekme = "destek"; sekmeSec("destek"); git("destek"); git("sohbet", +a[1], true); }
    else if (a[0] === "pc") { sekme = "musteri"; sekmeSec("musteri"); git("musteri"); git("pc", +a[1], true); }
    else { sekme = "alarm"; sekmeSec("alarm"); git("alarm"); }
    bildirimEylemi(ey, ek);
  }
  /* bildirimi basılı tutunca seçilen düğme: işlem yine imzalı istekle (hizmette Face ID ile) yapılır */
  function bildirimEylemi(ey, ek) {
    var bitti = function (m) { serit(m); rozetler(); ciz(); };
    if (ey.id === "onayla") {
      Veri.alarmBulOnayla(ek).then(function (n) { bitti(n ? (n > 1 ? n + " alarm onaylandı" : "Alarm onaylandı") : "Alarm zaten onaylanmış ya da kapanmış"); }, hataGoster);
    } else if (ey.id === "hepsini_onayla") {
      Veri.hepsiniOnayla().then(function () { bitti("Tüm alarmlar onaylandı"); }, hataGoster);
    } else if (ey.id === "hizmet" && ek.hizmet) {
      Veri.hizmetBaslat(ek.hizmet).then(function () { serit((ek.hizmet.gor || ek.hizmet.ad) + " başlatılıyor · sonuç bildirim olarak gelecek"); }, hataGoster);
    } else if (ey.id === "yanitla" && ek.did && String(ey.girdi || "").trim()) {
      Veri.mesajGonder(ek.did, String(ey.girdi).trim()).then(function () { bitti("Yanıt gönderildi"); }, hataGoster);
    }
  }
  var kilitZaman = 0;
  function kilitAc() {
    if (DEMO_MOD || !ayarlar().faceid) return Promise.resolve(true);
    document.body.classList.add("kilitli");
    return NOC.kilit().then(function (t) { if (t) document.body.classList.remove("kilitli"); return t; });
  }
  function baslat() {
    sekme = "durum"; sekmeSec("durum"); git("durum"); rozetler();
    NOC.bildirimKur(hedefAc);
    NOC.adresTazele();
    NOC.tercih((function (x) { return { kritik: x.kritik, uyari: x.uyari, destek: x.destek, mesaj: x.mesaj, sonuc: x.sonuc, sessiz: x.sessiz }; })(ayarlar())).catch(function () {});
  }

  /* ---------------------------------------------------------------- başlat */
  if (/[?&]tema=(acik|koyu)/.test(location.search)) localStorage.setItem("noc.tema", location.search.match(/tema=(acik|koyu)/)[1]);
  temaUygula();
  function sekmeSec(ad) { $$("#sekmeler button").forEach(function (x) { x.classList.toggle("on", x.dataset.s === ad); }); }
  var ilk = (location.hash || "#durum").slice(1).split("/");
  if (!DEMO_MOD) {
    window.addEventListener("noc-eslesme-yok", function () { git("eslestir"); });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { kilitZaman = Date.now(); return; }
      if (kilitZaman && Date.now() - kilitZaman > 180000) kilitAc();            // 3 dk'dan uzun arka planda kaldıysa
      if (NOC.bagli() && yigin.length && yigin[yigin.length - 1].ad !== "eslestir") { ciz(); rozetler(); }   // dönünce tazele
    });
    if (!NOC.bagli()) git("eslestir");
    else kilitAc().then(function () { baslat(); });
  }
  else if (ilk[0] === "sohbet") { sekmeSec("destek"); git("destek"); git("sohbet", +ilk[1], true); }
  else if (ilk[0] === "pc") { sekmeSec("musteri"); git("musteri"); git("musteriDetay", 7, true); git("pc", +ilk[1], true); }
  else if (ilk[0] === "musteriDetay") { git("musteri"); git("musteriDetay", +ilk[1], true); }
  else if (ilk[0] === "cihaz") { sekmeSec("musteri"); git("musteri"); git("musteriDetay", 7, true); git("cihaz", +ilk[1], true); if (ilk[2]) setTimeout(function () { $('[data-port="' + ilk[2] + '"]').click(); }, 250); }
  else if (ilk[0] === "cihazlar") { sekmeSec("musteri"); git("musteri"); git("musteriDetay", 7, true); }
  else if (ilk[0] === "ayarlar") { git("durum"); git("ayarlar", null, true); }
  else if (ilk[0] === "eslestir") { git("eslestir"); }
  else if (ilk[0] === "alarmDetay") { sekmeSec("alarm"); git("alarm"); git("alarmDetay", decodeURIComponent(ilk[1]), true); }
  else if (ilk[0] === "onay") { sekmeSec("musteri"); git("musteri"); git("pc", 102, true); setTimeout(function () { $('[data-islem="restart"]').click(); }, 200); }
  else { sekme = ilk[0] in BASLIK ? ilk[0] : "durum"; $$("#sekmeler button").forEach(function (x) { x.classList.toggle("on", x.dataset.s === sekme); }); git(sekme); }
  if (DEMO_MOD) rozetler();
  if (DEMO_MOD) { $("#canli").classList.add("ornek"); $("#canli span").textContent = "Örnek veri"; }
})();
