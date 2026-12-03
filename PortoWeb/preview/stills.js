// Dev-only: renders a robot still on a transparent background for tools/stills.py.
// ?robot=fiamv1|phynix2|fiammettav2|line&theme=light|dark
import * as THREE from 'three';
import { loadRobot, loadClip, clipPose, setJoint } from '../src/robot.js';
import { readTokens, robotMaterials, dressRobot, applyMaterialTokens, environment, contactTexture, contactShadow, footprint } from '../src/line/look.js';

const q = new URLSearchParams(location.search);
const which = q.get('robot') || 'fiamv1';
document.documentElement.dataset.theme = q.get('theme') || 'light';
const W = 1200, H = 900;
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping;
document.body.append(renderer.domElement);
const t = readTokens();
renderer.toneMappingExposure = t.exposure;
const scene = new THREE.Scene();
scene.environment = environment(renderer);
scene.environmentIntensity = Math.max(t['env-intensity'], 0.5);
const hemi = new THREE.HemisphereLight(t['hemi-sky'], t['hemi-ground'], Math.max(t['hemi-intensity'], 0.5));
const key = new THREE.DirectionalLight(0xffffff, t['key-intensity'] || 0);
key.position.set(-2, 4, 3);
const lamp = new THREE.SpotLight(t.lamp, t['lamp-intensity'] * 0.5, 8, 0.7, 0.6, 2);
lamp.position.set(0.3, 2.6, 1.2);
const rim = new THREE.DirectionalLight(t.rim, t['rim-intensity'] * 2);
rim.position.set(1, 3, -4);
scene.add(hemi, key, lamp, lamp.target, rim);
const mats = robotMaterials();
applyMaterialTokens(mats, t);
const shadowTex = contactTexture();

const names = which === 'line' ? ['fiamv1', 'phynix2', 'fiammettav2'] : [which];
const xs = { fiamv1: -0.85, phynix2: -0.05, fiammettav2: 0.95 };
const group = new THREE.Group();
scene.add(group);
let maxH = 0;
let span = 0;
for (const n of names) {
  const [r, clip] = await Promise.all([loadRobot(n), loadClip(`${n}_walk`)]);
  dressRobot(r, mats, { shadows: false });
  const stand = clipPose(clip, 0);
  for (const [k, j] of Object.entries(r.joints)) setJoint(j, stand[k] ?? 0);
  r.body.position.y = clip.frames[0][2];
  r.root.updateMatrixWorld(true);
  const fp = footprint(r);
  const sh = contactShadow(shadowTex, fp.w, fp.d);
  sh.material.opacity = t['contact-shadow-opacity'] + 0.15;
  r.root.add(sh);
  if (names.length > 1) r.root.position.x = xs[n];
  group.add(r.root);
  maxH = Math.max(maxH, fp.h);
  span = Math.max(span, fp.w);
}
// 3/4 view, 18 degree elevation, framed to the bounding box.
const box = new THREE.Box3().setFromObject(group);
const c = box.getCenter(new THREE.Vector3());
const size = box.getSize(new THREE.Vector3());
const radius = size.length() / 2;
const cam = new THREE.PerspectiveCamera(28, W / H, 0.01, 50);
const el = THREE.MathUtils.degToRad(18);
const az = THREE.MathUtils.degToRad(names.length > 1 ? 28 : 38);
const dist = radius / Math.sin(THREE.MathUtils.degToRad(28 / 2)) * (names.length > 1 ? 0.62 : 0.68);
cam.position.set(c.x + Math.sin(az) * Math.cos(el) * dist, c.y + Math.sin(el) * dist, c.z + Math.cos(az) * Math.cos(el) * dist);
cam.lookAt(c);
lamp.target.position.copy(c);
renderer.render(scene, cam);
document.title = 'ready';
