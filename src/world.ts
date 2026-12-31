// The tavern in 3D: the room seen by the keeper from behind the bar, heroes in their gear sitting at the
// tables, walking up to the bar to order and taking their supper back to their seat, coming in from a quest
// through the door and going out on one; the fire and the candles flicker.
import * as THREE from "three";
import { OutlineEffect } from "three/examples/jsm/effects/OutlineEffect.js";
import { INK, Person, loadModel, randomLook, rng, toon, type Look, type Mood } from "./cast";

const BASE = import.meta.env.BASE_URL || "/";
const M = (f: string) => `${BASE}models/${f}`;

/** Seats (three.js coordinates) and which way the sitter faces; the far benches face the bar. */
const SEATS: Array<[number, number, number]> = [
  [-1.25, 2.95, Math.PI], [-0.65, 2.95, Math.PI], [0.65, 3.75, Math.PI], [1.25, 3.75, Math.PI], [-0.7, 5.85, Math.PI], [-0.1, 5.85, Math.PI],
  [-1.25, 1.25, 0], [-0.65, 1.25, 0], [0.65, 2.05, 0], [1.25, 2.05, 0], [-0.7, 4.15, 0], [-0.1, 4.15, 0],
];
const BAR_SPOT = new THREE.Vector3(0.1, 0, 0.78);
const DOOR = new THREE.Vector3(2.6, 0, 6.3);
const OUTSIDE = new THREE.Vector3(2.6, 0, 7.6);

/** What each class wears and carries. */
export const GEAR: Record<string, string[]> = {
  knight: ["helmet", "sword", "sword_grip", "shield", "shield_rim", "belt"],
  ranger: ["hood", "bow", "quiver", "cape", "pouch", "belt"],
  mage: ["wizard_hat", "staff", "staff_gem", "belt"],
  bard: ["lute", "cape", "belt"],
  healer: ["hood", "pouch", "belt"],
  rogue: ["hood", "cape", "pouch", "belt"],
};
const CLASS_TOP: Record<string, string[]> = {
  knight: ["#8e959e", "#7a2e22", "#3b5a8a"], ranger: ["#4f7a4a", "#6b5b3a", "#3f6b48"], mage: ["#5b4fa8", "#2f4b7a", "#7a2e5a"],
  bard: ["#c9584b", "#d9a03a", "#3f8f6b"], healer: ["#f0ede4", "#e8e2d0", "#d9e8f0"], rogue: ["#3b3f47", "#4a3a3a", "#2f3a2f"],
};
const CLOAK: Record<string, string[]> = {
  knight: ["#7a2e22", "#2f4b7a"], ranger: ["#3f5a32", "#5a4a32"], mage: ["#3a2f6b", "#2f4b7a"], bard: ["#7a2e5a", "#c9584b"], healer: ["#d9e8f0", "#f0ede4"], rogue: ["#2b2b30", "#3a2f2f"],
};

/** A hero's look: a person from the seed, dressed for their class. */
export function heroLook(seed: number, cls: string, over: Partial<Look> = {}): Look {
  const r = rng(seed * 7 + 3);
  const base = randomLook(seed, { top: cls === "mage" || cls === "healer" ? "robe" : "top_long", bottom: cls === "mage" || cls === "healer" ? null : "trousers" });
  const top = CLASS_TOP[cls] ?? CLASS_TOP.knight;
  const cloak = CLOAK[cls] ?? CLOAK.knight;
  const extras = base.extras.filter((e) => e === "beard" || e === "moustache" || e === "glasses");
  const hooded = (GEAR[cls] ?? []).some((g) => g === "hood" || g === "helmet" || g === "wizard_hat");
  return {
    ...base,
    hair: hooded ? "hair_short" : base.hair,
    topColor: top[Math.floor(r() * top.length)],
    extraColor: cloak[Math.floor(r() * cloak.length)],
    extras: [...extras, ...(GEAR[cls] ?? [])],
    ...over,
  };
}

interface Walk { p: Person; from: THREE.Vector3; to: THREE.Vector3; t: number; secs: number; face: number; then?: () => void }

export class Tavern {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(50, 1, 0.05, 50);
  effect: OutlineEffect;
  base!: { scene: THREE.Object3D; clips: THREE.AnimationClip[] };
  props: Record<string, THREE.Object3D> = {};
  people = new Map<string, Person>();
  seatOf = new Map<string, number>();
  walks: Walk[] = [];
  dishes: THREE.Object3D[] = [];
  idle = false;
  private t = 0;
  private fire!: THREE.PointLight;

  constructor(public canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.effect = new OutlineEffect(this.renderer, { defaultThickness: 0.004, defaultColor: INK.toArray() as [number, number, number] });
    this.scene.background = new THREE.Color("#2a1e16");
  }

