import UIKit
import Capacitor
import WebKit
import CryptoKit
import Security
import LocalAuthentication
import UserNotifications

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        bildirimDugmeleri()
        return true
    }

    /* Bildirimi basılı tutunca çıkan düğmeler. Hepsi uygulamayı açar; işlem uygulamada imzalı istekle
       (hizmet başlatmada Face ID ile) yapılır. Kilitli telefonda önce telefon kilidi açılmalı. */
    private func bildirimDugmeleri() {
        let ac: UNNotificationActionOptions = [.foreground, .authenticationRequired]
        let onayla = UNNotificationAction(identifier: "onayla", title: "Onayla", options: ac)
        let hizmet = UNNotificationAction(identifier: "hizmet", title: "Hizmeti başlat", options: ac)
        let hepsi = UNNotificationAction(identifier: "hepsini_onayla", title: "Tümünü onayla", options: ac)
        let yanitla = UNTextInputNotificationAction(identifier: "yanitla", title: "Yanıtla", options: ac,
                                                    textInputButtonTitle: "Gönder", textInputPlaceholder: "Müşteriye yanıt")
        let kapat = UNNotificationAction(identifier: "ac", title: "Aç", options: [.foreground])
        UNUserNotificationCenter.current().setNotificationCategories([
            UNNotificationCategory(identifier: "ALARM", actions: [onayla, kapat], intentIdentifiers: [], options: []),
            UNNotificationCategory(identifier: "ALARM_HIZMET", actions: [hizmet, onayla], intentIdentifiers: [], options: []),
            UNNotificationCategory(identifier: "ALARM_TOPLU", actions: [hepsi, kapat], intentIdentifiers: [], options: []),
            UNNotificationCategory(identifier: "DESTEK", actions: [yanitla, kapat], intentIdentifiers: [], options: [])
        ])
    }

    // Bildirim jetonu → Capacitor PushNotifications eklentisi
    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        NotificationCenter.default.post(name: .capacitorDidRegisterForRemoteNotifications, object: deviceToken)
    }

    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
        NotificationCenter.default.post(name: .capacitorDidFailToRegisterForRemoteNotifications, object: error)
    }

    func application(_ application: UIApplication,
                     configurationForConnecting connectingSceneSession: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name: "Default Configuration",
                                          sessionRole: connectingSceneSession.role)
        config.delegateClass = SceneDelegate.self
        return config
    }
}

class MainViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(KanalPlugin())
    }
}

