import UIKit
import Capacitor
import CryptoKit
import Security

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        return true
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
        CAPPluginMethod(name: "istek", returnType: CAPPluginReturnPromise)
    ]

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