  async load(): Promise<void> {
    const [hero, set] = await Promise.all([loadModel(M("hero.glb")), loadModel(M("tavern.glb"))]);
    this.base = hero;
    this.build(set.scene);
  }

  private build(set: THREE.Object3D): void {
    const s = this.scene;
    s.add(new THREE.HemisphereLight("#ffe8c8", "#6a4a32", 1.45));
    const lamp = new THREE.PointLight("#ffd9a0", 2.0, 12, 1.3);
    lamp.position.set(0, 2.5, 3.0);
    lamp.castShadow = true;
    lamp.shadow.mapSize.set(1024, 1024);
    lamp.shadow.bias = -0.002;
    s.add(lamp);
    this.fire = new THREE.PointLight("#ff8a3a", 1.6, 6, 1.5);
    this.fire.position.set(-3.7, 0.6, 3.5);
    s.add(this.fire);
    set.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const mat = m.material as THREE.MeshStandardMaterial;
      m.material = toon(mat.color ?? "#cccccc", { shine: ["flame", "fire"].includes(mat.name) });
      m.castShadow = !["floor", "wall_back", "wall_left", "wall_right", "floor_lines"].includes(o.name);
      m.receiveShadow = true;
    });
    set.traverse((o) => {
      if (o !== set && o.name && !(o.name in this.props)) this.props[o.name] = o;
    });
    s.add(set);
    for (const n of Object.keys(this.props)) if (n.startsWith("dish_") || n === "plate") this.props[n].visible = false;
    // the evening outside the window
    const sky = document.createElement("canvas");
    sky.width = 128;
    sky.height = 128;
    const g = sky.getContext("2d")!;
    const grad = g.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, "#2b2a5a");
    grad.addColorStop(0.6, "#c9644a");
    grad.addColorStop(1, "#f2b26a");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = "#3a2a3a";
    g.beginPath();
    g.moveTo(0, 128);
    g.lineTo(20, 96);
    g.lineTo(46, 110);
    g.lineTo(80, 84);
    g.lineTo(128, 112);
    g.lineTo(128, 128);
    g.fill();
    const tex = new THREE.CanvasTexture(sky);
    tex.colorSpace = THREE.SRGBColorSpace;
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.0), new THREE.MeshBasicMaterial({ map: tex }));
    win.position.set(-2.4, 1.7, 6.75);
    win.rotation.y = Math.PI;
    s.add(win);
    this.setUpgrades({});
  }

  setUpgrades(u: Record<string, number>): void {
    if (this.props.stage) this.props.stage.visible = (u.stage ?? 0) > 0;
  }

  resize(w: number, h: number): void {
    this.renderer.setSize(w, h, false);
    this.cam.aspect = w / h;
    const tall = w / h < 0.6;
    if (this.idle) {
      this.cam.fov = tall ? 58 : 46;
      this.cam.position.set(1.3, 2.2, -1.5);
      this.cam.lookAt(-0.3, 0.95, 3.4);
      this.cam.setViewOffset(w, h, 0, h * 0.16, w, h);
    } else {
      this.cam.fov = tall ? 58 : 46;
      this.cam.position.set(0, 2.3, -1.6);
      this.cam.lookAt(0, 0.95, 3.2);
      this.cam.setViewOffset(w, h, 0, h * (tall ? 0.19 : 0.15), w, h);
    }
    this.cam.updateProjectionMatrix();
  }

  onPage(p: THREE.Vector3): { x: number; y: number } {
    const v = p.clone().project(this.cam);
    const r = this.canvas.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  }

  headOnPage(id: string): { x: number; y: number } | null {
    const p = this.people.get(id);
    if (!p) return null;
    const head = p.bone("Head");
    const v = new THREE.Vector3();
    if (head) head.getWorldPosition(v);
    else v.copy(p.root.position).add(new THREE.Vector3(0, 1.5, 0));
    v.y += 0.55;
    return this.onPage(v);
  }

  // ---- heroes --------------------------------------------------------------------------------------

  private freeSeat(): number {
    const used = new Set(this.seatOf.values());
    for (let i = 0; i < SEATS.length; i++) if (!used.has(i)) return i;
    return 0;
  }

  private sitAt(p: Person, seat: number): void {
    const [x, z, face] = SEATS[seat];
    p.root.position.set(x, 0.17, z);
    p.root.rotation.y = face;
    p.play("sit");
  }

  /** A hero is in the tavern: sitting (now) or coming in through the door. */
  place(id: string, look: Look, walkIn = false): Person {
    let p = this.people.get(id);
    if (p) return p;
    p = new Person(this.base, look);
    p.root.scale.setScalar(1.55);
    this.scene.add(p.root);
    this.people.set(id, p);
    const seat = this.freeSeat();
    this.seatOf.set(id, seat);
    if (walkIn) {
      p.root.position.copy(OUTSIDE);
      const [x, z] = SEATS[seat];
      this.walk(p, new THREE.Vector3(x, 0, z + (SEATS[seat][2] === 0 ? -0.35 : 0.35)), SEATS[seat][2], 1.2, () => this.sitAt(p!, seat));
    } else this.sitAt(p, seat);
    return p;
  }

  /** A hero leaves for a quest (out through the door) and is gone. */
  depart(id: string, after?: () => void): void {
    const p = this.people.get(id);
    if (!p) return after?.();
    this.seatOf.delete(id);
    p.root.position.y = 0;
    p.setMood("happy");
    this.walk(p, DOOR, 0, 1.3, () => this.walk(p, OUTSIDE, 0, 1.3, () => {
      p.root.removeFromParent();
      this.people.delete(id);
      after?.();
    }));
  }

  /** Up to the bar to order. */
  toBar(id: string, then?: () => void): void {
    const p = this.people.get(id);
    if (!p) return;
    p.root.position.y = 0;
    this.walk(p, BAR_SPOT, Math.PI, 1.3, () => {
      p.play("idle");
      then?.();
    });
  }

  /** Back to their seat with supper. */
  toSeat(id: string, dish: string | null): void {
    const p = this.people.get(id);
    if (!p) return;
    const seat = this.seatOf.get(id) ?? this.freeSeat();
    this.seatOf.set(id, seat);
    if (dish) this.handOver(p, dish);
    const [x, z, face] = SEATS[seat];
    this.walk(p, new THREE.Vector3(x, 0, z + (face === 0 ? -0.35 : 0.35)), face, 1.2, () => {
      this.sitAt(p, seat);
      if (dish) setTimeout(() => p.play("sip"), 600);
    });
  }

  private handOver(p: Person, dish: string): void {
    const old = p.userData.dish as THREE.Object3D | undefined;
    old?.removeFromParent();
    const parts = Object.keys(this.props).filter((n) => n === `dish_${dish}` || n === `dish_${dish}_top` || (dish === "bread" && n === "dish_cheese"));
    const g = new THREE.Group();
    for (const n of parts) {
      const o = this.props[n].clone(true);
      o.visible = true;
      g.add(o);
    }
    const box = new THREE.Box3().setFromObject(g);
    const c = box.getCenter(new THREE.Vector3());
    g.children.forEach((o) => o.position.sub(new THREE.Vector3(c.x, box.min.y, c.z)));
    const hand = p.bone("hold_r");
    if (hand) {
      g.scale.setScalar(1 / 1.55 / (p.look.width || 1));
      hand.add(g);
    }
    p.userData.dish = g;
  }

  clearDishes(): void {
    for (const p of this.people.values()) {
      (p.userData.dish as THREE.Object3D | undefined)?.removeFromParent();
      p.userData.dish = undefined;
    }
  }

  setMood(id: string, mood: Mood, clip?: string): void {
    const p = this.people.get(id);
    if (!p) return;
    p.setMood(mood);
    if (clip) p.play(clip, 0.2, clip === "arms_up" || clip === "shock");
  }

  say(id: string, secs: number): void {
    this.people.get(id)?.say(secs);
  }

  walk(p: Person, to: THREE.Vector3, face: number, speed = 1.1, then?: () => void): void {
    this.walks = this.walks.filter((w) => w.p !== p);
    p.root.position.y = 0;
    const from = p.root.position.clone();
    const secs = Math.max(0.2, from.distanceTo(to) / speed);
    this.walks.push({ p, from, to, t: 0, secs, face, then });
    p.play("walk", 0.2);
  }

  walking(id: string): boolean {
    const p = this.people.get(id);
    return !!p && this.walks.some((w) => w.p === p);
  }

  step(dt: number): void {
    this.t += dt;
    for (const w of [...this.walks]) {
      w.t += dt;
      const k = Math.min(1, w.t / w.secs);
      w.p.root.position.lerpVectors(w.from, w.to, k);
      const dir = new THREE.Vector3().subVectors(w.to, w.from);
      const want = k < 1 && dir.lengthSq() > 1e-4 ? Math.atan2(dir.x, dir.z) : w.face;
      let d = want - w.p.root.rotation.y;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      w.p.root.rotation.y += d * Math.min(1, dt * 8);
      if (k >= 1) {
        this.walks = this.walks.filter((x) => x !== w);
        w.p.root.rotation.y = w.face;
        w.then?.();
      }
    }
    for (const p of this.people.values()) p.update(dt);
    this.fire.intensity = 1.4 + Math.sin(this.t * 13) * 0.2 + Math.sin(this.t * 7.3) * 0.15;
    this.effect.render(this.scene, this.cam);
  }

  dispose(): void {
    this.renderer.setAnimationLoop(null);
    this.renderer.dispose();
  }
}

export type { Look, Mood };