/// Müşteri sunucusuna sertifika sabitlemeli (SPKI pinning) HTTPS istekleri. Android'deki KanalPlugin ile aynı sözleşme:
///   pin = base64 sha256(SPKI) → yalnız bu anahtar · "*" → yalnız eşleştirmede, görülen iz döner · boş → sistem güveni
@objc(KanalPlugin)
public class KanalPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "KanalPlugin"
    public let jsName = "Kanal"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "istek", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "imzala", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "gizliYaz", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "gizliOku", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "gizliSil", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "bioAnahtar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "bioImzala", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "bioDogrula", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "agBilgi", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "agTara", returnType: CAPPluginReturnPromise)
    ]

    /// Çift dokunuş / iki parmakla büyütme kapalı (ekran sabit ölçekte kalır)
    override public func load() {
        DispatchQueue.main.async { [weak self] in
            guard let sv = self?.bridge?.webView?.scrollView else { return }
            sv.minimumZoomScale = 1
            sv.maximumZoomScale = 1
            sv.bouncesZoom = false
            sv.pinchGestureRecognizer?.isEnabled = false
        }
    }

    // ---------------------------------------------------------------- anahtarlık: cihaz gizlisi
    // Yalnız bu telefonda (ThisDeviceOnly): yedekten / iCloud'dan başka cihaza geçmez.
    static let servis = "com.cagman.noc"

    static func gizliSorgu(_ ad: String) -> [String: Any] {
        return [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: servis, kSecAttrAccount as String: ad]
    }

    @objc func gizliYaz(_ call: CAPPluginCall) {
        guard let ad = call.getString("ad"), let deger = call.getString("deger") else { call.reject("eksik"); return }
        SecItemDelete(KanalPlugin.gizliSorgu(ad) as CFDictionary)
        var q = KanalPlugin.gizliSorgu(ad)
        q[kSecValueData as String] = Data(deger.utf8)
        q[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        let d = SecItemAdd(q as CFDictionary, nil)
        if d == errSecSuccess { call.resolve() } else { call.reject("Anahtarlığa yazılamadı (\(d))") }
    }

    /// İsteği cihaz gizlisiyle imzalar. Gizli anahtarlıktan burada okunur, web katmanına hiç verilmez.
    /// kanonik = YÖNTEM \n yol \n zaman \n nonce \n sha256(gövde)  (merkezdeki mobil.py ile aynı)
    @objc func imzala(_ call: CAPPluginCall) {
        var q = KanalPlugin.gizliSorgu("gizli")
        q[kSecReturnData as String] = true
        q[kSecMatchLimit as String] = kSecMatchLimitOne
        var sonuc: AnyObject?
        guard SecItemCopyMatching(q as CFDictionary, &sonuc) == errSecSuccess, let veri = sonuc as? Data,
              let metin = String(data: veri, encoding: .utf8), let gizli = Data(base64Encoded: metin) else {
            call.reject("Bu telefon eşleşmemiş", "eslesme_yok"); return
        }
        let govde = call.getString("govde") ?? ""
        let zaman = String(Int(Date().timeIntervalSince1970))
        var rastgele = [UInt8](repeating: 0, count: 16)
        _ = SecRandomCopyBytes(kSecRandomDefault, rastgele.count, &rastgele)
        let nonce = rastgele.map { String(format: "%02x", $0) }.joined()
        let ozet = SHA256.hash(data: Data(govde.utf8)).map { String(format: "%02x", $0) }.joined()
        let kanonik = [(call.getString("yontem") ?? "GET").uppercased(), call.getString("yol") ?? "", zaman, nonce, ozet].joined(separator: "\n")
        let imza = HMAC<SHA256>.authenticationCode(for: Data(kanonik.utf8), using: SymmetricKey(data: gizli))
        call.resolve(["kanonik": kanonik, "basliklar": [
            "X-Cihaz": call.getString("cihaz") ?? "", "X-Zaman": zaman, "X-Nonce": nonce,
            "X-Imza": Data(imza).base64EncodedString(), "Content-Type": "application/json"]])
    }

    @objc func gizliOku(_ call: CAPPluginCall) {
        guard let ad = call.getString("ad") else { call.reject("eksik"); return }
        var q = KanalPlugin.gizliSorgu(ad)
        q[kSecReturnData as String] = true
        q[kSecMatchLimit as String] = kSecMatchLimitOne
        var sonuc: AnyObject?
        let d = SecItemCopyMatching(q as CFDictionary, &sonuc)
        if d == errSecSuccess, let veri = sonuc as? Data { call.resolve(["deger": String(data: veri, encoding: .utf8) ?? ""]) }
        else { call.resolve(["deger": NSNull()]) }
    }

    @objc func gizliSil(_ call: CAPPluginCall) {
        if let ad = call.getString("ad") { SecItemDelete(KanalPlugin.gizliSorgu(ad) as CFDictionary) }
        if call.getBool("bio") ?? false {
            SecItemDelete([kSecClass as String: kSecClassKey, kSecAttrApplicationTag as String: KanalPlugin.bioEtiket] as CFDictionary)
        }
        call.resolve()
    }

    // ---------------------------------------------------------------- Secure Enclave: Face ID'ye bağlı imza anahtarı
    // Özel anahtar güvenli çipte üretilir, dışarı çıkarılamaz; her imza Face ID ister.
    // Face ID'ye yeni yüz eklenirse (biometryCurrentSet) anahtar geçersizleşir → yeniden eşleştirme gerekir.
    static let bioEtiket = Data("com.cagman.noc.bio".utf8)

    static func bioOzel(_ baglam: LAContext?) -> SecKey? {
        var q: [String: Any] = [kSecClass as String: kSecClassKey, kSecAttrApplicationTag as String: bioEtiket,
                                kSecAttrKeyType as String: kSecAttrKeyTypeECSECPrimeRandom, kSecReturnRef as String: true]
        if let b = baglam { q[kSecUseAuthenticationContext as String] = b }
        var sonuc: AnyObject?
        guard SecItemCopyMatching(q as CFDictionary, &sonuc) == errSecSuccess, let k = sonuc else { return nil }
        return (k as! SecKey)
    }

    @objc func bioAnahtar(_ call: CAPPluginCall) {
        // Her eşleştirmede yeni anahtar: eskisi silinir
        SecItemDelete([kSecClass as String: kSecClassKey, kSecAttrApplicationTag as String: KanalPlugin.bioEtiket] as CFDictionary)
        var hata: Unmanaged<CFError>?
        guard let erisim = SecAccessControlCreateWithFlags(nil, kSecAttrAccessibleWhenUnlockedThisDeviceOnly,
                                                           [.privateKeyUsage, .biometryCurrentSet], &hata) else {
            call.reject("Erişim denetimi kurulamadı"); return
        }
        let nit: [String: Any] = [
            kSecAttrKeyType as String: kSecAttrKeyTypeECSECPrimeRandom, kSecAttrKeySizeInBits as String: 256,
            kSecAttrTokenID as String: kSecAttrTokenIDSecureEnclave,
            kSecPrivateKeyAttrs as String: [kSecAttrIsPermanent as String: true, kSecAttrApplicationTag as String: KanalPlugin.bioEtiket,
                                            kSecAttrAccessControl as String: erisim]]
        guard let ozel = SecKeyCreateRandomKey(nit as CFDictionary, &hata), let acik = SecKeyCopyPublicKey(ozel),
              let ham = SecKeyCopyExternalRepresentation(acik, &hata) as Data? else {
            call.reject("Bu cihazda Face ID anahtarı üretilemedi", "bio_yok"); return
        }
        call.resolve(["acik": ham.base64EncodedString()])
    }

    /// mesajlar: imzalanacak metinler. Tek Face ID onayıyla hepsi imzalanır (ör. birden çok hizmeti başlatma).
    @objc func bioImzala(_ call: CAPPluginCall) {
        let mesajlar = (call.getArray("mesajlar") as? [String]) ?? []
        guard !mesajlar.isEmpty else { call.reject("mesaj yok"); return }
        let baglam = LAContext()
        baglam.localizedCancelTitle = "Vazgeç"
        baglam.evaluatePolicy(.deviceOwnerAuthenticationWithBiometrics,
                              localizedReason: call.getString("neden") ?? "İşlemi onaylayın") { tamam, hata in
            guard tamam else {
                let kod = (hata as? LAError)?.code
                call.reject(kod == .userCancel || kod == .appCancel || kod == .systemCancel ? "Vazgeçildi" : "Face ID doğrulanamadı",
                            kod == .userCancel ? "vazgecildi" : "bio"); return
            }
            guard let ozel = KanalPlugin.bioOzel(baglam) else {
                call.reject("Face ID anahtarı bulunamadı; telefonu yeniden eşleştirin", "bio_yok"); return
            }
            var imzalar: [String] = []
            for m in mesajlar {
                var h: Unmanaged<CFError>?
                guard let imza = SecKeyCreateSignature(ozel, .ecdsaSignatureMessageX962SHA256, Data(m.utf8) as CFData, &h) as Data? else {
                    call.reject("İmza atılamadı", "bio"); return
                }
                imzalar.append(imza.base64EncodedString())
            }
            call.resolve(["imzalar": imzalar])
        }
    }

    /// Uygulama kilidi: yalnız Face ID / cihaz parolası sorar (imza yok)
    @objc func bioDogrula(_ call: CAPPluginCall) {
        let baglam = LAContext()
        baglam.localizedCancelTitle = "Vazgeç"
        baglam.evaluatePolicy(.deviceOwnerAuthentication, localizedReason: call.getString("neden") ?? "BROSTECH NOC'u açın") { tamam, _ in
            call.resolve(["tamam": tamam])
        }
    }

    static func spkiDER(_ der: [UInt8]) -> [UInt8]? {
        var i = 0
        func uzunluk() -> Int? {
            guard i < der.count else { return nil }
            var l = Int(der[i]); i += 1
            if l & 0x80 != 0 {
                let n = l & 0x7f
                guard n >= 1, n <= 4, i + n <= der.count else { return nil }
                l = 0
                for _ in 0..<n { l = (l << 8) | Int(der[i]); i += 1 }
            }
            return l
        }
        func gir() -> (Int, Int)? {          // etiketi geç, (içerik başı, uzunluk)
            guard i < der.count else { return nil }
            i += 1
            guard let l = uzunluk(), i + l <= der.count else { return nil }
            return (i, l)
        }
        func atla() -> Bool { guard let (c, l) = gir() else { return false }; i = c + l; return true }
        guard gir() != nil, gir() != nil else { return nil }        // Certificate, TBSCertificate
        if i < der.count && der[i] == 0xA0 { guard atla() else { return nil } }   // [0] version
        for _ in 0..<5 { guard atla() else { return nil } }        // serial, sigAlg, issuer, validity, subject
        let bas = i
        guard let (c, l) = gir() else { return nil }
        return Array(der[bas..<(c + l)])
    }

    static func spkiIz(_ sertifika: SecCertificate) -> String? {
        let der = [UInt8](SecCertificateCopyData(sertifika) as Data)
        guard let spki = spkiDER(der) else { return nil }
        return Data(SHA256.hash(data: spki)).base64EncodedString()
    }

    final class Denetci: NSObject, URLSessionDelegate, URLSessionTaskDelegate {
        let pin: String
        var gorulen: String?
        var sistemGuvenir = false
        var soruldu = false          // sunucu güveni sorusu bize geldi mi (tanı için)
        init(pin: String) { self.pin = pin }

        func urlSession(_ session: URLSession, didReceive challenge: URLAuthenticationChallenge,
                        completionHandler: @escaping (URLSession.AuthChallengeDisposition, URLCredential?) -> Void) {
            guard challenge.protectionSpace.authenticationMethod == NSURLAuthenticationMethodServerTrust,
                  let guven = challenge.protectionSpace.serverTrust else {
                completionHandler(.cancelAuthenticationChallenge, nil); return
            }
            soruldu = true
            sistemGuvenir = SecTrustEvaluateWithError(guven, nil)
            if let zincir = SecTrustCopyCertificateChain(guven) as? [SecCertificate], let yaprak = zincir.first {
                gorulen = KanalPlugin.spkiIz(yaprak)
            }
            let kabul: Bool
            if pin.isEmpty { kabul = sistemGuvenir }
            else if pin == "*" { kabul = gorulen != nil }
            else { kabul = gorulen == pin }
            if kabul { completionHandler(.useCredential, URLCredential(trust: guven)) }
            else { completionHandler(.cancelAuthenticationChallenge, nil) }
        }

        // Yönlendirme izlenmez
        func urlSession(_ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse,
                        newRequest request: URLRequest, completionHandler: @escaping (URLRequest?) -> Void) {
            completionHandler(nil)
        }
    }

    @objc func istek(_ call: CAPPluginCall) {
        guard let url = URL(string: call.getString("url") ?? ""), url.scheme?.lowercased() == "https" else {
            call.reject("yalnız https", "protokol"); return
        }
        let pin = call.getString("pin") ?? ""
        var r = URLRequest(url: url)
        r.httpMethod = (call.getString("method") ?? "GET").uppercased()
        r.timeoutInterval = TimeInterval(call.getInt("zamanAsimi") ?? 30)
        r.cachePolicy = .reloadIgnoringLocalAndRemoteCacheData
        for (ad, deger) in call.getObject("headers") ?? [:] { r.setValue("\(deger)", forHTTPHeaderField: ad) }
        if let govde = call.getString("body") { r.httpBody = govde.data(using: .utf8) }

        let d = Denetci(pin: pin)
        let ayar = URLSessionConfiguration.ephemeral
        ayar.urlCache = nil
        ayar.httpCookieStorage = nil
        let oturum = URLSession(configuration: ayar, delegate: d, delegateQueue: nil)
        oturum.dataTask(with: r) { veri, yanit, hata in
            defer { oturum.finishTasksAndInvalidate() }
            if let hata = hata as NSError? {
                let kimlik = hata.domain == NSURLErrorDomain &&
                    [NSURLErrorCancelled, NSURLErrorServerCertificateUntrusted, NSURLErrorSecureConnectionFailed,
                     NSURLErrorServerCertificateHasUnknownRoot].contains(hata.code)
                let ayrinti: [String: Any] = ["iz": d.gorulen ?? NSNull(), "hataKodu": hata.code,
                                              "sistem": d.sistemGuvenir, "soruldu": d.soruldu]
                if kimlik { call.reject("Sunucu kimliği doğrulanamadı", "kimlik", hata, ayrinti) }
                else { call.reject("Sunucuya ulaşılamadı", "ag", hata, ayrinti) }
                return
            }
            let durum = (yanit as? HTTPURLResponse)?.statusCode ?? 0
            call.resolve([
                "durum": durum,
                "govde": String(data: veri ?? Data(), encoding: .utf8) ?? "",
                "iz": d.gorulen ?? NSNull(),
                "guvenilir": d.sistemGuvenir
            ])
        }.resume()
    }
}


