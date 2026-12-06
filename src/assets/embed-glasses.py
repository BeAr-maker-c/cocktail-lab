"""把抠好的 7 张 WebP 内联成 JS 资源文件"""
import base64
import os

OUT = r"C:\cocktail-build\src\assets\glasses"
names = ["coupe", "martini", "rocks", "highball", "copper", "tiki", "wine"]

parts = ["/* 自动生成：杯子贴片（base64 WebP）。运行 assets/embed-glasses.py 重新生成。 */",
         "window.GLASS_IMAGES = {"]
for n in names:
    with open(os.path.join(OUT, n + ".webp"), "rb") as f:
        b64 = base64.b64encode(f.read()).decode("ascii")
    parts.append(f"  {n}: 'data:image/webp;base64,{b64}',")
parts.append("};")

js = "\n".join(parts) + "\n"
path = r"C:\cocktail-build\src\glass-assets.js"
with open(path, "w", encoding="utf-8", newline="\n") as f:
    f.write(js)
print("written", path, round(os.path.getsize(path) / 1024, 1), "KB")
