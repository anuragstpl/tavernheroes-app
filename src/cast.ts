// The cast: stylised 3D people (and animals) built with Bob, drawn with flat toon colour and an
// ink outline so they sit with the hand-inked maps. One GLB holds every optional part (hair,
// tops, hats, faces); each person shows a few of them and tints the materials by name.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";

export const INK = new THREE.Color("#2b2118");

let ramp: THREE.DataTexture | null = null;
/** Three bands of light: shadow, mid, lit. Flat colour that still reads as round. */
export function toonRamp(): THREE.DataTexture {
  if (ramp) return ramp;
  const d = new Uint8Array([120, 120, 120, 255, 200, 200, 200, 255, 255, 255, 255, 255]);
  ramp = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
  ramp.needsUpdate = true;
  return ramp;
}

const mats = new Map<string, THREE.MeshToonMaterial>();
/** Shared toon materials by colour, so a crowd of people costs few materials. */
export function toon(color: string | THREE.Color, opts: { shine?: boolean } = {}): THREE.MeshToonMaterial {
  const c = new THREE.Color(color as THREE.ColorRepresentation);
  const key = c.getHexString() + (opts.shine ? "s" : "");
  let m = mats.get(key);
  if (!m) {
    m = new THREE.MeshToonMaterial({ color: c, gradientMap: toonRamp() });
    if (opts.shine) m.emissive = c.clone().multiplyScalar(0.5);
    mats.set(key, m);
  }
  return m;
}

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const cache = new Map<string, Promise<{ scene: THREE.Object3D; clips: THREE.AnimationClip[] }>>();
export function loadModel(url: string) {
  let p = cache.get(url);
  if (!p) {
    p = loader.loadAsync(url).then((g) => {
      // Bob's files carry a light and a camera for its own renders: not wanted here
      const drop: THREE.Object3D[] = [];
      g.scene.traverse((o) => { if ((o as THREE.Light).isLight || (o as THREE.Camera).isCamera) drop.push(o); });
      drop.forEach((o) => o.removeFromParent());
      return { scene: g.scene, clips: g.animations };
    });
    cache.set(url, p);
  }
  return p;
}

// ---- looks ---------------------------------------------------------------
export const SKIN = ["#f6d7c3", "#eec4a6", "#dba882", "#c58c63", "#a06a45", "#7a4b2f", "#5a3521"];
export const HAIR = ["#1d1410", "#3b2417", "#5b3a22", "#8a5a2b", "#c98b45", "#e3c27a", "#9a9a9a", "#e9e4dc", "#7b2f22"];
export const CLOTH = ["#d9534f", "#e88a3a", "#f2c14e", "#7fb069", "#3f8f6b", "#3b7dd8", "#5b5fc7", "#9b59b6", "#d46a9a",
  "#f4efe3", "#c7b8a1", "#6b5b4b", "#3a4250", "#2f6f8f", "#b3412e", "#8fb3d9", "#e2b0a0"];
export const DARK = ["#2b3240", "#3a3a3a", "#4b3b2f", "#33425b", "#5a4a3a", "#6b6f78", "#2f4b3a", "#7a5a3a"];

export type Look = {
  skin: string;
  hair: string | null; // part name
  hairColor: string;
  top: "top_short" | "top_long" | "robe";
  topColor: string;
  bottom: "trousers" | "shorts" | null;
  bottomColor: string;
  shoes: string;
  extras: string[]; // beard, moustache, glasses, cap, sunhat, scarf, backpack, ...
  extraColor: string;
  height: number;
  width: number;
};

export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
const pick = <T,>(r: () => number, a: readonly T[]) => a[Math.floor(r() * a.length) % a.length];