// MARK: - Ağ tarama (bulunulan Wi-Fi ağı; NOC'a bağlı değildir, veri telefonda kalır)
//   1) ICMP ping taraması (SOCK_DGRAM ICMP — iOS'ta izinli)  2) TCP yoklama: bağlantı kabul ya da RET = cihaz var
//   3) canlı cihazlarda port listesi  4) ad: Bonjour (yazıcı, Apple, Chromecast…) + ters DNS
extension KanalPlugin {
    @objc func agBilgi(_ call: CAPPluginCall) {
        guard let a = AgTarayici.wifiAdresi() else { call.reject("Telefon bir Wi-Fi ağına bağlı değil", "wifi"); return }
        call.resolve(["ip": a.ipMetni, "maske": a.maskeMetni, "ag": a.agMetni, "adet": a.aralik.count])
    }

    @objc func agTara(_ call: CAPPluginCall) {
        guard let a = AgTarayici.wifiAdresi() else { call.reject("Telefon bir Wi-Fi ağına bağlı değil", "wifi"); return }
        if AgTarayici.etkin != nil { call.reject("Tarama zaten sürüyor", "mesgul"); return }
        let t = AgTarayici(adres: a) { [weak self] yuzde, asama in
            self?.notifyListeners("agTarama", data: ["yuzde": yuzde, "asama": asama])
        }
        AgTarayici.etkin = t
        t.baslat { sonuc in
            AgTarayici.etkin = nil
            call.resolve(sonuc)
        }
    }
}

