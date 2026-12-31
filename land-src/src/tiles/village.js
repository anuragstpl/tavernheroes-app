'use strict';
/* Millbrook Village: half-timbered houses round a green with a well, the Tavern itself (bigger, with its sign and a
   lantern), a market stall, villagers and heroes about, chickens pecking (the life kit's pigeons, drawn brown). */
SF.tile('village', 100, 50, { rim: 0 }, function (T) {
  const H = 37;
  T.ground(function (g) {
    K.slab(g, H, { top: '#C9DCA0', cut: 'xy' });
    g.grass(K.rect(-H, -H, H, H), { dens: 0.6 });
    g.fill(K.rect(-8, -24, 8, H), LD.road); g.fill(K.rect(-H, -2, H, 6), LD.road);
  }, { rim: true });
  // the tavern, far corner, the biggest house
  T.obj([-34, -34, -10, -20], (g) => K.timber(g, -34, -34, -10, -20, 10, { roof: '#7A3B2E', sign: 'TAVERN', rh: 7 }), { name: 'tavern' });
  T.actor({ grow: false, sample: 5, at(t) { const f = Math.floor((t * 1.3 % 1) * 6); return { x: -12, y: -19.4, z: 7.5, key: f, ph: f / 6 }; },
    draw(g, st) { const o = g.p(0, 0, 0); g.line2([[o[0], o[1] - 4], [o[0] + Math.sin(st.ph * TAU) * 0.5, o[1]]], { w: 0.4, boil: false }); g.disc2([o[0] + Math.sin(st.ph * TAU) * 0.5, o[1] + 1.4], 1.4, '#FFC857'); g.ring2([o[0] + Math.sin(st.ph * TAU) * 0.5, o[1] + 1.4], 1.4, { w: 0.35 }); } });
  // houses
  for (const [x0, y0, x1, y1, h, roof] of [[12, -34, 26, -24, 7, LD.thatch], [28, -30, 35, -18, 6, LD.slate], [-34, 12, -20, 22, 7, LD.thatch], [14, 14, 26, 24, 6.5, '#7A3B2E']]) {
    T.obj([x0, y0, x1, y1], (g) => K.timber(g, x0, y0, x1, y1, h, { roof }));
  }
  // the well on the green
  T.obj([-2, -14, 4, -8], (g) => {
    K.cyl(g, 1, -11, 2.6, 0, 2, { t: '#6E8AA8', l: '#D6D0C2', r: '#B8B1A3' }, { w: 0.8, n: 16 });
    const posts = []; for (const dx of [-2.2, 2.2]) { const a = g.p(1 + dx, -11, 2), b = g.p(1 + dx, -11, 6); posts.push(a[0], a[1], b[0], b[1]); } g.segs2(posts, LD.timber, 0.8);
    K.gable(g, -1.8, -13.4, 3.8, -8.6, 6, 2.2, 'y', '#7A3B2E');
  }, { name: 'well' });
  T.obj([20, 2, 26, 10], (g) => K.stall(g, 23, 6, { face: 'L', a: '#C9584B', goods(g2, D, L) { for (let i = 0; i < 6; i++) { const p = g2.p(-D * 0.4 + (i % 2) * D * 0.8, -L * 0.7 + Math.floor(i / 2) * L * 0.7, 2.9); g2.disc2(p, 1.1, ['#E0623F', '#E6C24F', '#8FBF73'][i % 3]); g2.ring2(p, 1.1, { w: 0.35 }); } } }), { on: true });
  for (const [x, y, r] of [[30, 30, 4.6], [-30, 30, 4], [8, 30, 3.6]]) T.obj([x, y], (g) => K.tree(g, x, y, { r, h: 5 }), { on: true });
  // people: the tavern keeper at the door, heroes, villagers
  K.idle(T, K.who(211, { dir: 1, top: '#F0EDE4', jacket: '#7A4B2F' }), -16, -17.6, { acts: ['wave', 'talk', 'rest', 'wave'] });
  K.group(T, [{ who: LD.hero(212, 'knight', 0), x: -22, y: -14 }, { who: LD.hero(213, 'mage', 2), x: -18.6, y: -13.6 }]);
  K.idle(T, LD.hero(214, 'bard', 1), 6, -4, { acts: ['wave', 'laugh', 'point', 'cheer'] });
  K.idle(T, K.who(215, { dir: 1 }), 23, 0, { acts: ['talk', 'point', 'rest'] });
  K.idle(T, K.who(216, { dir: 3, dress: '#D98AA4' }), 22.5, 13.4, { acts: ['point', 'look', 'talk'] });
  K.chase(T, [K.who(217, { k: 0.72 }), K.who(218, { k: 0.75 })], [[-12, 26], [6, 32], [-14, 32]], 3);
  K.pigeons(T, 10, 18, 5, { seed: 4 });
  K.walker(T, K.who(219), [[34, 2], [-30, 2]], 1.8);
});
