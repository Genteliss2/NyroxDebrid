"""Génère le logo de NyroxDebrid : assets/icon.png (512), assets/icon.ico (multi-tailles), assets/tray.png (32).

Dessin original : un « N » en ruban continu (dégradé rouge vif → rouge sombre) sur un carré arrondi noir,
avec un petit point lumineux au bout du ruban (l'IA qui travaille sur l'ordinateur).
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

S = 1024  # dessin en grand, réduit à la fin (bords lisses)
out = Path(__file__).resolve().parent.parent / "assets"
out.mkdir(exist_ok=True)


def lerp(c1, c2, t):
    return tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(len(c1)))


def gradient(size, stops, diagonal=True):
    """Dégradé (liste de couleurs) en diagonale haut-gauche → bas-droite."""
    w, h = size
    g = Image.new("RGBA", size)
    px = g.load()
    n = len(stops) - 1
    for y in range(h):
        for x in range(w):
            t = (x + y) / (w + h - 2) if diagonal else y / (h - 1)
            k = min(int(t * n), n - 1)
            px[x, y] = lerp(stops[k], stops[k + 1], t * n - k)
    return g


img = Image.new("RGBA", (S, S), (0, 0, 0, 0))

# Fond : carré arrondi bleu nuit
m, R = 60, 230
mask = Image.new("L", (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle([m, m, S - m, S - m], radius=R, fill=255)
bg = gradient((S, S), [(18, 10, 12, 255), (8, 5, 6, 255)])
img.paste(bg, (0, 0), mask)
ImageDraw.Draw(img).rounded_rectangle([m, m, S - m, S - m], radius=R, outline=(255, 255, 255, 30), width=6)

# Ruban en « N » : trois traits épais reliés, bouts arrondis
W = 118
x1, x2, top, bot = 330, 694, 300, 724
pts = [(x1, bot), (x1, top), (x2, bot), (x2, top)]
shape = Image.new("L", (S, S), 0)
d = ImageDraw.Draw(shape)
d.line(pts, fill=255, width=W, joint="curve")
for p in (pts[0], pts[-1]):
    d.ellipse([p[0] - W / 2, p[1] - W / 2, p[0] + W / 2, p[1] + W / 2], fill=255)
ribbon = gradient((S, S), [(255, 80, 80, 255), (255, 45, 59, 255), (180, 20, 30, 255)])
ribbon.putalpha(shape)

# Halo doux sous le ruban
glow = ribbon.filter(ImageFilter.GaussianBlur(38))
glow.putalpha(glow.getchannel("A").point(lambda v: int(v * 0.5)))
img = Image.alpha_composite(img, glow)
img = Image.alpha_composite(img, ribbon)

# Point lumineux au-dessus du dernier bout du ruban
dot = Image.new("RGBA", (S, S), (0, 0, 0, 0))
cx, cy, r = x2 + 112, top - 92, 44
ImageDraw.Draw(dot).ellipse([cx - r, cy - r, cx + r, cy + r], fill=(236, 240, 255, 255))
dglow = dot.filter(ImageFilter.GaussianBlur(26))
img = Image.alpha_composite(img, dglow)
img = Image.alpha_composite(img, dot)

final = img.resize((512, 512), Image.LANCZOS)
final.save(out / "icon.png")
final.save(out / "icon.ico", sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
img.resize((32, 32), Image.LANCZOS).save(out / "tray.png")
print("logo généré dans", out)