final class Kutu<T> {
    var d: T
    init(_ d: T) { self.d = d }
}

struct AgAdresi {
    let ip: UInt32
    let maske: UInt32
    var onek: Int { maske.nonzeroBitCount }
    static func metin(_ v: UInt32) -> String { "\((v >> 24) & 255).\((v >> 16) & 255).\((v >> 8) & 255).\(v & 255)" }
    var ipMetni: String { AgAdresi.metin(ip) }
    var maskeMetni: String { AgAdresi.metin(maske) }
    /// Taranan maske: en çok /24 (254 adres) — daha geniş ağda telefonun bulunduğu /24
    var taramaMaskesi: UInt32 { onek >= 24 ? maske : 0xFFFF_FF00 }
    var agMetni: String { AgAdresi.metin(ip & taramaMaskesi) + "/" + String(max(onek, 24)) }
    var aralik: [UInt32] {
        let m = taramaMaskesi
        let ag = ip & m
        let yayin = ag | ~m
        guard yayin > ag &+ 1 else { return [] }
        return Array((ag + 1)..<yayin).filter { $0 != ip }
    }
}

final class AgTarayici {
    static var etkin: AgTarayici?
    /// Cihaz var mı diye bakılan portlar (kısa süre)
    static let yoklamaPortlari: [Int] = [80, 443, 445, 22, 139, 3389, 9100, 554, 8080, 53]
    /// Canlı cihazda ayrıca bakılan portlar
    static let ekPortlar: [Int] = [21, 23, 515, 631, 1433, 3306, 5000, 5001, 5900, 8000, 8291, 8443, 37777, 34567]

