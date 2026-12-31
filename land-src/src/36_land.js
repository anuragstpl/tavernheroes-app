'use strict';
/* Shared pieces for the land around the tavern: a half-timbered house, a rocky peak, reeds, a broken wall, a tent,
   a campfire, a party of heroes walking out on a quest. */
const LD = {
  plaster: { t: '#F2E6CC', l: '#F6EDD8', r: '#E2D2B2' }, timber: '#5A3520', thatch: '#C9A04A', slate: '#6E6A70',
  rock: { t: '#B9B3A8', l: '#A8A196', r: '#8E877C' }, rockD: '#6E675C', snow: '#F6F7F8', earth: '#C9B38A', road: '#D9C49A',
};
/* a half-timbered house: plaster walls with dark beams, a door and windows on the +y face, a pitched roof */
K.timber = function (g, x0, y0, x1, y1, h, o) {
  o = o || {}; const roof = o.roof || LD.thatch;
  K.box(g, x0, y0, x1, y1, 0, h, LD.plaster, { w: 0.9 });
  const beams = [];
  for (const [a, b] of [[x0, y1], [x1, y1]]) { const p = g.p(a, b, 0), q = g.p(a, b, h); beams.push(p[0], p[1], q[0], q[1]); }
  for (let a = x0 + (x1 - x0) / 3; a < x1 - 0.5; a += (x1 - x0) / 3) { const p = g.p(a, y1, 0), q = g.p(a, y1, h); beams.push(p[0], p[1], q[0], q[1]); }
  const m1 = g.p(x0, y1, h * 0.5), m2 = g.p(x1, y1, h * 0.5); beams.push(m1[0], m1[1], m2[0], m2[1]);
  const d1 = g.p(x0, y1, 0), d2 = g.p(x0 + (x1 - x0) / 3, y1, h * 0.5); beams.push(d1[0], d1[1], d2[0], d2[1]);
  for (let b = y0 + (y1 - y0) / 2; b < y1; b += 100) { const p = g.p(x1, b, 0), q = g.p(x1, b, h); beams.push(p[0], p[1], q[0], q[1]); }
  const r1 = g.p(x1, y0, h * 0.5), r2 = g.p(x1, y1, h * 0.5); beams.push(r1[0], r1[1], r2[0], r2[1]);
  g.segs2(beams, LD.timber, 1.1);
  const door = x0 + (x1 - x0) * 0.62;
  K.win(g, 'L', y1, door - 1.1, door + 1.1, 0, 4.2, { style: 'dark', arch: true });
  K.win(g, 'L', y1, x0 + 1.2, x0 + 3, h * 0.6, h * 0.6 + 2, { style: 'glass' });
  K.win(g, 'R', x1, y0 + (y1 - y0) * 0.25, y0 + (y1 - y0) * 0.25 + 1.8, h * 0.55, h * 0.55 + 2, { style: 'glass' });
  K.gable(g, x0 - 0.6, y0 - 0.6, x1 + 0.6, y1 + 0.6, h, o.rh || 5.5, o.dir || 'x', roof, { end: LD.plaster.r });
  if (o.sign) K.sign(g, 'L', y1, x0 + 0.6, x1 - 0.6, h + 0.2, h + 2.2, '#7A2E22', o.sign, { ink: '#F6E7B8' });
};
/* a rocky peak: a cone of grey with a few facets and a snow cap */
K.peak = function (g, x, y, r, h, o) {
  o = o || {};
  K.cone(g, x, y, r, 0, h, LD.rock.l, { w: 0.9 });
  if (o.snow !== false) K.cone(g, x, y, r * 0.38, h * 0.62, h * 0.38, LD.snow, { w: 0.6 });
};
/* reeds in a patch */
K.reeds = function (g, x, y, n, seed) {
  const R = RNG(seed || 1), s = [];
  for (let i = 0; i < n; i++) { const a = g.p(x + (R() - 0.5) * 4, y + (R() - 0.5) * 4, -0.3), hgt = 6 + R() * 6; s.push(a[0], a[1], a[0] + (R() - 0.5) * 2, a[1] - hgt); }
  g.segs2(s, '#6E8A4A', 0.6);
  for (let i = 0; i < n; i += 3) { const p = g.p(x + (R() - 0.5) * 4, y + (R() - 0.5) * 4, 2.2); g.fill2([[p[0] - 0.5, p[1] - 2.4], [p[0] + 0.5, p[1] - 2.4], [p[0] + 0.5, p[1] + 0.4], [p[0] - 0.5, p[1] + 0.4]], '#7A4B2F', true); }
};
/* a broken stone wall: a box whose top is ragged */
K.ruin = function (g, x0, y0, x1, y1, h, seed) {
  const R = RNG(seed || 3), alongX = x1 - x0 > y1 - y0, n = 5;
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n, hh = h * (0.45 + R() * 0.55);
    const bx0 = alongX ? x0 + (x1 - x0) * a : x0, bx1 = alongX ? x0 + (x1 - x0) * b : x1, by0 = alongX ? y0 : y0 + (y1 - y0) * a, by1 = alongX ? y1 : y0 + (y1 - y0) * b;
    K.box(g, bx0, by0, bx1, by1, 0, hh, { t: '#C9C3B6', l: '#D6D0C2', r: '#B8B1A3' }, { w: 0.8 });
  }
};
/* a canvas tent: two slopes */
K.tent = function (g, x, y, col) {
  K.gable(g, x - 3, y - 2.2, x + 3, y + 2.2, 0, 4.4, 'x', col || '#C9A77A', { end: shade(col || '#C9A77A', 0.12) });
};
/* a campfire: stones in a ring and a flame that flickers (an actor) */
K.campfire = function (T, x, y) {
  T.obj([x, y], (g) => { for (let i = 0; i < 7; i++) { const a = TAU * i / 7, p = g.p(x + Math.cos(a) * 1.3, y + Math.sin(a) * 1.3, 0); g.disc2(p, 0.9, '#9A948A'); g.ring2(p, 0.9, { w: 0.3 }); } }, { on: true });
  T.actor({ grow: false, sample: 5, at(t) { const f = Math.floor((t * 3 % 1) * 6); return { x, y, z: 0, key: f, ph: f / 6 }; },
    draw(g, st) { const o = g.p(0, 0, 0), k = 1 + 0.25 * Math.sin(st.ph * TAU); g.fill2([[o[0] - 2.2, o[1]], [o[0], o[1] - 7 * k], [o[0] + 2.2, o[1]]], '#F29A2E'); g.fill2([[o[0] - 1.1, o[1]], [o[0], o[1] - 4 * k], [o[0] + 1.1, o[1]]], '#FFE08A'); } });
};
/* heroes in gear, for K.who: a knight's helmet colour as a cap, a mage's hat */
LD.hero = (seed, kind, dir) => K.who(seed, Object.assign({ dir: dir == null ? 1 : dir }, {
  knight: { top: '#8E959E', cap: '#B8BEC6', jacket: '#7A2E22' }, ranger: { top: '#4F7A4A', bot: '#5A4A3C' }, mage: { top: '#5B4FA8', dress: '#5B4FA8' },
  bard: { top: '#C9584B', bot: '#3B3F47' }, healer: { top: '#F0EDE4', dress: '#F0EDE4' }, rogue: { top: '#3B3F47', bot: '#3B3F47' },
}[kind] || {}));
