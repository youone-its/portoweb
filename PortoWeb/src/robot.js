// Loads a converted robot (GLB + joints.json) and plays recorded or procedural motion clips on it.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

// three r187 bundles its Draco decoder (content-hashed URLs); preload() warms the same URLs.
const draco = new DRACOLoader();
const loader = new GLTFLoader().setDRACOLoader(draco);
const json = new Map(); // url -> parsed JSON, filled by preload()

// ---------- Byte-counted preloading (drives the honest boot counter) ----------

// Fetch with progress. Binary/text results go into THREE.Cache so the three.js loaders
// (GLTFLoader, DRACOLoader's decoder fetch) reuse them instead of downloading again.
async function fetchTracked(url, as, onBytes) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const total = Number(res.headers.get('content-length')) || 0;
  const chunks = [];
  let got = 0;
  if (res.body) {
    const reader = res.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      got += value.length;
      onBytes?.(got, total);
    }
  }
  const buf = new Uint8Array(got);
  let o = 0;
  for (const c of chunks) { buf.set(c, o); o += c.length; }
  if (as === 'json') { json.set(url, JSON.parse(new TextDecoder().decode(buf))); return got; }
  THREE.Cache.enabled = true;
  THREE.Cache.add(`file:${url}`, as === 'text' ? new TextDecoder().decode(buf) : buf.buffer);
  return got;
}

/**
 * Preload a set of files and report progress. items: [{url, as: 'arraybuffer'|'text'|'json', label, size}]
 * `size` is the expected byte count used for the percentage before the server reports it.
 */
export async function preload(items, { onProgress, onItem } = {}) {
  const got = new Map();
  const total = () => items.reduce((s, it) => s + (it.size || 0), 0);
  const report = () => onProgress?.([...got.values()].reduce((a, b) => a + b, 0) / total());
  await Promise.all(items.map(async (it) => {
    const bytes = await fetchTracked(it.url, it.as, (n, t) => {
      if (t && !it.sized) { it.size = t; it.sized = true; }
      got.set(it.url, n);
      report();
    });
    got.set(it.url, bytes);
    report();
    onItem?.(it, bytes);
  }));
}

export const dracoFiles = [
  { url: draco.decoderPaths.js, as: 'text', label: 'draco wrapper', size: 58456 },
  { url: draco.decoderPaths.wasm, as: 'arraybuffer', label: 'draco decoder', size: 192420 },
];
export const robotFiles = (name, size) => [
  { url: `/models/${name}.opt.glb`, as: 'arraybuffer', label: `${name}.opt.glb`, size },
  { url: `/models/${name}.joints.json`, as: 'json', label: `${name}.joints.json`, size: 4000 },
  { url: `/motion/${name}_walk.json`, as: 'json', label: `${name}_walk.json`, size: 6000 },
];

const getJSON = async (url) => json.get(url) ?? fetch(url).then((r) => {
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r.json();
});

// ---------- Loading ----------

export async function loadRobot(name) {
  const url = `/models/${name}.opt.glb`;
  const [gltf, meta] = await Promise.all([
    loader.loadAsync(url),
    getJSON(`/models/${name}.joints.json`),
  ]);
  THREE.Cache.remove(`file:${url}`); // parsed; free the bytes
  // MuJoCo is Z-up; three.js is Y-up. The outer group is what the page positions.
  const root = new THREE.Group();
  const body = gltf.scene;
  body.rotation.x = -Math.PI / 2;
  root.add(body);

  const joints = {};
  for (const j of meta.joints) {
    const node = body.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(j.node));
    if (node) joints[j.name] = { node, axis: new THREE.Vector3(...j.axis).normalize(), angle: 0 };
  }
  return { name, root, body, joints, meta };
}

export async function loadClip(name) {
  const clip = await getJSON(`/motion/${name}.json`);
  clip.duration = clip.frames.length / clip.fps;
  return clip;
}

const qa = new THREE.Quaternion();
const qb = new THREE.Quaternion();
const ZUP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);

// Pose the robot at time t (seconds). `treadmill` keeps it in place so the floor can move instead.
export function applyClip(robot, clip, t, { treadmill = true } = {}) {
  const { frames, layout } = clip;
  const f = ((t * clip.fps) % frames.length + frames.length) % frames.length;
  const i = Math.floor(f);
  const a = frames[i];
  const b = frames[(i + 1) % frames.length];
  const k = f - i;
  const lerp = (n) => a[n] + (b[n] - a[n]) * k;

  // Root: height and orientation always; x/y only when not on the treadmill.
  const p = robot.body.position;
  p.set(treadmill ? 0 : lerp(0), lerp(2), treadmill ? 0 : -lerp(1));
  qa.set(a[4], a[5], a[6], a[3]);
  qb.set(b[4], b[5], b[6], b[3]);
  robot.body.quaternion.slerpQuaternions(qa, qb, k).premultiply(ZUP);

  for (let n = 7; n < layout.length; n++) {
    const j = robot.joints[layout[n]];
    if (j) setJoint(j, lerp(n));
  }
}

export function setJoint(j, angle) {
  j.angle = angle;
  j.node.quaternion.setFromAxisAngle(j.axis, angle);
}

/** Joint angles of one clip frame, keyed by joint name. */
export function clipPose(clip, frame = 0) {
  const out = {};
  clip.layout.forEach((name, n) => { if (n >= 7) out[name] = clip.frames[frame][n]; });
  return out;
}

// ---------- Site helpers ----------

/** Nearest named MuJoCo body above a mesh (skips J:* pivot nodes and G:* geoms). */
export function bodyOf(obj) {
  for (let o = obj.parent; o; o = o.parent) {
    if (o.name && !o.name.startsWith('J') && !o.name.startsWith('G')) return o.name;
  }
  return '';
}

/** Body node by MuJoCo name. */
export const part = (robot, name) => robot.body.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(name));

/**
 * Stance foot speed (m/s) of a treadmill clip: the stride (x range of the lowest point
 * of one foot over the cycle) covered in the half period the foot is on the ground.
 * Belt speed must equal this for the feet not to skate.
 */
export function strideSpeed(robot, clip, tibiaName) {
  const tibia = part(robot, tibiaName);
  if (!tibia) return 0;
  robot.root.updateMatrixWorld(true);
  applyClip(robot, clip, 0);
  robot.root.updateMatrixWorld(true);
  // Lowest vertex of the shin = the foot.
  let foot = null;
  let minY = Infinity;
  const v = new THREE.Vector3();
  tibia.traverse((m) => {
    if (!m.isMesh) return;
    const pos = m.geometry.attributes.position;
    for (let i = 0; i < pos.count; i += 7) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      if (v.y < minY) { minY = v.y; foot = tibia.worldToLocal(v.clone()); }
    }
  });
  if (!foot) return 0;
  let lo = Infinity;
  let hi = -Infinity;
  for (let f = 0; f < clip.frames.length; f++) {
    applyClip(robot, clip, f / clip.fps);
    robot.root.updateMatrixWorld(true);
    const x = tibia.localToWorld(foot.clone()).x - robot.root.position.x;
    lo = Math.min(lo, x);
    hi = Math.max(hi, x);
  }
  return (2 * (hi - lo)) / clip.duration;
}
