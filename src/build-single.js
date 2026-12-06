/*
 * 把 index.html + styles.css + data.js + engine.js + app.js
 * 打包成一个自带全部样式的单文件 HTML，方便发到手机离线打开。
 * 用法：node build-single.js
 */
const fs = require('fs');
const path = require('path');

const dir = __dirname;
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');

let html = read('index.html');
const css = read('styles.css');
const gsapSrc = read('vendor/gsap.min.js');
const glassPoly = read('glass-poly.js');
const glassAssets = read('glass-assets.js');
const glass = read('glass.js');
const data = read('data.js');
const engine = read('engine.js');
const app = read('app.js');

/* 用函数式替换，避免 $& 之类被当成占位符 */
html = html.replace(/<link rel="stylesheet" href="styles\.css">/, () => `<style>\n${css}\n</style>`);
html = html.replace(/<script src="vendor\/gsap\.min\.js"><\/script>/, () => `<script>\n${gsapSrc}\n</script>`);
html = html.replace(/<script src="glass-poly\.js"><\/script>/, () => `<script>\n${glassPoly}\n</script>`);
html = html.replace(/<script src="glass-assets\.js"><\/script>/, () => `<script>\n${glassAssets}\n</script>`);
html = html.replace(/<script src="glass\.js"><\/script>/, () => `<script>\n${glass}\n</script>`);
html = html.replace(/<script src="data\.js"><\/script>/, () => `<script>\n${data}\n</script>`);
html = html.replace(/<script src="engine\.js"><\/script>/, () => `<script>\n${engine}\n</script>`);
html = html.replace(/<script src="app\.js"><\/script>/, () => `<script>\n${app}\n</script>`);

html = html.replace(
  '</head>',
  '  <meta name="apple-mobile-web-app-capable" content="yes">\n' +
  '  <meta name="theme-color" content="#0e0c0b">\n</head>'
);

if (/src="(vendor\/gsap\.min|glass-poly|glass-assets|glass|data|engine|app)\.js"|href="styles\.css"/.test(html)) {
  throw new Error('仍有外链资源没有内联，检查 index.html 的引用写法');
}

const out = path.join(dir, 'cocktail-lab-mobile.html');
fs.writeFileSync(out, html, 'utf8');
console.log('已生成', out, (fs.statSync(out).size / 1024).toFixed(1) + ' KB');

