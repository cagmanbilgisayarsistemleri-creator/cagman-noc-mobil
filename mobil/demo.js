/* Örnek veri: NOC'a bağlanmadan arayüzü göstermek için (?demo). Firma ve kişi adları uydurmadır. */
(function () {
  var simdi = Math.floor(Date.now() / 1000), dk = 60, sa = 3600;
  function egri(n, taban, oyna) { var a = []; for (var i = 0; i < n; i++) a.push(Math.max(0, taban + Math.sin(i / 2.3) * oyna + (i % 3) * oyna * 0.2)); return a; }
  window.DEMO = {
    personel: { id: 1, ad: "Kerem Aydın" },
    musteriler: [
      { id: 7, ad: "Örnek Beton A.Ş.", durum: "k", cihaz: 18, kritik_cihaz: 1, uyari: 1, alarm_kritik: 1, alarm_uyari: 2, istemci: 24, kivilcim: egri(14, 40, 18), son_olay: { mesaj: "DC01 erişilemiyor", ts: simdi - 6 * dk } },
      { id: 26, ad: "Deniz Bağlantı Elemanları", durum: "u", cihaz: 12, kritik_cihaz: 0, uyari: 2, alarm_kritik: 0, alarm_uyari: 2, istemci: 15, kivilcim: egri(14, 22, 9), son_olay: { mesaj: "SQL yedeği 31 saattir alınmadı", ts: simdi - 40 * dk } },
      { id: 6, ad: "Akın Hidrolik", durum: "u", cihaz: 9, kritik_cihaz: 0, uyari: 1, alarm_kritik: 0, alarm_uyari: 1, istemci: 11, kivilcim: egri(14, 15, 6), son_olay: { mesaj: "Disk C: %91 dolu", ts: simdi - 2 * sa } },
      { id: 3, ad: "Yıldız Plastik", durum: "ok", cihaz: 14, kritik_cihaz: 0, uyari: 0, alarm_kritik: 0, alarm_uyari: 0, istemci: 19, kivilcim: egri(14, 30, 10) },
      { id: 4, ad: "Mavi Lojistik", durum: "ok", cihaz: 21, kritik_cihaz: 0, uyari: 0, alarm_kritik: 0, alarm_uyari: 0, istemci: 32, kivilcim: egri(14, 55, 20) },
      { id: 5, ad: "Güneş Gıda", durum: "ok", cihaz: 8, kritik_cihaz: 0, uyari: 0, alarm_kritik: 0, alarm_uyari: 0, istemci: 9, kivilcim: egri(14, 12, 4) },
      { id: 8, ad: "Kuzey Otomotiv", durum: "ok", cihaz: 16, kritik_cihaz: 0, uyari: 0, alarm_kritik: 0, alarm_uyari: 0, istemci: 21, kivilcim: egri(14, 35, 12) },
      { id: 9, ad: "Ege Tekstil", durum: "ok", cihaz: 11, kritik_cihaz: 0, uyari: 0, alarm_kritik: 0, alarm_uyari: 0, istemci: 14, kivilcim: egri(14, 18, 7) }
    ],
    alarmlar: [
      { anahtar: "c:41:erisim", seviye: "kritik", musteri_ad: "Örnek Beton A.Ş.", musteri_id: 7, cihaz_ad: "DC01", cihaz_ip: "192.168.1.10", mesaj: "Erişilemiyor — 3 yoklamadır yanıt yok", baslangic: simdi - 6 * dk, onay: 0 },
      { anahtar: "c:52:yedek", seviye: "uyari", musteri_ad: "Deniz Bağlantı Elemanları", musteri_id: 26, cihaz_ad: "EMKASERVER", cihaz_ip: "192.168.1.20", mesaj: "SQL yedeği 31 saattir alınmadı (LOGODB)", baslangic: simdi - 40 * dk, onay: 0 },
      { anahtar: "c:52:hizmet", seviye: "uyari", musteri_ad: "Deniz Bağlantı Elemanları", musteri_id: 26, cihaz_ad: "EMKASERVER", cihaz_ip: "192.168.1.20", mesaj: "Logo hizmeti durdu: LOGO Objects Service", baslangic: simdi - 52 * dk, onay: 0 },
      { anahtar: "c:17:disk", seviye: "uyari", musteri_ad: "Akın Hidrolik", musteri_id: 6, cihaz_ad: "SUNUCU", cihaz_ip: "192.168.0.5", mesaj: "Disk C: %91 dolu (eşik %90)", baslangic: simdi - 2 * sa, onay: 0 },
      { anahtar: "c:43:cpu", seviye: "uyari", musteri_ad: "Örnek Beton A.Ş.", musteri_id: 7, cihaz_ad: "TERMINAL", cihaz_ip: "192.168.1.15", mesaj: "İşlemci %94 (5 dk ortalama)", baslangic: simdi - 3 * sa, onay: 1 }
    ],
    destek: [
      { id: 214, durum: "acik", musteri_ad: "Örnek Beton A.Ş.", bilgisayar: "MUHASEBE-02", kullanici: "Ayşe Kaya", konu: "Logo açılmıyor", metin: "Logo'ya girişte 'veritabanına bağlanılamadı' hatası veriyor, sabahtan beri çalışamıyorum.", ts: simdi - 22 * dk, son_ts: simdi - 22 * dk, yanit: 0, ekran: true, okunmadi: true },
      { id: 213, durum: "acik", musteri_ad: "Mavi Lojistik", bilgisayar: "SEVKIYAT-PC", kullanici: "Burak Demir", konu: "Yazıcı çıktı vermiyor", metin: "Depodaki yazıcıdan irsaliye çıkmıyor, kuyrukta bekliyor.", ts: simdi - 9 * dk, son_ts: simdi - 4 * dk, yanit: 1, okunmadi: true },
      { id: 212, durum: "acik", musteri_ad: "Deniz Bağlantı Elemanları", bilgisayar: "ERKAP-PC", kullanici: "Neslihan Ak", konu: "Bilgisayar çok yavaş", metin: "Açılması 10 dakika sürüyor, programlar donuyor.", ts: simdi - 85 * dk, son_ts: simdi - 85 * dk, yanit: 0 },
      { id: 209, durum: "kapali", musteri_ad: "Yıldız Plastik", bilgisayar: "PLANET4", kullanici: "Hakan Çelik", konu: "E-posta şifresi", metin: "Outlook şifre soruyor.", ts: simdi - 26 * sa, son_ts: simdi - 25 * sa, yanit: 3 }
    ],
    mesajlar: {
      214: [
        { yon: "teknik", yazan: "Kerem Aydın", metin: "Merhaba Ayşe Hanım, bakıyorum. Sunucudaki SQL hizmetini kontrol ediyorum.", ts: simdi - 18 * dk },
        { yon: "musteri", yazan: "Ayşe Kaya", metin: "Tamam teşekkürler, bekliyorum 🙏", ts: simdi - 17 * dk },
        { yon: "teknik", yazan: "Kerem Aydın", metin: "SQL Server durmuştu, başlattım. Logo'yu kapatıp tekrar açar mısınız?", ts: simdi - 4 * dk }
      ]
    },
    cihazlar: {
      7: [
        { id: 201, ad: "SW-CEKIRDEK", tur: "switch", ip: "192.168.1.2", durum: "up", gecikme: 1.2, model: "Cisco CBS350-24P", uptime: "41 gün", port_acik: 17, port_toplam: 26, trafik: "184 Mb/sn", kivilcim: egri(24, 3, 1) },
        { id: 202, ad: "SW-DEPO", tur: "switch", ip: "192.168.1.3", durum: "up", gecikme: 2.8, model: "HPE 1920S-24G PoE", uptime: "12 gün", port_acik: 9, port_toplam: 26, trafik: "22 Mb/sn", uyari: "Port 7'de hata artışı", kivilcim: egri(24, 4, 2) },
        { id: 203, ad: "FORTIGATE", tur: "firewall", ip: "192.168.1.1", durum: "up", gecikme: 0.8, model: "FortiGate 60F", uptime: "88 gün", trafik: "↓ 46 · ↑ 9 Mb/sn", kivilcim: egri(24, 2, 1) },
        { id: 204, ad: "AP-OFIS", tur: "ap", ip: "192.168.1.6", durum: "up", gecikme: 3.1, model: "UniFi U6 Lite", uptime: "12 gün", trafik: "14 kablosuz istemci", kivilcim: egri(24, 5, 2) },
        { id: 205, ad: "KAMERA-04 (Kantar)", tur: "kamera", ip: "192.168.1.84", durum: "down", gecikme: null, son: simdi - 25 * dk, model: "Hikvision DS-2CD1043", kivilcim: [], bagli: { cihaz: 202, ad: "SW-DEPO", port: 12 } },
        { id: 206, ad: "NVR", tur: "kamera", ip: "192.168.1.80", durum: "up", gecikme: 1.9, model: "Hikvision 16 kanal", uptime: "41 gün", kivilcim: egri(24, 3, 1) },
        { id: 207, ad: "YAZICI-MUHASEBE", tur: "yazici", ip: "192.168.1.120", durum: "up", gecikme: 4.4, model: "HP LaserJet M404", uyari: "Toner %8", kivilcim: egri(24, 6, 3) }
      ]
    },
    portlar: {
      202: (function () {
        var p = [];
        for (var i = 1; i <= 26; i++) {
          var x = { no: i, ad: (i > 24 ? "SFP " : "Port ") + i, alias: "", oper: 2, admin: 1, hiz: i > 24 ? 1000 : 1000, kul: null, poe: null, uplink: false, hata: false, mac: 0 };
          if ([1, 2, 3, 5, 7, 9, 11, 14, 25].indexOf(i) >= 0) { x.oper = 1; x.kul = [2, 4, 1, 0, 0, 1, 0, 0, 0, 0, 3, 0, 0, 1][i - 1] || 1; x.mac = 1; }
          if (i === 25) { x.alias = "SW-CEKIRDEK bağlantısı"; x.uplink = true; x.kul = 18; x.mac = 41; }
          if (i === 3) { x.alias = "Depo AP"; x.poe = 6.1; }
          if (i === 5) { x.alias = "KAMERA-01 Kapı"; x.poe = 4.8; }
          if (i === 9) { x.alias = "KAMERA-02 Rampa"; x.poe = 5.2; }
          if (i === 11) { x.alias = "KAMERA-03 Depo"; x.poe = 4.9; }
          if (i === 12) { x.alias = "KAMERA-04 Kantar"; x.poe = 0; }
          if (i === 7) { x.alias = "Sevkiyat yazıcı"; x.hata = true; x.hiz = 100; x.kul = 1; }
          if (i === 1) x.alias = "Depo PC-1";
          if (i === 2) x.alias = "Depo PC-2";
          if (i === 14) x.alias = "El terminali şarj";
          if (i === 20) { x.alias = "Kullanılmıyor"; x.admin = 2; }
          p.push(x);
        }
        return p;
      })()
    },
    istemciler: {
      7: [
        { id: 101, ad: "DC01", tur: "sunucu", ip: "192.168.1.10", kullanici: "", canli: false, son: simdi - 7 * dk, cpu: 0, ram: 0, disk: 0, sorun: 1 },
        { id: 102, ad: "SUNUCU-LOGO", tur: "sunucu", ip: "192.168.1.11", kullanici: "", canli: true, cpu: 23, ram: 71, disk: 64, sorun: 1 },
        { id: 103, ad: "MUHASEBE-02", tur: "pc", ip: "192.168.1.52", kullanici: "Ayşe Kaya", canli: true, cpu: 12, ram: 58, disk: 41 },
        { id: 104, ad: "TERMINAL", tur: "pc", ip: "192.168.1.15", kullanici: "Kantar", canli: true, cpu: 94, ram: 66, disk: 38, sorun: 1 },
        { id: 105, ad: "MUDUR-PC", tur: "pc", ip: "192.168.1.31", kullanici: "Serkan Yılmaz", canli: true, cpu: 8, ram: 44, disk: 52 }
      ]
    },
    istemci: {
      102: {
        id: 102, ad: "SUNUCU-LOGO", tur: "sunucu", ip: "192.168.1.11", musteri_ad: "Örnek Beton A.Ş.", isletim: "Windows Server 2019", canli: true, cpu: 23, ram: 71, disk: 64, acik_kalma: "12 gün",
        sorunlar: [{ s: "kritik", m: "Logo hizmeti durmuş: LOGO Objects Service" }, { s: "uyari", m: "Acronis yedeği 26 saattir alınmadı" }],
        gruplar: [
          { tur: "Logo", duran: ["LOGO Objects Service"], calisan: ["LOGO Logo Connect", "LOGO j-Platform"] },
          { tur: "Acronis", duran: ["Acronis Managed Machine Service"], calisan: ["Acronis Scheduler2 Service"] }
        ]
      }
    }
  };
})();
