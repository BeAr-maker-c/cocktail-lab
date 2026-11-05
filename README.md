# Cocktail Lab · 调酒实验台

一个帮你调配鸡尾酒、并实时评估这杯酒的桌面应用。

选材料、定手法（摇 / 搅 / 直调 / 捣压 / 搅打 / 分层）、调冰与杯型，右侧会实时给出：风味指纹、五维评分（平衡 / 结构 / 温度与稀释 / 质地 / 干净度）、化水曲线与饮用窗口，以及按提升幅度排序的修改建议。

## 功能

- **29 个经典配方**：每个都带一段五句左右的来历与风味介绍，点菜单里的 `i` 查看
- **自由调配**：62 种材料，按半份加减（烈酒 7.5 ml、酸甜 2.5 ml、气泡 15 ml），实时重算
- **配方检索**：菜单里按酒名 / 原料 / 风味搜索，命中原料或风味会在结果里标注来源
- **化水模型**：按风格给出目标区间（酸型 20–25%、烈酒型 18–22% 等），偏离会扣分并给出「再摇几秒」的具体建议
- **饮用窗口**：根据冰型、手法、杯型推算 15 分钟内的化水曲线，告诉你几分钟内喝完最好
- **自定义配方**：可自己命名，也能按风味自动起名（菜单式 + 意象式），保存在本地

## 目录结构

```
src/                 网页源码（可直接在浏览器打开 index.html）
  index.html
  styles.css
  app.js             交互、配方菜单、保存与命名
  data.js            62 种材料参数 + 29 个配方 + 简介
  engine.js          评分、化水、饮用窗口、建议
  build-single.js    把上面几个文件打包成单文件 HTML
  _test.js           评分引擎回归测试（node _test.js）

main.js              Electron 主进程
app/index.html       打包用的单文件页面（由 build-single.js 生成）
app/icon.ico         窗口图标
build/app.ico        exe 图标
make-icon.py         图标生成脚本（多尺寸 ICO）

package.json         依赖与 electron-builder 配置（portable / nsis 双目标）
```

## 本地运行

```bash
# 网页版：直接用浏览器打开 src/index.html

# 桌面版
npm install
npm start

# 打包
npx electron-builder --win portable   # 免安装单文件
npx electron-builder --win nsis       # 安装包
```

> 国内网络建议使用镜像：`ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/`，
> `ELECTRON_BUILDER_BINARIES_MIRROR=https://npmmirror.com/mirrors/electron-builder-binaries/`

## 评分模型

五维加权：平衡 30 / 结构与层次 25 / 温度与稀释 20 / 质地 15 / 干净度 10。
其中「温度与稀释」= 手法 35% + 化水 45% + 温度 10% + 杯型 10%。
出现结絮、气泡被摇掉、苦艾过量、化水严重偏离这类硬伤时，总分会被直接封顶。

这是一套启发式模型，用来比较两杯酒的差别、判断该往哪个方向调，不能替代亲自喝一口。

## 数据

配方与特调保存在浏览器的 localStorage（桌面版在 Electron 的 userData 目录），卸载即清除。

## 许可

MIT
