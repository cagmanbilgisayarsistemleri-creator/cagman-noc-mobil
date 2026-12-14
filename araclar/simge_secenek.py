# -*- coding: utf-8 -*-
"""NOC simgesi için 3 seçenek (Brostech'ten ayrışsın): A nabız çizgisi, B radar halkaları, C durum rozeti."""
import os, math
from PIL import Image, ImageDraw, ImageFilter

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CRM = r"D:\PROGRAMLAR\BROSTECH CRM\crm-proje\static"
N = 1024


def kirp(im):
    return im.crop(im.getchannel("A").getbbox())


SILUET = kirp(Image.open(os.path.join(CRM, "image", "logo-motif.png")).convert("RGBA"))
RENKLI = kirp(Image.open(os.path.join(CRM, "logo_cagman_antet.png")).convert("RGBA"))


def sigdir(im, k):
    o = min(k / im.width, k / im.height)
    return im.resize((int(im.width * o), int(im.height * o)), Image.LANCZOS)


def egim(ust, alt):
    z = Image.new("RGBA", (N, N)); d = ImageDraw.Draw(z)
    for y in range(N):
        t = y / (N - 1); d.line([(0, y), (N, y)], fill=tuple(int(ust[k] + (alt[k] - ust[k]) * t) for k in range(3)) + (255,))
    return z


def boyali_siluet(k, r1, r2):
    s = sigdir(SILUET, k)
    g = Image.new("RGBA", s.size); d = ImageDraw.Draw(g)
    for x in range(s.width):
        t = x / max(1, s.width - 1); d.line([(x, 0), (x, s.height)], fill=tuple(int(r1[i] + (r2[i] - r1[i]) * t) for i in range(3)) + (255,))
    g.putalpha(s.getchannel("A")); return g


def hale(z, sekil, xy, renk, guc, bul):
    h = Image.new("RGBA", z.size, (0, 0, 0, 0))
    m = Image.new("RGBA", sekil.size, renk + (0,)); m.putalpha(sekil.getchannel("A").point(lambda v: int(v * guc)))
    h.paste(m, xy, m); return Image.alpha_composite(z, h.filter(ImageFilter.GaussianBlur(bul)))


def koy(z, im, xy):
    k = Image.new("RGBA", z.size, (0, 0, 0, 0)); k.paste(im, xy, im); return Image.alpha_composite(z, k)


# A: siyah-lacivert zemin, cyan baş, altta nabız (izleme) çizgisi
z = egim((4, 10, 22), (2, 4, 9))
b = boyali_siluet(640, (34, 211, 238), (167, 139, 250))
xy = ((N - b.width) // 2 + 20, 120)
z = hale(z, b, xy, (34, 211, 238), .55, 40); z = koy(z, b, xy)
c = Image.new("RGBA", (N, N), (0, 0, 0, 0)); d = ImageDraw.Draw(c)
yb = 830; nokta = [(90, yb), (330, yb), (390, yb - 90), (450, yb + 70), (510, yb - 150), (570, yb), (934, yb)]
d.line(nokta, fill=(52, 211, 153, 255), width=34, joint="curve")
z = Image.alpha_composite(z, c.filter(ImageFilter.GaussianBlur(14))); z = Image.alpha_composite(z, c)
z.convert("RGB").save(os.path.join(KOK, "simge", "secenek_A.png"))

# B: radar halkaları, renkli baş
z = egim((6, 20, 44), (2, 6, 14))
c = Image.new("RGBA", (N, N), (0, 0, 0, 0)); d = ImageDraw.Draw(c)
for i, r in enumerate((470, 370, 270)):
    d.ellipse([512 - r, 512 - r, 512 + r, 512 + r], outline=(34, 211, 238, 70 + i * 30), width=10)
d.pieslice([512 - 470, 512 - 470, 512 + 470, 512 + 470], -60, -20, fill=(34, 211, 238, 45))
z = Image.alpha_composite(z, c)
b = sigdir(RENKLI, 600); xy = ((N - b.width) // 2, (N - b.height) // 2 + 10)
z = hale(z, sigdir(SILUET, 600), xy, (0, 229, 255), .5, 30); z = koy(z, b, xy)
z.convert("RGB").save(os.path.join(KOK, "simge", "secenek_B.png"))

# C: mevcut koyu simge + yeşil "canlı" rozet
z = Image.open(os.path.join(KOK, "simge", "ios-1024.png")).convert("RGBA")
z = z.resize((N, N))
c = Image.new("RGBA", (N, N), (0, 0, 0, 0)); d = ImageDraw.Draw(c)
cx, cy, R = 790, 790, 150
d.ellipse([cx - R - 26, cy - R - 26, cx + R + 26, cy + R + 26], fill=(5, 8, 13, 255))
d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=(16, 185, 129, 255))
d.line([(cx - 95, cy), (cx - 40, cy), (cx - 12, cy - 60), (cx + 20, cy + 55), (cx + 45, cy), (cx + 95, cy)], fill=(255, 255, 255, 255), width=24, joint="curve")
z = Image.alpha_composite(z, c)
z.convert("RGB").save(os.path.join(KOK, "simge", "secenek_C.png"))

# karşılaştırma: Brostech + 3 seçenek, ana ekranda nasıl durur (köşeli maske)
br = Image.open(r"D:\PROGRAMLAR\BROSTECH MOBIL\simge\ios-1024.png").convert("RGBA")
tahta = Image.new("RGB", (4 * 250 + 50, 330), (24, 28, 36)); dd = ImageDraw.Draw(tahta)
m = Image.new("L", (200, 200), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, 199, 199], 45, fill=255)
for i, (ad, im) in enumerate([("BROSTECH", br), ("A", Image.open(os.path.join(KOK, "simge", "secenek_A.png"))),
                              ("B", Image.open(os.path.join(KOK, "simge", "secenek_B.png"))), ("C", Image.open(os.path.join(KOK, "simge", "secenek_C.png")))]):
    k = im.convert("RGB").resize((200, 200), Image.LANCZOS); tahta.paste(k, (35 + i * 250, 40), m)
    dd.text((35 + i * 250 + 100, 270), ad, fill=(230, 235, 240), anchor="mm", font_size=28)
tahta.save(os.path.join(KOK, "gorsel", "simge_secenekleri.png"))
print("tamam")
