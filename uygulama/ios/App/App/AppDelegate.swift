import UIKit
import Capacitor
import CryptoKit
import Security
import LocalAuthentication
import UserNotifications

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        bildirimDugmeleri()
        // Çift dokunuş / iki parmakla büyütmeyi kapat (uygulama ekranı sabit ölçekte kalsın)
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { [weak self] in
            guard let vc = self?.window?.rootViewController as? CAPBridgeViewController, let sv = vc.webView?.scrollView else { return }
            sv.minimumZoomScale = 1; sv.maximumZoomScale = 1; sv.bouncesZoom = false
            sv.pinchGestureRecognizer?.isEnabled = false
        }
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
        CAPPluginMethod(name: "bioDogrula", returnType: CAPPluginReturnPromise)
    ]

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
