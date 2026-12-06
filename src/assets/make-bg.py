"""生成深色吧台底板：上半为虚化的酒吧背景，下半为木质台面"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 1080, 720
HORIZON = 0.58
rng = np.random.default_rng(20261105)

yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
nx, ny = xx / W, yy / H

base = np.zeros((H, W, 3), dtype=np.float32)
base[..., 0] = 18
base[..., 1] = 14
base[..., 2] = 12

# 台面（下半）：木质 + 横向纹理
wood = np.sin(yy * 0.055 + nx * 3.4) * 0.5 + np.sin(yy * 0.017 + nx * 1.3) * 0.3
wood = wood * 7.0
on_counter = (ny > HORIZON).astype(np.float32)
base[..., 0] += on_counter * (34 + wood)
base[..., 1] += on_counter * (24 + wood * 0.8)
base[..., 2] += on_counter * (17 + wood * 0.55)

# 台面前缘更暗一点
front = np.clip((ny - 0.82) / 0.18, 0, 1)[..., None]
base *= (1 - front * 0.45)

# 左上暖光
glow = np.exp(-(((nx - 0.16) ** 2) / 0.09 + ((ny - 0.06) ** 2) / 0.10))
base[..., 0] += glow * 130
base[..., 1] += glow * 86
base[..., 2] += glow * 38

# 背景散景
bokeh = np.zeros((H, W, 3), dtype=np.float32)
for cx, cy, r, amp in [(0.10, 0.13, 0.085, 1.0), (0.26, 0.08, 0.05, 0.7), (0.46, 0.12, 0.038, 0.5),
                       (0.72, 0.07, 0.055, 0.6), (0.90, 0.16, 0.07, 0.8), (0.62, 0.24, 0.03, 0.4)]:
    d = np.sqrt((nx - cx) ** 2 + (ny - cy) ** 2)
    ring = np.exp(-(d * d) / (r * r * 1.1)) * amp
    bokeh += ring[..., None] * np.array([255, 186, 108], dtype=np.float32) * 0.5
above = (ny < HORIZON + 0.02).astype(np.float32)[..., None]
base += bokeh * above

# 台面反光：一条横向柔和高光
refl = np.exp(-((ny - 0.62) ** 2) / 0.0034) * 0.16
base += refl[..., None] * np.array([255, 214, 160], dtype=np.float32)

# 颗粒
base += rng.normal(0, 3.0, (H, W, 1))

img = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), 'RGB')
img = img.filter(ImageFilter.GaussianBlur(1.1))

# 暗角
vig = 1 - np.clip(((nx - 0.5) ** 2 / 0.46 + (ny - 0.52) ** 2 / 0.52), 0, 1) * 0.5
arr = np.asarray(img).astype(np.float32) * vig[..., None]
img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGB')

img.resize((540, 360), Image.LANCZOS).save(
    'C:/cocktail-build/src/assets/bar-bg.jpg', 'JPEG', quality=86, optimize=True)
print('saved 540x360')
