'use strict';
/* The land around the tavern: six places on a 3 x 2 grid with dirt roads between. Millbrook Village with the tavern
   is the nearest corner; the ruins of Castle Hollowcrown the farthest. Opens with the land drawing itself, then
   explore; the game's quest map frames it in a window and labels the places and the parties out on quests. */
const SCENE = {
  title: 'The land of Millbrook',
  autoplay: 'build',
  ink: 0.85, grade: { chroma: 1.25, deep: 0.15 },
  strictProps: true, slotChain: true, poseAtlas: true, lightRes: 0.5, maxCanvas: 2400,
  frames: 720, hold: 718, fade: [695, 24],
  wide: { z: 1.07, cx: 960, cy: 548 },
  shots: [
    { a: 0, z: 1.07, cx: 960, cy: 548, name: 'build' },
    { a: 150, z: 3.4, cx: 1106, cy: 815, name: 'village' },
    { a: 240, z: 8, cx: 1050, cy: 760, name: 'tavern' },
    { a: 320, z: 3.4, cx: 814, cy: 660, name: 'forest' },
    { a: 400, z: 3.0, cx: 1398, cy: 640, name: 'mountain' },
    { a: 480, z: 3.4, cx: 1106, cy: 500, name: 'swamp' },
    { a: 560, z: 3.4, cx: 522, cy: 505, name: 'lake' },
    { a: 630, z: 3.0, cx: 814, cy: 330, name: 'ruins' },
    { a: 680, z: 1.07, cx: 960, cy: 548, name: 'wide' },
  ],
  boil: [0, 2, 5, 1, 4, 3, 0, 2, 5],
  visit: ['village', 'forest', 'lake', 'mountain', 'swamp', 'ruins'],
  dive: { village: 'tavern' },
  bounds: { z: [1.0, 10], cx: [300, 1620], cy: [200, 960] },
};
