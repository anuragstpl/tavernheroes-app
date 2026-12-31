// Screens: the title (the tavern with heroes at the tables), an evening (supper at the bar, the quest board,
// the stranger at the door, closing up and the morning's news), the map of the land, the heroes' stories,
// upgrades and settings.
import { afterRound } from "./kit/adplan";
import { core } from "./kit/core";
import { icon } from "./kit/icons";
import { keepAwake } from "./kit/native";
import { askIfDue, noteGoodMoment } from "./kit/review";
import { settingsScreen } from "./kit/settings";
import { sfx, vibrate } from "./kit/sound";
import { go, h, sheet, toast, wait, type Screen } from "./kit/ui";
import { Loop } from "./kit/loop";
import type { Look } from "./cast";
import { Tavern, heroLook } from "./world";

const PRIVACY = "https://anuragstpl.github.io/tavernheroes/privacy/";
const S = (d: string, size = 22) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ic = {
  coin: `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#FFC531" stroke="#B8860B" stroke-width="1.6"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#8a5a00" stroke-width="1.5"/></svg>`,
  star: `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.2 6.1 20.4l1.3-6.5L2.5 9.3l6.6-.8z" fill="#f2c14e" stroke="#7a4b12" stroke-width="1.2" stroke-linejoin="round"/></svg>`,
  mug: S('<path d="M5 6h10v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z"/><path d="M15 9h2.5a2.5 2.5 0 0 1 0 5H15"/><path d="M5 9h10"/>', 20),
  map: S('<path d="M9 4.5l-5 2v13l5-2 6 2 5-2v-13l-5 2z"/><path d="M9 4.5v13M15 6.5v13"/>', 20),
  book: S('<path d="M4 4.5h6a2 2 0 0 1 2 2V20a1.5 1.5 0 0 0-1.5-1.5H4zM20 4.5h-6a2 2 0 0 0-2 2V20a1.5 1.5 0 0 1 1.5-1.5H20z"/>', 20),
  up: S('<path d="M12 19V5M5 12l7-7 7 7"/>', 20),
  scroll: S('<path d="M7 4h11a2 2 0 0 1 2 2v1H9"/><path d="M7 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7"/><path d="M9 11h7M9 15h5"/>', 20),
  moon: S('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>', 20),
  pause: S('<path d="M9 5v14M15 5v14"/>', 20),
};

// ---- the core's data ---------------------------------------------------------------------------

interface Up { what: string; have: number; max: number; price: number | null }
export interface Hero { id: string; name: string; class: string; level: number; xp: number; might: number; wits: number; heart: number; dish: string; look: number; mood: number; away: string | null; back: number; rest: number; legend: boolean; beat: number }
export interface Quest { id: string; place: string; placeName: string; title: string; text: string; stat: string; level: number; need: number; size: number; days: number; reward: number; party: string[]; taken: number; chance?: number }
export interface State { day: number; coins: number; fame: number; done: number; upgrades: Up[]; heroes: Hero[]; here: number; board: Quest[]; out: Quest[]; visitor: Hero | null; hirePrice: number; rooms: number; dishes: string[]; log: string[]; places: Array<{ id: string; name: string }>; nextPlace: { id: string; name: string; day: number } | null }
interface Result { quest: Quest; won: boolean; close: boolean; pay: number; party: string[]; beats: Array<{ name: string; line: string; n: number; of: number }>; levels: Array<{ name: string; level: number }>; hurt: string[]; line: string; placeName: string }
interface End { results: Result[]; sent: number; state: State }

