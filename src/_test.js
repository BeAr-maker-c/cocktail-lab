const DATA = require('./data.js');
const E = require('./engine.js');

const st = (p) => ({
  items: p.items.map(([id, amount]) => ({ id, amount })),
  tech: p.tech, time: p.time, ice: p.ice, glass: p.glass,
  garnish: p.garnish, dry: !!p.dry, onIce: !!p.onIce
});

const rows = DATA.presets.map((p) => {
  const s = st(p);
  const r = E.analyze(s);
  const g = E.suggest(s, r);
  const tl = E.timeline(s, r);
  return {
    name: p.name, score: r.total,
    b: r.scores.balance, st: r.scores.structure, t: r.scores.temper, x: r.scores.texture, c: r.scores.clean,
    dil: r.dilution.pct + '%', dilScore: r.dilution.score,
    win: tl.onIce ? (tl.start === null ? '—' : tl.start + '–' + tl.end + 'min') : 'up',
    proj: g.projected ? g.projected.score : '-'
  };
});

console.table(rows);
const avg = rows.reduce((a, b) => a + b.score, 0) / rows.length;
console.log('平均', avg.toFixed(1), '最低', Math.min(...rows.map((r) => r.score)), '最高', Math.max(...rows.map((r) => r.score)));

const bad = [
  ['摇 6 秒的得其利', { items: [{ id: 'rum_white', amount: 60 }, { id: 'lime', amount: 25 }, { id: 'syrup', amount: 15 }], tech: 'shake', time: 6, ice: 'cube', glass: 'coupe', garnish: 'none' }],
  ['摇 20 秒的得其利（碎冰）', { items: [{ id: 'rum_white', amount: 60 }, { id: 'lime', amount: 25 }, { id: 'syrup', amount: 15 }], tech: 'shake', time: 20, ice: 'crushed', glass: 'coupe', garnish: 'none' }],
  ['直调放 8 分钟的金汤力', { items: [{ id: 'gin', amount: 45 }, { id: 'tonic', amount: 120 }, { id: 'lime', amount: 10 }], tech: 'build', time: 8, ice: 'cube', glass: 'highball', garnish: 'peel', onIce: true }],
  ['搅 10 秒的内格罗尼', { items: [{ id: 'gin', amount: 30 }, { id: 'campari', amount: 30 }, { id: 'vermouth_sweet', amount: 30 }], tech: 'stir', time: 10, ice: 'cube', glass: 'rocks', garnish: 'peel', onIce: true }]
];

bad.forEach(([n, s]) => {
  const r = E.analyze(s);
  const g = E.suggest(s, r);
  const tl = E.timeline(s, r);
  console.log(`\n${n}: ${r.total} 分 · 化水 ${r.dilution.pct}% (${r.dilution.status}, ${r.dilution.score} 分) · 窗口 ${tl.start === null ? '—' : tl.start + '–' + tl.end}`);
  console.log('  caps:', r.caps.map((c) => c.key).join(',') || '无');
  console.log('  建议:', g.issues.map((i) => `${i.fixLabel} (+${i.gain})`).join(' | ') || '无', '→', g.projected && g.projected.score);
});
