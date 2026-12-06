"""
抠杯子贴片（v4）：二次曲面拟合背景 + 高光增强 + 阴影清理 + 统一调色。
"""
import os
import numpy as np
from PIL import Image, ImageFilter

SRC = r"C:\Users\wx985\.dsh\attachments\v1\objects"
OUT = r"C:\cocktail-build\src\assets\glasses"
os.makedirs(OUT, exist_ok=True)

SHAS = {
    "coupe": "3c/3c3189232f8f3bab1e099d2bb31d7bce5d13326870277acbed9cb8c99a8966c1",
    "martini": "70/70faca01f3a346f0d7e0c5a0d76911beebdb179276a86989fa816ebe65d2555b",
    "rocks": "25/25a0a89b60441d57cec06418a873d68e37558c9a4f7efe97914a50bcb3ebcfdf",
    "highball": "6b/6b244fddf4d72cca1cbeedc6ec857900f777c52847f20d79f0db9f41353c89a5",
    "copper": "ec/ec1e7d3ab4a86b497e38fd8f4689e713f55af693b4ef0e87e601bb6544e53a24",
    "tiki": "54/54b6b419128dddd0fbcefb3141b32039cc6f5a58cb80b6b5df10f1b3573efb94",
    "wine": "90/901aa0c1bd732aca880a1a89cc7c2465a1ddd41ce519d272dcc436d379b379a9",
}

BASE_THR = 9.0
GAIN = 6.0
OPAQUE = {"copper": 14.0, "tiki": 13.0}
LIFT = 20


def fit_bg(a):
    h, w, _ = a.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    x = (xx / w) * 2 - 1
    y = (yy / h) * 2 - 1
    # 只用外围 14% 的像素拟合
    band = (np.abs(x) > 0.72) | (np.abs(y) > 0.72)
    basis = [np.ones_like(x), x, y, x * y, x * x, y * y]
    A = np.stack([b[band] for b in basis], axis=1)
    bg = np.zeros_like(a)
    for c in range(3):
        coef, *_ = np.linalg.lstsq(A, a[..., c][band], rcond=None)
        plane = sum(coef[i] * basis[i] for i in range(len(basis)))
        bg[..., c] = plane
    return bg


def key(path, thr, lift, opaque, gain=GAIN, floor=72.0):
    img = Image.open(path).convert("RGB")
    a = np.asarray(img).astype(np.float32)
    h, w, _ = a.shape

    bg = fit_bg(a)
    diff = np.abs(a - bg).max(axis=2)
    diff = np.asarray(Image.fromarray(diff.astype(np.uint8)).filter(ImageFilter.MedianFilter(3))).astype(np.float32)
    diff = np.asarray(Image.fromarray(diff.astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.0))).astype(np.float32)

    alpha = np.clip((diff - thr) * gain, 0, 255)

    lum = a.mean(axis=2)
    bg_lum = bg.mean(axis=2)
    hi = np.where(diff > 10, np.clip((lum - bg_lum - 10.0) * 3.5, 0, 255), 0)
    alpha = np.maximum(alpha, hi)
    # 淡化残影：低于阈值的薄雾直接清零
    alpha = np.clip((alpha - floor) * (255.0 / max(1.0, 255.0 - floor)), 0, 255)

    yy, xx = np.mgrid[0:h, 0:w]
    keep = (xx > w * 0.07) & (xx < w * 0.93) & (yy > h * 0.03) & (yy < h * 0.96)
    alpha[~keep] = 0

    # 轮廓加强：alpha 的边缘带额外加权并提亮
    core = np.asarray(Image.fromarray(alpha.astype(np.uint8)).filter(ImageFilter.MinFilter(3))).astype(np.float32)
    edge = np.clip(alpha - core, 0, 255)
    alpha = np.clip(alpha + edge * 1.15, 0, 255)

    # 椭圆柔边遮罩：只保留杯子所在的中部区域，去掉四角残留
    ex = (xx / w - 0.5) / 0.36
    ey = (yy / h - 0.5) / 0.47
    er = np.sqrt(ex * ex + ey * ey)
    mask = np.clip((1.05 - er) / 0.18, 0, 1)
    alpha *= mask

    if opaque:
        alpha[yy > h * 0.88] = 0

    rgb = np.clip(a + lift, 0, 255)
    gray = rgb.mean(axis=2, keepdims=True)
    rgb = rgb * 0.95 + gray * 0.05
    rgb = (rgb - 128) * 1.07 + 128
    rgb[..., 0] += 2
    rgb[..., 2] -= 2
    rgb = np.clip(rgb + edge[..., None] * 0.10, 0, 255)
    rgb = np.clip(rgb, 0, 255)

    rgba = np.dstack([rgb, alpha]).astype(np.uint8)
    return Image.fromarray(rgba, "RGBA").resize((420, 420), Image.LANCZOS)


tiles = []
# 透明杯里偏弱的三只单独给参数：(thr, gain, 淡雾阈值)
WEAK = {"highball": (5.0, 9.0, 46.0), "wine": (8.0, 7.5, 50.0), "martini": (10.0, 7.0, 54.0)}

for name, sha in SHAS.items():
    opaque = name in OPAQUE
    thr = OPAQUE.get(name, BASE_THR)
    lift = 0 if opaque else LIFT
    kw = {}
    if name in WEAK:
        w = WEAK[name]
        thr = w[0]
        kw = {"gain": w[1], "floor": w[2]}
    im = key(os.path.join(SRC, sha.replace("/", os.sep)), thr, lift, opaque, **kw)
    im.save(os.path.join(OUT, name + ".webp"), "WEBP", quality=86, method=6)
    tile = Image.new("RGBA", (420, 420), (20, 17, 15, 255))
    tile.alpha_composite(im)
    tiles.append(tile)
    kb = os.path.getsize(os.path.join(OUT, name + ".webp")) / 1024
    cov = (np.asarray(im)[..., 3] > 20).mean()
    print(f"{name:9s} {kb:5.1f} KB  coverage={cov:.3f}")

grid = Image.new("RGB", (420 * 4, 420 * 2), (12, 10, 9))
for i, tile in enumerate(tiles):
    grid.paste(tile.convert("RGB"), ((i % 4) * 420, (i // 4) * 420))
grid.save(r"C:\Users\wx985\OneDrive\文档\deepseek-harness\default-workspace\_glass-sheet.png")
print("sheet saved")
