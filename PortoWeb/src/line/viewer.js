// Abinara-1 project page: the three robots, pulled apart joint by joint with a slider.
// Renders on demand only (slider, rotate buttons, theme), and never while off-screen.
import * as THREE from 'three';
import { loadRobot, loadClip, clipPose, setJoint } from '../robot.js';
import { readTokens, robotMaterials, dressRobot, applyMaterialTokens, environment, disposeTree } from './look.js';
import { bus } from '../pages/common.js';

const LINEUP = [['phynix2', -0.75], ['fiamv1', 0], ['fiammettav2', 0.95]];

/** Mounts the viewer into `box`. Throws (after cleaning up) if WebGL or loading fails. onLost: context lost later. */
export async function mountViewer(box, { onLost } = {}) {
  const stage = box.querySelector('.viewer3d__stage');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  const scene = new THREE.Scene();
  const mats = robotMaterials();
  const observers = [];
  let disposed = false;
  const onTheme = () => { theme(); render(); };

  function dispose() {
    if (disposed) return;
    disposed = true;
    observers.forEach((o) => o.disconnect());
    bus.removeEventListener('theme', onTheme);
    disposeTree(scene);
    Object.values(mats).forEach((m) => m.dispose());
    scene.environment?.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dispose(); onLost?.(); }, { once: true });

  const camera = new THREE.PerspectiveCamera(30, 4 / 3, 0.05, 30);
  const hemi = new THREE.HemisphereLight();
  const key = new THREE.DirectionalLight();
  key.position.set(-2, 4, 3);
  scene.add(hemi, key);
  const turntable = new THREE.Group();
  scene.add(turntable);
  const bodies = [];

  function theme() {
    const t = readTokens();
    applyMaterialTokens(mats, t);
    hemi.color.copy(t['hemi-sky']); hemi.groundColor.copy(t['hemi-ground']);
    hemi.intensity = Math.max(0.6, t['hemi-intensity']);
    key.intensity = Math.max(1.2, t['key-intensity']);
    scene.environmentIntensity = Math.max(0.5, t['env-intensity']);
    renderer.toneMappingExposure = t.exposure;
  }

  let visible = true;
  let queued = false;
  function render() {
    if (disposed || !visible || queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; if (!disposed) renderer.render(scene, camera); });
  }
  function size() {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.set(0.15, 1.25, 4.3);
    camera.lookAt(0.1, 0.3, 0);
    camera.updateProjectionMatrix();
    render();
  }

  try {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.toneMapping = THREE.NeutralToneMapping;
    scene.environment = environment(renderer);
    const loaded = await Promise.all(LINEUP.map(async ([name, x]) => {
      const [robot, clip] = await Promise.all([loadRobot(name), loadClip(`${name}_walk`)]);
      return { robot, clip, x };
    }));
    for (const { robot, clip, x } of loaded) {
      dressRobot(robot, mats, { shadows: false });
      const stand = clipPose(clip, 0);
      for (const [n, j] of Object.entries(robot.joints)) setJoint(j, stand[n] ?? 0);
      robot.body.position.y = clip.frames[0][2];
      robot.root.position.x = x;
      robot.root.rotation.y = -0.5;
      turntable.add(robot.root);
      robot.body.traverse((o) => {
        if (o !== robot.body && o.name && !o.name.startsWith('J') && !o.name.startsWith('G') && o.parent !== robot.body) {
          bodies.push({ node: o, rest: o.position.clone() });
        }
      });
    }
  } catch (err) {
    dispose();
    throw err;
  }

  const explode = box.querySelector('[data-viewer3d-explode]');
  explode.addEventListener('input', () => {
    const k = explode.value / 100;
    for (const b of bodies) b.node.position.copy(b.rest).multiplyScalar(1 + k * 1.6);
    render();
  });
  for (const b of box.querySelectorAll('[data-viewer3d-rot]')) {
    b.addEventListener('click', () => { turntable.rotation.y += Number(b.dataset.viewer3dRot) * (Math.PI / 6); render(); });
  }
  bus.addEventListener('theme', onTheme);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; render(); });
  const ro = new ResizeObserver(size);
  io.observe(stage);
  ro.observe(stage);
  observers.push(io, ro);

  stage.append(canvas);
  theme();
  size();
  return { dispose };
}
