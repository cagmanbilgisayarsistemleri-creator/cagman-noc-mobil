/* BROSTECH NOC — merkez bağlantısı (yalnız iPhone uygulamasında; tarayıcıda örnek veri kullanılır).

   Güvenlik:
   - Bağlantı yalnız eşleşirken kaydedilen sunucu anahtarına (SPKI parmak izi) yapılır; başka sertifika reddedilir.
   - Her istek, telefonun anahtarlığında duran cihaz gizlisiyle iPhone tarafında HMAC-SHA256 imzalanır (zaman + tek kullanımlık nonce);
     gizli web katmanına verilmez.
   - Riskli işlemler ayrıca iPhone'un güvenli çipindeki Face ID anahtarıyla imzalanır; merkez bu imza olmadan işlemi yapmaz.
   Bu dosyada sunucu adresi, şifre ya da anahtar YOKTUR; hepsi eşleşmede telefona yazılır. */
(function () {
  "use strict";
  var C = window.Capacitor;
  var yerli = !!(C && C.isNativePlatform && C.isNativePlatform());
  var K = yerli ? C.Plugins.Kanal : null;
  var BAG = "noc.bag";                 // {adres, cihaz, iz} — gizli değil; gizli anahtarlıkta
  var ben = null;

  function bag() { try { return JSON.parse(localStorage.getItem(BAG) || "null"); } catch (e) { return null; } }
  function hata(m, kod) { var e = new Error(m); e.kod = kod; return e; }

  /* Bir isteği imzaya hazırla (imza iPhone'da, anahtarlıktaki gizliyle): {yontem, yol, govde, kanonik, basliklar} */
  function hazirla(yontem, yol, veri) {
    var b = bag();
    if (!b) return Promise.reject(hata("Bu telefon eşleşmemiş", "eslesme_yok"));
    var govde = veri == null ? "" : JSON.stringify(veri);
    return K.imzala({ yontem: yontem, yol: "/m/v1" + yol, govde: govde, cihaz: String(b.cihaz) }).then(function (r) {
      return { yontem: yontem, yol: yol, govde: govde, kanonik: r.kanonik, basliklar: r.basliklar };
    }, function (e) { if (e && e.code === "eslesme_yok") { birak(); } throw hata("Bu telefon eşleşmemiş", "eslesme_yok"); });
  }

  /* Denenecek adresler: en son çalışan önce, sonra dış adres, sonra ofis içi adresler.
     Ofiste modem dış IP'ye içeriden dönmüyorsa iç adres kullanılır. Hepsinde aynı sertifika sabitlemesi geçerlidir. */
  function adresler(b) {
    var l = [];
    [b.son, b.adres].concat(b.ic || []).forEach(function (a) { if (a && l.indexOf(a) < 0) l.push(a); });
    return l;
  }
  function adresDene(h, b, liste, i, sayac) {
    sayac = sayac || 0;
    var adres = liste[i];
    return K.istek({ url: "https://" + adres + "/m/v1" + h.yol, method: h.yontem, headers: h.basliklar,
      body: h.yontem === "GET" ? undefined : h.govde, pin: b.iz, zamanAsimi: liste.length > 1 ? 8 : 30 })
      .then(function (r) {
        if (adres !== b.son) { var g = bag(); if (g) { g.son = adres; localStorage.setItem(BAG, JSON.stringify(g)); } }
        return r;
      }, function (e) {
        var kimlik = e && e.code === "kimlik";
        // Bizim sunucuya ulaşıldıysa (TLS el sıkışması oldu, kimlik doğru) aynı imzalı isteği başka adrese tekrar gönderme
        var ulasti = !kimlik && e && e.data && e.data.soruldu && e.data.iz === b.iz;
        if (!ulasti && i + 1 < liste.length) return adresDene(h, b, liste, i + 1, sayac + (kimlik ? 1 : 0));
        if (kimlik || sayac) throw hata("Sunucu kimliği beklenenden farklı. Güvenlik için bağlanılmadı.", "kimlik");
        throw hata("Merkeze ulaşılamadı. İnternet bağlantısını ve merkez adresini kontrol edin.", "ag");
      });
  }
  /* Merkezin bildirdiği ofis içi adresleri sakla (eşleşmeden sonra değişmiş olabilir) */
  function icKaydet(l) {
    if (!Array.isArray(l)) return;
    var g = bag(); if (!g) return;
    g.ic = l.filter(function (a) { return /^[0-9.]+:[0-9]+$/.test(a); }).slice(0, 4);
    localStorage.setItem(BAG, JSON.stringify(g));
  }
  function adresTazele() { return api("GET", "/ben").then(function (j) { ben = j; icKaydet(j.ic_adresler); }).catch(function () {}); }

  function gonder(h) {
    var b = bag();
    return adresDene(h, b, adresler(b), 0, 0)
      .then(function (r) {
        var j = {};
        try { j = r.govde ? JSON.parse(r.govde) : {}; } catch (x) { j = {}; }
        if (r.durum >= 200 && r.durum < 300) return j;
        if (r.durum === 401 && j.eslesme_yok) { birak(); throw hata(j.hata || "Bu telefonun bağlantısı kaldırılmış", "eslesme_yok"); }
        if (r.durum === 401 && j.saat) throw hata("Telefonun saati yanlış. Ayarlar → Genel → Tarih ve Saat → Otomatik.", "saat");
        throw hata(j.hata || j.onay || ("Merkez yanıtı: " + r.durum), r.durum === 428 ? "bio" : r.durum === 409 ? "onay" : "sunucu");
      });
  }

  /* Face ID ile imzala: birden çok istek tek onayla. */
  function bioImzala(hazirlar, neden) {
    return K.bioImzala({ mesajlar: hazirlar.map(function (h) { return h.kanonik; }), neden: neden || "İşlemi onaylayın" })
      .then(function (r) { hazirlar.forEach(function (h, i) { h.basliklar["X-Bio"] = r.imzalar[i]; }); return hazirlar; })
      .catch(function (e) { throw hata(e && e.code === "vazgecildi" ? "Vazgeçildi" : (e && e.message) || "Face ID doğrulanamadı", "vazgecildi"); });
  }

  /* api: istek; Face ID gerekirse (428) bir kez Face ID ile imzalayıp yeniden dener. */
  function api(yontem, yol, veri, neden) {
    return hazirla(yontem, yol, veri).then(gonder).catch(function (e) {
      if (e.kod !== "bio") throw e;
      return hazirla(yontem, yol, veri).then(function (h) { return bioImzala([h], neden); }).then(function (l) { return gonder(l[0]); });
    });
  }
  /* toplu: hepsi Face ID ile, tek onay */
  function toplu(liste, neden) {
    return Promise.all(liste.map(function (x) { return hazirla(x[0], x[1], x[2]); }))
      .then(function (l) { return bioImzala(l, neden); })
      .then(function (l) { return l.reduce(function (p, h) { return p.then(function (s) { return gonder(h).then(function (j) { s.push(j); return s; }); }); }, Promise.resolve([])); });
  }

  function birak() {
    localStorage.removeItem(BAG);
    ben = null;
    if (K) K.gizliSil({ ad: "gizli", bio: true });
    window.dispatchEvent(new Event("noc-eslesme-yok"));
  }

  /* ---------------------------------------------------------------- eşleştirme */
  function eslestir(adres, kod) {
    adres = adres.trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    var bio = "";
    return K.bioAnahtar().then(function (r) { bio = r.acik; }, function () { bio = ""; })
      .then(function () {
        return K.istek({ url: "https://" + adres + "/m/v1/eslestir", method: "POST", pin: "*", zamanAsimi: 20,
          headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kod: kod, ad: "iPhone", bio_anahtar: bio }) });
      })
      .catch(function (e) { if (e && e.kod) throw e; throw hata("Merkeze ulaşılamadı. Adresi ve modemdeki port yönlendirmesini kontrol edin.", "ag"); })
      .then(function (r) {
        var j = {};
        try { j = JSON.parse(r.govde || "{}"); } catch (x) { j = {}; }
        if (r.durum !== 200) throw hata(j.hata || ("Merkez yanıtı: " + r.durum), "sunucu");
        // Sunucunun beyan ettiği anahtar, bağlantıda gördüğümüz anahtarla aynı olmalı (araya giren yok)
        if (!r.iz || r.iz !== j.parmak_izi) throw hata("Sunucu kimliği doğrulanamadı. Güvenlik için eşleşme yapılmadı.", "kimlik");
        return K.gizliYaz({ ad: "gizli", deger: j.gizli }).then(function () {
          localStorage.setItem(BAG, JSON.stringify({ adres: adres, cihaz: j.cihaz, iz: j.parmak_izi, bio: !!j.bio, son: adres,
            ic: (j.ic_adresler || []).filter(function (a) { return /^[0-9.]+:[0-9]+$/.test(a); }).slice(0, 4) }));
          return { bio: !!j.bio };
        });
      });
  }

  function cikis() {
    return api("POST", "/cikis", {}).catch(function () {}).then(birak);
  }

  /* ---------------------------------------------------------------- bildirim */
  var bildirimDinleyici = null;
  function bildirimKur(ac) {
    var P = C && C.Plugins.PushNotifications;
    if (!P || !bag()) return;
    bildirimDinleyici = ac;
    P.removeAllListeners().then(function () {
      P.addListener("registration", function (t) { api("POST", "/push", { token: t.value, ortam: "production" }).catch(function () {}); });
      P.addListener("pushNotificationActionPerformed", function (e) {
        var d = (e && e.notification && e.notification.data) || {};
        var ek = d.ek;
        if (typeof ek === "string") { try { ek = JSON.parse(ek); } catch (x) { ek = {}; } }
        if (bildirimDinleyici) bildirimDinleyici(String(d.hedef || ""), { id: e.actionId, girdi: e.inputValue, ek: ek || {} });
      });
      return P.requestPermissions();
    }).then(function (izin) { if (izin && izin.receive === "granted") P.register(); }).catch(function () {});
  }
  function tercih(t) { return api("POST", "/tercih", t); }

  /* Bulunulan Wi-Fi ağını tarama (telefonda yapılır, NOC'a gitmez) */
  function agBilgi() {
    return K.agBilgi().catch(function (e) { throw hata((e && e.message) || "Wi-Fi bilgisi alınamadı", (e && e.code) || "wifi"); });
  }
  function agTara(ilerle) {
    var dinleyici = null;
    var birak = function () { if (dinleyici && dinleyici.remove) dinleyici.remove(); };
    return Promise.resolve(K.addListener("agTarama", function (e) { if (ilerle) ilerle(e.yuzde, e.asama); }))
      .then(function (h) { dinleyici = h; return K.agTara(); })
      .then(function (r) { birak(); return r; }, function (e) { birak(); throw hata((e && e.message) || "Tarama yapılamadı", (e && e.code) || "tarama"); });
  }

  function kilit() {
    return K.bioDogrula({ neden: "BROSTECH NOC'u açın" }).then(function (r) { return !!r.tamam; }, function () { return false; });
  }

  /* ---------------------------------------------------------------- NOC verisini ekran biçimine çevir */
  var onbellek = { musteri: {}, destek: [], istemci: {} };
  var simdi = function () { return Math.floor(Date.now() / 1000); };
  function sure(sn) {
    if (!sn || sn < 0) return "";
    var g = Math.floor(sn / 86400), s = Math.floor(sn / 3600);
    return g >= 1 ? g + " gün" : s >= 1 ? s + " sa" : Math.max(1, Math.floor(sn / 60)) + " dk";
  }
  function bps(v) {
    if (v == null) return "—";
    return v >= 1e9 ? (v / 1e9).toFixed(1) + " Gb/sn" : v >= 1e6 ? Math.round(v / 1e6) + " Mb/sn" : v >= 1e3 ? Math.round(v / 1e3) + " kb/sn" : Math.round(v) + " b/sn";
  }
  function musteri(m) {
    onbellek.musteri[m.id] = m.ad;
    return { id: m.id, ad: m.ad, durum: m.durum, cihaz: m.cihaz || 0, kritik_cihaz: m.kritik_cihaz || 0, uyari: m.uyari || 0,
      alarm_kritik: m.alarm_kritik || 0, alarm_uyari: m.alarm_uyari || 0, istemci: m.istemci || null, kivilcim: m.kivilcim || [],
      son_olay: m.son_olay || null, konum: m.konum || "" };
  }
  function destekSatir(d) {
    var kim = String(d.kullanici || "").split("\\").pop();
    return { id: d.id, durum: d.durum, musteri_ad: d.musteri_ad || "—", musteri_id: d.musteri_id, istemci_id: d.istemci_id,
      bilgisayar: d.bilgisayar || "", kullanici: kim, konu: d.konu || String(d.metin || "").split("\n")[0].slice(0, 70),
      metin: d.metin || "", ts: d.ts, son_ts: d.son_ts || d.ts, yanit: d.ilk_yanit_ts ? 1 : 0, ekran: false,
      okunmadi: d.durum === "acik" && d.son_yon !== "teknik", telefon: d.telefon || "", alpemix: d.alpemix || "" };
  }
  function cihazDurum(d) { return d === "acik" ? "up" : d === "kapali" ? "down" : d === "bakim" ? "bakim" : "bilinmiyor"; }
  function cihazSatir(c) {
    var a = c.alarm || {};
    return { id: c.id, ad: c.ad, tur: c.tur, ip: c.ip, durum: cihazDurum(c.durum), gecikme: c.gecikme, model: c.model || c.uretici || "",
      uptime: c.uptime ? sure(c.uptime) : "", port_acik: c.port_acik, port_toplam: c.port_toplam,
      trafik: c.in_bps != null || c.out_bps != null ? bps((c.in_bps || 0) + (c.out_bps || 0)) : "", kivilcim: [],
      uyari: a.mesaj || c.hata || "" };
  }
  function kritikTur(h) {
    var m = (String(h.ad || "") + " " + String(h.gor || "")).toLowerCase();
    if (m.indexOf("narbulut") >= 0) return "Narbulut";
    if (m.indexOf("acronis") >= 0 || ["aakore", "MMS", "AcrSch2Svc"].indexOf(h.ad) >= 0) return "Acronis";
    return /(^|[^a-z0-9ğüşıöç])logo/.test(m) ? "Logo" : "Kritik";
  }
  function fiziksel(a) {
    return [6, 62, 69, 117].indexOf(a.tip) >= 0 && !/vlan|loop|cpu|trk|lag|port-channel|bridge|null/i.test(a.ad || "");
  }

  var veri = {
    /* Durum panosu ekleri: hepsi ayrı ayrı; biri gelmezse o bölüm gösterilmez */
    panoEk: function () {
      var bos = function () { return null; };
      return Promise.all([
        api("GET", "/api/destek/istemciler").catch(bos),
        api("GET", "/api/sureler").catch(bos),
        api("GET", "/api/olaylar?limit=12").catch(bos)
      ]).then(function (r) {
        var pc = null;
        if (r[0] && r[0].firmalar) {
          pc = [];
          r[0].firmalar.forEach(function (f) {
            (f.bilgisayarlar || []).forEach(function (b) {
              pc.push({ id: b.id, ad: b.ad, musteri_ad: f.ad, sunucu: b.tur === "sunucu", canli: !!b.cevrimici, son: b.son,
                        disk: b.disk, sorun: !!b.sorun, kullanici: b.kullanici });
            });
          });
        }
        var sure = r[1] && r[1].sureler ? r[1].sureler.filter(function (x) { return x.kalan != null && x.kalan <= 30; }).map(function (x) {
          return { ad: x.ad || x.hedef || x.tur_ad, tur: x.tur_ad || x.tur, musteri_ad: x.musteri_ad || "", kalan: x.kalan };
        }) : null;
        var olay = r[2] && r[2].olaylar ? r[2].olaylar.map(function (o) {
          return { ts: o.ts, seviye: o.seviye, mesaj: o.mesaj, musteri_ad: o.musteri_ad || "", musteri_id: o.musteri_id };
        }) : null;
        return { pc: pc, sureler: sure, olaylar: olay };
      });
    },
    ben: function () { return ben ? Promise.resolve(ben) : api("GET", "/ben").then(function (j) { ben = j; icKaydet(j.ic_adresler); return j; }); },
    ozet: function () {
      return Promise.all([api("GET", "/api/genel"), veri.destek()]).then(function (r) {
        return { musteriler: r[0].musteriler.map(musteri), alarmlar: r[0].alarmlar || [], destek: r[1] };
      });
    },
    alarmlar: function () { return api("GET", "/api/genel").then(function (j) { (j.musteriler || []).forEach(musteri); return j.alarmlar || []; }); },
    alarmOnayla: function (anahtarlar) { return api("POST", "/api/alarmlar/onayla", { anahtarlar: anahtarlar }); },
    /* bildirim düğmeleri: bildirimdeki müşteri + cihaz için açık alarmları onayla */
    alarmBulOnayla: function (ek) {
      return api("GET", "/api/genel").then(function (j) {
        var mid = ek.musteri_id || null;
        var k = (j.alarmlar || []).filter(function (a) {
          return !a.onay && (a.musteri_id || null) === mid && [a.cihaz_ad, a.cihaz, a.ad].indexOf(ek.cihaz) >= 0;
        }).map(function (a) { return a.anahtar; });
        return k.length ? api("POST", "/api/alarmlar/onayla", { anahtarlar: k }).then(function () { return k.length; }) : 0;
      });
    },
    hepsiniOnayla: function () { return api("POST", "/api/alarmlar/onayla", { hepsi: true }).then(function (j) { return j.onaylanan || 0; }); },
    hizmetBaslat: function (h) {
      return toplu([["POST", "/api/istemci/" + h.iid + "/komut", { tur: "hizmet_islem", arg: { ad: h.ad, islem: "baslat" } }]],
        (h.gor || h.ad) + " hizmetini başlatın");
    },
    /* tek kutudan arama: müşteri, cihaz (ad/IP/konum), bilgisayar (ad/IP/kullanıcı) */
    ara: function (q) {
      return api("GET", "/api/ara?q=" + encodeURIComponent(q)).then(function (j) {
        return {
          musteriler: j.musteriler || [],
          cihazlar: (j.cihazlar || []).map(function (c) { return { id: c.id, ad: c.ad, ip: c.ip, tur: c.tur, durum: cihazDurum(c.durum), musteri_ad: c.musteri_ad }; }),
          istemciler: (j.istemciler || []).map(function (i) {
            return { id: i.id, ad: i.ad, ip: i.ip, tur: i.tur === "sunucu" ? "sunucu" : "pc", canli: !!i.cevrimici,
              kullanici: String(i.kullanici || "").split("\\").pop(), musteri_ad: i.musteri_ad };
          })
        };
      });
    },
    destek: function () {
      return api("GET", "/api/destek?durum=acik").then(function (j) { onbellek.destek = (j.istekler || []).map(destekSatir); return onbellek.destek; });
    },
    mesajlar: function (did) {
      var bul = function () { return onbellek.destek.filter(function (x) { return x.id === did; })[0]; };
      return (bul() ? Promise.resolve() : api("GET", "/api/destek").then(function (j) { onbellek.destek = (j.istekler || []).map(destekSatir); }))
        .then(function () { return api("GET", "/api/destek/" + did + "/mesajlar"); })
        .then(function (j) {
          var d = bul() || { id: did, durum: j.durum, musteri_ad: "", bilgisayar: j.bilgisayar, kullanici: "", konu: "", metin: j.ilk.metin, ts: j.ilk.ts };
          d.durum = j.durum;
          return { istek: d, mesajlar: (j.mesajlar || []).map(function (m) { return { yon: m.yon, yazan: m.yazan, metin: m.metin, ts: m.ts }; }) };
        });
    },
    mesajGonder: function (did, metin) { return api("POST", "/api/destek/" + did + "/mesaj", { metin: metin }); },
    destekKapat: function (did) { return api("POST", "/api/destek/" + did + "/kapat", {}); },
    musteriler: function () { return api("GET", "/api/genel").then(function (j) { return (j.musteriler || []).map(musteri); }); },
    istemciler: function (mid) {
      return api("GET", "/api/musteri/" + mid + "/istemciler").then(function (j) {
        return (j.istemciler || []).map(function (i) {
          return { id: i.id, ad: i.ad, tur: i.tur === "sunucu" ? "sunucu" : "pc", ip: i.ip, kullanici: String(i.kullanici || "").split("\\").pop(),
            canli: !!i.cevrimici, son: i.son, cpu: Math.round(i.cpu || 0), ram: Math.round(i.ram || 0), disk: Math.round(i.disk || 0),
            sorun: (i.sorunlar || []).length };
        });
      });
    },
    istemci: function (iid) {
      return api("GET", "/api/istemci/" + iid).then(function (i) {
        var b = i.bilgi || {}, hz = {};
        [].concat(b.kritik_hizmetler || [], b.hizmetler || []).forEach(function (h) { if (h && h.ad) hz[String(h.ad).toLowerCase()] = h; });
        var gruplar = [];
        ["Logo", "Acronis"].forEach(function (tur) {
          var g = Object.keys(hz).map(function (k) { return hz[k]; }).filter(function (h) { return kritikTur(h) === tur; });
          if (!g.length) return;
          gruplar.push({ tur: tur,
            duran: g.filter(function (h) { return ["Running", "Start Pending"].indexOf(h.durum) < 0; }).map(function (h) { return h.ad; }),
            calisan: g.filter(function (h) { return h.durum === "Running"; }).map(function (h) { return h.ad; }) });
        });
        var p = { id: i.id, ad: i.ad, tur: i.tur === "sunucu" ? "sunucu" : "pc", ip: i.ip || "", musteri_id: i.musteri_id,
          musteri_ad: onbellek.musteri[i.musteri_id] || "", isletim: i.isletim || "", canli: !!i.cevrimici,
          cpu: Math.round(i.cpu || 0), ram: Math.round(i.ram || 0), disk: Math.round(i.disk || 0),
          acik_kalma: i.acilis ? sure(simdi() - i.acilis) : "—",
          sorunlar: (b.sorunlar || []).filter(function (s) { return s && s.m; }).map(function (s) { return { s: s.s, m: s.m }; }),
          gruplar: gruplar };
        onbellek.istemci[iid] = p;
        return p;
      });
    },
    cihazlar: function (mid) {
      return api("GET", "/api/musteri/" + mid + "/pano").then(function (j) {
        if (j.musteri) onbellek.musteri[mid] = j.musteri.ad;
        return (j.cihazlar || []).map(cihazSatir);
      });
    },
    cihaz: function (cid) {
      return Promise.all([api("GET", "/api/cihaz/" + cid), api("GET", "/api/cihaz/" + cid + "/gecmis?saat=24").catch(function () { return { veri: [] }; })])
        .then(function (r) {
          var j = r[0], c = j.cihaz || {}, bl = c.bilgi || {}, sis = bl.sistem || {};
          var aktif = (j.alarmlar || [])[0];
          var fiz = (j.arayuzler || []).filter(fiziksel);
          return { id: c.id, ad: c.ad, tur: c.tur, ip: c.ip, musteri_id: c.musteri_id, durum: cihazDurum(c.durum), gecikme: c.gecikme,
            model: sis.model || sis.ad || sis.aciklama || "", uptime: sis.uptime ? sure(sis.uptime > 1e7 ? sis.uptime / 100 : sis.uptime) : "",
            port_acik: fiz.length ? fiz.filter(function (a) { return a.oper === 1; }).length : null, port_toplam: fiz.length || null,
            trafik: bl.toplam_in_bps != null ? bps((bl.toplam_in_bps || 0) + (bl.toplam_out_bps || 0)) : "",
            kivilcim: (r[1].veri || []).map(function (x) { return x.gecikme == null ? 0 : x.gecikme; }),
            uyari: aktif ? aktif.mesaj : "" };
        });
    },
    portlar: function (cid) {
      return api("GET", "/api/cihaz/" + cid).then(function (j) {
        var komsu = {};
        (j.komsular || []).forEach(function (k) { komsu[k.yerel_ifindex] = true; });
        return (j.arayuzler || []).filter(fiziksel).sort(function (a, b) { return a.ifindex - b.ifindex; }).map(function (a) {
          var hiz = a.hiz ? Math.round(a.hiz / 1e6) : null;
          // anahtarın kendi varsayılan açıklaması ("auto speed/duplex", "GigabitEthernet1/0/3" …) etiket sayılmaz
          var et = String(a.alias || "").trim(), genel = !et || et === a.ad || et === a.aciklama || /speed\/duplex|^(port\s*)?\d+$|^(gi|fa|te|ge|eth|ethernet|gigabitethernet|fastethernet)[\s\d\/.:-]*$/i.test(et);
          return { no: a.ifindex, ad: a.ad || ("Port " + a.ifindex), alias: genel ? "" : et, oper: a.oper, admin: a.admin,
            hiz: hiz, kul: a.hiz ? Math.min(100, Math.round(Math.max(a.in_bps || 0, a.out_bps || 0) * 100 / a.hiz)) : null,
            poe: null, uplink: !!komsu[a.ifindex], hata: (a.hata_ps || 0) > 0, mac: a.mac_sayisi || 0 };
        });
      });
    },
    portIslem: function (cid, no, islem) {
      return api("POST", "/api/cihaz/" + cid + "/port/" + no + "/islem", { islem: islem }, "Port işlemini onaylayın");
    },
    /* Bilgisayar işlemleri — Telegram botundakilerle aynı (Face ID ile tek onay) */
    komut: function (iid, islem, tur) {
      var p = onbellek.istemci[iid] || { gruplar: [] }, yol = "/api/istemci/" + iid + "/komut", liste = [];
      var g = p.gruplar.filter(function (x) { return x.tur === tur; })[0] || { duran: [], calisan: [] };
      if (islem === "baslat") liste = g.duran.map(function (ad) { return ["POST", yol, { tur: "hizmet_islem", arg: { ad: ad, islem: "baslat" } }]; });
      else if (islem === "yeniden") liste = g.calisan.map(function (ad) { return ["POST", yol, { tur: "hizmet_islem", arg: { ad: ad, islem: "yeniden_baslat" } }]; });
      else if (islem === "restart") liste = [["POST", yol, { tur: "yeniden_baslat", arg: { gecikme_sn: 60, mesaj: "Bilgi işlem tarafından 1 dakika içinde yeniden başlatılacak. Lütfen çalışmanızı kaydedin." } }]];
      else if (islem === "iptal") liste = [["POST", yol, { tur: "iptal", arg: {} }]];
      if (!liste.length) return Promise.reject(hata("Gönderilecek işlem yok", "bos"));
      return toplu(liste, p.ad ? p.ad + ": işlemi onaylayın" : "İşlemi onaylayın");
    }
  };

  window.NOC = { yerli: yerli, bagli: function () { return !!bag(); }, bag: bag, eslestir: eslestir, cikis: cikis, adresTazele: adresTazele, agBilgi: agBilgi, agTara: agTara,
    bildirimKur: bildirimKur, tercih: tercih, kilit: kilit, veri: veri };
})();