const CLASS_NAME: Record<string, string> = { knight: "Knight", ranger: "Ranger", mage: "Mage", bard: "Bard", healer: "Healer", rogue: "Rogue" };
const DISH: Record<string, string> = { stew: "Beef stew", bread: "Bread & cheese", pie: "Mushroom pie", cider: "Apple cider", roast: "Roast chicken", cake: "Honey cake" };
const CRAVING: Record<string, string> = {
  stew: "Something hot and hearty, please. With gravy.", bread: "Just something simple. Something with crust and cheese.", pie: "Is there anything with a pastry lid on it?",
  cider: "My throat's as dry as a dragon's. Something cold and fizzy?", roast: "I could eat a whole bird. Feathers and all. Well, not the feathers.", cake: "Something sweet would mend my mood.",
};
const STAT: Record<string, string> = { might: "Might", wits: "Wits", heart: "Heart" };
const UP_TEXT: Record<string, [string, string[]]> = {
  rooms: ["More rooms", ["Room for a fifth hero", "A sixth", "A seventh"]],
  kitchen: ["Kitchen", ["Pies and roast chicken", "Honey cake"]],
  board: ["Bigger quest board", ["One more quest a day", "And one more"]],
  stage: ["Bard's stage", ["Music with supper: every hero eats happier"]],
  forge: ["Forge", ["Better blades: every hero a little stronger", "Masterwork gear"]],
};
/** The legends' own looks. */
const LEGEND_LOOK: Record<string, Partial<Look>> = {
  brannoc: { skin: "#dba882", hairColor: "#9a9a9a", extras: ["beard", "helmet", "sword", "sword_grip", "shield", "shield_rim", "belt", "cape"], topColor: "#8e959e", extraColor: "#7a2e22", width: 1.12, height: 1.02 },
  ilse: { skin: "#f6d7c3", hair: "hair_short", hairColor: "#c98b45", extras: ["hood", "bow", "quiver", "cape", "pouch", "belt"], topColor: "#4f7a4a", extraColor: "#3f5a32", width: 0.92, height: 1.0 },
  pim: { skin: "#eec4a6", hair: "hair_short", hairColor: "#7b2f22", extras: ["wizard_hat", "staff", "staff_gem", "glasses", "belt"], top: "robe", bottom: null, topColor: "#5b4fa8", extraColor: "#3a2f6b", width: 0.95, height: 0.9 },
  wren: { skin: "#c58c63", hair: "hair_curly", hairColor: "#1d1410", extras: ["lute", "cape", "belt"], topColor: "#c9584b", extraColor: "#7a2e5a" },
  mara: { skin: "#a06a45", hair: "hair_short", hairColor: "#1d1410", extras: ["hood", "pouch", "belt"], top: "robe", bottom: null, topColor: "#f0ede4", extraColor: "#d9e8f0" },
  nix: { skin: "#eec4a6", hair: "hair_short", hairColor: "#3b2417", extras: ["hood", "cape", "pouch", "belt"], topColor: "#3b3f47", extraColor: "#2b2b30", width: 0.9 },
};
export const lookOf = (h: Hero): Look => heroLook(h.look, h.class, h.legend ? LEGEND_LOOK[h.id] ?? {} : {});