    let adres: AgAdresi
    let ilerleme: (Int, String) -> Void

    init(adres: AgAdresi, ilerleme: @escaping (Int, String) -> Void) {
        self.adres = adres
        self.ilerleme = ilerleme
    }

    func baslat(_ bitti: @escaping ([String: Any]) -> Void) {
        let bonjour = BonjourToplayici()
        DispatchQueue.main.async { bonjour.baslat() }
        let adres = self.adres
        let ilerleme = self.ilerleme
        DispatchQueue.global(qos: .userInitiated).async {
            let basla = Date()
            let hedefler = adres.aralik
            ilerleme(3, "ping")
            let canli = Kutu(AgTarayici.pingTara(hedefler, sure: 1.6))
            canli.d.remove(adres.ip)
            let pingle = canli.d
            ilerleme(12, "yoklama")

            // 2) TCP yoklama
            let kilit = NSLock()
            let portlar = Kutu([UInt32: [Int]]())
            let biten = Kutu(0)
            let grup = DispatchGroup()
            let sinir = DispatchSemaphore(value: 48)
            let toplam = max(1, hedefler.count)
            for h in hedefler {
                sinir.wait()
                grup.enter()
                DispatchQueue.global(qos: .userInitiated).async {
                    var acik: [Int] = []
                    var var_ = false
                    for p in AgTarayici.yoklamaPortlari {
                        switch AgTarayici.tcp(h, p, 300) {
                        case .acik: acik.append(p); var_ = true
                        case .reddedildi: var_ = true
                        case .yok: break
                        }
                    }
                    kilit.lock()
                    if var_ { canli.d.insert(h) }
                    if !acik.isEmpty { portlar.d[h] = acik }
                    biten.d += 1
                    let say = biten.d
                    kilit.unlock()
                    if say % 6 == 0 { ilerleme(12 + say * 63 / toplam, "yoklama") }
                    sinir.signal()
                    grup.leave()
                }
            }
            grup.wait()

            // 3) canlı cihazlarda ek portlar
            ilerleme(76, "portlar")
            let liste = Array(canli.d)
            for h in liste {
                sinir.wait()
                grup.enter()
                DispatchQueue.global(qos: .userInitiated).async {
                    var acik: [Int] = []
                    for p in AgTarayici.ekPortlar where AgTarayici.tcp(h, p, 450) == .acik { acik.append(p) }
                    kilit.lock()
                    if !acik.isEmpty { portlar.d[h] = (portlar.d[h] ?? []) + acik }
                    kilit.unlock()
                    sinir.signal()
                    grup.leave()
                }
            }
            grup.wait()

            // 4) adlar: ters DNS (en çok 3 sn) + Bonjour (taramanın başından en az 6 sn)
            ilerleme(88, "adlar")
            let dns = Kutu([UInt32: String]())
            let dnsGrup = DispatchGroup()
            for h in liste {
                dnsGrup.enter()
                DispatchQueue.global(qos: .utility).async {
                    if let ad = AgTarayici.tersDns(h) {
                        kilit.lock(); dns.d[h] = ad; kilit.unlock()
                    }
                    dnsGrup.leave()
                }
            }
            _ = dnsGrup.wait(timeout: .now() + 3)
            let bekle = 6 - Date().timeIntervalSince(basla)
            if bekle > 0 { Thread.sleep(forTimeInterval: bekle) }
            let bj = Kutu([UInt32: (String, String)]())
            DispatchQueue.main.sync {
                bonjour.durdur()
                bj.d = bonjour.sonuc()
            }
            // Bonjour'un bulup taramanın kaçırdığı cihazlar da eklenir
            kilit.lock()
            for (ip, _) in bj.d where adres.aralik.contains(ip) { canli.d.insert(ip) }
            let sonListe = canli.d.sorted()
            let portKopya = portlar.d
            let dnsKopya = dns.d
            kilit.unlock()

            var cihazlar: [[String: Any]] = []
            for h in sonListe {
                var c: [String: Any] = ["ip": AgAdresi.metin(h), "ping": pingle.contains(h),
                                        "portlar": (portKopya[h] ?? []).sorted()]
                if let d = dnsKopya[h] { c["dns"] = d }
                if let b = bj.d[h] { c["bonjour"] = b.0; c["hizmet"] = b.1 }
                cihazlar.append(c)
            }
            ilerleme(100, "bitti")
            bitti(["ip": adres.ipMetni, "maske": adres.maskeMetni, "ag": adres.agMetni,
                   "sure": Int(Date().timeIntervalSince(basla) * 1000), "cihazlar": cihazlar])
        }
    }

