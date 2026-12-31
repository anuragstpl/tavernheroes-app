// Renders a game's own 3D cast for its app icon: the subject on a clear background, drawn with the
// same toon colour and ink outline as the game, 1024 px square. make_icon3d.py reads window.__png.
import * as THREE from "three";
import { OutlineEffect } from "three/examples/jsm/effects/OutlineEffect.js";

export const q = new URLSearchParams(location.search);
export const num = (k: string, d: number) => (q.has(k) ? Number(q.get(k)) : d);

export function stage(ink: THREE.Color, cam0: { pos: [number, number, number]; at: [number, number, number]; fov: number }) {
  const canvas = document.createElement("canvas");
  document.body.appendChild(canvas);
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1);
  r.setSize(1024, 1024, false);
  r.setClearColor(0x000000, 0);
  const fx = new OutlineEffect(r, { defaultThickness: num("ink", 0.006), defaultColor: ink.toArray() as [number, number, number] });
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight("#ffffff", "#b8a890", 1.7));
  const key = new THREE.DirectionalLight("#fff4e0", 2.0);
  key.position.set(-2.5, 4, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight("#ffffff", 0.7);
  rim.position.set(3, 3, -3);
  scene.add(rim);
  const cam = new THREE.PerspectiveCamera(num("fov", cam0.fov), 1, 0.05, 50);
  cam.position.set(num("cx", cam0.pos[0]), num("cy", cam0.pos[1]), num("cz", cam0.pos[2]));
  cam.lookAt(num("tx", cam0.at[0]), num("ty", cam0.at[1]), num("tz", cam0.at[2]));
  return {
    scene,
    render() {
      scene.updateMatrixWorld(true);
      if (q.has("mono")) {
        // the monochrome layer: everything white, ink lines kept, so the shape still reads as a drawing
        const white = new THREE.MeshBasicMaterial({ color: "#ffffff" });
        scene.traverse((o) => {
          const m = o as THREE.Mesh;
          if (!m.isMesh) return;
          const old = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material;
          if (old.userData.outlineParameters?.visible === false) return;
          m.material = white;
        });
      }
      fx.render(scene, cam);
      (window as unknown as { __png: string }).__png = canvas.toDataURL("image/png");
    },
  };
}

/** Moves a prop (or a group of them) so it stands on its own base at the origin. */
export function seat(o: THREE.Object3D): THREE.Object3D {
  const box = new THREE.Box3().setFromObject(o);
  const c = box.getCenter(new THREE.Vector3());
  o.position.sub(new THREE.Vector3(c.x, box.min.y, c.z));
  const g = new THREE.Group();
  g.add(o);
  return g;
}