function webglOk(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

const coinRow = (n: number) => h("span", { class: "coins" }, h("span", { html: ic.coin }), h("b", { id: "coin-n" }, String(n)));
const fameRow = (n: number) => h("span", { class: "coins" }, h("span", { html: ic.star }), h("b", { id: "fame-n" }, String(n)));
const backRow = (title: string, back: () => void, extra?: HTMLElement) =>
  h("div", { class: "row", style: { marginBottom: "14px" } }, h("button", { class: "icon-btn", "aria-label": "Back", html: icon.back, onclick: back }), h("h2", { class: "grow" }, title), extra ?? null);
const upLevels = (st: State) => Object.fromEntries(st.upgrades.map((u) => [u.what, u.have]));
const stars = (n: number) => "★".repeat(Math.min(5, Math.ceil(n / 2))) + "☆".repeat(Math.max(0, 5 - Math.ceil(n / 2)));
const pct = (c: number) => `${Math.round(c * 100)}%`;

// ---- title -----------------------------------------------------------------------------------

export function titleScreen(): Screen {
  let tv: Tavern | null = null;
  let loop: Loop | null = null;
  return {
    banner: true,
    render() {
      return h("div", { class: "screen title" },
        h("div", { class: "title-stage" }, h("canvas", { id: "stage" })),
        h("div", { class: "title-top" }, h("div", { id: "coins-top", class: "row" }), h("div", { class: "grow" }), h("button", { class: "icon-btn glass", "aria-label": "Settings", html: icon.gear, onclick: () => go(settings()) })),
        h("div", { class: "spacer" }),
        h("div", { class: "title-card" },
          h("div", { class: "logo" }, h("span", { class: "l0" }, "The"), h("span", { class: "l1" }, "Tavern of Heroes")),
          h("p", { class: "tag" }, "Feed them, house them, send them out. Hear their tales when they come home."),
          h("div", { class: "col", id: "title-buttons" }),
        ),
      );
    },
    async mounted(root) {
      const st = await core<State>("state");
      root.querySelector("#coins-top")!.append(coinRow(st.coins), fameRow(st.fame));
      root.querySelector("#title-buttons")!.append(
        h("button", { class: "btn primary wide big", id: "btn-play", onclick: () => go(eveningScreen()) }, h("span", { html: ic.mug }), ` Open for the evening · Day ${st.day}`),
        h("div", { class: "row three" },
          h("button", { class: "btn wide", id: "btn-map", onclick: () => go(mapScreen()) }, h("span", { html: ic.map }), h("span", {}, "The land")),
          h("button", { class: "btn wide", id: "btn-legends", onclick: () => go(legendsScreen()) }, h("span", { html: ic.book }), h("span", {}, "Tales")),
          h("button", { class: "btn wide", id: "btn-upgrades", onclick: () => go(upgradesScreen()) }, h("span", { html: ic.up }), h("span", {}, "Upgrades")),
        ),
      );
      if (!webglOk()) return;
      tv = new Tavern(root.querySelector<HTMLCanvasElement>("#stage")!);
      tv.idle = true;
      const fit = () => tv && tv.resize(root.clientWidth, root.clientHeight);
      fit();
      window.addEventListener("resize", fit);
      await tv.load();
      if (!tv) return;
      tv.setUpgrades(upLevels(st));
      fit();
      for (const hero of st.heroes.filter((x) => !x.away).slice(0, 6)) tv.place(hero.id, lookOf(hero));
      let k = 0;
      const ids = st.heroes.filter((x) => !x.away).map((x) => x.id);
      const chat = setInterval(() => {
        if (!tv) return clearInterval(chat);
        const id = ids[k++ % Math.max(1, ids.length)];
        if (id) {
          tv.setMood(id, k % 3 ? "happy" : "neutral");
          tv.say(id, 1.6);
        }
      }, 2600);
      loop = new Loop((dt) => tv?.step(dt));
      loop.start();
    },
    leave() {
      loop?.stop();
      tv?.dispose();
      tv = null;
    },
  };
}

function settings(): Screen {
  return settingsScreen({
    about: "Tavern of Heroes. Run the tavern in Millbrook: feed the heroes who lodge with you, send them on quests across the land, and hear their tales when they come home. Made by AIPATH DIGINEXT.",
    privacy: PRIVACY,
    onReset: async () => void (await core("reset")),
    back: () => go(titleScreen()),
    backIcon: icon.back,
  });
}

// ---- an evening ------------------------------------------------------------------------------

export function eveningScreen(news?: End): Screen {
  let tv: Tavern | null = null;
  let loop: Loop | null = null;
  let st: State | null = null;
  let tab: "supper" | "quests" = "supper";
  let ordering: string | null = null;
  let busy = false;
  let root!: HTMLElement;
  let bub: { id: string; el: HTMLElement; until: number } | null = null;
  const W = window as unknown as Record<string, unknown>;

  const api = {
    get state() { return st; },
    get ordering() { return ordering; },
    get busy() { return busy; },
    tab(t: "supper" | "quests") { tab = t; draw(); },
    call(id: string) { call(id); },
    serve(dish: string) { return serve(dish); },
    assign(q: string, hero: string, off = false) { return assign(q, hero, off); },
    hire() { return hire(); },
    close() { return closeUp(); },
  };

  return {
    banner: false,
    render() {
      return h("div", { class: "screen game" },
        h("canvas", { id: "stage" }),
        h("div", { class: "hud" },
          h("button", { class: "icon-btn glass", "aria-label": "Home", html: ic.pause, onclick: () => go(titleScreen()) }),
          h("div", { class: "pill", id: "hud-day" }, "Evening"),
          h("div", { class: "grow" }),
          h("div", { class: "pill" }, h("span", { html: ic.star }), h("b", { id: "hud-fame" }, "0")),
          h("div", { class: "pill" }, h("span", { html: ic.coin }), h("b", { id: "hud-coins" }, "0")),
        ),
        h("div", { id: "bubbles" }),
        h("div", { class: "panel", id: "panel" }, h("p", { class: "muted center" }, "Lighting the candles…")),
      );
    },
    async mounted(r) {
      root = r;
      W.__eve = api;
      keepAwake(true);
      st = await core<State>("state");
      hud();
      draw();
      if (webglOk()) {
        tv = new Tavern(root.querySelector<HTMLCanvasElement>("#stage")!);
        const fit = () => tv && tv.resize(root.clientWidth, root.clientHeight);
        fit();
        window.addEventListener("resize", fit);
        await tv.load();
        if (!tv) return;
        tv.setUpgrades(upLevels(st));
        fit();
        const back = new Set((news?.results ?? []).flatMap((x) => x.quest.party));
        for (const hero of st.heroes.filter((x) => !x.away)) tv.place(hero.id, lookOf(hero), back.has(hero.id));
        loop = new Loop((dt) => {
          tv?.step(dt);
          placeBubble();
        });
        loop.start();
      }
      if (news) await morning(news);
      else if (st.day === 1 && st.done === 0 && !st.heroes.some((x) => x.mood > 0)) await howTo();
    },
    leave() {
      keepAwake(false);
      loop?.stop();
      tv?.dispose();
      tv = null;
      if (W.__eve === api) delete W.__eve;
    },
    back() {
      go(titleScreen());
      return true;
    },
  };

  function hud(): void {
    if (!st) return;
    root.querySelector("#hud-day")!.textContent = `Day ${st.day}`;
    root.querySelector("#hud-coins")!.textContent = String(st.coins);
    root.querySelector("#hud-fame")!.textContent = String(st.fame);
  }

  function here(): Hero[] {
    return st ? st.heroes.filter((x) => !x.away) : [];
  }

  // ---- the panel ----

  function draw(): void {
    const panel = root?.querySelector("#panel");
    if (!panel || !st) return;
    const tabs = h("div", { class: "tabs" },
      h("button", { class: `tab ${tab === "supper" ? "on" : ""}`, id: "tab-supper", onclick: () => { tab = "supper"; draw(); } }, "Supper", h("small", {}, ` ${here().filter((x) => x.mood > 0).length}/${here().length}`)),
      h("button", { class: `tab ${tab === "quests" ? "on" : ""}`, id: "tab-quests", onclick: () => { tab = "quests"; draw(); } }, "Quest board", h("small", {}, ` ${st.board.length}`)));
    const close = h("button", { class: "btn primary big wide", id: "btn-close", disabled: busy || !!ordering, onclick: () => void closeUp() }, h("span", { html: ic.moon }), ` Close up for the night`);
    if (ordering) {
      const hero = st.heroes.find((x) => x.id === ordering)!;
      panel.replaceChildren(
        h("div", { class: "order" },
          h("p", { class: "who" }, h("b", {}, hero.name), ` · ${CLASS_NAME[hero.class]}`),
          h("div", { class: "menu" }, st.dishes.map((d) => h("button", { class: "dish", id: `dish-${d}`, disabled: busy, onclick: () => void serve(d) }, DISH[d]))),
          h("button", { class: "btn ghost", onclick: () => { tv?.toSeat(hero.id, null); ordering = null; draw(); } }, "Not now")));
      return;
    }
    if (tab === "supper") {
      const v = st.visitor;
      panel.replaceChildren(...([tabs,
        v ? h("div", { class: "card visitor" },
          h("div", { class: "grow" }, h("small", {}, "A stranger at the door"), h("b", {}, v.name), h("p", {}, `Level ${v.level} ${CLASS_NAME[v.class]} · Might ${v.might} · Wits ${v.wits} · Heart ${v.heart}`)),
          h("button", { class: "btn reward", id: "btn-hire", disabled: st.coins < st.hirePrice || busy, onclick: () => void hire() }, h("span", { html: ic.coin }), ` ${st.hirePrice}`)) : null,
        h("div", { class: "heroes" }, here().length ? here().map((x) => {
          const resting = x.rest > st!.day;
          return h("button", { class: `hero ${x.mood ? "fed" : ""} ${resting ? "rest" : ""}`, id: `hero-${x.id}`, disabled: x.mood > 0 || busy, onclick: () => call(x.id) },
            h("b", {}, x.name), h("small", {}, `Lv ${x.level} ${CLASS_NAME[x.class]}`),
            h("i", {}, x.mood ? (x.mood >= 2 ? "Happy and full" : "Fed") : resting ? "Resting a wound" : "Hungry"));
        }) : h("p", { class: "muted" }, "Everyone is out on quests tonight.")),
        st.out.length ? h("p", { class: "away" }, `Away: ${st.out.map((q) => `${q.party.map((id) => st!.heroes.find((x) => x.id === id)?.name.split(" ")[0]).join(" & ")} at ${q.placeName}`).join(" · ")}`) : null,
        close] as Array<HTMLElement | null>).filter((x): x is HTMLElement => !!x));
      return;
    }
    // the quest board
    panel.replaceChildren(...([tabs,
      h("div", { class: "board" }, st.board.length ? st.board.map((q) => {
        const party = q.party.map((id) => st!.heroes.find((x) => x.id === id)!).filter(Boolean);
        return h("div", { class: "quest", id: `quest-${q.id}` },
          h("div", { class: "q-head" }, h("b", {}, q.title), h("span", { class: "lvl", title: `Level ${q.level}` }, stars(q.level))),
          h("p", { class: "q-where" }, `${q.placeName} · tests ${STAT[q.stat]} · ${q.size === 1 ? "1 hero" : `up to ${q.size} heroes`} · ${q.days === 1 ? "back tomorrow" : `${q.days} days`}`),
          h("p", { class: "q-text" }, q.text),
          h("div", { class: "q-foot" },
            h("span", { class: "reward" }, h("span", { html: ic.coin }), ` ${q.reward}`),
            party.length ? h("span", { class: `chance ${q.chance! >= 0.7 ? "good" : q.chance! >= 0.45 ? "mid" : "low"}` }, `${party.map((x) => x.name.split(" ")[0]).join(" & ")} · ${pct(q.chance!)}`) : h("span", { class: "muted" }, "No party yet"),
            h("button", { class: "btn small", id: `party-${q.id}`, onclick: () => void chooseParty(q) }, party.length ? "Change" : "Send…")));
      }) : h("p", { class: "muted" }, "The board is empty. New notices go up tomorrow.")),
      st.nextPlace ? h("p", { class: "away" }, `The road to ${st.nextPlace.name} opens on day ${st.nextPlace.day}.`) : null,
      close] as Array<HTMLElement | null>).filter((x): x is HTMLElement => !!x));
  }

  // ---- supper ----

  function call(id: string): void {
    if (!st || busy || ordering) return;
    const hero = st.heroes.find((x) => x.id === id);
    if (!hero || hero.mood > 0) return;
    ordering = id;
    draw();
    const ask = () => {
      const line = st!.dishes.includes(hero.dish) ? CRAVING[hero.dish] : "Whatever's hot, keeper. I'm not fussy tonight.";
      bubble(id, line);
      tv?.say(id, 2.2);
    };
    if (tv) tv.toBar(id, ask);
    else ask();
  }

  async function serve(dish: string): Promise<void> {
    if (!ordering || busy) return;
    busy = true;
    const id = ordering;
    try {
      const r = await core<{ favourite: boolean; mood: number; state: State }>("serve", { hero: id, dish });
      st = r.state;
      const name = st.heroes.find((x) => x.id === id)!.name.split(" ")[0];
      if (r.favourite) {
        bubble(id, ["Just what I wanted!", "You know me too well.", "Now THAT is supper."][st.day % 3]);
        tv?.setMood(id, "happy", "happy");
        sfx.great();
      } else {
        bubble(id, "Thank you. It'll do.");
        tv?.setMood(id, "neutral", "nod");
        sfx.good();
      }
      toast(r.favourite ? `${name} loved it: a big boost on tomorrow's quest` : `${name} is fed`, 1800);
      await wait(900);
      tv?.toSeat(id, dish);
    } catch (e) {
      toast(String(e));
    }
    ordering = null;
    busy = false;
    hud();
    draw();
  }

  async function hire(): Promise<void> {
    if (!st?.visitor || busy) return;
    busy = true;
    try {
      const v = st.visitor;
      st = await core<State>("hire");
      tv?.place(v.id, lookOf(v), true);
      sfx.coin();
      toast(`${v.name} takes a room`, 1800);
    } catch (e) {
      toast(String(e));
    }
    busy = false;
    hud();
    draw();
  }

  // ---- the quest board ----

  async function assign(q: string, hero: string, off = false): Promise<void> {
    try {
      st = await core<State>("assign", { quest: q, hero, off });
    } catch (e) {
      toast(String(e));
    }
    draw();
  }

  async function chooseParty(q: Quest): Promise<void> {
    if (!st) return;
    const list = h("div", { class: "pick-list" });
    const paint = () => {
      const cur = st!.board.find((x) => x.id === q.id) ?? q;
      list.replaceChildren(
        h("p", { class: "chance-line" }, cur.party.length ? `Chance of success: ${pct(cur.chance ?? 0)}` : `Pick up to ${q.size}. ${STAT[q.stat]} counts most here.`),
        ...here().map((x) => {
          const on = cur.party.includes(x.id);
          const elsewhere = !on && st!.board.some((b) => b.party.includes(x.id));
          const resting = x.rest > st!.day;
          return h("button", { class: `pick ${on ? "on" : ""}`, id: `pick-${x.id}`, disabled: resting, onclick: async () => {
            await assign(q.id, x.id, on);
            paint();
          } },
          h("div", { class: "grow" }, h("b", {}, x.name), h("small", {}, `Lv ${x.level} ${CLASS_NAME[x.class]} · Might ${x.might} · Wits ${x.wits} · Heart ${x.heart}${x.mood ? " · fed" : ""}`)),
          h("i", {}, resting ? "resting" : elsewhere ? "on another quest" : on ? "✓" : ""));
        }));
    };
    paint();
    await sheet(h("div", {}, h("h3", {}, q.title), h("p", { class: "muted" }, `${q.placeName}. ${q.text}`), list), [{ label: "Done", value: "ok", kind: "primary" }]);
    draw();
  }

  // ---- closing up, the morning ----

  async function closeUp(): Promise<void> {
    if (!st || busy) return;
    const hungry = here().filter((x) => x.mood === 0 && x.rest <= st!.day);
    const sending = st.board.filter((q) => q.party.length).length;
    if (hungry.length || !sending) {
      const ans = await sheet(h("div", {}, h("h3", {}, "Close up for the night?"),
        hungry.length ? h("p", {}, `${hungry.map((x) => x.name.split(" ")[0]).join(", ")} ${hungry.length > 1 ? "haven't" : "hasn't"} had supper. A hungry hero does worse on a quest.`) : null,
        !sending ? h("p", {}, "Nobody is going out on a quest tomorrow.") : null),
      [{ label: "Not yet", value: "no", kind: "ghost" }, { label: "Close up", value: "yes", kind: "primary" }]);
      if (ans !== "yes") return;
    }
    busy = true;
    draw();
    const leaving = st.board.flatMap((q) => q.party);
    for (const id of leaving) tv?.depart(id);
    if (leaving.length) await wait(1800);
    let res: End;
    try {
      res = await core<End>("end");
    } catch (e) {
      toast(String(e));
      busy = false;
      return;
    }
    if (res.results.some((x) => x.won)) noteGoodMoment(1);
    await afterRound();
    go(eveningScreen(res));
  }

  async function morning(n: End): Promise<void> {
    const rows = n.results.map((x) => h("div", { class: `news ${x.won ? "won" : x.close ? "close" : "lost"}` },
      h("b", {}, x.won ? "Quest done!" : x.close ? "Nearly…" : "It went badly"), h("p", {}, x.line),
      x.pay ? h("p", { class: "pay" }, h("span", { html: ic.coin }), ` +${x.pay}`) : null,
      ...x.levels.map((l) => h("p", { class: "lvlup" }, `${l.name} is now level ${l.level}!`)),
      x.hurt.length ? h("p", { class: "hurt" }, `${x.hurt.join(" and ")} must rest for two days.`) : null,
      ...x.beats.map((b) => h("q", {}, b.line, h("small", {}, ` ${b.name}, ${b.n} of ${b.of}`)))));
    if (!rows.length) rows.push(h("p", { class: "muted" }, n.sent ? "The parties are on their way. News tomorrow." : "A quiet night. Nobody went out."));
    await sheet(h("div", {}, h("h3", {}, `Morning of day ${n.state.day}`), h("div", { class: "news-list" }, rows)), [{ label: "Open for the evening", value: "ok", kind: "primary" }]);
    if (n.results.some((x) => x.won && x.quest.level >= 3)) askIfDue(4);
  }

  async function howTo(): Promise<void> {
    await sheet(h("div", { class: "howto" },
      h("h3", {}, "Welcome, keeper"),
      h("ol", {},
        h("li", {}, "Tap a hero to call them to the bar. Listen to what they fancy and serve it: their favourite makes them strongest."),
        h("li", {}, "On the quest board, send heroes out. Each quest tests Might, Wits or Heart; the chance of success shows as you pick."),
        h("li", {}, "Close up for the night. In the morning you'll hear how it went, and the heroes tell you a little more of their tales."),
      ),
    ), [{ label: "Open the doors", value: "go", kind: "primary" }]);
  }

  // ---- speech ----

  function bubble(id: string, text: string): void {
    const box = root.querySelector("#bubbles")!;
    bub?.el.remove();
    const name = st?.heroes.find((x) => x.id === id)?.name ?? "";
    const el = h("div", { class: "bubble" }, h("b", {}, name), h("span", {}, text));
    box.append(el);
    bub = { id, el, until: performance.now() + Math.max(3500, text.length * 70) };
  }
  function placeBubble(): void {
    if (!bub || !tv) return;
    if (performance.now() > bub.until) {
      bub.el.remove();
      bub = null;
      return;
    }
    const at = tv.headOnPage(bub.id);
    if (!at) return;
    const rr = root.getBoundingClientRect();
    bub.el.style.transform = `translate(${Math.round(at.x - rr.left)}px, ${Math.round(at.y - rr.top)}px) translate(-50%, -100%)`;
  }
  void vibrate;
}

// ---- the land, the tales, upgrades -----------------------------------------------------------

export function mapScreen(): Screen {
  let onMsg: ((e: MessageEvent) => void) | null = null;
  return {
    banner: true,
    render() {
      return h("div", { class: "screen list land" },
        backRow("The land", () => go(titleScreen())),
        h("div", { class: "map-wrap" }, h("iframe", { id: "map", title: "Map of the land", src: `${import.meta.env.BASE_URL || "/"}land/index.html` })),
        h("div", { class: "col", id: "places" }));
    },
    async mounted(root) {
      const st = await core<State>("state");
      const ALL: Array<[string, string, number]> = [["village", "Millbrook Village", 1], ["forest", "Whisperwood", 1], ["lake", "Mirror Lake", 2], ["mountain", "Greyfang Peaks", 3], ["swamp", "Bogmire", 5], ["ruins", "Castle Hollowcrown", 7]];
      const nm = (id: string) => st.heroes.find((x) => x.id === id)?.name.split(" ")[0] ?? "";
      root.querySelector("#places")!.append(...ALL.map(([id, name, day]) => {
        const qs = st.board.filter((q) => q.place === id);
        const out = st.out.filter((q) => q.place === id);
        return h("div", { class: `card place ${day > st.day ? "shut" : ""}`, id: `place-${id}` },
          h("b", {}, name),
          day > st.day ? h("p", {}, `The road opens on day ${day}.`) : h("p", {}, qs.length ? qs.map((q) => q.title).join(" · ") : "No notices for here today."),
          out.length ? h("p", { class: "out" }, out.map((q) => `${q.party.map(nm).join(" & ")}: ${q.title.toLowerCase()}`).join(" · ")) : null);
      }));
      const send = () => root.querySelector<HTMLIFrameElement>("#map")?.contentWindow?.postMessage({
        tav: "land",
        places: ALL.map(([id, name, day]) => ({ id, name, open: day <= st.day, opens: `opens day ${day}`, quests: st.board.filter((q) => q.place === id).length })),
        parties: st.out.map((q) => ({ place: q.place, names: q.party.map(nm).join(" & "), title: q.title })),
      }, "*");
      root.querySelector<HTMLIFrameElement>("#map")?.addEventListener("load", send);
      onMsg = (e: MessageEvent) => {
        const d = e.data as { tav?: string; place?: string };
        if (d?.tav !== "tap" || !d.place) return;
        root.querySelector<HTMLElement>(`#place-${d.place}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      };
      window.addEventListener("message", onMsg);
      send();
    },
    leave() {
      if (onMsg) window.removeEventListener("message", onMsg);
    },
  };
}

export function legendsScreen(): Screen {
  return {
    banner: true,
    render() {
      return h("div", { class: "screen list" }, backRow("Tales", () => go(titleScreen())), h("div", { class: "col", id: "tales" }));
    },
    async mounted(root) {
      const list = await core<Array<{ id: string; name: string; class: string; met: boolean; of: number; story: string[] }>>("legends");
      const st = await core<State>("state");
      const box = root.querySelector("#tales")!;
      box.append(...list.map((l) => l.met
        ? h("div", { class: "card tale", id: `tale-${l.id}` },
          h("div", { class: "row" }, h("b", { class: "grow" }, l.name), h("small", {}, `${l.story.length} of ${l.of}`)),
          h("p", { class: "muted" }, CLASS_NAME[l.class]),
          l.story.length ? h("div", { class: "beats" }, l.story.map((s) => h("q", {}, s))) : h("p", { class: "muted" }, "Send them on a quest. They'll talk when they come back."))
        : h("div", { class: "card tale unknown" }, h("b", {}, "A stranger yet"), h("p", {}, `A ${CLASS_NAME[l.class].toLowerCase()} who may knock on your door one evening.`))));
      if (st.log.length) {
        box.append(h("h3", { style: { marginTop: "16px" } }, "The tavern's book"));
        box.append(h("div", { class: "card log" }, st.log.slice(0, 12).map((x) => h("p", {}, x))));
      }
    },
  };
}

export function upgradesScreen(): Screen {
  return {
    banner: true,
    render() {
      return h("div", { class: "screen list" }, backRow("Upgrades", () => go(titleScreen()), h("div", { id: "coins-up" })), h("div", { class: "col", id: "ups" }));
    },
    async mounted(root) {
      const draw = (st: State) => {
        root.querySelector("#coins-up")!.replaceChildren(coinRow(st.coins));
        root.querySelector("#ups")!.replaceChildren(
          ...st.upgrades.map((u) => {
            const [name, steps] = UP_TEXT[u.what];
            const pips = h("div", { class: "pips" }, Array.from({ length: u.max }, (_, k) => h("i", { class: k < u.have ? "on" : "" })));
            return h("div", { class: "card up" },
              h("div", { class: "grow" }, h("b", {}, name), h("p", {}, u.have < u.max ? steps[u.have] : steps[u.max - 1]), pips),
              u.price === null
                ? h("span", { class: "done" }, "All done")
                : h("button", { class: "btn primary", id: `buy-${u.what}`, disabled: st.coins < u.price, onclick: async () => {
                  try {
                    draw(await core<State>("buy", { what: u.what }));
                    sfx.coin();
                  } catch (e) {
                    toast(String(e));
                  }
                } }, h("span", { html: ic.coin }), ` ${u.price}`));
          }),
        );
      };
      draw(await core<State>("state"));
    },
  };
}
