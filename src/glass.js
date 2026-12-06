/*
 * 杯子渲染 v2：真实照片（抠好的透明贴片）+ 底层酒液 + 装饰。
 * 用法：COCKTAIL_GLASS.draw(state, res, D) -> HTML 字符串
 * 酒液画在贴片“后面”，玻璃本身半透明，会自然透出颜色与反光。
 */
(function (root) {
  'use strict';

  const COLORS = {
    rum_white: '#eae1cb', rum_aged: '#b9812f', rum_dark: '#5e3116',
    gin: '#e4eaec', vodka: '#eef1f2', bourbon: '#a8601f', rye: '#9c551d',
    scotch: '#c1852c', scotch_peat: '#a5762f', tequila: '#e0e3c6',
    mezcal: '#d3ccb0', cognac: '#a1551f', pisco: '#e7e3cc',
    lime: '#cfe08a', lemon: '#f2e07a', grapefruit: '#f0a882',
    cranberry: '#b3263f', tomato: '#c8392b', pineapple: '#e8c356',
    orange_juice: '#f0a33c',
    syrup: '#ece0c2', honey_ginger: '#d9a33c', orgeat: '#efe6d2',
    raspberry: '#c22a5a', coconut_cream: '#f4f0e4', cream: '#f7f3e9',
    espresso: '#3b2317', grenadine: '#a5182f', peach_puree: '#f0b877',
    passion_fruit: '#e8a13c',
    cointreau: '#f0d9a8', vermouth_sweet: '#8e3b22', vermouth_dry: '#e8e3c8',
    campari: '#c41425', aperol: '#e8622a', amaro: '#5a2a1a',
    coffee_liqueur: '#341a10', cocoa: '#6b4a2a', absinthe: '#a8c94a',
    cherry: '#8a1f2e', amaretto: '#8a4a1e', maraschino: '#d8c8a8',
    benedictine: '#c8962c', creme_de_menthe: '#3fae6a', sherry_dry: '#c8a34a',
    lillet_blanc: '#e8d9a8', chartreuse_green: '#8fc43a', cassis: '#4a1030',
    st_germain: '#f0e2a0',
    angostura: '#7a3a1a', peychaud: '#b03040', orange_bitters: '#d98a2a',
    soda: '#eef4f6', tonic: '#e9efea', ginger_beer: '#ddc079', prosecco: '#f2e6b8',
    worcestershire: '#4a2a10', hot_sauce: '#c03018', salt: '#ffffff', mint: '#4caf50',
    egg_white: '#f6f0e0'
  };

  const CAT_COLOR = {
    spirit: '#d8c9a8', acid: '#e0d06a', sweet: '#e8c98a', modifier: '#b06a3a',
    bitter: '#7a3a1a', mixer: '#dfe8e8', texture: '#f4efe2'
  };

  /* 每种杯型的酒液区域（相对 420×420 画框的百分比）与杯口位置 */
  const SPEC = {
    coupe: {
      poly: '26% 25%, 74% 25%, 71% 32%, 66% 42%, 58% 49%, 50% 51%, 42% 49%, 34% 42%, 29% 32%',
      top: 25, bottom: 51, rim: { y: 25, w: 47, h: 5 }
    },
    martini: {
      poly: '25% 10%, 75% 10%, 63% 29%, 55% 39%, 50% 42%, 45% 39%, 37% 29%',
      top: 10, bottom: 42, rim: { y: 10, w: 49, h: 5 }
    },
    rocks: {
      poly: '30% 23%, 70% 23%, 71% 71%, 68% 77%, 32% 77%, 29% 71%',
      top: 23, bottom: 77, rim: { y: 23, w: 40, h: 5 }
    },
    highball: {
      poly: '33% 9%, 67% 9%, 68% 86%, 65% 90%, 35% 90%, 32% 86%',
      top: 9, bottom: 90, rim: { y: 9, w: 34, h: 4 }
    },
    wine: {
      poly: '34% 15%, 66% 15%, 67% 30%, 62% 45%, 55% 55%, 50% 58%, 45% 55%, 38% 45%, 33% 30%',
      top: 15, bottom: 58, rim: { y: 15, w: 32, h: 4 }
    },
    copper: {
      poly: '27% 28%, 65% 28%, 66% 74%, 63% 80%, 29% 80%, 26% 74%',
      top: 28, bottom: 80, rim: { y: 28, w: 38, h: 6 }, opaque: true
    },
    tiki: {
      poly: '29% 25%, 71% 25%, 72% 82%, 68% 87%, 32% 87%, 28% 82%',
      top: 25, bottom: 87, rim: { y: 25, w: 40, h: 7 }, opaque: true
    }
  };

  /* 液面多边形：优先用采样自轮廓的结果，缺失时回落到手写值 */
  function polyCss(key) {
    const pts = (root.GLASS_POLY || {})[key];
    if (pts && pts.length >= 6) {
      return pts.map(function (p) { return p[0] + "% " + p[1] + "%"; }).join(", ");
    }
    return SPEC[key].poly;
  }

  /* 体积占比 → 液面高度（%）：用杯子自己的面积积分表，锥形杯才准 */
  function fillPctOf(glassId, level) {
    const tbl = (root.GLASS_LEVEL || {})[glassId];
    const v = Math.max(0, Math.min(1, level));
    if (!tbl || tbl.length < 2) {
      const s = SPEC[glassId] || SPEC.coupe;
      return s.bottom - (s.bottom - s.top) * v;
    }
    for (let i = 0; i < tbl.length; i++) {
      if (tbl[i][0] >= v) {
        if (i === 0) return tbl[0][1];
        const c0 = tbl[i - 1][0], y0 = tbl[i - 1][1];
        const c1 = tbl[i][0], y1 = tbl[i][1];
        const t = (v - c0) / Math.max(1e-6, c1 - c0);
        return y0 + (y1 - y0) * t;
      }
    }
    return tbl[tbl.length - 1][1];
  }

  function hexToRgb(h) {
    const s = h.replace('#', '');
    return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
  }
  function rgbToHex(c) {
    return '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  }
  function shift(hex, k) {
    const c = hexToRgb(hex);
    return rgbToHex(c.map((v) => (k >= 0 ? v + (255 - v) * k : v * (1 + k))));
  }

  function liquidInfo(state, D) {
    let r = 0, g = 0, b = 0, w = 0;
    let creamy = false;
    (state.items || []).forEach((it) => {
      const d = D.ingredients[it.id];
      if (!d) return;
      const ml = (it.amount || 0) * (d.mlPerUnit || 1);
      if (!ml) return;
      if (it.id === 'cream' || it.id === 'coconut_cream' || it.id === 'egg_white') creamy = true;
      const c = hexToRgb(COLORS[it.id] || CAT_COLOR[d.cat] || '#d8c9a8');
      r += c[0] * ml; g += c[1] * ml; b += c[2] * ml; w += ml;
    });
    let color = w ? rgbToHex([r / w, g / w, b / w]) : '#d8c9a8';
    if (creamy) {
      const c = hexToRgb(color);
      color = rgbToHex([c[0] * 0.55 + 245 * 0.45, c[1] * 0.55 + 242 * 0.45, c[2] * 0.55 + 234 * 0.45]);
    }
    return { color, creamy };
  }

  function garnishSv(gar, spec) {
    const rimY = spec.rim.y;
    const cx = 50;
    const rx = spec.rim.w / 2;   // 半杯口宽（视框 0..100 内）
    const R = cx + rx;           // 右杯沿
    if (!gar || gar === 'none') return '';
    let inner = '';
    if (gar === 'salt' || gar === 'chili') {
      inner = `<ellipse cx="50" cy="${rimY}" rx="${rx}" ry="2.4" fill="none"
        stroke="${gar === 'salt' ? '#eef2f4' : '#c03018'}" stroke-width="1.6" stroke-dasharray="1.4 2.4" opacity="0.9"/>`;
    } else if (gar === 'peel') {
      inner = `<path d="M${R - 3},${rimY} q11,-10 18,0 q-9,9 -18,0 z" fill="#e8a63a" opacity="0.96"/>
        <path d="M${R + 3},${rimY} q7,-5 12,1" fill="none" stroke="#fff6d8" stroke-opacity="0.8" stroke-width="1"/>`;
    } else if (gar === 'orange_slice') {
      inner = `<path d="M${R - 12},${rimY - 1} a12 12 0 0 0 24 0 z" fill="#f0a33c" opacity="0.96"/>
        <path d="M${R - 12},${rimY - 1} L${R + 12},${rimY - 1}" stroke="#d98a2a" stroke-width="1.4"/>
        <path d="M${R - 6},${rimY - 7} L${R - 6},${rimY - 1} M${R},${rimY - 9} L${R},${rimY - 1} M${R + 6},${rimY - 7} L${R + 6},${rimY - 1}" stroke="#d98a2a" stroke-width="1"/>`;
    } else if (gar === 'lime_wedge') {
      inner = `<path d="M${R - 10},${rimY - 9} a10 10 0 0 1 20 0 q-10,9 -20,0 z" fill="#cfe08a" opacity="0.96"/>`;
    } else if (gar === 'herb') {
      inner = `<g opacity="0.96">
        <path d="M50,${rimY} q-9,-15 -17,-17 q4,13 17,17 z" fill="#5fae55"/>
        <path d="M50,${rimY + 1} q10,-16 19,-17 q-5,14 -19,17 z" fill="#6fbf63"/>
        <path d="M50,${rimY} q1,-19 0,-26 q-6,9 0,26 z" fill="#4f9c48"/></g>`;
    } else if (gar === 'olive') {
      inner = `<g><circle cx="${R}" cy="${rimY - 3}" r="4.6" fill="#8a9a3a"/>
        <circle cx="${R}" cy="${rimY - 3}" r="1.8" fill="#5a6a20"/>
        <path d="M${R},${rimY - 8} L${R + 7},${rimY - 16}" stroke="#cbd08a" stroke-width="1.4"/></g>`;
    } else if (gar === 'cherry') {
      inner = `<g><circle cx="${R}" cy="${rimY - 4}" r="5.4" fill="#a5182f"/>
        <circle cx="${R - 2}" cy="${rimY - 6}" r="1.6" fill="#e26a7a" opacity="0.7"/>
        <path d="M${R + 2},${rimY - 9} q6,-12 -3,-16" fill="none" stroke="#7a5a2a" stroke-width="1.3"/></g>`;
    } else if (gar === 'cucumber') {
      inner = `<g><circle cx="${R}" cy="${rimY - 3}" r="6.5" fill="#8fc46a" opacity="0.92"/>
        <circle cx="${R}" cy="${rimY - 3}" r="3.8" fill="#cfe8b0" opacity="0.85"/></g>`;
    } else if (gar === 'celery') {
      inner = `<path d="M${R - 3},${rimY - 2} l5,-1 l2,22 l-5,1 z" fill="#8fbf5a" stroke="#6a9a3a" stroke-width="0.6"/>`;
    } else if (gar === 'coffee_bean' || gar === 'cocoa' || gar === 'bitters_dot') {
      const c = gar === 'coffee_bean' ? '#3b2317' : gar === 'cocoa' ? '#6b4a2a' : '#7a3a1a';
      inner = `<g fill="${c}" opacity="0.9">
        <ellipse cx="45" cy="${rimY + 1}" rx="2.6" ry="1.8"/>
        <ellipse cx="52" cy="${rimY}" rx="2.6" ry="1.8"/>
        <ellipse cx="58" cy="${rimY + 1.5}" rx="2.6" ry="1.8"/></g>`;
    } else if (gar === 'cinnamon') {
      inner = `<path d="M${cx + 8},${rimY + 3} l14,-24" stroke="#8a5a2a" stroke-width="4" stroke-linecap="round"/>
        <path d="M${cx + 8},${rimY + 3} l14,-24" stroke="#c08a4a" stroke-width="1.4" stroke-linecap="round" opacity="0.75"/>`;
    }
    return `<svg class="glass-gar" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  }

  /* 冰块：按 onIce 渲染，位置相对液面；不透明杯不画冰（只示液量） */
  function iceSv(state, spec, key) {
    if (!state.onIce || spec.opaque) return '';
    const kind = state.ice || 'cube';
    const n = kind === 'crushed' ? 14 : kind === 'big' ? 1 : 3;
    const tight = spec.rim.w < 36;
    const k = tight ? 0.66 : 1;
    const sink = tight ? 9 : 0;
    let cells = '';
    for (let i = 0; i < n; i++) {
      let left, drop, size, rot;
      if (n === 1) { left = 34; drop = -6 + sink; size = 38 * k; rot = -8; }
      else if (kind === 'crushed') {
        left = 30 + (i * 11) % 36; drop = -3 + (i * 6) % 18 + sink;
        size = (11 + (i % 3) * 2.5) * k; rot = (i * 29) % 70 - 35;
      } else {
        left = 30 + i * 13 + (tight ? 3 : 0); drop = (-5 + (i % 2) * 8) + sink; size = 23 * k; rot = -14 + i * 12;
      }
      cells += '<i style="left:' + left + '%;top:calc(var(--fill) + ' + drop + '%);width:' + size +
        '%;height:' + (size * 0.86).toFixed(1) + '%;transform:rotate(' + rot + 'deg)"></i>';
    }
    return '<div class="glass-ice" style="clip-path:polygon(' + polyCss(key) + ')">' + cells + '</div>';
  }

  function draw(state, res, D) {
    const key = SPEC[state.glass] ? state.glass : 'coupe';
    const spec = SPEC[key];
    const img = (root.GLASS_IMAGES || {})[key] || '';
    const liq = liquidInfo(state, D);

    const cap = ((D.glasses[key] || {}).cap || 200) * 0.74;
    let level = Math.min(0.92, Math.max(0.12, (res.finalVol || 0) / cap));
    if (state.onIce) level = Math.min(0.94, level * 1.04);

    const fillPct = fillPctOf(key, level);

    const liquid = `<div class="glass-liquid${spec.opaque ? ' is-opaque' : ''}" style="clip-path: polygon(${polyCss(key)});
      --c1:${shift(liq.color, 0.10)}; --c2:${shift(liq.color, -0.25)}; --fill:${fillPct.toFixed(1)}%; --lw:${spec.rim.w}%;"></div>`;

    return `<div class="glass-stage">
      ${liquid}
      ${iceSv(state, spec, key)}
      <img class="glass-photo" src="${img}" alt="">
      ${garnishSv(state.garnish, spec)}
      <div class="glass-ripple"></div>
    </div>`;
  }

  /* ---------------- 动画层：GSAP 驱动 ---------------- */
  const hasGSAP = typeof window !== 'undefined' && !!window.gsap;
  const anim = {
    level: 0, color: { r: 232, g: 224, b: 176 }, glass: null, stage: null, target: null,
    inited: false, levelTween: null, colorTween: null,
    reduced: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  };

  function paintStage(stage, glassId, level, color) {
    const spec = SPEC[glassId];
    if (!spec || !stage || !stage.isConnected) return;
    const fill = fillPctOf(glassId, level).toFixed(1) + '%';
    const hex = rgbToHex(color);
    const liq = stage.querySelector('.glass-liquid');
    const surf = stage.querySelector('.glass-surface');
    stage.style.setProperty('--fill', fill);
    if (liq) {
      liq.style.setProperty('--fill', fill);
      liq.style.setProperty('--c1', shift(hex, 0.10));
      liq.style.setProperty('--c2', shift(hex, -0.25));
    }
    if (surf) {
      surf.style.setProperty('--c1', shift(hex, 0.10));
      surf.style.setProperty('--c2', shift(hex, -0.20));
    }
  }

  function paint() {
    const t = anim.target;
    if (!t) return;
    paintStage(anim.stage, t.glass, anim.level, [anim.color.r, anim.color.g, anim.color.b]);
  }

  /* 旧杯贴片：换杯型时叠在新杯上淡出 */
  function ghost(stage, oldId) {
    const src = (root.GLASS_IMAGES || {})[oldId];
    if (!src) return;
    const img = document.createElement('img');
    img.className = 'glass-ghost';
    img.src = src;
    img.setAttribute('alt', '');
    stage.appendChild(img);
    if (hasGSAP) {
      window.gsap.fromTo(img, { opacity: 1, y: -5 },
        { opacity: 0, y: 0, duration: 0.24, ease: 'power1.out', onComplete: function () { img.remove(); } });
    } else {
      setTimeout(function () { img.remove(); }, 240);
    }
  }

  /* 摇匀：杯身抖动；搅拌：液面涟漪两圈 */
  function playTech(stage, tech) {
    if (!hasGSAP || anim.reduced) return;
    const gs = window.gsap;
    const ripple = stage.querySelector('.glass-ripple');
    const liquid = stage.querySelector('.glass-liquid');
    if (tech === 'shake') {
      gs.timeline()
        .to(stage, { x: 5, rotation: 1.1, duration: 0.06, repeat: 7, yoyo: true, ease: "none" })
        .to(stage, { x: 0, rotation: 0, duration: 0.1, ease: "power1.out" });
      if (ripple) {
        gs.fromTo(ripple, { opacity: 0, scale: 0.9 },
          { opacity: 0.45, scale: 1.1, duration: 0.1, yoyo: true, repeat: 3 });
      }
    } else {
      if (liquid) {
        gs.fromTo(liquid, { filter: 'brightness(1)' },
          { filter: 'brightness(1.10)', duration: 0.18, yoyo: true, repeat: 2, ease: 'sine.inOut' });
      }
      if (ripple) {
        gs.timeline({ repeat: 1 })
          .set(ripple, { opacity: 0, scale: 0.7 })
          .to(ripple, { opacity: 0.75, scale: 1.0, duration: 0.3, ease: 'sine.out' })
          .to(ripple, { opacity: 0, scale: 1.35, duration: 0.34, ease: 'sine.in' });
      }
    }
  }

  /* 落冰：冰块从杯口掉到液面 */
  function playIce(stage) {
    if (!hasGSAP || anim.reduced) return;
    const cubes = stage.querySelectorAll('.glass-ice i');
    if (!cubes.length) return;
    window.gsap.from(cubes, { y: -78, opacity: 0, duration: 0.58, ease: 'bounce.out', stagger: 0.05 });
  }

  /* 装饰落杯：从杯口上方落到杯沿，带回弹 */
  function playGarnish(stage) {
    if (!hasGSAP || anim.reduced) return;
    const gar = stage.querySelector('.glass-gar');
    if (!gar) return;
    window.gsap.fromTo(gar, { y: -32, opacity: 0, rotation: -9 },
      {
        y: 0, opacity: 1, rotation: 0, duration: 0.5, ease: 'bounce.out',
        onComplete: function () {
          window.gsap.set(gar, { opacity: 1, y: 0, rotation: 0, clearProps: 'transform' });
        }
      });
  }

  /* 整杯重倒：空杯起手 → 液面升起 → 落冰 → 装饰落杯 */
  function playPour(stage, state, level, color) {
    const gs = window.gsap;
    const ice = stage.querySelectorAll('.glass-ice i');
    const gar = stage.querySelector('.glass-gar');
    const ripple = stage.querySelector('.glass-ripple');

    anim.level = 0.02;
    anim.color = { r: 246, g: 244, b: 238 };
    paint();
    if (ice.length) gs.set(ice, { opacity: 0 });
    if (gar) gs.set(gar, { opacity: 0 });

    const tl = gs.timeline({ onUpdate: paint });
    tl.to(anim, { level: level, duration: 0.72, ease: 'power2.out' }, 0);
    tl.to(anim.color, { r: color[0], g: color[1], b: color[2], duration: 0.72, ease: 'none' }, 0);

    if (ice.length) {
      tl.add(function () {
        gs.fromTo(ice, { y: -86, opacity: 0 },
          {
            y: 0, opacity: 0.94, duration: 0.55, ease: 'bounce.out', stagger: 0.05,
            onComplete: function () { gs.set(ice, { opacity: 0.94, y: 0, clearProps: 'transform' }); }
          });
      }, 0.45);
    }
    if (gar) {
      tl.add(function () {
        gs.fromTo(gar, { y: -34, opacity: 0, rotation: -9 },
          {
            y: 0, opacity: 1, rotation: 0, duration: 0.5, ease: 'bounce.out',
            onComplete: function () { gs.set(gar, { opacity: 1, y: 0, rotation: 0, clearProps: 'transform' }); }
          });
      }, 0.62);
    }
    if (ripple) {
      tl.add(function () {
        gs.fromTo(ripple, { opacity: 0, scale: 0.75 },
          { opacity: 0.6, scale: 1.05, duration: 0.26, ease: 'sine.out', yoyo: true, repeat: 1 });
      }, 0.66);
    }

    anim.levelTween = tl;
    anim.colorTween = tl;
  }

  function animate(state, res, D) {
    const stage = document.querySelector('.glass-stage');
    if (!stage) return;
    const gid = SPEC[state.glass] ? state.glass : 'coupe';
    const cap = ((D.glasses[gid] || {}).cap || 200) * 0.74;
    const level = Math.min(0.92, Math.max(0.12, (res.finalVol || 0) / cap));
    const color = hexToRgb(liquidInfo(state, D).color);

    anim.stage = stage;
    anim.target = { glass: gid, level: level, color: color };

    if (anim.glass && anim.glass !== gid) ghost(stage, anim.glass);
    anim.glass = gid;

    const techChanged = anim.tech !== undefined && anim.tech !== state.tech;
    const iceAdded = state.onIce === true && anim.onIce === false;
    const recipeLoaded = !!state.baseId && anim.baseId !== state.baseId;
    const garnishChanged = anim.garnish !== undefined && anim.garnish !== state.garnish;
    anim.tech = state.tech;
    anim.onIce = state.onIce === true;
    if (state.baseId) anim.baseId = state.baseId;
    anim.garnish = state.garnish;

    const first = !anim.inited;
    if (!hasGSAP || anim.reduced || first) {
      anim.inited = true;
      anim.level = level;
      anim.color = { r: color[0], g: color[1], b: color[2] };
      paint();
      if (!first && techChanged) playTech(stage, state.tech);
      if (!first && iceAdded) playIce(stage);
      if (!first && garnishChanged) playGarnish(stage);
      return;
    }

    // 载入配方：整杯重倒（空杯 → 满杯 → 落冰 → 装饰）
    if (recipeLoaded) {
      if (anim.levelTween) anim.levelTween.kill();
      playPour(stage, state, level, color);
      return;
    }

    const gs = window.gsap;
    // 液面：从当前值补间到目标，快速连点时同一 tween 会自然重定向
    if (anim.levelTween) anim.levelTween.kill();
    anim.levelTween = gs.to(anim, {
      level: level, duration: 0.42, ease: 'power2.out', overwrite: 'auto', onUpdate: paint
    });
    // 颜色：三个通道同时补间
    if (anim.colorTween) anim.colorTween.kill();
    anim.colorTween = gs.to(anim.color, {
      r: color[0], g: color[1], b: color[2],
      duration: 0.45, ease: 'none', overwrite: 'auto', onUpdate: paint
    });

    if (techChanged) playTech(stage, state.tech);
    if (iceAdded) playIce(stage);
    if (garnishChanged) playGarnish(stage);
  }

  /* 无 rAF 的环境（截图/测试）可以直接跳到终点 */
  function finish() {
    if (anim.levelTween) anim.levelTween.progress(1);
    if (anim.colorTween) anim.colorTween.progress(1);
    paint();
    if (hasGSAP && anim.stage) {
      const gs = window.gsap;
      const gar = anim.stage.querySelector('.glass-gar');
      const ice = anim.stage.querySelectorAll('.glass-ice i');
      if (gar) gs.set(gar, { opacity: 1, y: 0, rotation: 0, clearProps: 'transform' });
      if (ice.length) gs.set(ice, { opacity: 0.94, y: 0, clearProps: 'transform' });
    }
  }

  root.COCKTAIL_GLASS = { draw: draw, animate: animate, _finish: finish, _anim: anim };

})(typeof globalThis !== 'undefined' ? globalThis : this);
