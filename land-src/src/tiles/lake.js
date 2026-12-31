'use strict';
/* Mirror Lake: a wide still lake filling most of the place, a wooden jetty with a fisherman, a rowing boat crossing,
   a little island with a white shrine, reeds at the edges, pilgrims on the shore path. */
SF.tile('lake', -100, 50, { rim: 20 }, function (T) {
  const H = 37;
  const lake = K.curve([[-32, -28], [-6, -33], [22, -26], [30, 0], [24, 22], [-4, 26], [-30, 18], [-34, -6]].map((p) => [p[0], p[1], 0]), 6, true);
  T.ground(function (g) {
    K.slab(g, H, { top: '#B5CF8E', cut: 'y' });
    g.grass(K.rect(-H, -H, H, H), { dens: 0.7 });
    g.fill(lake.map((p) => [p[0] * 1.06, p[1] * 1.06, 0]), '#C9B88A');
    g.fill(lake.map((p) => [p[0], p[1], -1.0]), C.water); g.water(lake.map((p) => [p[0], p[1], -1.0]), { dens: 0.6 });
    g.outline(lake, { w: 0.7, c: '#5F7F9C', boil: false });
    g.fill(K.arc(-6, -8, -0.4, 6, 0, TAU, 20), '#B5CF8E');
  }, { rim: true });
  T.obj([-10, -12, -2, -4], (g) => { K.box(g, -8.5, -10.5, -3.5, -5.5, 0, 4, { t: '#F4F1EA', l: '#F8F5EE', r: '#E2DDD2' }, { w: 0.8 }); K.cone(g, -6, -8, 3.6, 4, 3.4, '#5F8FC9', { w: 0.8 }); }, { name: 'shrine' });
  T.obj([18, 20, 32, 24], (g) => { K.box(g, 18, 20, 32, 24, 0.2, 0.8, { t: '#D9B57E', l: '#C9A26B', r: '#B58F58' }, { w: 0.6 }); }, { on: true });
  K.idle(T, K.who(231, { dir: 2, top: '#7FB7D9', cap: '#C9A04A' }), 20, 22, { z: 0.8, acts: ['rest', 'look', 'point', 'rest'] });
  T.actor({ grow: false, sample: 0.25, period: 36,
    at(t) { const u = (t / 36) % 1, s = u < 0.5 ? u * 2 : 2 - u * 2, x = -22 + s * 40, f = Math.floor((t * 1.4 % 1) * 6); return { x, y: 8 - s * 6, z: -1.0, key: (u < 0.5 ? 'a' : 'b') + f, ang: u < 0.5 ? -0.15 : Math.PI - 0.15, ph: f / 6, ext: [4, 2] }; },
    draw(g, st) { K.boat(g, st.ang, { kind: 'row', L: 4.4, W: 1.6, hull: '#8A3B2E', rower: LD.hero(232, 'ranger'), ph: st.ph }); } });
  for (const [x, y, s] of [[-30, 16, 1], [26, -18, 2], [-28, -22, 3], [10, 26, 4]]) T.obj([x, y], (g) => K.reeds(g, x, y, 14, s), { on: true });
  for (const [x, y] of [[32, 30], [-33, 32], [33, -32]]) T.obj([x, y], (g) => K.tree(g, x, y, { r: 4.2, h: 5 }), { on: true });
  K.walker(T, K.who(233, { top: '#F0EDE4' }), [[34, 32], [-34, 32]], 1.3);
  K.walker(T, LD.hero(234, 'healer'), [[-34, 34], [34, 34]], 1.5, { phase: 0.5 });
});
