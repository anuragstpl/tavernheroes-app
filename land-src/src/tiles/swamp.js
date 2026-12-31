'use strict';
/* Bogmire: pools of murky green water between tussocks, reeds and dead grey trees, the witch's hut on stilts with a
   crooked chimney, a plank walk across, toads on lily pads, a lantern bobbing in the mist. */
SF.tile('swamp', 0, -50, { rim: 36 }, function (T) {
  const H = 37, MURK = '#8FAE8A';
  T.ground(function (g) {
    K.slab(g, H, { top: '#A8B888' });
    g.grass(K.rect(-H, -H, H, H), { dens: 0.5 });
    for (const [cx, cy, r] of [[-18, -14, 11], [14, 10, 12], [-14, 20, 8], [20, -20, 9]]) {
      const pool = K.curve([0, 1, 2, 3, 4, 5, 6].map((i) => { const a = TAU * i / 7; return [cx + Math.cos(a) * r * (0.8 + 0.3 * Math.sin(i * 2.3)), cy + Math.sin(a) * r * (0.75 + 0.3 * Math.cos(i * 1.7)), -0.6]; }), 6, true);
      g.fill(pool, MURK); g.water(pool, { dens: 0.3 }); g.outline(pool, { w: 0.6, c: '#5E7A5A', boil: false });
    }
    for (let i = 0; i < 9; i++) { const p = g.p(-22 + i * 2.2, -12 + (i % 2) * 2, -0.5); g.disc2(p, 1.1, '#6FAE6A'); }
  }, { rim: true });
  T.obj([-4, -8, 4, 4], (g) => { for (let k = 0; k < 6; k++) K.box(g, -2, -8 + k * 2, 2, -6.5 + k * 2, 0.1, 0.5, { t: '#A08060', l: '#8A6A4A', r: '#7A5A3A' }, { w: 0.4 }); }, { on: true });
  T.obj([10, -32, 24, -20], (g) => {
    const legs = []; for (const [x, y] of [[11, -31], [23, -31], [11, -21], [23, -21]]) { const a = g.p(x, y, 0), b = g.p(x, y, 4); legs.push(a[0], a[1], b[0], b[1]); } g.segs2(legs, '#5A3520', 1);
    K.box(g, 10, -32, 24, -20, 4, 10, { t: '#8A7A5A', l: '#7A6A4A', r: '#6A5A3A' }, { w: 0.8 });
    K.win(g, 'L', -20, 15, 18, 4.5, 8.5, { style: 'dark' });
    K.win(g, 'R', 24, -28, -25, 6, 8, { style: 'glass' });
    K.gable(g, 9.4, -32.6, 24.6, -19.4, 10, 5, 'x', '#6E6A50');
    K.box(g, 19, -30, 21, -28, 13, 17, { t: '#8A8A8A', l: '#7A7A7A', r: '#6A6A6A' }, { w: 0.5 });
  }, { name: 'hut' });
  for (const [x, y, s] of [[-30, -30, 1], [30, 28, 2], [-30, 8, 3], [6, 24, 4], [28, -6, 5]]) T.obj([x, y], (g) => K.bare(g, x, y, { r: 4, h: 6, seed: s }), { on: true });
  for (const [x, y, s] of [[-26, -4, 6], [24, 2, 7], [-6, 28, 8], [2, -26, 9]]) T.obj([x, y], (g) => K.reeds(g, x, y, 12, s), { on: true });
  K.idle(T, K.who(251, { dir: 1, top: '#4A3A5A', dress: '#4A3A5A', hair: '#8E8A84', hairStyle: 'long' }), 17, -17.5, { acts: ['point', 'laugh', 'talk', 'wave'] });
  K.walker(T, LD.hero(252, 'mage'), [[0, 34], [0, -8], [0, 34]], 1.3);
  T.actor({ grow: false, sample: 0.5, period: 16, layer: 'top', at(t) { const a = t / 16 * TAU; return { x: -12 + Math.cos(a) * 10, y: 4 + Math.sin(a) * 8, z: 5 + Math.sin(a * 3), key: 'l' }; },
    draw(g) { const o = g.p(0, 0, 0); g.disc2(o, 1.8, '#FFE9A8'); g.disc2(o, 0.9, '#FFFFFF'); } });
});