    // ------------------------------------------------------------ Wi-Fi adresi (en0)
    static func wifiAdresi() -> AgAdresi? {
        var bas: UnsafeMutablePointer<ifaddrs>?
        guard getifaddrs(&bas) == 0 else { return nil }
        defer { freeifaddrs(bas) }
        var p = bas
        while let i = p {
            let f = i.pointee
            if let sa = f.ifa_addr, let nm = f.ifa_netmask, sa.pointee.sa_family == UInt8(AF_INET),
               String(cString: f.ifa_name) == "en0" {
                let ip = sa.withMemoryRebound(to: sockaddr_in.self, capacity: 1) { UInt32(bigEndian: $0.pointee.sin_addr.s_addr) }
                let m = nm.withMemoryRebound(to: sockaddr_in.self, capacity: 1) { UInt32(bigEndian: $0.pointee.sin_addr.s_addr) }
                if ip != 0 { return AgAdresi(ip: ip, maske: m) }
            }
            p = f.ifa_next
        }
        return nil
    }

    static func adresYap(_ ip: UInt32, _ port: Int) -> sockaddr_in {
        var a = sockaddr_in()
        a.sin_len = UInt8(MemoryLayout<sockaddr_in>.size)
        a.sin_family = sa_family_t(AF_INET)
        a.sin_port = in_port_t(UInt16(port).bigEndian)
        a.sin_addr = in_addr(s_addr: ip.bigEndian)
        return a
    }

