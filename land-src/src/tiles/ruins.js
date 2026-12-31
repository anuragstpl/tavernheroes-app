'use strict';
/* Castle Hollowcrown: the broken curtain walls and two half-fallen round towers of an old castle on a rise, rubble,
   the bandits' tents in the courtyard round a fire, a pale ghost drifting along the walls. */
SF.tile('ruins', -100, -50, { rim: 44 }, function (T) {
  const H = 37, STONE = { t: '#C9C3B6', l: '#D6D0C2', r: '#B8B1A3' };
  T.ground(function (g) {
    K.slab(g, H, { top: '#B8C49A' });
    g.grass(K.rect(-H, -H, H, H), { dens: 0.5 });
    g.fill(K.rect(-26, -26, 24, 22), '#CFC6B0');
    g.scuff(K.rect(-26, -26, 24, 22), { dir: -0.9, len: 1.4, c: '#DDD5C2', dens: 0.6, w: 0.6, spread: 1.4 });
  }, { rim: true });
  T.obj([-28, -30, -18, -20], (g) => { K.cyl(g, -23, -25, 5, 0, 18, STONE, { w: 0.9, n: 14 }); for (let i = 0; i < 6; i++) { const a = TAU * i / 6, p = g.p(-23 + Math.cos(a) * 4.6, -25 + Math.sin(a) * 4.6, 18); g.fill2([[p[0] - 1.2, p[1]], [p[0] + 1.2, p[1]], [p[0] + 1.2, p[1] - 4], [p[0] - 1.2, p[1] - 4]], '#D6D0C2'); } }, { name: 'tower' });
  T.obj([-18, -30, 22, -26], (g) => K.ruin(g, -18, -30, 22, -26, 11, 5), { name: 'wall_far' });
  T.obj([-30, -20, -26, 20], (g) => K.ruin(g, -30, -20, -26, 20, 10, 7), { name: 'wall_left' });
  T.obj([18, -30, 28, -20], (g) => { K.cyl(g, 23, -25, 4.5, 0, 9, STONE, { w: 0.9, n: 14 }); }, { name: 'tower2' });
  T.obj([-4, 22, 24, 26], (g) => K.ruin(g, -4, 22, 24, 26, 5, 9), { name: 'wall_near' });
  for (const [x, y] of [[-12, 20], [6, -18], [28, 8], [-20, 26]]) T.obj([x, y], (g) => { for (let k = 0; k < 4; k++) K.box(g, x + (k % 2) * 2, y + Math.floor(k / 2) * 2, x + (k % 2) * 2 + 1.8, y + Math.floor(k / 2) * 2 + 1.6, 0, 1.2 + (k % 3) * 0.4, STONE, { w: 0.5 }); }, { on: true });
  T.obj([0, -8, 6, -4], (g) => K.tent(g, 3, -6, '#8A6A4A'), { on: true });
  T.obj([10, 2, 16, 6], (g) => K.tent(g, 13, 4, '#6E5A44'), { on: true });
  K.campfire(T, 2, 4);
  K.idle(T, K.who(261, { dir: 0, top: '#3B3F47', cap: '#7A2E22' }), -1.5, 3, { acts: ['laugh', 'talk', 'eat', 'point'] });
  K.idle(T, K.who(262, { dir: 2, top: '#5A4A3C', beard: true }), 5.6, 6.5, { acts: ['talk', 'laugh', 'rest'] });
  K.walker(T, K.who(263, { top: '#3B3F47' }), [[-20, -16], [14, -16], [14, 14], [-20, 14]], 1.4);
  // the ghost: a pale figure drifting along the far wall, half seen
  T.actor({ grow: false, sample: 0.5, period: 20, at(t) { const u = (t / 20) % 1, s = u < 0.5 ? u * 2 : 2 - u * 2; return { x: -14 + s * 30, y: -23, z: 2 + Math.sin(t * 2) * 0.5, key: u < 0.5 ? 'g0' : 'g1', alpha: 0.55 }; },
    draw(g, st) { K.person(g, 0, 0, 0, K.who(264, { dir: st.key === 'g0' ? 0 : 2, skin: '#E8F0F6', top: '#E8F0F6', bot: '#E8F0F6', hair: '#E8F0F6', cap: '#E6C24F' })); } });
});
