"""生成 Cocktail Lab 图标：透明底 + 极简马天尼轮廓线。"""
from PIL import Image, ImageDraw
import struct, io, os

OUT_DIR = os.path.dirname(os.path.abspath(__file__))
LINE = (17, 17, 17)
LINE_DARK = (17, 17, 17)


def polyline(d, pts, w, color):
    d.line(pts, fill=color, width=max(1, int(round(w))), joint="curve")
    r = w / 2.0
    for (x, y) in (pts[0], pts[-1]):
        d.ellipse([x - r, y - r, x + r, y + r], fill=color)


def draw_icon(size, color=LINE, ss=4, garnish="dot"):
    S = size * ss
    k = S / size
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    c = color + (255,)

    big = size >= 32
    w = max(1.5, 0.034 * size) * k

    if big:
        rim_y, apex_y, bowl_x = 0.305, 0.615, 0.295
        stem_bottom, base_y, base_half = 0.750, 0.778, 0.108
    else:
        rim_y, apex_y, bowl_x = 0.270, 0.620, 0.230
        stem_bottom, base_y, base_half = 0.755, 0.790, 0.142
        w = max(1.25, 0.050 * size) * k

    tri = [(bowl_x * S, rim_y * S), ((1 - bowl_x) * S, rim_y * S), (0.5 * S, apex_y * S)]
    polyline(d, tri + [tri[0]], w, c)
    polyline(d, [(0.5 * S, apex_y * S), (0.5 * S, stem_bottom * S)], w, c)
    polyline(d, [((0.5 - base_half) * S, base_y * S), ((0.5 + base_half) * S, base_y * S)], w, c)

    if big and garnish != "none":
        r = 0.040 * size * k
        cx, cy = 0.588 * S, 0.266 * S
        if garnish == "dot":
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=c)
        else:  # dot + pick
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=c)
            polyline(d, [(0.607 * S, 0.300 * S), (0.664 * S, 0.196 * S)], w * 0.75, c)

    return img.resize((size, size), Image.LANCZOS)


def write_ico(path, sizes, color=LINE, garnish="dot"):
    blobs = []
    for s in sizes:
        buf = io.BytesIO()
        draw_icon(s, color, garnish=garnish).save(buf, format="PNG")
        blobs.append((s, buf.getvalue()))
    header = struct.pack("<HHH", 0, 1, len(blobs))
    offset = 6 + 16 * len(blobs)
    entries, data = b"", b""
    for s, blob in blobs:
        entries += struct.pack("<BBBBHHII", s if s < 256 else 0, s if s < 256 else 0,
                               0, 0, 1, 32, len(blob), offset)
        offset += len(blob)
        data += blob
    with open(path, "wb") as f:
        f.write(header + entries + data)


def sheet(path, garnish):
    cell, pad = 200, 20
    W, H = cell * 2 + pad * 3, cell * 2 + pad * 3
    img = Image.new("RGB", (W, H), (18, 16, 14))
    d = ImageDraw.Draw(img)
    for row, bg in enumerate([(18, 16, 14), (244, 240, 234)]):
        d.rectangle([0, row * (cell + pad) + pad // 2, W, (row + 1) * (cell + pad) + pad // 2], fill=bg)
    for col, s in enumerate([200, 64]):
        for row in range(2):
            icon = draw_icon(s, LINE, garnish=garnish)
            x = pad + col * (cell + pad) + (cell - s) // 2
            y = pad + row * (cell + pad) + (cell - s) // 2
            img.paste(icon, (x, y), icon)
    img.save(path)


if __name__ == "__main__":
    write_ico(os.path.join(OUT_DIR, "icon.ico"), [16, 24, 32, 48, 64, 128, 256])
    draw_icon(256).save(os.path.join(OUT_DIR, "preview-256.png"))
    draw_icon(32).resize((256, 256), Image.NEAREST).save(os.path.join(OUT_DIR, "preview-32x8.png"))
    draw_icon(16).resize((256, 256), Image.NEAREST).save(os.path.join(OUT_DIR, "preview-16x16.png"))
    sheet(os.path.join(OUT_DIR, "icon-sheet.png"), "dot")
    sheet(os.path.join(OUT_DIR, "icon-sheet-pick.png"), "pick")
    print("ok")


