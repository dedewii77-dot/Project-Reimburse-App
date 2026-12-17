#!/usr/bin/env python3
"""Membuat aset brand dari gambar sumber di design/source/.

Jalankan dari akar repo:  python3 scripts/build-assets.py
Butuh: Pillow, numpy.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "design" / "source"
OUT = ROOT / "public" / "assets"
BRAND = OUT / "brand"
ILL = OUT / "illustrations"
HERO = OUT / "hero"
for d in (BRAND, ILL, HERO):
    d.mkdir(parents=True, exist_ok=True)

TEAL = (13, 128, 125)  # #0d807d, warna ikon sumber


def bbox_of(mask):
    ys, xs = np.where(mask)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


# ---------- 1. Ikon aplikasi (favicon) ----------
spec = Image.open(SRC / "ikon-teal.png").convert("RGB")
a = np.asarray(spec).astype(int)
teal_mask = (abs(a[..., 0] - TEAL[0]) < 12) & (abs(a[..., 1] - TEAL[1]) < 12) & (abs(a[..., 2] - TEAL[2]) < 12)

# Ikon 512 ada di sisi kiri gambar (x < 900)
left = teal_mask.copy()
left[:, 900:] = False
x0, y0, x1, y1 = bbox_of(left)
side = max(x1 - x0, y1 - y0)
icon = spec.crop((x0, y0, x0 + side, y0 + side)).convert("RGBA")

# Buat sudut luar transparan: isi dari 4 sudut pada piksel hampir putih
arr = np.asarray(icon).copy()
h, w = arr.shape[:2]
light = (arr[..., :3].min(axis=2) > 225)
visited = np.zeros((h, w), bool)
stack = [(0, 0), (0, w - 1), (h - 1, 0), (h - 1, w - 1)]
while stack:
    y, x = stack.pop()
    if y < 0 or x < 0 or y >= h or x >= w or visited[y, x] or not light[y, x]:
        continue
    visited[y, x] = True
    stack += [(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)]
arr[visited, 3] = 0
icon_rgba = Image.fromarray(arr)
icon512 = icon_rgba.resize((512, 512), Image.LANCZOS)
icon512.save(BRAND / "icon-512.png")
icon512.resize((192, 192), Image.LANCZOS).save(BRAND / "icon-192.png")

# apple-touch-icon: tanpa transparansi (iOS membulatkan sendiri)
apple = Image.new("RGB", (180, 180), TEAL)
glyph = icon512.resize((180, 180), Image.LANCZOS)
apple_full = Image.new("RGBA", (512, 512), TEAL + (255,))
apple_full.alpha_composite(icon512)
apple_full.convert("RGB").resize((180, 180), Image.LANCZOS).save(BRAND / "apple-touch-icon.png")

# Favicon kecil: pakai ikon penuh agar tetap terbaca
for s in (16, 32, 48):
    icon512.resize((s, s), Image.LANCZOS).save(BRAND / f"favicon-{s}.png")
icon512.save(
    ROOT / "src" / "app" / "favicon.ico",
    sizes=[(16, 16), (32, 32), (48, 48)],
)
icon512.save(BRAND / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])

# ---------- 2. Logo (glyph struk) ----------
# Glyph = piksel putih di dalam kotak teal. Alpha = kadar putih.
g = np.asarray(icon512).astype(float)
inside = g[..., 3] > 0
whiteness = np.clip((g[..., :3].mean(axis=2) - TEAL[1]) / (255 - TEAL[1]), 0, 1)
alpha = (whiteness * inside).astype(float)
m = int(512 * 0.09)  # abaikan tepi ubin (halo antialias)
alpha[:m, :] = 0; alpha[-m:, :] = 0; alpha[:, :m] = 0; alpha[:, -m:] = 0
# potong ke bbox glyph
gx0, gy0, gx1, gy1 = bbox_of(alpha > 0.5)
pad = 6


def glyph_img(color):
    out = np.zeros((512, 512, 4), np.uint8)
    out[..., 0], out[..., 1], out[..., 2] = color
    out[..., 3] = (alpha * 255).astype(np.uint8)
    im = Image.fromarray(out)
    return im.crop((gx0 - pad, gy0 - pad, gx1 + pad, gy1 + pad))


glyph_img((255, 255, 255)).save(BRAND / "logo-mark-white.png")
glyph_img(TEAL).save(BRAND / "logo-mark-teal.png")

# ---------- 3. Logo biru asli + varian teal ----------
blue = Image.open(SRC / "logo-biru.png").convert("RGB")
b = np.asarray(blue).astype(int)
ink = b.min(axis=2) < 235  # bukan putih


def ink_crop(box):
    sub = ink[box[1]:box[3], box[0]:box[2]]
    bx0, by0, bx1, by1 = bbox_of(sub)
    return (box[0] + bx0 - 8, box[1] + by0 - 8, box[0] + bx1 + 8, box[1] + by1 + 8)


top_box = ink_crop((400, 80, 1150, 560))
horiz_box = ink_crop((200, 620, 1400, 900))


def to_rgba_from_white(im):
    """Putih -> transparan (alpha dari jarak ke putih)."""
    arr = np.asarray(im.convert("RGB")).astype(float)
    dist = 255 - arr.min(axis=2)
    alpha = np.clip(dist / 60, 0, 1)
    # un-premultiply kasar: pertahankan warna asli di mana alpha > 0
    out = np.dstack([arr, alpha * 255]).astype(np.uint8)
    return Image.fromarray(out)


def recolor_teal(im_rgba):
    """Geser warna biru -> teal, mempertahankan terang/gelap."""
    rgb = im_rgba.convert("RGB")
    hsv = np.asarray(rgb.convert("HSV")).astype(int)
    hsv[..., 0] = (hsv[..., 0] + int((178 - 218) / 360 * 255)) % 256  # ~ -40 derajat
    out = Image.fromarray(hsv.astype(np.uint8), "HSV").convert("RGB")
    res = out.convert("RGBA")
    res.putalpha(im_rgba.split()[3])
    return res


for name, box in (("icon", top_box), ("horizontal", horiz_box)):
    crop = blue.crop(box)
    rgba = to_rgba_from_white(crop)
    rgba.save(BRAND / f"logo-{name}-biru-asli.png")
    recolor_teal(rgba).save(BRAND / f"logo-{name}-teal.png")

# Horizontal putih (monokrom) untuk latar teal
hz = to_rgba_from_white(blue.crop(horiz_box))
alpha_hz = np.asarray(hz)[..., 3]
white = np.zeros((*alpha_hz.shape, 4), np.uint8)
white[..., :3] = 255
white[..., 3] = alpha_hz
Image.fromarray(white).save(BRAND / "logo-horizontal-putih.png")

# ---------- 4. Hero: mockup dashboard ----------
dash = Image.open(SRC / "dashboard-laptop.png").convert("RGB")
dash.save(HERO / "dashboard-laptop.webp", quality=88, method=6)
dash.save(HERO / "dashboard-laptop.jpg", quality=88, optimize=True)

# ---------- 5. Set 6 ilustrasi ----------
sheet = Image.open(SRC / "ilustrasi-6.png").convert("RGB")
d = ImageDraw.Draw(sheet)
# hapus lingkaran bernomor (kira-kira di pojok kiri-atas tiap sel)
for (cx, cy) in ((97, 95), (511, 95), (933, 95), (97, 438), (511, 438), (933, 438)):
    d.ellipse((cx - 24, cy - 24, cx + 24, cy + 24), fill=(255, 255, 255))

cells = {
    "ajukan": (70, 60, 440, 370),
    "setujui": (470, 60, 860, 370),
    "bayar": (890, 60, 1290, 370),
    "kosong": (90, 400, 450, 700),
    "berhasil": (490, 400, 860, 700),
    "galat": (900, 400, 1290, 700),
}
for name, box in cells.items():
    c = sheet.crop(box)
    arr = np.asarray(c).astype(int)
    nonwhite = arr.min(axis=2) < 246
    bx0, by0, bx1, by1 = bbox_of(nonwhite)
    c = c.crop((max(bx0 - 10, 0), max(by0 - 10, 0), min(bx1 + 10, c.width), min(by1 + 10, c.height)))
    c.save(ILL / f"{name}.webp", quality=90, method=6)
    c.save(ILL / f"{name}.png", optimize=True)
    print(name, c.size)

print("selesai")
