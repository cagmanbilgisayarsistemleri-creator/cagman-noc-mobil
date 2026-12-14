# -*- coding: utf-8 -*-
"""iPhone uygulama simgesi (1024, köşesiz, saydamsız) + açılış görseli — NOC markasıyla aynı (lacivert zemin, renkli baş, cyan hale)."""
import os
from PIL import Image, ImageDraw, ImageFilter

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CRM = r"D:\PROGRAMLAR\BROSTECH CRM\crm-proje\static"
L1, L2, CYAN = (5, 8, 13), (14, 38, 84), (0, 229, 255)


def kirp(im):
    return im.crop(im.getchannel("A").getbbox())


RENKLI = kirp(Image.open(os.path.join(CRM, "logo_cagman_antet.png")).convert("RGBA"))
SILUET = kirp(Image.open(os.path.join(CRM, "image", "logo-motif.png")).convert("RGBA"))


def sigdir(im, kutu):
    o = min(kutu / im.width, kutu / im.height)
    return im.resize((int(im.width * o), int(im.height * o)), Image.LANCZOS)


def zemin(w, h):
    z = Image.new("RGBA", (w, h))
    d = ImageDraw.Draw(z)
    for y in range(h):
        t = y / (h - 1)
        d.line([(0, y), (w, y)], fill=tuple(int(L2[k] + (L1[k] - L2[k]) * t) for k in range(3)) + (255,))
    return z


def bas_koy(z, kutu, merkez):
    bas = sigdir(RENKLI, kutu)
    sil = sigdir(SILUET, kutu)
    x, y = merkez[0] - bas.width // 2, merkez[1] - bas.height // 2
    hale = Image.new("RGBA", z.size, (0, 0, 0, 0))
    hz = Image.new("RGBA", sil.size, CYAN + (0,))
    hz.putalpha(sil.getchannel("A").point(lambda v: int(v * .55)))
    hale.paste(hz, (merkez[0] - sil.width // 2, merkez[1] - sil.height // 2), hz)
    z = Image.alpha_composite(z, hale.filter(ImageFilter.GaussianBlur(kutu / 22)))
    k = Image.new("RGBA", z.size, (0, 0, 0, 0))
    k.paste(bas, (x, y), bas)
    return Image.alpha_composite(z, k)


s = bas_koy(zemin(1024, 1024), 780, (512, 520)).convert("RGB")
s.save(os.path.join(KOK, "simge", "ios-1024.png"))
a = bas_koy(Image.new("RGBA", (2732, 2732), L1 + (255,)), 620, (1366, 1366)).convert("RGB")
a.save(os.path.join(KOK, "simge", "acilis-2732.png"))
print("simge ve açılış görseli hazır")
