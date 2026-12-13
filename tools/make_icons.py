"""Genera los iconos de Gravitest (icons/*.png). Uso: python tools/make_icons.py"""
from pathlib import Path
from PIL import Image, ImageDraw

S = 1024
out = Path(__file__).resolve().parent.parent / "icons"
out.mkdir(exist_ok=True)

img = Image.new("RGB", (S, S))
d = ImageDraw.Draw(img)
# cielo en degradado
for y in range(S):
    t = y / S
    c = tuple(int(a + (b - a) * t) for a, b in zip((127, 208, 255), (201, 236, 255)))
    d.line([(0, y), (S, y)], fill=c)


def tower(x, y, s, h, top, front, side):
    lift = h
    sx = lift * 0.4
    L, T = x - sx, y - lift
    d.polygon([(L, T + s), (L + s, T + s), (x + s, y + s), (x, y + s)], fill=front)
    d.polygon([(L + s, T), (x + s, y), (x + s, y + s), (L + s, T + s)], fill=side)
    d.rounded_rectangle([L, T, L + s, T + s], radius=s * 0.1, fill=top)
    return L, T


# madera (zona segura: 80 % central)
d.rounded_rectangle([170, 560, 870, 880], radius=60, fill=(94, 58, 26))
d.rounded_rectangle([170, 530, 870, 850], radius=60, fill=(211, 154, 90))
# meta azul baja
L, T = tower(560, 600, 220, 70, (47, 111, 224), (30, 80, 170), (22, 60, 130))
cx, cy = L + 110, T + 110
d.ellipse([cx - 72, cy - 72, cx + 72, cy + 72], fill=(150, 190, 250))
d.ellipse([cx - 52, cy - 52, cx + 52, cy + 52], fill=(20, 45, 100))
# torre morada alta
L, T = tower(300, 470, 250, 260, (138, 79, 214), (96, 52, 160), (70, 36, 120))
cx, cy = L + 125, T + 125
d.ellipse([cx - 55, cy - 55, cx + 55, cy + 55], fill=(60, 30, 100))
# canica con carita
r = 95
mx, my = cx, cy - 70
d.ellipse([mx - r, my - r, mx + r, my + r], fill=(88, 115, 168))
d.ellipse([mx - r + 10, my - r + 6, mx + r - 14, my + r - 18], fill=(207, 227, 255))
for ex in (-34, 34):
    d.ellipse([mx + ex - 20, my - 30, mx + ex + 20, my + 10], fill=(255, 255, 255))
    d.ellipse([mx + ex - 9, my - 16, mx + ex + 11, my + 4], fill=(31, 42, 74))
d.arc([mx - 30, my - 5, mx + 30, my + 45], 20, 160, fill=(31, 42, 74), width=10)
d.ellipse([mx - 72, my + 10, mx - 48, my + 30], fill=(255, 150, 175))
d.ellipse([mx + 48, my + 10, mx + 72, my + 30], fill=(255, 150, 175))

for n in (512, 192):
    img.resize((n, n), Image.LANCZOS).save(out / f"icon-{n}.png", optimize=True)
img.resize((180, 180), Image.LANCZOS).save(out / "apple-touch-icon.png", optimize=True)
print("ok", out)