    // ------------------------------------------------------------ TCP yoklama
    enum Sonda { case acik, reddedildi, yok }

    static func tcp(_ ip: UInt32, _ port: Int, _ ms: Int32) -> Sonda {
        let s = socket(AF_INET, SOCK_STREAM, 0)
        if s < 0 { return .yok }
        defer { close(s) }
        var bir: Int32 = 1
        setsockopt(s, SOL_SOCKET, SO_NOSIGPIPE, &bir, socklen_t(MemoryLayout<Int32>.size))
        let fl = fcntl(s, F_GETFL, 0)
        _ = fcntl(s, F_SETFL, fl | O_NONBLOCK)
        var a = adresYap(ip, port)
        let r = withUnsafePointer(to: &a) {
            $0.withMemoryRebound(to: sockaddr.self, capacity: 1) { connect(s, $0, socklen_t(MemoryLayout<sockaddr_in>.size)) }
        }
        let e = errno
        if r == 0 { return .acik }
        if e == ECONNREFUSED { return .reddedildi }
        if e != EINPROGRESS { return .yok }
        var pfd = pollfd(fd: s, events: Int16(POLLOUT), revents: 0)
        if poll(&pfd, 1, ms) <= 0 { return .yok }
        var hata: Int32 = 0
        var uz = socklen_t(MemoryLayout<Int32>.size)
        getsockopt(s, SOL_SOCKET, SO_ERROR, &hata, &uz)
        if hata == 0 { return .acik }
        if hata == ECONNREFUSED { return .reddedildi }
        return .yok
    }

    // ------------------------------------------------------------ ICMP ping taraması
    static func saglama(_ b: [UInt8]) -> UInt16 {
        var t: UInt32 = 0
        var i = 0
        while i + 1 < b.count {
            t += (UInt32(b[i]) << 8) | UInt32(b[i + 1])
            i += 2
        }
        if i < b.count { t += UInt32(b[i]) << 8 }
        while (t >> 16) != 0 { t = (t & 0xFFFF) + (t >> 16) }
        return ~UInt16(t & 0xFFFF)
    }

