'use strict';
/* The roads of the land: dirt tracks between the places, grass verges at their edges, a merchant's cart on the main
   road and travellers on the tracks. */
SF.tile('streets', 0, 0, { order: -99 }, function (T) {
  const LIP = 1.1, VX = [-50, 50], HW = 13, YE = 87, XE = 137;
  T.ground(function (g) {
    for (const vx of VX) g.fill(K.rect(vx - HW, -YE, vx + HW, YE), '#BFD39A');
    g.fill(K.rect(-XE, -HW, XE, HW), '#BFD39A');
    for (const vx of VX) g.fill(K.rect(vx - 5, -YE, vx + 5, YE), LD.road);
    g.fill(K.rect(-XE, -5, XE, 5), LD.road);
    g.grass(K.rect(-XE, -HW, XE, -5), { dens: 0.5 }); g.grass(K.rect(-XE, 5, XE, HW), { dens: 0.5 });
    for (const vx of VX) {
      g.fill([[vx - HW, YE, -LIP], [vx + HW, YE, -LIP], [vx + HW, YE, 0], [vx - HW, YE, 0]], C.earth);
      g.line([[vx - HW, YE, 0], [vx - HW, YE, -LIP], [vx + HW, YE, -LIP], [vx + HW, YE, 0]], { w: 0.9 });
    }
    g.fill([[XE, -HW, -LIP], [XE, HW, -LIP], [XE, HW, 0], [XE, -HW, 0]], C.earthD);
    g.line([[XE, -HW, 0], [XE, -HW, -LIP], [XE, HW, -LIP], [XE, HW, 0]], { w: 0.9 });
    g.scuff(K.rect(-XE, -5, XE, 5), { dir: Math.atan2(AY, AX), len: 4, c: '#CDB688', dens: 0.6, w: 0.6, spread: 0.2 });
  });
  // a merchant's cart and travellers
  K.walker(T, K.who(201, { top: '#8E79C0' }), [[-130, 2], [130, 2]], 2.2, { cast: false });
  K.walker(T, LD.hero(202, 'knight'), [[130, -2], [-130, -2]], 2.0, { cast: false, phase: 0.4 });
  K.walker(T, K.who(203), [[48, -80], [48, 80]], 1.8, { cast: false, phase: 0.2 });
  K.walker(T, LD.hero(204, 'ranger'), [[-52, 80], [-52, -80]], 2.1, { cast: false, phase: 0.6 });
});
