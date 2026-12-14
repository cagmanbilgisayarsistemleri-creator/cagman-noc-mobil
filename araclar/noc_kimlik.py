# -*- coding: utf-8 -*-
r"""Çağman NOC iPhone uygulaması: uygulama kimliği (com.cagman.noc) + bildirim yetkisi + App Store profili.
Brostech ile aynı geliştirici hesabı ve dağıtım sertifikası kullanılır (D:\PROGRAMLAR\BROSTECH MOBIL\gizli).
Kullanım: python araclar\noc_kimlik.py <AuthKey.p8> <KEY_ID> <ISSUER_ID>"""
import base64
import os
import sys
import urllib.parse

BROSTECH = r"D:\PROGRAMLAR\BROSTECH MOBIL\araclar"
sys.path.insert(0, BROSTECH)
from ios_imza_hazirla import jeton, istek  # noqa: E402

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GIZLI = os.path.join(KOK, "gizli")
BUNDLE = "com.cagman.noc"
GORUNEN = "Cagman NOC"
PROFIL_ADI = "CAGMAN NOC App Store"


def main():
    p8, kid, iss = sys.argv[1:4]
    t = jeton(p8, kid, iss)
    b = [x for x in istek(t, "GET", f"/bundleIds?filter[identifier]={BUNDLE}")["data"]
         if x["attributes"]["identifier"] == BUNDLE]
    if b:
        bid = b[0]["id"]
    else:
        bid = istek(t, "POST", "/bundleIds", {"data": {"type": "bundleIds", "attributes": {
            "identifier": BUNDLE, "name": GORUNEN, "platform": "IOS"}}})["data"]["id"]
    print("uygulama kimliği:", BUNDLE, bid)

    yetkiler = [x["attributes"]["capabilityType"] for x in istek(t, "GET", f"/bundleIds/{bid}/bundleIdCapabilities")["data"]]
    if "PUSH_NOTIFICATIONS" not in yetkiler:
        istek(t, "POST", "/bundleIdCapabilities", {"data": {"type": "bundleIdCapabilities",
              "attributes": {"capabilityType": "PUSH_NOTIFICATIONS"},
              "relationships": {"bundleId": {"data": {"type": "bundleIds", "id": bid}}}}})
        print("bildirim yetkisi eklendi")
    else:
        print("bildirim yetkisi zaten var")

    sertler = istek(t, "GET", "/certificates?filter[certificateType]=DISTRIBUTION&limit=50")["data"]
    sertler.sort(key=lambda s: s["attributes"]["expirationDate"], reverse=True)
    sid = sertler[0]["id"]
    print("sertifika:", sid, sertler[0]["attributes"]["expirationDate"][:10])

    for p in istek(t, "GET", "/profiles?filter[name]=" + urllib.parse.quote(PROFIL_ADI))["data"]:
        if p["attributes"]["name"] == PROFIL_ADI:
            istek(t, "DELETE", f"/profiles/{p['id']}")
            print("eski profil silindi")
    p = istek(t, "POST", "/profiles", {"data": {"type": "profiles",
        "attributes": {"name": PROFIL_ADI, "profileType": "IOS_APP_STORE"},
        "relationships": {"bundleId": {"data": {"type": "bundleIds", "id": bid}},
                          "certificates": {"data": [{"type": "certificates", "id": sid}]}}}})["data"]
    os.makedirs(GIZLI, exist_ok=True)
    yol = os.path.join(GIZLI, PROFIL_ADI.replace(" ", "_") + ".mobileprovision")
    open(yol, "wb").write(base64.b64decode(p["attributes"]["profileContent"]))
    print("profil:", p["attributes"]["name"], p["attributes"]["uuid"], "→", yol)


if __name__ == "__main__":
    main()