    static func pingTara(_ hedefler: [UInt32], sure: Double) -> Set<UInt32> {
        let s = socket(AF_INET, SOCK_DGRAM, IPPROTO_ICMP)
        if s < 0 { return [] }
        defer { close(s) }
        let kimlik = UInt16.random(in: 1...0xFFFE)
        for (i, h) in hedefler.enumerated() {
            var paket = [UInt8](repeating: 0, count: 16)
            paket[0] = 8
            paket[4] = UInt8(kimlik >> 8)
            paket[5] = UInt8(kimlik & 0xFF)
            paket[6] = UInt8((i >> 8) & 0xFF)
            paket[7] = UInt8(i & 0xFF)
            let ck = saglama(paket)
            paket[2] = UInt8(ck >> 8)
            paket[3] = UInt8(ck & 0xFF)
            var a = adresYap(h, 0)
            let uz = socklen_t(MemoryLayout<sockaddr_in>.size)
            _ = paket.withUnsafeBytes { b in
                withUnsafePointer(to: &a) { ap in
                    ap.withMemoryRebound(to: sockaddr.self, capacity: 1) { sendto(s, b.baseAddress, b.count, 0, $0, uz) }
                }
            }
            if i % 32 == 31 { usleep(3000) }
        }
        var canli = Set<UInt32>()
        let bitis = Date().addingTimeInterval(sure)
        var tampon = [UInt8](repeating: 0, count: 1500)
        while Date() < bitis {
            var pfd = pollfd(fd: s, events: Int16(POLLIN), revents: 0)
            let kalan = Int32(max(1, bitis.timeIntervalSinceNow * 1000))
            if poll(&pfd, 1, kalan) <= 0 { break }
            var kaynak = sockaddr_in()
            var uz = socklen_t(MemoryLayout<sockaddr_in>.size)
            let n = tampon.withUnsafeMutableBytes { tb in
                withUnsafeMutablePointer(to: &kaynak) { kp in
                    kp.withMemoryRebound(to: sockaddr.self, capacity: 1) { recvfrom(s, tb.baseAddress, tb.count, 0, $0, &uz) }
                }
            }
            if n > 0 { canli.insert(UInt32(bigEndian: kaynak.sin_addr.s_addr)) }
        }
        return canli
    }

    // ------------------------------------------------------------ ters DNS (modem yerel adları biliyorsa)
    static func tersDns(_ ip: UInt32) -> String? {
        var a = adresYap(ip, 0)
        var ad = [CChar](repeating: 0, count: Int(NI_MAXHOST))
        let adUz = socklen_t(ad.count)
        let r = ad.withUnsafeMutableBufferPointer { ab in
            withUnsafePointer(to: &a) { ap in
                ap.withMemoryRebound(to: sockaddr.self, capacity: 1) {
                    getnameinfo($0, socklen_t(MemoryLayout<sockaddr_in>.size), ab.baseAddress, adUz, nil, 0, NI_NAMEREQD)
                }
            }
        }
        if r != 0 { return nil }
        let s = String(cString: ad)
        return s.isEmpty ? nil : s
    }
}

/// Bonjour: aynı ağdaki yazıcı, Apple cihazı, Chromecast, NAS gibi cihazların kendi adları
final class BonjourToplayici: NSObject, NetServiceBrowserDelegate, NetServiceDelegate {
    static let turler = ["_http._tcp.", "_ipp._tcp.", "_printer._tcp.", "_pdl-datastream._tcp.", "_smb._tcp.",
                         "_afpovertcp._tcp.", "_airplay._tcp.", "_raop._tcp.", "_ssh._tcp.", "_rfb._tcp.",
                         "_googlecast._tcp.", "_hap._tcp.", "_companion-link._tcp.", "_workstation._tcp.", "_scanner._tcp."]
    private var tarayicilar: [NetServiceBrowser] = []
    private var hizmetler: [NetService] = []
    private var adlar: [UInt32: (String, String)] = [:]
    private let kilit = NSLock()

    func baslat() {
        for t in BonjourToplayici.turler {
            let b = NetServiceBrowser()
            b.delegate = self
            b.searchForServices(ofType: t, inDomain: "local.")
            tarayicilar.append(b)
        }
    }

    func durdur() {
        tarayicilar.forEach { $0.stop() }
        hizmetler.forEach { $0.stop() }
        tarayicilar.removeAll()
        hizmetler.removeAll()
    }

    func sonuc() -> [UInt32: (String, String)] {
        kilit.lock()
        defer { kilit.unlock() }
        return adlar
    }

    func netServiceBrowser(_ browser: NetServiceBrowser, didFind service: NetService, moreComing: Bool) {
        hizmetler.append(service)
        service.delegate = self
        service.resolve(withTimeout: 4)
    }

    func netServiceDidResolveAddress(_ sender: NetService) {
        guard let liste = sender.addresses else { return }
        for d in liste where d.count >= MemoryLayout<sockaddr_in>.size {
            let sin = d.withUnsafeBytes { $0.loadUnaligned(as: sockaddr_in.self) }
            guard sin.sin_family == sa_family_t(AF_INET) else { continue }
            let ip = UInt32(bigEndian: sin.sin_addr.s_addr)
            kilit.lock()
            if adlar[ip] == nil { adlar[ip] = (sender.name, sender.type) }
            kilit.unlock()
        }
    }
}
