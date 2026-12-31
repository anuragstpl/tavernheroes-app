'use strict';
/* Tavern of Heroes' quest map: a name over each place (places not yet open are faded), a banner over each place a
   party is out at, and a tap on a place or its name tells the game which it was. The game sends
   {tav: 'land', places: [{id, name, open, quests}], parties: [{place, names}]}. */
(function () {
  SF.ui = false;
  const AT = { village: [100, 50], forest: [0, 50], lake: [-100, 50], mountain: [100, -50], swamp: [0, -50], ruins: [-100, -50] };
  const css = document.createElement('style');
  css.textContent = `.lbl{position:fixed;left:0;top:0;transform:translate(-50%,-100%);font:700 12px/1.15 Georgia,serif;color:#2a1e16;
    background:#f6ecd4;border:2px solid #2a1e16;border-radius:6px;padding:3px 8px;white-space:nowrap;cursor:pointer;user-select:none;
    box-shadow:0 2px 0 rgba(42,30,22,.3);text-align:center;transition:opacity .3s}
    .lbl small{display:block;font:700 10px Nunito,system-ui,sans-serif;color:#7a4b2f}
    .lbl.shut{opacity:.55;background:#e6dcc4}.lbl.party{background:#7a2e22;color:#f6ecd4;border-color:#4a1a12}.lbl.party small{color:#f2c14e}
    .lbl.hide{opacity:0;pointer-events:none}`;
  document.head.appendChild(css);
  let built = false, items = [];
  function clear() { items.forEach((i) => i.e.remove()); items = []; }
  function add(text, sub, cls, place, dz, dy) {
    const e = document.createElement('div'); e.className = 'lbl ' + cls + (built ? '' : ' hide');
    e.textContent = text; if (sub) { const s = document.createElement('small'); s.textContent = sub; e.appendChild(s); }
    e.addEventListener('click', (ev) => { ev.stopPropagation(); try { parent.postMessage({ tav: 'tap', place }, '*'); } catch (x) {} if (SF.shot(place)) SF.glideTo(place); });
    document.body.appendChild(e); items.push({ e, place, dz, dy });
  }
  window.addEventListener('message', (ev) => {
    const d = ev.data || {};
    if (d.tav !== 'land') return;
    clear();
    for (const p of d.places || []) add(p.name, p.open ? (p.quests ? p.quests + (p.quests > 1 ? ' quests' : ' quest') : '') : p.opens, p.open ? '' : 'shut', p.id, 26, -30);
    for (const q of d.parties || []) add(q.names, q.title, 'party', q.place, 10, 6);
  });
  SF.on('explore', () => { built = true; items.forEach((i) => i.e.classList.remove('hide')); SF.glideTo({ z: 1.75, cx: 1000, cy: 640 }, 1400); });
  function frame() {
    if (built) {
      const v = SF.view();
      for (const it of items) {
        const [x, y] = AT[it.place], w = SF.prj(x + it.dy, y + it.dy, it.dz), p = SF.toScreen(w[0], w[1], v);
        it.e.style.transform = `translate(${Math.round(p[0])}px, ${Math.round(p[1])}px) translate(-50%, -100%)`;
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
