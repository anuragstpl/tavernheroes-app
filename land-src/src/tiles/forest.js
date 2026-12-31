'use strict';
/* Whisperwood: a deep wood of oaks and dark firs, a woodcutter's hut in a clearing, a ring of red mushrooms, a camp
   of rangers round a fire, wisps of light drifting between the trees. */
SF.tile('forest', 0, 50, { rim: 10 }, function (T) {
  const H = 37;
  T.ground(function (g) {
    K.slab(g, H, { top: '#9DBE7A', cut: 'y' });
    g.grass(K.rect(-H, -H, H, H), { dens: 0.9 });
    g.fill(K.arc(6, 8, 0, 13, 0, TAU, 28), '#B8D090');
    g.fill(K.rect(-3, -H, 3, H), '#C9B88A');
  }, { rim: true });
  const R = RNG(31), trees = [];
  for (let i = 0; i < 26; i++) { const x = -34 + R() * 68, y = -34 + R() * 68; if (Math.hypot(x - 6, y - 8) < 15 || Math.abs(x) < 5) continue; trees.push([x, y, R() < 0.45]); }
  for (const [x, y, fir] of trees) T.obj([x, y], (g) => (fir ? K.cypress(g, x, y, { h: 11 + (x * 7 % 4), r: 2.8, col: '#3F6B48' }) : K.tree(g, x, y, { r: 4.4 + (y * 3 % 1.5), h: 5.5, col: '#6E9A50' })), { on: true });
  T.obj([12, -6, 22, 2], (g) => K.timber(g, 12, -6, 22, 2, 5, { roof: '#6E6A70', rh: 3.5 }), { name: 'hut' });
  T.obj([-2, 14, 2, 18], (g) => { for (let i = 0; i < 8; i++) { const a = TAU * i / 8, p = g.p(0 + Math.cos(a) * 2, 16 + Math.sin(a) * 2, 0.8); g.disc2(p, 0.9, '#D9433A'); g.ring2(p, 0.9, { w: 0.3 }); } }, { on: true });
  K.campfire(T, 6, 8);
  K.idle(T, LD.hero(221, 'ranger', 0), 2.5, 6, { acts: ['talk', 'point', 'rest', 'laugh'] });
  K.idle(T, LD.hero(222, 'rogue', 1), 8.6, 4, { acts: ['eat', 'talk', 'rest'] });
  K.idle(T, LD.hero(223, 'healer', 2), 9.4, 11.5, { acts: ['listen', 'laugh', 'talk'] });
  K.idle(T, K.who(224, { dir: 1, top: '#8A5A3A', beard: true }), 17, 4, { acts: ['sweep', 'rest', 'look'] });
  K.walker(T, LD.hero(225, 'knight'), [[0, 34], [0, -34]], 1.8);
  // wisps: small lights that drift
  for (let k = 0; k < 4; k++) T.actor({ grow: false, sample: 0.5, period: 12, layer: 'top',
    at(t) { const a = t / 12 * TAU + k * 1.7; return { x: -20 + k * 12 + Math.cos(a) * 5, y: -18 + Math.sin(a * 1.3) * 6, z: 6 + Math.sin(a * 2) * 1.5, key: 'w' }; },
    draw(g) { const o = g.p(0, 0, 0); g.disc2(o, 1.6, '#E8F6C8'); g.disc2(o, 0.8, '#FFFFFF'); } });
});
