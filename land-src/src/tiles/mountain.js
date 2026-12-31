'use strict';
/* Greyfang Peaks: three grey peaks with snow caps at the far side, a dark cave mouth in the rock with a mine cart on
   rails coming out, boulders, a winding path up, goblins peeping from the cave, a climber with a rope. */
SF.tile('mountain', 100, -50, { rim: 28 }, function (T) {
  const H = 37;
  T.ground(function (g) {
    K.slab(g, H, { top: '#C9C0A8', cut: 'x' });
    g.scuff(K.rect(-H, -H, H, H), { dir: -0.9, len: 1.6, c: '#D9D2BE', dens: 0.6, w: 0.6, spread: 1.3 });
    const path = K.curve([[34, 34], [20, 20], [26, 6], [10, -2], [4, -14]].map((p) => [p[0], p[1], 0]), 6, false);
    g.line(path, { w: 3.2, c: LD.road, boil: false }); g.line(path, { w: 0.5, c: '#A8987A', boil: false });
    for (let x = -10; x < 30; x += 2) g.line([[x, 10.2, 0], [x, 12.8, 0]], { w: 0.5, c: '#6E5A44', boil: false });
    g.line([[-10, 10.5, 0], [30, 10.5, 0]], { w: 0.5, c: '#5A5A5A', boil: false }); g.line([[-10, 12.5, 0], [30, 12.5, 0]], { w: 0.5, c: '#5A5A5A', boil: false });
  }, { rim: true });
  T.obj([-36, -36, -6, -6], (g) => { K.peak(g, -24, -24, 13, 30); }, { name: 'peak' });
  T.obj([-6, -36, 20, -14], (g) => { K.peak(g, 6, -26, 11, 22); }, { name: 'peak2' });
  T.obj([18, -36, 36, -18], (g) => { K.peak(g, 27, -27, 9, 16, { snow: false }); }, { name: 'peak3' });
  // the cave: a rock face with a dark mouth
  T.obj([-26, 2, -12, 16], (g) => {
    K.box(g, -26, 2, -12, 16, 0, 9, LD.rock, { w: 0.9 });
    K.win(g, 'R', -12, 6, 12, 0, 6, { style: 'dark', arch: true });
    K.box(g, -12.3, 5.4, -11.7, 12.6, 6, 6.8, { t: '#7A4B2F', l: '#6E452B', r: '#5A3520' }, { w: 0.5 });
  }, { name: 'cave' });
  T.obj([-6, 9, 0, 14], (g) => { K.box(g, -5, 10, -1, 13, 0.6, 2.6, { t: '#5A5A5A', l: '#7A7A7A', r: '#5A5A5A' }, { w: 0.6 }); for (const yy of [10, 13]) for (const xx of [-4.5, -1.5]) { const p = g.p(xx, yy, 0.6); g.disc2(p, 1.2, '#3A3633'); } }, { on: true });
  for (const [x, y, r] of [[8, 22, 2.6], [30, 12, 3], [-30, 28, 3.4], [14, 32, 2]]) T.obj([x, y], (g) => K.cyl(g, x, y, r, 0, r * 1.2, LD.rock, { w: 0.7, n: 7 }), { on: true });
  // goblins peeping from the cave, a climber, a party heading up
  K.idle(T, K.who(241, { dir: 0, skin: '#8FBF73', k: 0.62, top: '#5A4A3C' }), -10.5, 8, { acts: ['point', 'look', 'laugh', 'jump'] });
  K.idle(T, K.who(242, { dir: 0, skin: '#8FBF73', k: 0.58, top: '#7A4B2F' }), -10.8, 11, { acts: ['look', 'wave', 'jump'] });
  K.walker(T, LD.hero(243, 'knight'), [[34, 34], [20, 20], [26, 6], [10, -2], [26, 6], [20, 20]], 1.4);
  K.walker(T, LD.hero(244, 'rogue'), [[32, 33], [18, 19], [24, 5], [8, -3], [24, 5], [18, 19]], 1.4, { phase: 0.05 });
});
