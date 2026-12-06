/* Cocktail Lab · 交互层 */
(function () {
  'use strict';

  const D = window.COCKTAIL_DATA;
  const E = window.CocktailEngine;
  const $ = (id) => document.getElementById(id);

  const state = {
    items: [], tech: 'shake', time: 12, ice: 'cube',
    glass: 'coupe', garnish: 'none', dry: false, onIce: false, baseId: null
  };

  const CAT_LABEL = {
    spirit: '基酒', acid: '酸', sweet: '甜', modifier: '加香酒 / 利口酒',
    bitter: '苦精', mixer: '气泡 / 稀释', texture: '质地'
  };
  const CAT_ORDER = ['spirit', 'acid', 'sweet', 'modifier', 'bitter', 'mixer', 'texture'];

  const DIMS = [
    ['平衡', 'balance', 30], ['结构与层次', 'structure', 25],
    ['温度与稀释', 'temper', 20], ['质地', 'texture', 15], ['干净度', 'clean', 10]
  ];

  const svg = (body) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

  const ICONS = {
    shake: svg('<path d="M8 8.5h8l-1.1 10.6a1 1 0 0 1-1 .9h-3.8a1 1 0 0 1-1-.9L8 8.5z"/><path d="M7 8.5h10"/><path d="M9.6 4h4.8l.6 4.5H9L9.6 4z"/>'),
    stir: svg('<path d="M12 4.5v15"/><ellipse cx="12" cy="3.4" rx="1.5" ry="1.2"/><path d="M10.4 19.5h3.2"/>'),
    build: svg('<path d="M6.5 7h11l-1.3 12.1a1 1 0 0 1-1 .9H8.8a1 1 0 0 1-1-.9L6.5 7z"/><path d="M8.6 11.2l2-1.9 1.6 1.5"/><path d="M12.8 15.4l2-1.9"/>'),
    muddle: svg('<path d="M4.5 19.5C4.5 12 9.6 6.4 19.5 5c-.9 9.7-6.4 14.5-15 14.5z"/><path d="M4.5 19.5L11 13"/>'),
    blend: svg('<path d="M12 3.5c3.6 2 3.6 5.4 0 7.4s-3.6 5.4 0 7.4"/><path d="M8.6 6.2c-2.2 2.6-.6 4.6 1.4 5.6"/><path d="M15.4 17.8c2.2-2.6.6-4.6-1.4-5.6"/>'),
    layer: svg('<path d="M5.5 5.5h13v12.8a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2V5.5z"/><path d="M5.5 10h13"/><path d="M5.5 14.5h13"/>')
  };

  const TONE = { gold: '#e0a75e', green: '#86b483', amber: '#c9973f', orange: '#d08a5a', red: '#dd7a6d', muted: '#776b62' };

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  /* ------------------------------ 自定义配方存储 ------------------------------ */

  const STORE_KEY = 'cocktail-lab.recipes.v1';

  function readSaved() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  let saved = readSaved();

  let sortBy = 'time';        // time | score
  let spiritFilter = 'all';   // 'all' | 基酒 id | ''（无酒精）
  let pendingDelete = null;
  let menuQuery = '';
  let pendingTimer = null;

  function savedMeta(rec) {
    const res = E.analyze({
      items: rec.items || [], tech: rec.tech, time: rec.time, ice: rec.ice,
      glass: rec.glass, garnish: rec.garnish, dry: rec.dry, onIce: rec.onIce
    });
    const sp = (rec.items || []).find((i) => D.ingredients[i.id] && D.ingredients[i.id].cat === 'spirit');
    return {
      score: rec.score == null ? res.total : rec.score,
      style: res.style,
      styleLabel: res.styleLabel,
      spirit: sp ? sp.id : '',
      spiritLabel: sp ? (SPIRIT_SHORT[sp.id] || '其他') : '无酒精'
    };
  }

  function savedSorted() {
    let arr = saved.slice();
    if (spiritFilter !== 'all') arr = arr.filter((r) => savedMeta(r).spirit === spiritFilter);
    arr.sort((a, b) => {
      if (sortBy === 'score') return (b.score || 0) - (a.score || 0) || (b.ts || 0) - (a.ts || 0);
      return (b.ts || 0) - (a.ts || 0);
    });
    return arr;
  }

  /* ------------------------------ 配方菜单 ------------------------------ */

  function spiritOptions() {
    let html = '<option value="all">全部基酒</option>';
    Object.keys(SPIRIT_SHORT).forEach((k) => {
      html += `<option value="${k}">${SPIRIT_SHORT[k]}</option>`;
    });
    return html + '<option value="">无酒精</option>';
  }

  function updatePresetLabel() {
    const name = $('preset-label');
    const meta = $('preset-meta');
    if (!name || !meta) return;
    const rec = state.baseId ? saved.find((r) => r.id === state.baseId) : null;
    if (rec) {
      name.textContent = '★ ' + rec.name;
      meta.textContent = rec.score + ' 分';
      return;
    }
    const p = state.baseId ? D.presets.find((x) => x.id === state.baseId) : null;
    if (p) {
      name.textContent = p.name;
      meta.textContent = p.family;
      return;
    }
    name.textContent = '自由创作';
    meta.textContent = state.items.length ? '已修改' : '从零开始';
  }

  function renderMenu() {
    const body = $('menu-body');
    if (!body) return;
    if (menuQuery.trim()) { renderSearchResults(body); return; }
    const list = savedSorted();
    let html = '';

    if (saved.length) {
      const filtered = list.length !== saved.length;
      html += `<div class="menu-tools">
        <span class="saved-title">我的特调 <b>${filtered ? list.length + '/' + saved.length : saved.length}</b></span>
        <div class="mini-seg" role="group" aria-label="排序">
          <button type="button" data-sort="time" aria-pressed="${sortBy === 'time'}">最近</button>
          <button type="button" data-sort="score" aria-pressed="${sortBy === 'score'}">分数</button>
        </div>
        <select id="saved-spirit" aria-label="按基酒筛选">${spiritOptions()}</select>
      </div>`;
    }

    if (list.length) {
      html += '<div class="menu-list">';
      list.forEach((r) => {
        const m = savedMeta(r);
        const cur = state.baseId === r.id;
        const armed = pendingDelete === r.id;
        const flavor = (r.flavor || []).join('/');
        html += `<div class="menu-item${cur ? ' is-cur' : ''}">
          <button class="mi-pick" type="button" data-pick="${r.id}" data-kind="saved">
            <span class="mi-main"><b>${esc(r.name)}</b><i>${esc(flavor)} · ${esc(m.spiritLabel)}</i></span>
            <span class="mi-score">${m.score}</span>
          </button>
          <button class="mi-del${armed ? ' armed' : ''}" type="button" data-del="${r.id}"
            aria-label="${armed ? '确认删除' : '删除'}${esc(r.name)}">${armed ? '确认' : '×'}</button>
        </div>`;
      });
      html += '</div>';
    } else if (saved.length) {
      html += '<div class="menu-empty">这个基酒下还没有保存的特调。</div>';
    } else {
      html += '<div class="menu-empty">还没有保存的特调 —— 调好一杯后点「保存特调」。</div>';
    }

    html += '<div class="menu-group">经典配方</div><div class="menu-list">';
    D.presets.forEach((p) => {
      html += `<div class="menu-item${state.baseId === p.id ? ' is-cur' : ''}">
        <button class="mi-pick" type="button" data-pick="${p.id}" data-kind="classic">
          <span class="mi-main"><b>${p.name}</b><i>${p.family} · ${p.en}</i></span>
        </button>
        <button class="mi-info" type="button" data-info="${p.id}" aria-label="查看 ${p.name} 的详情">i</button>
      </div>`;
    });
    html += '</div>';

    body.innerHTML = html;
    const sp = $('saved-spirit');
    if (sp) sp.value = spiritFilter;
  }

  /* ------------------------------ 配方检索 ------------------------------ */

  const SYN = {
    朗姆: 'rum', 青柠: 'lime', 柠檬: 'lemon', 龙舌兰: 'tequila', 威士忌: 'whiskey',
    伏特加: 'vodka', 金酒: 'gin', 咖啡: 'coffee', 苦: 'bitter', 甜: 'sweet',
    薄荷: 'mint', 橙: 'orange', 姜: 'ginger', 苦精: 'bitters'
  };

  function synTerms(word) {
    const out = [word];
    if (SYN[word]) out.push(SYN[word]);
    Object.keys(SYN).forEach((k) => {
      if (k === word) out.push(SYN[k]);
      if (SYN[k] === word) out.push(k);
    });
    return out.filter((v, i, a) => v && a.indexOf(v) === i);
  }

  /* 取这杯酒最突出的几个风味词（按用量加权，与评分用的标签一致） */
  function flavorWords(p) {
    const map = {};
    (p.items || []).forEach((pair) => {
      const d = D.ingredients[pair[0]];
      if (!d || !d.tags) return;
      const w = (pair[1] || 0) / 30;
      Object.keys(d.tags).forEach((t) => { map[t] = (map[t] || 0) + d.tags[t] * w; });
    });
    return Object.keys(map).sort((a, b) => map[b] - map[a]).slice(0, 6);
  }

  function buildIndex() {
    const rows = [];
    const ingOf = (id) => {
      const d = D.ingredients[id];
      return d ? { name: d.name, en: d.en || '' } : null;
    };
    D.presets.forEach((p) => {
      rows.push({
        kind: 'classic', id: p.id, name: p.name, en: p.en || '',
        sub: p.family + ' · ' + p.en,
        flavor: flavorWords(p).concat([p.family]).join(' '),
        items: (p.items || []).map((pair) => ingOf(pair[0])).filter(Boolean)
      });
    });
    saved.forEach((r) => {
      rows.push({
        kind: 'saved', id: r.id, name: r.name, en: '',
        sub: '我的特调 · ' + ((r.flavor || []).join('/') || '未命名'),
        flavor: (r.flavor || []).join(' '),
        items: (r.items || []).map((it) => ingOf(it.id)).filter(Boolean)
      });
    });
    return rows;
  }

  function searchRecipes(q) {
    /* 三层匹配：酒名 → 原料 → 风味；命中酒名的排最前，原料比风味更具体 */
    const words = String(q).toLowerCase().split(/\s+/).filter(Boolean).map(synTerms);
    const rows = buildIndex();
    const hits = [];
    rows.forEach((row) => {
      const name = String(row.name || '').toLowerCase();
      const en = String(row.en || '').toLowerCase();
      const flavor = String(row.flavor || '').toLowerCase();
      const ingText = row.items.map((d) => (d.name + ' ' + d.en).toLowerCase());

      if (words.every((alts) => alts.some((w) => name.indexOf(w) >= 0 || en.indexOf(w) >= 0))) {
        hits.push({ row, rank: 0, by: 'name', why: '' });
        return;
      }

      const matched = [];
      const ingHit = words.every((alts) => {
        for (let i = 0; i < ingText.length; i++) {
          if (alts.some((w) => ingText[i].indexOf(w) >= 0)) {
            if (matched.indexOf(row.items[i].name) < 0) matched.push(row.items[i].name);
            return true;
          }
        }
        return false;
      });
      if (ingHit) { hits.push({ row, rank: 1, by: 'ingredient', why: matched.join('、') }); return; }

      let flavWhy = null;
      const flavHit = words.every((alts) => {
        const hit = alts.find((w) => flavor.indexOf(w) >= 0);
        if (hit && !flavWhy) flavWhy = hit;
        return !!hit;
      });
      if (flavHit) hits.push({ row, rank: 2, by: 'flavor', why: flavWhy || '' });
    });
    hits.sort((a, b) => a.rank - b.rank || a.row.name.length - b.row.name.length);
    return hits;
  }

  function hl(text, q) {
    const words = String(q).toLowerCase().split(/\s+/).filter(Boolean);
    let out = esc(text);
    words.forEach((w) => {
      if (!w) return;
      const re = new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\  function openMenu() {') + ')', 'gi');
      out = out.replace(re, '<mark>$1</mark>');
    });
    return out;
  }

  function renderSearchResults(body) {
    const q = menuQuery.trim();
    const hits = searchRecipes(q);
    if (!hits.length) {
      body.innerHTML = '<div class="menu-empty menu-empty-strong">没有找到相关配方</div>' +
        '<div class="menu-hint">按酒名、风味或原料搜索：教父 / 烟熏 / 青柠。</div>';
      return;
    }
    let html = '<div class="menu-group">搜索结果 <b>' + hits.length + '</b></div><div class="menu-list">';
    hits.forEach((h) => {
      const row = h.row;
      const info = row.kind === 'classic'
        ? '<button class="mi-info" type="button" data-info="' + row.id + '" aria-label="查看详情">i</button>'
        : '';
      html += '<div class="menu-item">' +
        '<button class="mi-pick" type="button" data-pick="' + row.id + '" data-kind="' + row.kind + '">' +
          '<span class="mi-main"><b>' + hl(row.name, q) + '</b><i>' + esc(row.sub) +
          (h.why ? (h.by === 'flavor' ? ' · 风味 ' + esc(h.why) : ' · 含 ' + esc(h.why)) : '') +
          '</i></span></button>' + info + '</div>';
    });
    html += '</div>';
    body.innerHTML = html;
  }

  function openMenu() {
    pendingDelete = null;
    const ms = $('menu-search');
    if (ms) { ms.value = ''; }
    menuQuery = '';
    renderMenu();
    $('menu-sheet').hidden = false;
    $('menu-backdrop').hidden = false;
    document.body.classList.add('picker-open');
    $('menu-body').scrollTop = 0;
  }

  function closeMenu() {
    $('menu-sheet').hidden = true;
    $('menu-backdrop').hidden = true;
    document.body.classList.remove('picker-open');
    pendingDelete = null;
  }

  function selectRecipe(id, kind) {
    if (kind === 'saved') {
      const rec = saved.find((r) => r.id === id);
      if (rec) applySaved(rec);
    } else {
      applyPreset(id);
    }
    closeMenu();
  }

  function handleDelete(id) {    if (pendingDelete !== id) {
      pendingDelete = id;
      renderMenu();
      clearTimeout(pendingTimer);
      pendingTimer = setTimeout(() => {
        pendingDelete = null;
        if (!$('menu-sheet').hidden) renderMenu();
      }, 3000);
      return;
    }
    saved = saved.filter((r) => r.id !== id);
    writeSaved();
    if (state.baseId === id) {
      state.baseId = null;
      updatePresetLabel();
    }
    pendingDelete = null;
    clearTimeout(pendingTimer);
    renderMenu();
    toast('已删除');
  }

  /* ------------------------------ 配方详情 ------------------------------ */

  let detailId = null;

  function openDetail(id) {
    const p = D.presets.find((x) => x.id === id);
    if (!p) return;
    detailId = id;

    const t = D.techs[p.tech];
    const ing = p.items.map(([iid, amt]) => {
      const def = D.ingredients[iid];
      return `<li><span>${def.name}</span><i>${amt} ${unitOf(def)}</i></li>`;
    }).join('');

    const chips = [p.family, `${t.label} ${p.time} ${t.unit}`, D.glasses[p.glass].label,
      D.garnishes[p.garnish].label].filter(Boolean)
      .map((x) => `<span>${x}</span>`).join('');

    $('detail-title').textContent = p.name;
    $('detail-body').innerHTML = `
      <div class="detail-en">${p.en}</div>
      <div class="detail-chips">${chips}</div>
      <p class="detail-text">${(D.intros && D.intros[id]) || p.note || ''}</p>
      <div class="detail-h">配方</div>
      <ul class="detail-list">${ing}</ul>`;

    closeMenu();
    $('detail-sheet').hidden = false;
    $('detail-backdrop').hidden = false;
    document.body.classList.add('picker-open');
    $('detail-body').scrollTop = 0;
  }

  function closeDetail() {
    $('detail-sheet').hidden = true;
    $('detail-backdrop').hidden = true;
    document.body.classList.remove('picker-open');
    detailId = null;
  }

  function loadDetail() {
    if (!detailId) return;
    const id = detailId;
    closeDetail();
    applyPreset(id);
  }

  function bindMenu() {
    $('preset-btn').addEventListener('click', openMenu);
    $('menu-close').addEventListener('click', closeMenu);
    const mSearch = $('menu-search');
    if (mSearch) mSearch.addEventListener('input', () => { menuQuery = mSearch.value; renderMenu(); });
    $('menu-backdrop').addEventListener('click', closeMenu);
    $('detail-close').addEventListener('click', closeDetail);
    $('detail-backdrop').addEventListener('click', closeDetail);
    $('detail-load').addEventListener('click', loadDetail);

    $('menu-body').addEventListener('click', (e) => {
      const sort = e.target.closest('[data-sort]');
      if (sort) { sortBy = sort.dataset.sort; renderMenu(); return; }
      const del = e.target.closest('[data-del]');
      if (del) { handleDelete(del.dataset.del); return; }
      const info = e.target.closest('[data-info]');
      if (info) { openDetail(info.dataset.info); return; }
      const pick = e.target.closest('[data-pick]');
      if (pick) { selectRecipe(pick.dataset.pick, pick.dataset.kind); }
    });
    $('menu-body').addEventListener('change', (e) => {
      if (e.target.id === 'saved-spirit') {
        spiritFilter = e.target.value;
        renderMenu();
      }
    });
  }

  function writeSaved() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(saved));
      return true;
    } catch (e) {
      return false;
    }
  }

  /* ------------------------------ 命名 ------------------------------ */

  const SPIRIT_SHORT = {
    rum_white: '朗姆', rum_aged: '陈年朗姆', gin: '金酒', vodka: '伏特加',
    bourbon: '波本', rye: '黑麦', scotch: '苏格兰', scotch_peat: '泥煤',
    tequila: '龙舌兰', cognac: '干邑', pisco: '皮斯科'
  };

  /* 风味词的「修饰词」优先度：越小越靠前，>=3 视为果香/主体 */
  const MOD_RANK = {
    烟熏: 0, 泥煤: 0, 碘: 0,
    咖啡: 1, 烘焙: 1, 可可: 1, 蜂蜜: 1, 姜: 1, 辛辣: 1, 杏仁: 1, 坚果: 1, 奶香: 1, 椰: 1,
    香料: 2, 肉桂: 2, 丁香: 2, 苦: 2, 苦橙: 2, 龙胆: 2, 草本: 2, 杜松: 2,
    薄荷: 2, 茴香: 2, 甘草: 2, 樱桃: 2, 葡萄: 2, 橡木: 2
  };

  /* 每个风味词给两个意象：前者偏氛围，后者偏场景/地点 */
  const MOOD = {
    烟熏: ['暮色', '旧木'], 泥煤: ['炉边', '礁石'], 碘: ['海雾', '礁石'],
    咖啡: ['深夜', '黑潮'], 烘焙: ['深焙', '焦香'], 可可: ['绒夜', '可可'],
    蜂蜜: ['蜜色', '暖光'], 姜: ['辛口', '火气'], 辛辣: ['火气', '辣味'],
    青柠: ['海风', '青屿'], 柠檬: ['晨光', '柠檬园'], 柑橘: ['日光', '橘子汽水'],
    西柚: ['柚光', '粉雾'], 橙皮: ['日晒', '橙园'], 薄荷: ['凉夜', '薄荷田'],
    草本: ['花园', '青苔'], 杜松: ['松间', '林地'], 花香: ['花房', '花街'],
    甘蔗: ['蔗园', '糖岛'], 橡木: ['木屋', '旧桶'], 香草: ['暖房', '香草荚'],
    热带: ['岛屿', '南岸'], 菠萝: ['岛风', '菠萝园'], 椰: ['椰林', '白沙滩'],
    奶香: ['云顶', '奶雾'], 莓果: ['莓园', '红果'], 樱桃: ['红唇', '樱桃'],
    葡萄: ['葡萄园', '酒窖'], 番茄: ['菜园', '红土'], 鲜味: ['海味', '咸风'],
    苦: ['尾苦', '苦艾'], 苦橙: ['橙花', '苦橙'], 龙胆: ['山根', '龙胆'],
    茴香: ['绿雾', '茴香'], 香料: ['香料铺', '暖辛'], 辛香: ['黑麦田', '辛香'],
    谷物: ['麦田', '谷仓'], 焦糖: ['琥珀', '暖糖'], 咸: ['海盐', '盐风']
  };

  /* 同时出现会打架的时间意象，不做拼接 */
  const TIMEY = ['晨光', '日光', '日晒', '暮色', '深夜', '凉夜', '绒夜', '暖光'];

  function nameIdeas(res) {
    if (!res || res.empty) return ['特调'];
    const skip = ['甜', '气泡', '质地', '中性', '咸'];
    const tags = res.tags.filter((t) => skip.indexOf(t.name) < 0).slice(0, 4).map((t) => t.name);
    const sp = state.items.find((i) => D.ingredients[i.id] && D.ingredients[i.id].cat === 'spirit');
    const spirit = sp ? SPIRIT_SHORT[sp.id] : '';
    const fam = sp ? D.ingredients[sp.id].fam[0] : '';
    const rank = (n) => (MOD_RANK[n] === undefined ? 3 : MOD_RANK[n]);
    const sorted = tags.slice().sort((a, b) => rank(a) - rank(b));
    const mod = sorted.find((n) => rank(n) < 3);
    const fruit = sorted.find((n) => rank(n) >= 3 && n !== fam) || sorted.find((n) => rank(n) >= 3);

    const out = [];
    const add = (v) => { if (v && out.indexOf(v) < 0) out.push(v); };

    /* 菜单式：先给出好读、能直接写进酒单的名字 */
    if (spirit && fruit) add(spirit + fruit);
    else if (spirit && mod) add(spirit + mod);
    if (mod && fruit) add(mod + fruit);
    else if (mod && sorted[1] && sorted[1] !== mod) add(mod + sorted[1]);

    /* 意象式：氛围词 + 场景词，尽量不覆盖上面的菜单名 */
    const mA = mod && MOOD[mod] ? MOOD[mod][0] : '';
    const mB = mod && MOOD[mod] ? MOOD[mod][1] : '';
    const fA = fruit && MOOD[fruit] ? MOOD[fruit][0] : '';
    const fB = fruit && MOOD[fruit] ? MOOD[fruit][1] : '';
    if (mA && fA && !(TIMEY.indexOf(mA) >= 0 && TIMEY.indexOf(fA) >= 0)) add(mA + fA);
    if (fB) add(fB);
    if (fA) add(fA);
    if (mB) add(mB);
    if (mA) add(mA);

    if (!out.length) add((tags[0] || '无题') + (tags[1] || ''));
    add('特调');
    return out.slice(0, 6);
  }

  /* ------------------------------ 启动自检 ------------------------------ */

  function showWarn(msg) {
    const w = $('boot-warn');
    if (!w) return;
    w.hidden = false;
    w.innerHTML = '页面出错：<b>' + String(msg) + '</b><br>把这句话截图发我，就能定位问题。';
  }

  window.addEventListener('error', function (e) {
    if (!window.__APP_OK) showWarn(e.message || '未知脚本错误');
  });

  /* ------------------------------ 工具 ------------------------------ */

  function unitOf(def) { return def.unit === 'dash' ? 'dash' : def.unit === 'leaf' ? '叶' : def.unit === 'pinch' ? '撮' : 'ml'; }
  function maxOf(def) {
    if (def.max) return def.max;
    if (def.unit === 'dash') return 4;
    if (def.unit === 'leaf') return 12;
    if (def.unit === 'pinch') return 2;
    if (def.cat === 'spirit') return 90;
    if (def.cat === 'mixer') return 180;
    if (def.cat === 'texture') return 30;
    return 40;
  }
  function stepOf(def) { return def.unit === 'dash' || def.unit === 'pinch' ? 0.5 : 1; }
  function defaultAmount(def) {
    if (def.unit === 'dash') return 2;
    if (def.unit === 'leaf') return 8;
    if (def.unit === 'pinch') return 1;
    if (def.cat === 'spirit') return 45;
    if (def.cat === 'acid') return 20;
    if (def.cat === 'sweet') return 15;
    if (def.cat === 'modifier') return 20;
    if (def.cat === 'mixer') return 60;
    if (def.cat === 'texture') return 15;
    return 15;
  }

  /* 每份的量：烈酒 15 ml、酸甜 5 ml、气泡 30 ml、苦精/叶 1 */
  function portionOf(def) {
    if (def.unit === 'dash' || def.unit === 'pinch' || def.unit === 'leaf') return 1;
    if (def.cat === 'acid' || def.cat === 'sweet') return 5;
    if (def.cat === 'mixer') return 30;
    return 15;
  }

  /* 每次加减半份 */
  function halfPortionOf(def) {
    if (def.unit === 'dash' || def.unit === 'pinch') return 0.5;
    if (def.unit === 'leaf') return 1;
    return portionOf(def) / 2;
  }

  function portionLabel(def, amount) {
    const n = Math.round(amount / portionOf(def) * 10) / 10;
    return (Number.isInteger(n) ? n : n.toFixed(1)) + ' 份';
  }
  function fmtAmt(def, v) {
    const n = Math.round(v * 10) / 10;
    return Number.isInteger(n) ? n : n.toFixed(1);
  }

  let toastTimer = null;
  function toast(msg) {
    const t = $('toast');
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 1500);
  }

  /* ------------------------------ 初始化 ------------------------------ */

  function init() {
    bindMenu();
    updatePresetLabel();
    buildPicker();
    fillGlass();
    fillGarnish();
    buildTechGrid();
    buildIceSeg();
    bindPicker();
    bindSave();
    bind();
    applyPreset('daiquiri');
    $('boot-warn').hidden = true;
    window.__APP_OK = true;
  }

  /* 材料面板：不用原生 select，避免 iOS 上的选择器问题 */
  function buildPicker() {
    const body = $('picker-body');
    let html = '';
    CAT_ORDER.forEach((cat) => {
      const ids = Object.keys(D.ingredients).filter((id) => D.ingredients[id].cat === cat);
      if (!ids.length) return;
      html += `<section class="pick-group" data-cat="${cat}"><h5>${CAT_LABEL[cat]}</h5><div class="chips">`;
      ids.forEach((id) => {
        const d = D.ingredients[id];
        const key = (d.name + ' ' + (d.en || '')).toLowerCase();
        html += `<button class="chip" type="button" data-id="${id}" data-search="${key}">
          <span class="chip-top"><b>${d.name}</b><i>+${defaultAmount(d)}${unitOf(d)}</i></span>
          <em>${d.note || ''}</em>
        </button>`;
      });
      html += '</div></section>';
    });
    body.innerHTML = html;

    body.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      addItem(chip.dataset.id);
      const name = chip.querySelector('b').textContent;
      toast('已加入 ' + name);
    });
  }

  function filterPicker(q) {
    q = (q || '').trim().toLowerCase();
    document.querySelectorAll('.pick-group').forEach((g) => {
      let any = false;
      g.querySelectorAll('.chip').forEach((c) => {
        const hit = !q || (c.dataset.search || '').indexOf(q) >= 0;
        c.hidden = !hit;
        if (hit) any = true;
      });
      g.hidden = !any;
    });
  }

  function openPicker() {
    $('picker').hidden = false;
    $('picker-backdrop').hidden = false;
    document.body.classList.add('picker-open');
    $('picker-search').value = '';
    filterPicker('');
    $('picker-body').scrollTop = 0;
  }

  function closePicker() {
    $('picker').hidden = true;
    $('picker-backdrop').hidden = true;
    document.body.classList.remove('picker-open');
  }

  function bindPicker() {
    $('add-btn').addEventListener('click', openPicker);
    $('picker-close').addEventListener('click', closePicker);
    $('picker-backdrop').addEventListener('click', closePicker);
    $('picker-search').addEventListener('input', (e) => filterPicker(e.target.value));
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (!$('picker').hidden) closePicker();
      if (!$('save-sheet').hidden) closeSave();
      if (!$('menu-sheet').hidden) closeMenu();
      if (!$('detail-sheet').hidden) closeDetail();
    });
  }

  /* ------------------------------ 保存特调 ------------------------------ */

  let pendingRes = null;
  let deleteArmed = false;
  let deleteTimer = null;

  function bindSave() {
    $('save').addEventListener('click', openSave);
    $('save-close').addEventListener('click', closeSave);
    $('save-backdrop').addEventListener('click', closeSave);
    $('save-confirm').addEventListener('click', saveRecipe);
    $('save-delete').addEventListener('click', deleteRecipe);
    $('name-ideas').addEventListener('click', (e) => {
      const b = e.target.closest('.idea');
      if (!b) return;
      $('save-name').value = b.dataset.name;
      $('save-name').focus();
    });
  }

  function openSave() {
    const res = E.analyze(state);
    if (res.empty) {
      toast('先加一点材料，再保存');
      return;
    }
    pendingRes = res;
    const editing = state.baseId ? saved.find((r) => r.id === state.baseId) : null;
    $('save-name').value = editing ? editing.name : '';
    $('save-delete').hidden = !editing;
    resetDelete();

    const ideas = nameIdeas(res);
    $('name-ideas').innerHTML = ideas
      .map((n) => `<button type="button" class="idea" data-name="${esc(n)}">${esc(n)}</button>`)
      .join('');
    $('save-preview').innerHTML =
      `<b>${res.total}</b><span>${res.grade.letter}</span>` +
      `<em>${esc(res.tags[0] ? res.tags[0].name : '—')} / ${esc(res.tags[1] ? res.tags[1].name : '—')}</em>`;

    $('save-sheet').hidden = false;
    $('save-backdrop').hidden = false;
    document.body.classList.add('picker-open');
    setTimeout(() => { try { $('save-name').focus(); } catch (e) { /* 忽略 */ } }, 60);
  }

  function closeSave() {
    $('save-sheet').hidden = true;
    $('save-backdrop').hidden = true;
    document.body.classList.remove('picker-open');
    resetDelete();
  }

  function saveRecipe() {
    const res = pendingRes;
    if (!res) return;
    const ideas = nameIdeas(res);
    const name = ($('save-name').value || '').trim() || ideas[0] || '无题特调';
    const editing = state.baseId ? saved.find((r) => r.id === state.baseId) : null;

    const payload = {
      name,
      items: state.items.map((i) => ({ id: i.id, amount: i.amount })),
      tech: state.tech, time: state.time, ice: state.ice,
      glass: state.glass, garnish: state.garnish,
      dry: state.dry, onIce: state.onIce,
      score: res.total,
      flavor: res.tags.slice(0, 2).map((t) => t.name),
      ts: Date.now()
    };

    let id;
    if (editing) {
      Object.assign(editing, payload);
      id = editing.id;
    } else {
      id = 'c' + Date.now().toString(36) + Math.floor(Math.random() * 90 + 10);
      saved.unshift(Object.assign({ id }, payload));
    }

    const ok = writeSaved();
    state.baseId = id;
    updatePresetLabel();
    closeSave();
    toast((editing ? '已更新「' : '已存入特调「') + name + '」' + (ok ? '' : '（仅本页有效）'));
  }

  function deleteRecipe() {
    if (!deleteArmed) {
      deleteArmed = true;
      const b = $('save-delete');
      b.textContent = '再点一次确认删除';
      b.classList.add('armed');
      clearTimeout(deleteTimer);
      deleteTimer = setTimeout(resetDelete, 3000);
      return;
    }
    saved = saved.filter((r) => r.id !== state.baseId);
    writeSaved();
    state.baseId = null;
    updatePresetLabel();
    closeSave();
    toast('已删除');
  }

  function resetDelete() {
    deleteArmed = false;
    const b = $('save-delete');
    if (!b) return;
    b.textContent = '删除这条';
    b.classList.remove('armed');
    clearTimeout(deleteTimer);
  }

  function fillGlass() {
    $('glass').innerHTML = Object.keys(D.glasses)
      .map((k) => `<option value="${k}">${D.glasses[k].label}</option>`).join('');
  }

  function fillGarnish() {
    $('garnish').innerHTML = Object.keys(D.garnishes)
      .map((k) => `<option value="${k}">${D.garnishes[k].label}</option>`).join('');
  }

  function buildTechGrid() {
    $('tech-grid').innerHTML = Object.keys(D.techs).map((k) => {
      const t = D.techs[k];
      return `<button class="tech" type="button" data-tech="${k}" aria-pressed="false">
        <span class="t-icon">${ICONS[k] || ''}</span>
        <span class="t-label">${t.label}</span>
        <span class="t-en">${t.en}</span>
      </button>`;
    }).join('');

    $('tech-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-tech]');
      if (!btn) return;
      setTech(btn.dataset.tech, null);
      update();
      markCustom();
    });
  }

  function buildIceSeg() {
    $('ice-seg').innerHTML = Object.keys(D.ice).map((k) =>
      `<button type="button" data-ice="${k}" aria-pressed="false">${D.ice[k].label}</button>`).join('');
    $('ice-seg').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-ice]');
      if (!btn) return;
      state.ice = btn.dataset.ice;
      syncIce();
      update();
      markCustom();
    });
  }

  function bind() {
    $('random').addEventListener('click', () => {
      const p = D.presets[Math.floor(Math.random() * D.presets.length)];
      applyPreset(p.id);
    });
    $('clear').addEventListener('click', () => {
      state.items = [];
      state.baseId = null;
      renderItems();
      update();
      updatePresetLabel();
    });
    $('time').addEventListener('input', (e) => {
      state.time = Number(e.target.value);
      $('time-val').textContent = state.time + ' ' + D.techs[state.tech].unit;
      update();
      markCustom();
    });
    $('dry').addEventListener('change', (e) => {
      state.dry = e.target.checked;
      update();
      markCustom();
    });
    $('glass').addEventListener('change', (e) => {
      state.glass = e.target.value;
      state.onIce = ['rocks', 'highball', 'copper', 'tiki', 'wine'].indexOf(state.glass) >= 0;
      $('onice').checked = state.onIce;
      update();
      markCustom();
    });
    $('onice').addEventListener('change', (e) => {
      state.onIce = e.target.checked;
      update();
    });
    $('garnish').addEventListener('change', (e) => { state.garnish = e.target.value; update(); markCustom(); });
  }

  /* ------------------------------ 状态操作 ------------------------------ */

  function applyPreset(id) {
    const p = D.presets.find((x) => x.id === id);
    if (!p) return;
    applyStateData(p, p.id);
  }

  function applySaved(rec) {
    if (!rec) return;
    applyStateData(rec, rec.id);
  }

  function applyStateData(p, id) {
    state.items = (p.items || []).map((it) =>
      Array.isArray(it) ? { id: it[0], amount: it[1] } : { id: it.id, amount: it.amount });
    state.tech = p.tech;
    state.ice = p.ice;
    state.glass = p.glass;
    state.garnish = p.garnish;
    state.dry = !!p.dry;
    state.onIce = !!p.onIce;
    state.baseId = id;
    setTech(p.tech, p.time);
    $('glass').value = p.glass;
    $('garnish').value = p.garnish;
    $('dry').checked = state.dry;
    $('onice').checked = state.onIce;
    updatePresetLabel();
    syncIce();
    renderItems();
    update();
  }

  function setTech(id, time) {
    state.tech = id;
    const t = D.techs[id];
    state.time = (time === null || time === undefined) ? t.def : time;
    const el = $('time');
    el.min = t.min; el.max = t.max; el.step = 1; el.value = state.time;
    $('time-val').textContent = state.time + ' ' + t.unit;
    $('time-label').textContent = t.label + '时长';
    $('tech-hint').textContent = t.desc;
    document.querySelectorAll('.tech').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.tech === id));
    });
    $('dry-wrap').classList.toggle('hide', id !== 'shake');
  }

  function syncIce() {
    document.querySelectorAll('[data-ice]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.ice === state.ice));
    });
  }

  function addItem(id) {
    const def = D.ingredients[id];
    if (!def) return;
    const exist = state.items.find((i) => i.id === id);
    if (exist) {
      exist.amount = Math.min(maxOf(def), exist.amount + halfPortionOf(def));
    } else {
      state.items.push({ id, amount: defaultAmount(def) });
    }
    renderItems();
    update();
    markCustom();
  }

  function markCustom() {
    state.baseId = null;
    updatePresetLabel();
  }

  /* ------------------------------ 材料列表 ------------------------------ */

  function renderItems() {
    const box = $('items');
    if (!state.items.length) {
      box.innerHTML = '<div class="empty-note">还没有材料 —— 从上面选一支经典，或者点「加入材料」自己配。</div>';
      return;
    }
    box.innerHTML = '';
    state.items.forEach((item) => {
      const def = D.ingredients[item.id];
      if (!def) return;
      const row = document.createElement('div');
      row.className = 'ing';
      row.innerHTML = `
        <div class="ing-name"><b>${def.name}</b><span>${def.en || ''}</span></div>
        <div class="ing-qty">
          <button class="qty-btn" type="button" data-dir="-1" aria-label="减一份">−</button>
          <div class="ing-amt">${fmtAmt(def, item.amount)}<i>${unitOf(def)}</i><em>${portionLabel(def, item.amount)}</em></div>
          <button class="qty-btn" type="button" data-dir="1" aria-label="加一份">+</button>
        </div>
        <button class="ing-rm" type="button" title="移除" aria-label="移除 ${def.name}">×</button>`;

      const amt = row.querySelector('.ing-amt');
      row.querySelectorAll('.qty-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const p = halfPortionOf(def);
          const dir = Number(btn.getAttribute('data-dir'));
          const next = Math.min(maxOf(def), Math.max(p, item.amount + dir * p));
          item.amount = Math.round(next * 10) / 10;
          amt.innerHTML = `${fmtAmt(def, item.amount)}<i>${unitOf(def)}</i><em>${portionLabel(def, item.amount)}</em>`;
          update();
          markCustom();
        });
      });
      row.querySelector('.ing-rm').addEventListener('click', () => {
        state.items = state.items.filter((x) => x !== item);
        renderItems();
        update();
        markCustom();
      });
      box.appendChild(row);
    });
  }

  /* ------------------------------ 结果渲染 ------------------------------ */

  function update() {
    const res = E.analyze(state);
    const sug = E.suggest(state, res);

    const vol = state.items.reduce((s, i) => {
      const d = D.ingredients[i.id];
      return s + (d ? i.amount * (d.mlPerUnit || 1) : 0);
    }, 0);
    $('vol-hint').textContent = Math.round(vol) + ' ml 原液';

    const box = $('result');

    if (res.empty) {
      box.innerHTML = `<div class="card empty-result">
        <div class="big">先选一支酒</div>
        <p>左侧加入材料，或者从顶部的经典配方开始。</p>
      </div>`;
      return;
    }

    const parts = [];

    parts.push(`<section class="card score-card">
      <div class="ring-wrap">
        ${ringSVG(res)}
        <div class="ring-num"><b>${res.total}</b><span>SCORE</span></div>
      </div>
      <div class="score-meta">
        <div class="grade-row">
          <span class="grade">${res.grade.letter}</span>
          <span class="grade-tag">${res.grade.label}</span>
        </div>
        <p class="verdict">${verdictOf(res)}</p>
        <span class="style-chip">${res.styleLabel} · ${D.techs[state.tech].label}</span>
      </div>
    </section>`);

    const glassLabel = (D.glasses[state.glass] || {}).label || '';
    parts.push(`<section class="card render-card">
      <div class="render-head">
        <h3>这杯酒</h3>
        <span class="render-sub">${glassLabel} · ${res.finalVol} ml</span>
      </div>
      <div class="render-body">
        <div class="render-figure">${COCKTAIL_GLASS.draw(state, res, D)}</div>
        <div class="render-stats">
          <div><b>${res.abv}%</b><span>酒精度</span></div>
          <div><b>${res.dilution.pct}%</b><span>化水</span></div>
          <div><b>${res.temp}°</b><span>出杯温度</span></div>
        </div>
      </div>
    </section>`);

    parts.push(`<section class="card">
      <h3>五维评分</h3>
      <div class="dims">
        ${DIMS.map(([label, key, w]) => {
          const v = res.scores[key];
          const sub = key === 'temper'
            ? `<div class="dim-sub">手法 ${res.breakdown.tech} · <b class="${res.breakdown.dil < 80 ? 'weak' : ''}">化水 ${res.breakdown.dil}</b> · 温度 ${res.breakdown.temp} · 杯型 ${res.breakdown.glass}</div>`
            : '';
          return `<div class="dim">
            <div class="dim-top"><span>${label}</span><b>${v}<i>占 ${w}%</i></b></div>
            <div class="bar ${v < 70 ? 'low' : ''}"><i style="width:${v}%"></i></div>
            ${sub}
          </div>`;
        }).join('')}
      </div>
    </section>`);

    parts.push(`<section class="card">
      <h3>风味指纹</h3>
      <div class="flavor-head">${res.flavor.head}</div>
      <div class="radar-wrap">
        <div class="radar">${radarSVG(res.radar)}</div>
        <p class="flavor-text">${res.flavor.text}</p>
      </div>
      <div class="tags">
        ${res.tags.slice(0, 6).map((t, i) =>
          `<span class="tag ${i === 0 ? 'hot' : ''}">${t.name}</span>`).join('')}
      </div>
    </section>`);

    const di = res.dilution;
    const tl = E.timeline(state, res);
    parts.push(`<section class="card">
      <h3>这杯酒 · 化水</h3>
      <div class="stats">
        <div class="stat"><b>${res.abv}%</b><span>酒精度</span></div>
        <div class="stat"><b>${res.finalVol}<i style="font-size:10px;color:var(--dim)"> ml</i></b><span>成品体积</span></div>
        <div class="stat"><b class="dil-val ${di.status}">${di.pct}%</b><span>化水 ${di.target[0]}–${di.target[1]}%</span></div>
        <div class="stat"><b>${res.temp}°</b><span>出杯温度</span></div>
      </div>
      <div class="dil">
        <div class="dil-head">
          <span>出杯后 15 分钟的化水曲线</span>
          <b class="dil-tag ${di.status}">${di.status === 'over' ? '偏水' : di.status === 'under' ? '偏干' : '达标'}</b>
        </div>
        ${dilutionSVG(tl)}
        <p class="dil-hint">${timingHint(tl)}</p>
      </div>
    </section>`);

    parts.push(`<section class="card">
      <h3>改进建议</h3>
      ${adviceHTML(res, sug)}
    </section>`);

    box.innerHTML = parts.join('');
    if (window.COCKTAIL_GLASS && window.COCKTAIL_GLASS.animate) {
      window.COCKTAIL_GLASS.animate(state, res, D);
    }
  }

  function verdictOf(res) {
    const s = res.scores;
    if (res.caps && res.caps.length) {
      const onlyDil = res.caps.every((c) => c.key === 'off');
      return onlyDil
        ? '化水偏离目标，先把第一条修掉 —— 它把这杯酒封在 92 分。'
        : '有硬伤，先把第一条修掉 —— 它决定了这杯酒的上限。';
    }
    if (res.total >= 90) return '这杯的结构和平衡都立得住，可以直接出杯。';
    const worst = DIMS.slice().sort((a, b) => s[a[1]] - s[b[1]])[0];
    return `最弱的一环是「${worst[0]}」（${s[worst[1]]} 分），下面是具体改法。`;
  }

  function notesHTML(res) {
    const list = (res.notes || []).slice(0, 4);
    if (!list.length) return '';
    const items = list.map((n) =>
      `<p class="note note-${n.level || 'info'}">${n.text}</p>`).join('');
    return `<div class="notes">${items}</div>`;
  }

  function adviceHTML(res, sug) {
    let html = notesHTML(res);

    if (res.caps && res.caps.length && !sug.issues.length) {
      html += `<div class="caps"><b>硬伤</b>${res.caps.map((c) => `<p>${c.reason}</p>`).join('')}</div>`;
    }

    if (sug.settled) {
      html += `<div class="settled">没有必须改动的地方。想再往上走，可以试 <b>换一种基酒</b> 或 <b>调整 2–3 ml 的酸甜</b>，看分数怎么动。</div>`;
      return html;
    }

    if (!sug.issues.length) {
      const lonely = (res.caps || []).some((c) => c.key === 'lonely');
      html += `<div class="settled">${lonely
        ? '再加一种材料 —— 至少要有「酒 + 酸/甜」或「酒 + 气泡」的组合，它才开始像一杯鸡尾酒。'
        : '先按顶部的经典配方打个底，再改单项材料，就能看出每一项的影响。'}</div>`;
      return html;
    }

    html += '<div class="advice">' + sug.issues.map((it) => {
      const g = (it.gain === undefined ? it.delta : it.gain);
      return `
      <div class="adv ${it.dim === '硬伤' ? 'dim-hard' : ''}">
        <div class="adv-top"><span class="adv-dim">${it.dim}</span><h4>${it.title}</h4></div>
        <p>${it.detail}</p>
        <div class="adv-fix">
          <span>${it.fixLabel}</span>
          <b>${g > 0 ? '+' + g + ' 分' : '先修硬伤'}</b>
        </div>
      </div>`;
    }).join('') + '</div>';

    if (sug.projected && sug.projected.score > res.total) {
      html += `<p class="projected">按建议调整后预计 <b>${sug.projected.score}</b> 分（${sug.projected.delta > 0 ? '+' : ''}${sug.projected.delta}）</p>`;
    }
    return html;
  }

  function timingHint(tl) {
    if (!tl) return '';
    const p = (v) => Math.round(v * 100) + '%';
    if (!tl.onIce) return '净饮：化水已经定型，不会继续加。8 分钟内喝完最好，之后只会升温、香气变散。';
    if (tl.status === 'over') return `出杯就已经 ${p(tl.pour)}，高于目标的 ${Math.round(tl.target[1] * 100)}% 上限 —— 这杯回不去了，下次缩短时间或换大块冰。`;
    if (tl.status === 'never') return '按现在的冰，15 分钟内都进不了最佳区间 —— 换碎冰，或者先补一点水。';
    if (tl.status === 'wait') return `还差一点：约 ${Math.ceil(tl.start)} 分钟后才进入最佳区间，${Math.floor(tl.end)} 分钟前喝完。`;
    if (tl.end < 1.5) return '已经贴着上限，最好现在就喝，别等。';
    if (tl.end >= tl.TMAX - 0.5) return '现在就合适，慢慢喝也不会散。';
    return `现在就合适，${Math.floor(tl.end)} 分钟内喝完最好。`;
  }

  function dilutionSVG(tl) {
    if (!tl) return '';
    const W = 380, H = 126, pl = 30, pr = 8, pt = 10, pb = 20;
    const T = tl.TMAX;
    const yMax = Math.min(0.45, Math.max(0.30, tl.band[1] + 0.06, tl.pour + 0.05));
    const X = (t) => pl + Math.min(t, T) / T * (W - pl - pr);
    const Y = (d) => pt + (1 - Math.min(d, yMax) / yMax) * (H - pt - pb);

    let s = `<svg viewBox="0 0 ${W} ${H}" class="dil-svg" role="img" aria-label="化水随时间变化">`;

    [0.1, 0.2, 0.3, 0.4].forEach((g) => {
      if (g > yMax) return;
      s += `<line x1="${pl}" y1="${Y(g).toFixed(1)}" x2="${W - pr}" y2="${Y(g).toFixed(1)}" stroke="rgba(255,240,220,.055)"/>`;
      s += `<text x="${pl - 6}" y="${(Y(g) + 3).toFixed(1)}" text-anchor="end" class="dil-axis">${Math.round(g * 100)}</text>`;
    });

    const y1 = Y(tl.band[1]), y2 = Y(tl.band[0]);
    s += `<rect x="${pl}" y="${y1.toFixed(1)}" width="${W - pl - pr}" height="${Math.max(1, y2 - y1).toFixed(1)}" fill="rgba(134,180,131,.10)"/>`;
    s += `<line x1="${pl}" y1="${y1.toFixed(1)}" x2="${W - pr}" y2="${y1.toFixed(1)}" stroke="rgba(134,180,131,.3)" stroke-dasharray="3 3"/>`;
    s += `<line x1="${pl}" y1="${y2.toFixed(1)}" x2="${W - pr}" y2="${y2.toFixed(1)}" stroke="rgba(134,180,131,.3)" stroke-dasharray="3 3"/>`;

    const pts = tl.points.map((p) => `${X(p.t).toFixed(1)},${Y(p.d).toFixed(1)}`).join(' ');
    s += `<polyline points="${pts}" fill="none" stroke="#e0a75e" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/>`;

    if (tl.onIce && tl.start !== null && tl.start > 0.4) {
      s += `<line x1="${X(tl.start).toFixed(1)}" y1="${pt}" x2="${X(tl.start).toFixed(1)}" y2="${H - pb}" stroke="rgba(255,240,220,.2)" stroke-dasharray="2 3"/>`;
    }

    const x0 = X(0), y0 = Y(tl.points[0].d);
    s += `<circle cx="${x0.toFixed(1)}" cy="${y0.toFixed(1)}" r="3.2" fill="#f2c489" stroke="#1a1512" stroke-width="1.2"/>`;
    s += `<text x="${(x0 + 7).toFixed(1)}" y="${(y0 - 7).toFixed(1)}" class="dil-axis">现在</text>`;

    [0, 5, 10, 15].forEach((t) => {
      s += `<text x="${X(t).toFixed(1)}" y="${H - 5}" text-anchor="middle" class="dil-axis">${t}</text>`;
    });

    return s + '</svg>';
  }

  function ringSVG(res) {
    const r = 52, c = 2 * Math.PI * r;
    const off = c * (1 - res.total / 100);
    const color = TONE[res.grade.tone] || TONE.gold;
    return `<svg class="ring" viewBox="0 0 120 120">
      <circle class="bg" cx="60" cy="60" r="${r}"/>
      <circle class="fg" cx="60" cy="60" r="${r}" stroke="${color}"
        stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}"/>
    </svg>`;
  }

  function radarSVG(r) {
    const size = 152, cx = 76, cy = 76, R = 52;
    const axes = [
      ['sweet', '甜'], ['sour', '酸'], ['bitter', '苦'],
      ['aroma', '香气'], ['booze', '酒感'], ['body', '质地']
    ];
    const n = axes.length;
    const pt = (i, radius) => {
      const a = -Math.PI / 2 + i * 2 * Math.PI / n;
      return [cx + Math.cos(a) * radius, cy + Math.sin(a) * radius];
    };
    const poly = (f) => axes.map((_, i) => pt(i, R * f).map((v) => v.toFixed(1)).join(',')).join(' ');

    let out = `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="风味雷达图">`;
    [0.34, 0.67, 1].forEach((f) => {
      out += `<polygon points="${poly(f)}" fill="none" stroke="rgba(255,240,220,.085)" stroke-width="1"/>`;
    });
    axes.forEach((_, i) => {
      const [x, y] = pt(i, R);
      out += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="rgba(255,240,220,.06)"/>`;
    });

    const values = axes.map(([k], i) => pt(i, Math.max(0.03, (r[k] || 0) / 100) * R));
    out += `<polygon points="${values.map((v) => v.map((x) => x.toFixed(1)).join(',')).join(' ')}"
      fill="rgba(215,154,84,.2)" stroke="#f2c489" stroke-width="1.4" stroke-linejoin="round"/>`;
    values.forEach(([x, y]) => { out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.1" fill="#f2c489"/>`; });

    axes.forEach(([, label], i) => {
      const [x, y] = pt(i, R + 16);
      out += `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" class="radar-labels">${label}</text>`;
    });
    return out + '</svg>';
  }

  /* iOS 上如果脚本在 DOM 就绪后才执行，DOMContentLoaded 不会再触发 */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
