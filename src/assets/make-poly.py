"""
生成两样东西：
1) GLASS_POLY  —— 每种杯型的杯腔多边形（每行左右杯壁，采样自抠图）
2) GLASS_LEVEL —— 体积→液面高度查表（锥形杯体积随高度非线性，必须按面积积分）
"""
import os
import json
import numpy as np
from PIL import Image

GLASS_DIR = r"C:\cocktail-build\src\assets\glasses"
OUT_JS = r"C:\cocktail-build\src\glass-poly.js"

CFG = {
    "coupe":    dict(band=(25, 51), x=(26, 74)),
    "martini":  dict(band=(10, 42), x=(25, 75)),
    "rocks":    dict(band=(23, 77), x=(29, 71)),
    "highball": dict(band=(9, 90),  x=(32, 68)),
    "wine":     dict(band=(15, 58), x=(33, 67)),
    "copper":   dict(band=(28, 80), x=(26, 66)),
    "tiki":     dict(band=(25, 87), x=(28, 72)),
}
WALL = 5
POLY_ROWS = 15
LEVEL_ROWS = 64
THR = 22


def walls(a, y, x0, x1):
    row = a[y, x0:x1]
    idx = np.where(row > THR)[0]
    if len(idx) < 2:
        return None
    return x0 + idx[0], x0 + idx[-1]


def sample(name):
    cfg = CFG[name]
    img = Image.open(os.path.join(GLASS_DIR, name + ".webp")).convert("RGBA")
    a = np.asarray(img)[..., 3]
    h, w = a.shape
    top, bot = cfg["band"]
    y0, y1 = int(h * top / 100), int(h * bot / 100)
    x0, x1 = int(w * cfg["x"][0] / 100), int(w * cfg["x"][1] / 100)

    # 多边形：成对采样，保证左右对称对应
    rows = []
    for i in range(POLY_ROWS):
        y = int(round(y0 + (y1 - y0) * i / (POLY_ROWS - 1)))
        e = walls(a, y, x0, x1)
        if not e:
            continue
        l, r = e[0] + WALL, e[1] - WALL
        if r - l < 8:
            continue
        rows.append((y, l, r))

    if not rows:
        return None, None

    poly = [[round(l / w * 100, 1), round(y / h * 100, 1)] for y, l, r in rows] + \
           [[round(r / w * 100, 1), round(y / h * 100, 1)] for y, l, r in reversed(rows)]

    # 体积→高度：按行宽积分（从杯底往上）
    widths = []
    for i in range(LEVEL_ROWS):
        y = int(round(y0 + (y1 - y0) * i / (LEVEL_ROWS - 1)))
        e = walls(a, y, x0, x1)
        widths.append(max(0, (e[1] - e[0])) if e else 0)

    total = sum(widths) or 1
    cum, acc = [], 0.0
    for i in range(len(widths) - 1, -1, -1):   # 从底部往上累加
        acc += widths[i]
        y = y0 + (y1 - y0) * i / (LEVEL_ROWS - 1)
        cum.append([round(acc / total, 4), round(y / h * 100, 1)])
    # cum 已经是「从底到该高度占总体积的比例」
    level_table = cum

    return poly, level_table


polys, levels = {}, {}
for name in CFG:
    p, lv = sample(name)
    polys[name] = p or []
    levels[name] = lv or []
    if p:
        xs = [q[0] for q in p]
        print(f"{name:9s} poly={len(p):3d}  x={min(xs):5.1f}..{max(xs):5.1f}  level={len(lv)} pts  "
              f"topCum={lv[-1][0]:.2f}")
    else:
        print(f"{name:9s} FAILED")

body = ("/* 自动生成：液面多边形 + 体积→高度查表 */\n"
        "window.GLASS_POLY = " + json.dumps(polys, ensure_ascii=False, separators=(",", ":")) + ";\n"
        "window.GLASS_LEVEL = " + json.dumps(levels, ensure_ascii=False, separators=(",", ":")) + ";\n")
with open(OUT_JS, "w", encoding="utf-8") as f:
    f.write(body)
print("written", OUT_JS, os.path.getsize(OUT_JS), "bytes")
