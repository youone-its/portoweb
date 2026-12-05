// Scene look, driven entirely by the --scene-* design tokens (single source of truth).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { bodyOf } from '../robot.js';

const COLOR_KEYS = ['bg', 'fog', 'floor', 'floor-code', 'belt', 'belt-slat', 'rail', 'robot-base', 'robot-dark', 'robot-joint', 'robot-accent', 'key', 'lamp', 'hemi-sky', 'hemi-ground', 'rim', 'beacon'];

/** Read every --scene-* token. Colours become THREE.Color, the rest numbers. */
export function readTokens(el = document.documentElement) {
  const cs = getComputedStyle(el);
  const t = {};
  for (const name of cs) {
    if (!name.startsWith('--scene-')) continue;
    const key = name.slice(8);
    const raw = cs.getPropertyValue(name).trim();
    t[key] = COLOR_KEYS.includes(key) ? new THREE.Color(raw) : Number(raw);
  }
  // getComputedStyle iteration doesn't list custom properties in every engine; fall back by name.
  if (!t.bg) {
    for (const key of [...COLOR_KEYS, 'fog-near', 'fog-far', 'fog-density', 'floor-roughness', 'belt-roughness', 'rail-metalness', 'rail-roughness',
      'robot-base-metalness', 'robot-base-roughness', 'robot-dark-metalness', 'robot-dark-roughness', 'robot-joint-metalness', 'robot-joint-roughness',
      'robot-accent-metalness', 'robot-accent-roughness', 'bloom', 'haze', 'beam',
      'spark-intensity', 'spark-count', 'spark-life', 'flash', 'shake', 'bloom-threshold',
      'env-intensity', 'key-intensity', 'lamp-intensity', 'hemi-intensity', 'rim-intensity', 'contact-shadow-opacity', 'beacon-emissive', 'exposure']) {
      const raw = cs.getPropertyValue(`--scene-${key}`).trim();
      t[key] = COLOR_KEYS.includes(key) ? new THREE.Color(raw) : Number(raw);
    }
  }
  return t;
}

const KINDS = ['base', 'dark', 'joint', 'accent'];
/** The shared robot materials. Updated in place on theme change. */
export function robotMaterials() {
  return Object.fromEntries(KINDS.map((k) => [k, new THREE.MeshStandardMaterial({ name: `robot-${k}` })]));
}

// DESIGN 3.3 + BRIEF §10 A3: hands = accent; servo housings (coxa, femur mounts) = joint caps
// (orange in light mode, dark in dark mode); the CAD's own dark parts = dark.
const HAND = /^(grip_1|grip2|gripper_5|gripper6_link|gripper_kanan_link|gripper_kiri_link)$/;
const JOINT = /coxa|femurfix/;

export function classify(mesh) {
  const body = bodyOf(mesh);
  if (HAND.test(body)) return 'accent';
  if (JOINT.test(body)) return 'joint';
  const c = mesh.material?.color;
  if (c && c.r + c.g + c.b < 0.9) return 'dark'; // e.g. FiammettaV2's 0.2-grey parts
  return 'base';
}

export function dressRobot(robot, mats, { shadows = true } = {}) {
  robot.body.traverse((o) => {
    if (!o.isMesh) return;
    const kind = classify(o);
    o.material.dispose?.();
    o.material = mats[kind];
    o.castShadow = shadows;
    o.receiveShadow = false;
  });
}

export function applyMaterialTokens(mats, t) {
  for (const k of KINDS) {
    const m = mats[k];
    m.color.copy(t[`robot-${k}`]);
    m.metalness = t[`robot-${k}-metalness`];
    m.roughness = t[`robot-${k}-roughness`];
  }
}

/** Interpolate every numeric/colour token from a to b. */
export function mixTokens(a, b, k) {
  if (!a) return b;
  const out = {};
  for (const key in b) {
    const x = a[key];
    const y = b[key];
    out[key] = y?.isColor ? x.clone().lerp(y, k) : (x ?? y) + ((y ?? 0) - (x ?? y)) * k;
  }
  return out;
}

/** PMREM room environment (built into three.js, no HDR download). */
export function environment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  return tex;
}

/** Soft radial texture for contact shadows under robots. */
export function contactTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(0,0,0,1)');
  grad.addColorStop(0.5, 'rgba(0,0,0,0.5)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function contactShadow(tex, w, d) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.35 }),
  );
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = 1;
  return m;
}

/** Robot footprint (x/z extent) for its contact shadow. */
export function footprint(robot) {
  const box = new THREE.Box3().setFromObject(robot.body);
  const size = box.getSize(new THREE.Vector3());
  return { w: size.x * 1.3, d: size.z * 1.3, h: size.y };
}

/** Free GPU resources of everything under `root` (geometries, materials and their textures). */
export function disposeTree(root) {
  const mats = new Set();
  root.traverse((o) => {
    o.geometry?.dispose();
    for (const m of [].concat(o.material || [])) mats.add(m);
  });
  for (const m of mats) {
    for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
    m.dispose();
  }
}