/** A believable, varied person from a seed. */
export function randomLook(seed: number, opts: Partial<Look> = {}): Look {
  const r = rng(seed * 2654435761 + 12345);
  const old = r() < 0.18;
  const longish = r() < 0.5;
  const hair = r() < 0.08 ? null : longish ? pick(r, ["hair_bob", "hair_long", "hair_bun", "hair_curly"]) : pick(r, ["hair_short", "hair_short", "hair_curly", "hair_bun"]);
  const top = pick(r, ["top_short", "top_short", "top_long", "top_long", "robe"] as const);
  const extras: string[] = [];
  if (!longish && r() < 0.22) extras.push(r() < 0.5 ? "beard" : "moustache");
  if (r() < (old ? 0.6 : 0.2)) extras.push("glasses");
  const head = r();
  if (head < 0.1) extras.push("cap");
  else if (head < 0.16) extras.push("sunhat");
  else if (head < 0.22 && hair !== "hair_curly") extras.push("scarf");
  if (r() < 0.12) extras.push("backpack");
  const hatted = extras.includes("cap") || extras.includes("sunhat");
  return {
    skin: pick(r, SKIN),
    hair: extras.includes("scarf") ? null : hatted && (hair === "hair_curly" || hair === "hair_bun") ? "hair_short" : hair,
    hairColor: old ? pick(r, ["#9a9a9a", "#e9e4dc", "#bdb6ac"]) : pick(r, HAIR.slice(0, 6)),
    top,
    topColor: pick(r, CLOTH),
    bottom: top === "robe" ? null : r() < 0.2 ? "shorts" : "trousers",
    bottomColor: pick(r, DARK),
    shoes: pick(r, ["#3b2a20", "#1f1f22", "#6b4b33", "#e8e4dc", "#8a2f2a"]),
    extras,
    extraColor: pick(r, CLOTH),
    height: 0.92 + r() * 0.16,
    width: 0.92 + r() * 0.18,
    ...opts,
  };
}

export type Mood = "neutral" | "happy" | "angry" | "worried" | "sad" | "surprised";
const FACE: Record<Mood, [string, string]> = {
  neutral: ["brows", "mouth_flat"],
  happy: ["brows", "mouth_smile"],
  angry: ["brows_angry", "mouth_frown"],
  worried: ["brows_worried", "mouth_flat"],
  sad: ["brows_worried", "mouth_frown"],
  surprised: ["brows_worried", "mouth_open"],
};
const FACE_PARTS = ["brows", "brows_angry", "brows_worried", "mouth_smile", "mouth_flat", "mouth_open", "mouth_frown"];

export class Person {
  root: THREE.Group;
  model: THREE.Object3D;
  mixer: THREE.AnimationMixer;
  actions = new Map<string, THREE.AnimationAction>();
  current: THREE.AnimationAction | null = null;
  parts = new Map<string, THREE.Object3D>();
  mood: Mood = "happy";
  userData: Record<string, unknown> = {};
  talking = 0;
  private talkT = 0;

