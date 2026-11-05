/*
 * Cocktail Lab · 评分引擎
 * ------------------------------------------------------------
 * 输入：{ items:[{id, amount}], tech, time, ice, glass, garnish, dry }
 * 输出：酒精度、稀释、五维分数、总分、风味指纹、改进建议
 *
 * 评分沿用「五维」模型：
 *   平衡 30 / 结构 25 / 温度与稀释 20 / 质地 15 / 干净度 10
 */
(function (root) {
  'use strict';

  const DATA = (typeof module !== 'undefined' && module.exports)
    ? require('./data.js')
    : root.COCKTAIL_DATA;

  const ING = DATA.ingredients;
  const TECHS = DATA.techs;
  const ICE = DATA.ice;
  const GLASSES = DATA.glasses;
  const GARNISHES = DATA.garnishes;

  const clamp = (v, a, b) => Math.min(b === undefined ? 100 : b, Math.max(a === undefined ? 0 : a, v));
  const round1 = (v) => Math.round(v * 10) / 10;

  /* 区间得分：区间内满分，区间外线性衰减 */
  function band(v, lo, hi, slope) {
    if (v < lo) return clamp(100 - (lo - v) * (slope || 8));
    if (v > hi) return clamp(100 - (v - hi) * (slope || 8));
    return 100;
  }

  /* 酸甜比得分：对数距离，容忍带内满分 */
  function ratioScore(r, tol) {
    const d = Math.abs(Math.log(Math.max(r, 0.02) / 0.88));
    return d <= tol ? 100 : clamp(100 - 130 * (d - tol));
  }

  const STYLE = {
    sour:     { label: '酸型', abv: [14, 27], dil: [0.20, 0.25], body: [120, 320], tol: 0.30 },
    highball: { label: '长饮', abv: [5, 15],  dil: [0.10, 0.20], body: [25, 130],  tol: 0.42 },
    spirit:   { label: '烈酒型', abv: [20, 40], dil: [0.18, 0.22], body: [170, 380], tol: 0.35 },
    dessert:  { label: '甜香', abv: [8, 21],  dil: [0.22, 0.30], body: [150, 520], tol: 0.38 },
    savory:   { label: '咸鲜', abv: [6, 15],  dil: [0.15, 0.25], body: [60, 230],  tol: 0.40 }
  };

  /* 出杯后杯子里的冰还在化的速度（占原液体积的比例 / 饱和上限） */
  const MELT = { big: 0.025, cube: 0.05, crushed: 0.09 };

  const VERB = { shake: '摇', stir: '搅', build: '放', muddle: '压', blend: '打', layer: '放' };

  /* ---------------------------- 展开材料 ---------------------------- */
  function expand(state) {
    const list = [];
    (state.items || []).forEach((it) => {
      const def = ING[it.id];
      if (!def || !(it.amount > 0)) return;
      const per = def.mlPerUnit || 1;
      list.push({ id: it.id, def, amount: it.amount, ml: it.amount * per });
    });
    return list;
  }

  function emptyResult() {
    return {
      empty: true, style: 'sour', styleLabel: '酸型',
      total: 0, grade: { letter: '—', label: '还没有材料', tone: 'muted' },
      scores: { balance: 0, structure: 0, temper: 0, texture: 0, clean: 0 },
      radar: { sweet: 0, sour: 0, bitter: 0, aroma: 0, booze: 0, body: 0 },
      abv: 0, abvPre: 0, preVol: 0, finalVol: 0, water: 0, temp: 0,
      dilution: { pct: 0, target: [0, 0], score: 0, deltaMl: 0, status: 'in' },
      breakdown: { tech: 0, dil: 0, temp: 0, glass: 0 },
      tags: [], notes: [], caps: [], metrics: {}, techNote: ''
    };
  }

  /* ---------------------------- 主计算 ---------------------------- */
  /* 装饰契合度：0–100，装饰和这杯酒的风味越贴合越高（同源优先） */
  function garnishFit(g, style, c) {
    let fit = 60;
    const citrus = c.citrusMl >= 8;
    const minty = c.mintMl > 0;
    const bitter = c.bitterModMl >= 15;
    const egg = c.eggMl > 0;
    if (g === 'peel') {
      if (citrus) fit += 30; else if (bitter) fit += 28;
      else if (style === 'spirit') fit += 20; else if (style === 'highball') fit += 15;
      if (style === 'dessert') fit -= 15;
    } else if (g === 'lime_wedge') {
      if (citrus) fit += 32; else if (style === 'highball') fit += 15; else fit -= 10;
      if (style === 'dessert') fit -= 20;
    } else if (g === 'orange_slice') {
      if (bitter) fit += 26; else if (style === 'highball') fit += 18; else fit += 5;
      if (style === 'dessert') fit -= 15;
    } else if (g === 'salt') {
      if (c.agave || c.tomatoMl > 0) fit += 30;
      else if (style === 'highball') fit += 15; else if (style === 'sour') fit += 5;
      if (style === 'dessert') fit -= 20;
    } else if (g === 'olive') {
      if (style === 'spirit' && !citrus && !bitter && !c.dark) fit += 30;
      else if (style === 'spirit' && !bitter && !c.dark) fit += 5;
      if (style === 'dessert' || style === 'sour') fit -= 25;
    } else if (g === 'cherry') {
      if (c.dark && !bitter) fit += 25; else if (c.dark) fit += 8;
      else if (style === 'dessert') fit += 22;
      else if (style === 'sour') fit -= 8; else fit -= 5;
    } else if (g === 'herb') {
      if (minty || style === 'highball') fit += 25; else if (style === 'sour') fit += 8;
    } else if (g === 'cucumber') {
      if (style === 'highball') fit += 24; else if (style === 'spirit') fit -= 15; else fit += 6;
      if (style === 'dessert') fit -= 15;
    } else if (g === 'celery') {
      if (c.tomatoMl > 0) fit += 32; else if (style === 'savory') fit += 20; else fit -= 20;
    } else if (g === 'coffee_bean') {
      if (c.coffeeMl > 0 || style === 'dessert') fit += 30; else if (style === 'spirit') fit -= 10;
    } else if (g === 'cocoa') {
      if (style === 'dessert') fit += 26; else fit -= 15;
    } else if (g === 'cinnamon') {
      if (c.tropical) fit += 22; else if (style === 'dessert') fit += 20;
      else if (style === 'highball') fit += 16; else if (style === 'spirit') fit += 6;
      if (style === 'savory') fit -= 10;
    } else if (g === 'bitters_dot') {
      if (egg) fit += 26; else if (style === 'sour') fit += 14; else fit += 4;
    } else if (g === 'chili') {
      if (c.tomatoMl > 0) fit += 35; else if (c.hotMl > 0) fit += 20;
      else if (style === 'spirit') fit -= 10;
      if (style === 'dessert') fit -= 25;
    } else if (style === 'spirit') {
      fit -= 8;
    }
    return clamp(fit);
  }

  function analyze(state, opts) {
    opts = opts || {};
    const list = expand(state);
    if (!list.length) return emptyResult();

    let preVol = 0, alc = 0, S = 0, A = 0, B = 0, AR = 0, BD = 0;
    let citrusMl = 0, carbMl = 0, creamyMl = 0, dairyMl = 0, mintMl = 0, eggMl = 0, bitterModMl = 0;
    let darkMl = 0, tropicalMl = 0, agaveMl = 0;
    let absintheMl = 0, bittersDash = 0, tomatoMl = 0, coffeeMl = 0, spiritMl = 0;
    let saltMl = 0, hotMl = 0, hasModifier = false, strongMods = 0;
    const famWeight = {};

    list.forEach(({ id, def, ml, amount }) => {
      preVol += ml;
      alc += ml * def.abv / 100;
      S += ml * def.sweet;
      A += ml * def.acid;
      B += ml * def.bitter;
      AR += ml * def.aroma;
      BD += ml * def.body;

      const f = def.fam[0];
      famWeight[f] = (famWeight[f] || 0) + ml;

      if (def.cat === 'acid') citrusMl += (id === 'lime' || id === 'lemon' || id === 'grapefruit') ? ml : 0;
      if (def.carbonated) carbMl += ml;
      if (def.creamy) creamyMl += ml;
      if (def.dairy) dairyMl += ml;
      if (id === 'mint') mintMl += ml;
      if (id === 'egg_white') eggMl += ml;
      if (def.cat === 'modifier' && def.bitter >= 4) bitterModMl += ml;
      if (id === 'vermouth_sweet' || id === 'rye' || id === 'bourbon' || id === 'scotch' ||
        id === 'scotch_peat' || id === 'cognac' || id === 'rum_aged' || id === 'rum_dark') darkMl += ml;
      if (id === 'orgeat' || id === 'pineapple') tropicalMl += ml;
      if (id === 'tequila' || id === 'mezcal') agaveMl += ml;
      if (id === 'absinthe') absintheMl += ml;
      if (id === 'tomato') tomatoMl += ml;
      if (id === 'espresso' || id === 'coffee_liqueur') coffeeMl += ml;
      if (id === 'salt') saltMl += ml;
      if (id === 'hot_sauce') hotMl += ml;
      if (def.cat === 'spirit') spiritMl += ml;
      if (def.cat === 'bitter') bittersDash += amount;
      if (def.cat === 'modifier') { hasModifier = true; if (def.aroma >= 8) strongMods++; }
    });

    /* 装饰贡献香气 */
    const gar = GARNISHES[state.garnish] || GARNISHES.none;
    AR += (gar.aroma || 0) * 10;

    /* 稀释与温度 */
    const tech = TECHS[state.tech] || TECHS.shake;
    const ice = ICE[state.ice] || ICE.cube;
    let water = (tech.base + tech.rate * (state.time || 0)) * ice.factor;
    if (state.tech === 'shake' && state.dry) water *= 0.94;
    water = clamp(water, 0, 0.45);

    const finalVol = preVol * (1 + water);
    const abv = finalVol > 0 ? alc / finalVol * 100 : 0;
    const temp = tech.temp + ice.tempAdj;

    /* 每 100 ml 成品浓度 */
    const k = finalVol > 0 ? 100 / finalVol : 0;
    const Sc = S * k, Ac = A * k, Bc = B * k, ARc = AR * k, BDc = BD * k;

    /* 风格判定 */
    const carbShare = preVol ? carbMl / preVol : 0;
    let style = 'spirit';
    if (tomatoMl > 10) style = 'savory';
    else if (creamyMl > 4 || coffeeMl > 6) style = 'dessert';
    else if (carbMl >= 40) style = 'highball';
    else if (citrusMl >= 8) style = 'sour';
    else if (preVol && alc / preVol < 0.17) style = 'highball';

    const st = STYLE[style];

    /* ---------------- 1. 平衡 ---------------- */
    let balance = 100;
    if (style === 'savory') {
      /* 咸鲜型：平衡靠酸、盐、鲜味，不靠糖 */
      if (Ac > 420) balance -= (Ac - 420) * 0.3;
      if (Ac < 90) balance -= (90 - Ac) * 0.25;
      if (saltMl === 0 && state.garnish !== 'salt') balance -= 10;
      if (hotMl > 4) balance -= (hotMl - 4) * 5;
    } else {
      const cands = [];
      if (citrusMl >= 8 && Sc > 0) cands.push(ratioScore(Ac / Sc, st.tol));
      /* 苦味可以替代酸来对抗甜，但只在苦味确实占分量时才算 */
      if (Bc > 60 && Sc > 0 && Bc / Sc > 0.55) cands.push(ratioScore((Ac + Bc) / Sc, Math.max(st.tol, 0.38)));
      if (cands.length) balance = Math.min(balance, Math.max.apply(null, cands));
      if (!cands.length) {
        /* 纯烈酒：只看甜度是否超标 */
        const limit = style === 'dessert' ? 520 : 430;
        if (Sc > limit) balance -= (Sc - limit) * 0.25;
      }
    }
    /* 强度 */
    balance -= Math.max(0, st.abv[0] - abv) * 7 + Math.max(0, abv - st.abv[1]) * 7;
    /* 风味浓度：太淡像水，太冲像香精 */
    if (ARc < 150) balance -= (150 - ARc) * 0.35;
    if (ARc > 650) balance -= (ARc - 650) * 0.15;
    balance = clamp(balance);

    /* ---------------- 2. 结构与层次 ---------------- */
    let structure = 0;
    structure += alc > 8 ? 40 : 22;
    structure += (hasModifier || (Ac > 6 && Sc > 40)) ? 20 : 6;
    const gFit = garnishFit(state.garnish, style, { citrusMl, mintMl, tomatoMl, hotMl, eggMl, coffeeMl, bitterModMl, dark: darkMl > 0, tropical: tropicalMl > 0, agave: agaveMl > 0 });
    const hasFinish = bittersDash > 0 || absintheMl > 0 || gFit >= 75;
    structure += Math.round(gFit * 0.15);

    const fams = Object.keys(famWeight).filter((f) => famWeight[f] / preVol >= 0.07);
    const famScore = fams.length === 1 ? 14 : fams.length <= 4 ? 25 : fams.length === 5 ? 18 : 10;
    structure += famScore;
    structure = clamp(structure);

    /* ---------------- 3. 温度与稀释 ---------------- */
    const needShake = citrusMl >= 8 || eggMl > 0 || creamyMl > 0;
    let techFit = 100;
    let techNote = '';
    if (carbMl > 30 && state.tech !== 'build') {
      techFit = 20; techNote = '气泡材料不该摇也不该搅';
    } else if (needShake && state.tech === 'stir') {
      techFit = 25; techNote = '含柑橘或蛋清，搅拌无法融合';
    } else if (needShake && state.tech === 'build' && carbMl < 30 && style !== 'savory') {
      techFit = 55; techNote = '直调可以，但风味融合不如摇匀';
    } else if (!needShake && state.tech === 'shake' && style === 'spirit') {
      techFit = 30; techNote = '烈酒型摇匀会过度进气、酒体浑浊';
    } else if (state.tech === 'muddle' && mintMl === 0) {
      techFit = 55; techNote = '没有可捣压的香草或水果';
    } else if (state.tech === 'build' && carbMl === 0 && style === 'highball') {
      techFit = 60; techNote = '长饮但没有任何气泡材料，稀释不足';
    } else if (state.tech === 'blend' && style !== 'dessert') {
      techFit = 55; techNote = '只有甜香或热带型适合打成冰沙';
    }

    const dilFit = band(water, st.dil[0], st.dil[1], 900);
    const tempFit = clamp(100 - Math.max(0, temp - 2.5) * 12);
    const glassFit = glassScore(style, state.glass, finalVol);
    const temper = clamp(0.35 * techFit + 0.45 * dilFit + 0.10 * tempFit + 0.10 * glassFit);

    /* ---------------- 4. 质地 ---------------- */
    let texture = band(BDc, st.body[0], st.body[1], 0.5);
    if (state.tech === 'shake') texture += tech.aeration * 5;
    if (state.dry && eggMl > 0) texture += 6;
    if (state.tech === 'layer' && style !== 'dessert') texture -= 8;
    texture = clamp(texture);

    /* ---------------- 5. 干净度 ---------------- */
    const notes = [];
    if (state.garnish && state.garnish !== 'none') {
      if (gFit < 55) notes.push({ level: 'warn', text: '装饰和这杯酒的风味不太搭，考虑换一个' });
      else if (gFit >= 85) notes.push({ level: 'good', text: '装饰和酒体很搭，闻香先到位（装饰 ' + Math.round(gFit) + '）' });
      else notes.push({ level: 'info', text: '装饰中规中矩（装饰 ' + Math.round(gFit) + '），可以换更贴合这杯的' });
    }
    let clean = 100;
    if (mintMl > 0 && state.tech === 'shake') { clean -= 8; notes.push({ level: 'warn', text: '薄荷入摇壶会碎成渣，建议拍打后最后放入' }); }
    if (mintMl > 0 && state.tech === 'muddle') { clean -= 4; notes.push({ level: 'info', text: '薄荷轻压两三下就够，压出汁会带叶苦' }); }
    if (absintheMl > 10) { clean -= 18; notes.push({ level: 'warn', text: '苦艾用量过大，茴香会盖住其他所有风味' }); }
    if (bittersDash > 6) { clean -= (bittersDash - 6) * 3; notes.push({ level: 'warn', text: '苦精超过 6 dash，尾段会发苦发干' }); }
    if (dairyMl > 4 && Ac > 22) { clean -= 30; notes.push({ level: 'bad', text: '奶油遇强酸会结絮，质地会变渣' }); }
    if (tomatoMl > 0 && dairyMl > 4) { clean -= 30; notes.push({ level: 'bad', text: '番茄与奶制品同杯会絮凝' }); }
    if (water < 0.05 && state.tech !== 'layer') { clean -= 12; notes.push({ level: 'warn', text: '几乎没有稀释，入口会酒精冲、香气闷' }); }
    if (abv > 46) { clean -= 8; notes.push({ level: 'warn', text: '酒精度过高，口腔会被灼烧感占据' }); }
    if (carbMl > 30 && (state.tech === 'shake' || state.tech === 'stir')) { clean -= 25; notes.push({ level: 'bad', text: '气泡在摇或搅的过程中会全部跑掉' }); }
    if (strongMods >= 3) { clean -= 10; notes.push({ level: 'warn', text: '三种以上强香材料同杯，风味会打架' }); }
    if (eggMl > 0 && !state.dry && state.tech === 'shake') { clean -= 5; notes.push({ level: 'info', text: '加蛋清时先干摇，泡沫会更细密稳定' }); }
    if (!needShake && state.tech === 'shake' && style === 'spirit') { clean -= 6; notes.push({ level: 'info', text: '烈酒型摇匀会浑浊，失去清澈的酒体' }); }
    clean = clamp(clean);

    /* ---------------- 总分 + 一票否决 ---------------- */
    let total = 0.30 * balance + 0.25 * structure + 0.20 * temper + 0.15 * texture + 0.10 * clean;
    /* 装饰影响呈现：契合得高加一点，不搭则扣一点，最多 ±3 分 */
    total += Math.max(-3, Math.min(3, (gFit - 65) / 35 * 3));

    const caps = [];
    if (list.length < 2) caps.push({ key: 'lonely', cap: 55, reason: '只有一种材料，还不构成一杯鸡尾酒' });
    if (state.tech === 'stir' && citrusMl >= 8) caps.push({ key: 'stir_citrus', cap: 66, reason: '含柑橘却用搅拌：酸和酒没有融合' });
    if (carbMl > 30 && (state.tech === 'shake' || state.tech === 'stir')) caps.push({ key: 'carb', cap: 58, reason: '气泡材料被摇没了' });
    if (dairyMl > 4 && Ac > 22) caps.push({ key: 'curdle', cap: 52, reason: '奶制品遇酸结絮，已经是缺陷' });
    if (absintheMl > 12) caps.push({ key: 'absinthe', cap: 60, reason: '苦艾过量，茴香盖住一切' });
    if (!needShake && state.tech === 'shake' && style === 'spirit') caps.push({ key: 'overshake', cap: 84, reason: '烈酒型摇匀：酒体浑浊、过度进气' });
    if (alc > 90) caps.push({ key: 'strong', cap: 66, reason: '纯酒精超过 90 ml，已经超出可饮范围' });
    /* 化水偏离：小偏离封到 A 档，大偏离直接判缺陷 */
    const dev = water > st.dil[1] ? water - st.dil[1] : Math.max(0, st.dil[0] - water);
    if (dev > 0.08) {
      caps.push(water > st.dil[1]
        ? { key: 'watery', cap: 78, reason: '稀释过度：风味被冲散，收尾发空' }
        : { key: 'tight', cap: 84, reason: '几乎没有化水：香气封闭、酒精顶鼻' });
    } else if (dev > 0.025) {
      caps.push({
        key: 'off', cap: 92,
        reason: water > st.dil[1] ? '化水超出目标，口感开始发水' : '化水低于目标，香气还没打开'
      });
    }

    if (!opts.noCaps) caps.forEach((c) => { total = Math.min(total, c.cap); });
    total = clamp(Math.min(total, 99));

    /* ---------------- 风味标签 ---------------- */
    const tagMap = {};
    list.forEach(({ def, ml }) => {
      const w = ml / 30;
      Object.keys(def.tags || {}).forEach((t) => {
        tagMap[t] = (tagMap[t] || 0) + def.tags[t] * w;
      });
    });
    const maxTag = Math.max.apply(null, Object.values(tagMap).concat([1]));
    const tags = Object.keys(tagMap)
      .map((name) => ({ name, weight: tagMap[name], pct: Math.round(tagMap[name] / maxTag * 100) }))
      .filter((t) => t.weight >= 0.9)
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 8);

    /* ---------------- 风味指纹 ---------------- */
    const radar = {
      sweet: clamp(Sc / 4.2),
      sour: clamp(Ac / 3.4),
      bitter: clamp(Bc / 4.2),
      aroma: clamp(ARc / 6.2),
      booze: clamp(abv * 3.0),
      body: clamp(BDc / 3.0)
    };

    const result = {
      empty: false,
      style, styleLabel: st.label,
      total: Math.round(total),
      grade: gradeOf(total),
      scores: {
        balance: Math.round(balance), structure: Math.round(structure),
        temper: Math.round(temper), texture: Math.round(texture), clean: Math.round(clean)
      },
      garnishFit: Math.round(gFit),
      radar,
      abv: round1(abv), abvPre: round1(preVol ? alc / preVol * 100 : 0),
      preVol: Math.round(preVol), finalVol: Math.round(finalVol),
      water: Math.round(water * 100), temp: round1(temp),
      dilution: {
        pct: round1(water * 100),
        target: [Math.round(st.dil[0] * 100), Math.round(st.dil[1] * 100)],
        score: Math.round(dilFit),
        /* 正数 = 还差多少 ml 水；负数 = 多了多少 ml */
        deltaMl: Math.round((clamp(water, st.dil[0], st.dil[1]) - water) * preVol),
        status: water < st.dil[0] - 0.002 ? 'under' : water > st.dil[1] + 0.002 ? 'over' : 'in'
      },
      breakdown: {
        tech: Math.round(techFit), dil: Math.round(dilFit),
        temp: Math.round(tempFit), glass: Math.round(glassFit)
      },
      tags, notes, caps,
      metrics: {
        alcoholMl: Math.round(alc), sugar: Math.round(Sc), acid: Math.round(Ac),
        bitter: Math.round(Bc), aroma: Math.round(ARc), body: Math.round(BDc)
      },
      techNote
    };
    result.flavor = buildFlavor(result, state);
    return result;
  }

  /* ---------------------------- 杯型匹配 ---------------------------- */
  function glassScore(style, glass, vol) {
    const g = GLASSES[glass] || GLASSES.coupe;
    let s = 100;
    const tall = ['highball', 'copper', 'tiki', 'wine'];
    if (style === 'highball' || style === 'savory') {
      s = tall.indexOf(glass) >= 0 ? 100 : glass === 'rocks' ? 72 : 45;
    } else if (style === 'spirit') {
      s = (glass === 'rocks' || glass === 'martini' || glass === 'coupe') ? 100 : tall.indexOf(glass) >= 0 ? 60 : 80;
    } else if (style === 'sour') {
      s = (glass === 'coupe' || glass === 'martini') ? 100 : glass === 'rocks' ? 88 : 62;
    } else {
      s = (glass === 'coupe' || glass === 'rocks') ? 100 : 70;
    }
    if (vol > g.cap) s -= Math.min(40, (vol - g.cap) * 0.5);
    return clamp(s);
  }

  /* ---------------------------- 评级 ---------------------------- */
  function gradeOf(total) {
    if (total >= 95) return { letter: 'A+', label: '可以端上吧台', tone: 'gold' };
    if (total >= 88) return { letter: 'A', label: '好喝，结构完整', tone: 'gold' };
    if (total >= 79) return { letter: 'B', label: '不错，还能再调', tone: 'green' };
    if (total >= 68) return { letter: 'C', label: '能喝，但明显失衡', tone: 'amber' };
    if (total >= 55) return { letter: 'D', label: '需要返工', tone: 'orange' };
    return { letter: 'E', label: '这杯不能出', tone: 'red' };
  }

  /* ---------------------------- 风味描述 ---------------------------- */
  function buildFlavor(res, state) {
    const t = res.tags;
    const name = (i) => (t[i] ? t[i].name : '');
    const head = [name(0), name(1)].filter(Boolean).join(' × ') || '清淡';

    const bits = [];
    if (t[0]) bits.push('主调是' + t[0].name + (t[1] ? '和' + t[1].name : ''));
    if (t[2]) bits.push('中段透出' + t[2].name);
    if (res.scores.clean < 70) bits.push('尾段有杂味，收口不干净');
    else if (res.metrics.bitter > 120) bits.push('收尾是一段干净的苦');
    else if (res.metrics.sugar > 320) bits.push('收尾偏甜');
    else bits.push('收尾干净');

    const feel = [];
    if (res.abv >= 28) feel.push('酒感强');
    else if (res.abv <= 12) feel.push('酒感轻');
    if ((state.items || []).some((i) => ING[i.id] && ING[i.id].carbonated)) feel.push('气泡感明显');
    if ((state.items || []).some((i) => ING[i.id] && ING[i.id].creamy) || (state.items || []).some((i) => i.id === 'egg_white')) feel.push('口感绵密');
    if (res.metrics.acid > 200) feel.push('酸度明亮');
    if (feel.length) bits.push(feel.join('、'));

    return { head, text: bits.join('，') + '。' };
  }

  /* ---------------------------- 改进建议 ---------------------------- */
  function clone(state) { return JSON.parse(JSON.stringify(state)); }

  function amountOf(st, id) {
    const it = st.items.find((i) => i.id === id);
    return it ? it.amount : 0;
  }

  function setAmount(st, id, amt) {
    const it = st.items.find((i) => i.id === id);
    const def = ING[id];
    const per = def.mlPerUnit || 1;
    const rounded = def.unit === 'dash' || def.unit === 'pinch' ? Math.round(amt / per * 2) / 2 : Math.round(amt / per);
    if (it) {
      it.amount = Math.max(0, rounded);
      if (it.amount === 0) st.items = st.items.filter((x) => x !== it);
    } else if (rounded > 0) {
      st.items.push({ id, amount: rounded });
    }
  }

  function addMl(st, id, ml) { setAmount(st, id, amountOf(st, id) + ml); }

  function suggest(state, res) {
    if (!res || res.empty) return { issues: [], projected: null, settled: false };
    const caps = res.caps || [];
    if (!caps.length && res.total >= 90 && res.dilution.status === 'in') {
      return { issues: [], projected: null, settled: true };
    }
    if (caps.some((c) => c.key === 'lonely')) return { issues: [], projected: null, settled: false };

    const issues = [];
    const base = analyze(state, { noCaps: true }).total;
    const capKeys = new Set(caps.map((c) => c.key));

    const push = (key, dim, title, detail, fixLabel, apply, forced) => {
      const st = clone(state);
      apply(st);
      const r2 = analyze(st, { noCaps: true });
      const capped = analyze(st);
      issues.push({
        key, dim, title, detail, fixLabel, apply, forced: !!forced,
        delta: Math.round(r2.total - base),
        gain: Math.round(capped.total - res.total)
      });
    };

    /* 硬伤优先：这些不修，其他调整都没有意义 */
    caps.forEach((c) => {
      if (c.key === 'carb') {
        push('cap_carb', '硬伤', c.reason, '气泡一旦摇掉就补不回来，只能改手法。',
          '改成直调', (s) => { s.tech = 'build'; s.time = 3; }, true);
      } else if (c.key === 'curdle') {
        push('cap_curdle', '硬伤', c.reason, '先移除奶制品，或者去掉酸，二选一。',
          '移除椰浆 / 奶油', (s) => { setAmount(s, 'cream', 0); setAmount(s, 'coconut_cream', 0); }, true);
      } else if (c.key === 'absinthe') {
        push('cap_absinthe', '硬伤', c.reason, '苦艾当调味料用，几滴就够。',
          '苦艾减到 5 ml', (s) => setAmount(s, 'absinthe', 5), true);
      } else if (c.key === 'stir_citrus') {
        push('cap_stir', '硬伤', c.reason, '酸需要和酒、糖在冰里被打散融合。',
          '改成摇匀', (s) => { s.tech = 'shake'; s.time = 12; }, true);
      } else if (c.key === 'overshake') {
        push('cap_shake', '硬伤', c.reason, '搅拌只降温不进气，酒体才会清澈。',
          '改成搅拌', (s) => { s.tech = 'stir'; s.time = 30; }, true);
      } else if (c.key === 'strong') {
        push('cap_strong', '硬伤', c.reason, '这已经接近纯饮烈酒，不是鸡尾酒了。',
          '基酒 -20 ml、苏打 +40 ml', (s) => {
            const sp = s.items.find((i) => ING[i.id] && ING[i.id].cat === 'spirit');
            if (sp) addMl(s, sp.id, -20);
            addMl(s, 'soda', 40);
          }, true);
      }
    });

    const r = res.metrics;
    const ratio = r.acid > 0 ? (r.acid + 0.55 * r.bitter) / Math.max(r.sugar, 1) : 0;

    /* 平衡 */
    if (ratio > 1.35) {
      const need = Math.max(2.5, Math.min(20, Math.round((r.acid / 0.88 - r.sugar) / 9 * 2) / 2));
      push('too_sour', '平衡', '酸压过了甜',
        `酸感比甜感高约 ${Math.round((ratio - 1) * 100)}%，入口会扎嘴。`,
        `糖浆 +${need} ml`, (s) => addMl(s, 'syrup', need));
    } else if (ratio > 0 && ratio < 0.62) {
      const need = Math.max(2.5, Math.min(20, Math.round((r.sugar * 0.88 - r.acid) / 9.5 * 2) / 2));
      push('too_sweet', '平衡', '甜盖住了酸',
        `甜感比酸感高约 ${Math.round((1 - ratio) * 100)}%，喝起来会发腻、发闷。`,
        `青柠汁 +${need} ml`, (s) => addMl(s, 'lime', need));
    }
    if (r.acid < 20 && r.sugar > 430) {
      push('sweet_flat', '平衡', '没有酸来立骨架',
        '纯甜型配方缺少酸度，味道会塌在舌头上。',
        '青柠汁 +5 ml', (s) => addMl(s, 'lime', 5));
    }
    if (r.bitter > 260 && r.sugar < 180) {
      push('too_bitter', '平衡', '苦得发干',
        '苦味物质没有足够的甜和酒体来托，会发干、发麻。',
        '苦味酒 -5 ml', (s) => {
          ['campari', 'amaro', 'aperol'].forEach((id) => { const v = amountOf(s, id); if (v > 0) setAmount(s, id, Math.max(0, v - 5)); });
        });
    }

    /* 结构 */
    const hasFinish = (state.items || []).some((i) => ING[i.id] && ING[i.id].cat === 'bitter') ||
      ['peel', 'herb', 'olive', 'cherry'].indexOf(state.garnish) >= 0;
    if (res.scores.structure < 82 && !hasFinish) {
      push('no_finish', '结构', '缺一个收尾',
        '香气只停在入口，没有东西把味道收住。',
        '苦精 2 dash + 柑橘皮油', (s) => { s.items.push({ id: 'angostura', amount: 2 }); s.garnish = 'peel'; });
    }
    if (res.scores.structure < 78 && res.metrics.acid > 20 && res.metrics.sugar > 40) {
      push('no_bridge', '结构', '基酒和酸之间没有桥',
        '酒和酸直接对撞，中段会空。加一点利口酒能把两头接起来。',
        '君度 +10 ml', (s) => addMl(s, 'cointreau', 10));
    }

    /* 温度与稀释 */
    if (res.techNote && !capKeys.has('carb') && !capKeys.has('overshake') && !capKeys.has('stir_citrus')) {
      let target = 'shake';
      if (res.style === 'highball' || res.style === 'savory') target = 'build';
      else if (res.style === 'spirit') target = 'stir';
      const label = { shake: '改成摇匀', stir: '改成搅拌', build: '改成直调' }[target];
      const t = TECHS[target];
      push('tech', '温度与稀释', '手法不合适', res.techNote, label,
        (s) => { s.tech = target; s.time = t.def; s.ice = target === 'build' ? 'cube' : s.ice; });
    }
    /* 化水：温度与稀释里权重最大的一项，单独给到可执行的量 */
    const di = res.dilution;
    const dl = STYLE[res.style].dil;
    const w = di.pct / 100;
    const curTech = TECHS[state.tech];
    const meltRate = curTech.rate * ((ICE[state.ice] || ICE.cube).factor || 1);
    if (di.status === 'under') {
      const mid = (dl[0] + dl[1]) / 2;
      const needMl = Math.max(1, Math.round((mid - w) * res.preVol));
      const step = Math.max(1, Math.round((mid - w) / Math.max(meltRate, 0.001)));
      const canTime = state.time + step <= curTech.max;
      push('under_diluted', '化水', '化水不够，香气被酒精压住',
        `现在 ${di.pct}%，目标 ${di.target[0]}–${di.target[1]}%，还差约 ${needMl} ml 水。`,
        canTime ? `再${VERB[state.tech]} ${step} ${curTech.unit}` : '改摇匀 12 秒（补足化水）',
        (s) => {
          if (canTime) s.time = Math.min(TECHS[s.tech].max, s.time + step);
          else { s.tech = 'shake'; s.time = 12; }
        });
    } else if (di.status === 'over') {
      const excess = Math.max(1, Math.round((w - dl[1]) * res.preVol));
      const step = Math.max(1, Math.round((w - dl[1]) / Math.max(meltRate, 0.001)));
      const canTime = state.time - step >= curTech.min;
      push('over_diluted', '化水', '水太多，风味被冲散',
        `现在 ${di.pct}%，超出上限 ${di.target[1]}% 约 ${excess} ml。`,
        canTime ? `缩短 ${step} ${curTech.unit}` : '换大块冰，或改摇匀 10 秒',
        (s) => {
          if (canTime) s.time = Math.max(TECHS[s.tech].min, s.time - step);
          else { s.ice = 'big'; }
        });
    }

    /* 质地 */
    if (res.scores.texture < 70) {
      if (res.style === 'highball' || res.style === 'savory') {
        push('thin', '质地', '口感太轻',
          '像兑了水的果汁，缺少能挂住舌头的重量。',
          '基酒 +10 ml、苏打 -20 ml', (s) => {
            const sp = s.items.find((i) => ING[i.id] && ING[i.id].cat === 'spirit');
            if (sp) addMl(s, sp.id, 10);
            if (amountOf(s, 'soda') > 25) addMl(s, 'soda', -20);
          });
      } else {
        push('thin', '质地', '口感太薄',
          '酒体撑不住香气，喝起来会散。',
          '蛋清 +15 ml', (s) => addMl(s, 'egg_white', 15));
      }
    }

    /* 干净度：低于 82 分时置顶一条建议（有硬伤卡时以硬伤为准，避免重复） */
    if (res.scores.clean < 82 && !caps.length) {
      const warn = (res.notes || [])
        .filter((n) => n.level === 'bad' || n.level === 'warn')
        .sort((a, b) => (a.level === 'bad' ? 0 : 1) - (b.level === 'bad' ? 0 : 1));
      const first = warn[0];
      if (first) {
        const t = first.text;
        let label = t.split('，')[0];
        let fixLabel = '按提示修正';
        let apply = null;

        if (t.indexOf('薄荷') >= 0) {
          label = '摇壶里有薄荷';
          fixLabel = '改成直调';
          apply = (s) => { s.tech = 'build'; s.time = 2; };
        } else if (t.indexOf('苦艾') >= 0) {
          label = '苦艾过量';
          fixLabel = '苦艾降到 5 ml';
          apply = (s) => setAmount(s, 'absinthe', 5);
        } else if (t.indexOf('气泡') >= 0) {
          label = '气泡被摇没了';
          fixLabel = '改成直调';
          apply = (s) => { s.tech = 'build'; s.time = 3; };
        } else if (t.indexOf('番茄') >= 0) {
          label = '奶与番茄同杯';
          fixLabel = '去掉奶制品';
          apply = (s) => ['cream', 'coconut_cream'].forEach((id) => setAmount(s, id, 0));
        } else if (t.indexOf('奶') >= 0) {
          label = '奶油遇酸结絮';
          fixLabel = '去掉奶制品';
          apply = (s) => ['cream', 'coconut_cream'].forEach((id) => setAmount(s, id, 0));
        } else if (t.indexOf('苦精') >= 0) {
          label = '苦精加太多';
          fixLabel = '苦精减到 2 dash';
          apply = (s) => setAmount(s, 'angostura', 2);
        } else if (t.indexOf('蛋清') >= 0) {
          label = '蛋清没干摇';
          fixLabel = '打开干摇';
          apply = (s) => { s.dry = true; };
        } else if (t.indexOf('强香') >= 0) {
          label = '强香材料太多';
          fixLabel = '最香的一味减半';
          apply = (s) => {
            const strong = (s.items || [])
              .filter((i) => ING[i.id] && ING[i.id].cat === 'modifier' && ING[i.id].aroma >= 8)
              .sort((a, b) => b.amount - a.amount)[0];
            if (strong) setAmount(s, strong.id, Math.max(5, Math.round(strong.amount / 2)));
          };
        } else if (t.indexOf('浑浊') >= 0) {
          label = '烈酒型摇匀了';
          fixLabel = '改成搅拌';
          apply = (s) => { s.tech = 'stir'; s.time = 25; };
        }

        push('clean_' + label, '干净度', label,
          '干净度一票否决，优先级高于任何比例调整。', fixLabel, apply || (() => {}));
      }
    }

    /* 酒精度 */
    if (res.abv > STYLE[res.style].abv[1] + 1) {
      push('too_strong', '平衡', '酒感压过风味',
        `成品 ${res.abv}% ABV，高于${res.styleLabel}的常见区间。`,
        '苏打水 +30 ml', (s) => addMl(s, 'soda', 30));
    } else if (res.abv < STYLE[res.style].abv[0] - 1) {
      push('too_weak', '平衡', '太淡了',
        `成品只有 ${res.abv}% ABV，风味托不起来。`,
        '基酒 +15 ml', (s) => {
          const sp = s.items.find((i) => ING[i.id] && ING[i.id].cat === 'spirit');
          if (sp) addMl(s, sp.id, 15);
        });
    }

    /* 兜底：低分但没有命中具体规则时，给一个可执行的小调整 */
    if (!issues.length && res.total < 90) {
      const ops = [
        ['糖浆 +5 ml', (s) => addMl(s, 'syrup', 5)],
        ['青柠汁 +5 ml', (s) => addMl(s, 'lime', 5)],
        ['苏打水 +20 ml', (s) => addMl(s, 'soda', 20)],
        ['基酒 +10 ml', (s) => {
          const sp = s.items.find((i) => ING[i.id] && ING[i.id].cat === 'spirit');
          if (sp) addMl(s, sp.id, 10);
        }],
        ['苦精 +2 dash', (s) => { s.items.push({ id: 'angostura', amount: 2 }); }]
      ];
      let best = null;
      ops.forEach(([label, apply]) => {
        const st = clone(state);
        apply(st);
        const d = analyze(st, { noCaps: true }).total - base;
        if (d > 0 && (!best || d > best.delta)) {
          best = {
            key: 'generic', dim: '整体', title: '再补一口气',
            detail: '当前这杯还差一点完成度，先试一个最小改动。',
            fixLabel: label, delta: Math.round(d), gain: Math.round(analyze(st).total - res.total), apply
          };
        }
      });
      if (best) issues.push(best);
    }

    /* 排序 + 去重 + 取前三 */
    const seen = new Set();
    const picked = [];
    issues.sort((a, b) => (b.forced ? 1 : 0) - (a.forced ? 1 : 0) || b.gain - a.gain).forEach((it) => {
      if (seen.has(it.key) || seen.has('label:' + it.fixLabel)) return;
      if (!it.forced && it.gain <= 0) return;
      seen.add(it.key);
      seen.add('label:' + it.fixLabel);
      picked.push(it);
    });
    const top = picked.slice(0, 3);

    let projected = null;
    if (top.length) {
      const st = clone(state);
      top.forEach((it) => it.apply(st));
      projected = { score: analyze(st).total };
      projected.delta = projected.score - res.total;
    }
    return { issues: top, projected, settled: false };
  }

  /* ---------------------------- 饮用窗口 ---------------------------- */
  /* 出杯后的化水曲线：杯里留冰才会继续化，饱和速度由冰型和手法决定 */
  function timeline(state, res) {
    if (!res || res.empty) return null;
    const st = STYLE[res.style];
    const pour = res.dilution.pct / 100;
    const wLo = Math.max(0.04, st.dil[0] - 0.01);
    const wHi = st.dil[1] + 0.04;
    const onIce = !!state.onIce;
    let dmax = MELT[state.ice] || 0.08;
    if (state.tech === 'shake' || state.tech === 'blend' || state.tech === 'muddle') dmax *= 0.72;
    if (state.glass === 'copper') dmax *= 0.8;

    const tau = 4.5;
    const TMAX = 15, N = 30;
    const D = (t) => pour + (onIce ? dmax * (1 - Math.exp(-t / tau)) : 0);
    const points = [];
    for (let i = 0; i <= N; i++) {
      const t = TMAX * i / N;
      points.push({ t, d: D(t) });
    }

    let start = null, end = null;
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const inside = p.d >= wLo && p.d <= wHi;
      if (inside) { if (start === null) start = p.t; end = p.t; }
      else if (start !== null) break;
    }

    let status;
    if (pour > wHi) status = 'over';
    else if (start === null) status = 'never';
    else if (start > 0.4) status = 'wait';
    else status = 'in';

    return { onIce, pour, band: [wLo, wHi], target: st.dil, points, start, end, status, TMAX };
  }

  const API = { analyze, suggest, timeline, gradeOf, STYLE, TECHS, ING, MELT };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.CocktailEngine = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
