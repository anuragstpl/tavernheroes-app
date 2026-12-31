// Hooks for the emulator smoke test and store screenshots: play evenings (feed everyone their favourite, send
// the best parties out, hire the stranger, close up) and jump to the other screens.
import { core } from "./kit/core";
import { go, wait } from "./kit/ui";
import { eveningScreen, legendsScreen, mapScreen, titleScreen, upgradesScreen, type State } from "./screens";

type W = Window & Record<string, any>;
async function until(f: () => boolean, ms = 20000) {
  const t = Date.now();
  while (Date.now() - t < ms) {
    if (f()) return true;
    await wait(80);
  }
  return false;
}
const text = () => (document.querySelector("#app .screen") as HTMLElement | null)?.innerText.slice(0, 400) ?? "";
const click = (sel: string) => (document.querySelector(sel) as HTMLElement | null)?.click();

export function installTestHooks(): void {
  const w = window as W;
  w.__g = {
    core,
    text,
    go: { title: () => go(titleScreen()), evening: () => go(eveningScreen()), map: () => go(mapScreen()), tales: () => go(legendsScreen()), upgrades: () => go(upgradesScreen()) },
    /** Plays `days` evenings: everyone fed (their favourite, or stew), parties sent, the stranger hired; stops before closing up on the last if `stop`. */
    async auto(days = 1, stop = false, pace = 300) {
      for (let d = 0; d < days; d++) {
        if (!w.__eve) go(eveningScreen());
        if (!(await until(() => !!w.__eve?.state, 20000))) return "no evening: " + text();
        for (let k = 0; k < 6 && document.querySelector(".sheet-wrap"); k++) { click(".sheet-wrap .btn.primary"); await wait(500); }
        const E = w.__eve;
        let st: State = E.state;
        if (st.visitor && st.coins >= st.hirePrice) { await E.hire(); await wait(pace); }
        st = E.state;
        for (const hero of st.heroes.filter((x) => !x.away && x.mood === 0)) {
          E.call(hero.id);
          await until(() => !E.busy, 3000);
          await wait(pace + 900);
          await E.serve(st.dishes.includes(hero.dish) ? hero.dish : "stew");
          await wait(pace);
        }
        st = E.state;
        const free = st.heroes.filter((x) => !x.away && x.rest <= st.day).map((x) => x.id);
        for (const q of [...st.board].sort((a, b) => a.level - b.level)) {
          for (let s = 0; s < q.size && free.length; s++) await E.assign(q.id, free.shift()!);
        }
        if (stop && d === days - 1) { E.tab("quests"); return "stopped: " + text(); }
        const before = E.state.day;
        void E.close();
        await until(() => !!document.querySelector(".sheet-wrap .btn.primary"), 3000);
        if (document.querySelector(".sheet-wrap .btn.primary") && E.state.day === before) { click(".sheet-wrap .btn.primary"); }
        if (!(await until(() => w.__eve && w.__eve !== E && !!w.__eve.state && w.__eve.state.day === before + 1, 30000))) return "no morning: " + text();
        await until(() => !!document.querySelector(".sheet-wrap .btn.primary"), 8000);
        await wait(600);
        if (d === days - 1) return "morning: " + ((document.querySelector(".sheet-wrap") as HTMLElement | null)?.innerText.slice(0, 400) ?? text());
        click(".sheet-wrap .btn.primary");
        await wait(800);
      }
      return text();
    },
  };
}