  constructor(base: { scene: THREE.Object3D; clips: THREE.AnimationClip[] }, public look: Look) {
    this.model = SkeletonUtils.clone(base.scene);
    this.root = new THREE.Group();
    this.root.add(this.model);
    this.model.scale.set(look.width, look.height, look.width);
    const show = new Set<string>(["head", "eyes", "shine", "nose", "ears", "neck", "hands", "shoes", look.top, ...look.extras]);
    if (look.hair) show.add(look.hair);
    if (look.top === "top_short") show.add("arms_skin");
    if (look.bottom) show.add(look.bottom);
    if (look.bottom === "shorts" || look.top === "robe") show.add("shins");
    this.model.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (!m.isMesh) return;
      const name = m.name.replace(/_\d+$/, "");
      this.parts.set(name, m);
      m.visible = show.has(name) || FACE_PARTS.includes(name);
      m.castShadow = true;
      m.frustumCulled = false;
      const mn = (Array.isArray(m.material) ? m.material[0] : m.material).name;
      m.material = toon(this.colourFor(mn), { shine: mn === "shine" || mn === "eye" || mn === "gem" });
    });
    this.mixer = new THREE.AnimationMixer(this.model);
    for (const c of base.clips) this.actions.set(c.name, this.mixer.clipAction(c));
    this.setMood("happy");
    this.play("idle");
  }

  private colourFor(mat: string): string {
    const L = this.look;
    switch (mat) {
      case "skin": return L.skin;
      case "hair": return L.hairColor;
      case "brow": return new THREE.Color(L.hairColor).multiplyScalar(0.7).getStyle();
      case "top": return L.topColor;
      case "bottom": return L.bottomColor;
      case "shoes": return L.shoes;
      case "hat": case "acc": return L.extraColor;
      case "eye": return "#1a1412";
      case "shine": return "#ffffff";
      case "mouth": return "#6b2a22";
      case "glasses": return "#222226";
      case "metal": return "#b8bec6";
      case "wood": return "#7a4b2f";
      case "leather": return "#8a5a32";
      case "cloak": case "shield": return L.extraColor;
      case "gem": return "#6fd3ff";
      default: return "#888888";
    }
  }

  setMood(m: Mood) {
    this.mood = m;
    const [b, mo] = FACE[m];
    for (const n of FACE_PARTS) {
      const p = this.parts.get(n);
      if (p) p.visible = n === b || n === mo;
    }
  }

  /** Cross-fade to a clip. Clips that play once hold their last pose. */
  play(name: string, fade = 0.25, once = false): THREE.AnimationAction | null {
    const a = this.actions.get(name);
    if (!a) return null;
    if (this.current === a) return a;
    a.reset();
    a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    a.clampWhenFinished = once;
    a.enabled = true;
    a.play();
    if (this.current) this.current.crossFadeTo(a, fade, false);
    this.current = a;
    return a;
  }

  /** Talk for a few seconds: the talk clip and a moving mouth. */
  say(seconds: number) {
    this.talking = seconds;
    this.play("talk");
  }

  bone(name: string): THREE.Object3D | undefined {
    let found: THREE.Object3D | undefined;
    this.model.traverse((o) => { if (!found && o.name === name) found = o; });
    return found;
  }

  update(dt: number) {
    this.mixer.update(dt);
    if (this.talking > 0) {
      this.talking -= dt;
      this.talkT += dt;
      const open = Math.sin(this.talkT * 18) > 0.1;
      const [b] = FACE[this.mood];
      for (const n of FACE_PARTS) {
        const p = this.parts.get(n);
        if (p) p.visible = n === b || n === (open ? "mouth_open" : FACE[this.mood][1]);
      }
      if (this.talking <= 0) { this.setMood(this.mood); this.play("idle"); }
    }
  }
}

/** A look with a few features changed: a passport photo of someone who isn't quite this person. */
export function alteredLook(look: Look, otherSeed: number, changes: number): Look {
  const o = randomLook(otherSeed);
  const L: Look = { ...look, extras: [...look.extras] };
  const r = rng(otherSeed);
  const pool = ["hair", "skin", "glasses", "beard", "hairColor"];
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  let done = 0;
  for (const f of pool) {
    if (done >= changes) break;
    if (f === "hair") {
      const opts = ["hair_short", "hair_bob", "hair_long", "hair_bun", "hair_curly", null].filter((h) => h !== L.hair);
      L.hair = opts[Math.floor(r() * opts.length)];
      L.extras = L.extras.filter((e) => e !== "scarf" && e !== "cap" && e !== "sunhat");
    } else if (f === "skin") {
      const i = SKIN.indexOf(L.skin);
      L.skin = SKIN[(i + 2 + Math.floor(r() * 3)) % SKIN.length];
    } else if (f === "glasses") {
      L.extras = L.extras.includes("glasses") ? L.extras.filter((e) => e !== "glasses") : [...L.extras, "glasses"];
    } else if (f === "beard") {
      const had = L.extras.some((e) => e === "beard" || e === "moustache");
      L.extras = had ? L.extras.filter((e) => e !== "beard" && e !== "moustache") : [...L.extras, r() < 0.5 ? "beard" : "moustache"];
    } else if (f === "hairColor") {
      if (!L.hair) continue;
      L.hairColor = o.hairColor !== L.hairColor ? o.hairColor : HAIR[(HAIR.indexOf(L.hairColor) + 3) % HAIR.length];
    }
    done++;
  }
  return L;
}
