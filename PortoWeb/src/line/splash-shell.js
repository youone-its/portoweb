// Splash shot 1-3 (DESIGN-v2 §3.4): the workshop seen from the street, built from primitives around
// the existing line, so the camera flies through its window straight onto OP 00. Colours come from the
// --splash-* tokens. Everything here is disposed when the splash ends.
import * as THREE from 'three';
import { windowFrame } from '../splash-state.js';
import { disposeTree } from './look.js';

function tokens() {
  const cs = getComputedStyle(document.documentElement);
  const v = (n) => cs.getPropertyValue(`--splash-${n}`).trim();
  return {
    sky: new THREE.Color(v('sky')), wall: new THREE.Color(v('wall')), ground: new THREE.Color(v('ground')),
    window: new THREE.Color(v('window')), groundRough: Number(v('ground-roughness')) || 0.9,
    windowEmissive: Number(v('window-emissive')) || 1, lamp: Number(v('lamp-intensity')) || 0,
  };
}

function textTexture(text, w, h, size) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(0,0,0,0.25)';
  for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 3); // roller-door slats
  g.fillStyle = '#15181C';
  g.font = `600 ${size}px "Martian Mono", ui-monospace, monospace`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, w / 2, h * 0.32);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function cladding() {
  // 64 x 8 corrugation, used as colour variation and bump.
  const c = document.createElement('canvas');
  c.width = 64; c.height = 8;
  const g = c.getContext('2d');
  for (let x = 0; x < 64; x++) {
    const v = 200 + 40 * Math.sin((x / 64) * Math.PI * 8);
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(x, 0, 1, 8);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 1);
  return t;
}

/** Build the shell for a hero pose { pos, target } (arrays). Returns { group, setInside(bool), dispose }. */
export function buildShell(scene, hero) {
  const t = tokens();
  const { h, across, W } = windowFrame(hero);
  const group = new THREE.Group();
  // Local frame: +x along the wall, +z towards the street (-h), origin on the ground under the window.
  group.position.set(W[0], 0, W[2]);
  group.rotation.y = Math.atan2(-h[0], -h[2]);
  const ax = new THREE.Vector3(...across);
  const localX = new THREE.Vector3(1, 0, 0).applyQuaternion(group.quaternion);
  const flip = localX.dot(ax) < 0 ? -1 : 1; // keep the pane offset matching windowFrame's `across`

  const clad = cladding();
  const wallMat = new THREE.MeshStandardMaterial({ color: t.wall, roughness: 0.7, metalness: 0.4, map: clad, bumpMap: clad, bumpScale: 0.6 });
  const roofMat = new THREE.MeshStandardMaterial({ color: t.wall.clone().multiplyScalar(0.7), roughness: 0.6, metalness: 0.5, side: THREE.DoubleSide });
  const box = (w, hh, d, x, y, z, m = wallMat) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), m);
    b.position.set(x, y, z);
    group.add(b);
    return b;
  };
  const WIN_W = 1.6;
  const WIN_H = 1.0;
  const WIN_Y = 2.0;
  const wx = 0;
  // Front wall (12 x 4) with a window opening: four boxes around the hole.
  box(6 - WIN_W / 2, 4, 0.15, -6 + (6 - WIN_W / 2) / 2, 2, 0);
  box(6 - WIN_W / 2, 4, 0.15, 6 - (6 - WIN_W / 2) / 2, 2, 0);
  box(WIN_W, WIN_Y - WIN_H / 2, 0.15, wx, (WIN_Y - WIN_H / 2) / 2, 0);
  box(WIN_W, 4 - (WIN_Y + WIN_H / 2), 0.15, wx, (4 + WIN_Y + WIN_H / 2) / 2, 0);
  // Gable (triangle) above the wall, side walls 8 m deep, two roof planes.
  const gable = new THREE.Shape([new THREE.Vector2(-6, 0), new THREE.Vector2(6, 0), new THREE.Vector2(0, 1.6)]);
  const gMesh = new THREE.Mesh(new THREE.ShapeGeometry(gable), wallMat);
  gMesh.position.set(0, 4, 0.075);
  group.add(gMesh);
  box(0.15, 4, 8, -6, 2, -4);
  box(0.15, 4, 8, 6, 2, -4);
  for (const side of [-1, 1]) {
    const roof = new THREE.Mesh(new THREE.PlaneGeometry(Math.hypot(6, 1.6) + 0.3, 8.4), roofMat);
    roof.position.set(side * 3, 4.8, -4);
    roof.rotation.set(-Math.PI / 2, 0, 0);
    roof.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), side * Math.atan2(1.6, 6) * -1);
    group.add(roof);
  }
  // Window: mullion cross + a faint glowing pane (it blooms in the dark; you can see the line through it).
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x2b2f34, roughness: 0.5 });
  box(WIN_W, 0.05, 0.08, wx, WIN_Y, 0.02, frameMat);
  box(0.05, WIN_H, 0.08, wx, WIN_Y, 0.02, frameMat);
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(WIN_W, WIN_H),
    new THREE.MeshBasicMaterial({ color: t.window.clone().multiplyScalar(t.windowEmissive), transparent: true, opacity: 0.22, depthWrite: false }),
  );
  glass.position.set(wx, WIN_Y, 0.03);
  group.add(glass);
  // Roller door stencilled LINE 01.
  const door = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshStandardMaterial({ map: textTexture('LINE 01', 512, 512, 72), roughness: 0.6, metalness: 0.3, color: t.wall }));
  door.position.set(3.2 * flip, 1.5, 0.09);
  group.add(door);
  // Ground in front of the wall.
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 24), new THREE.MeshStandardMaterial({ color: t.ground, roughness: t.groundRough, metalness: 0.1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0.004, 12.1);
  group.add(ground);
  // Lamp pole on the street (dark: a warm SpotLight, no shadows).
  box(0.08, 4.4, 0.08, -4.4 * flip, 2.2, 5);
  const head = box(0.6, 0.08, 0.2, -4.1 * flip, 4.4, 5);
  head.material = new THREE.MeshBasicMaterial({ color: t.window.clone().multiplyScalar(t.lamp > 0 ? 2 : 0.6) });
  let lamp = null;
  if (t.lamp > 0) {
    lamp = new THREE.SpotLight(0xffb27a, t.lamp, 14, 0.8, 0.6, 2);
    lamp.position.set(-4.1 * flip, 4.3, 5);
    lamp.target.position.set(-1.5 * flip, 0, 1);
    group.add(lamp, lamp.target);
  }
  scene.add(group);

  const savedFog = scene.fog;
  const savedBg = scene.background;
  scene.fog = null;
  scene.background = t.sky;
  let inside = false;
  const glassAt = new THREE.Vector3();
  return {
    group,
    /** Fade the glowing pane as the camera closes in, so the crossing isn't a full-screen colour flash. */
    update(cam) {
      glass.getWorldPosition(glassAt);
      glass.material.opacity = 0.22 * Math.min(1, Math.max(0, (cam.distanceTo(glassAt) - 0.4) / 1.6));
    },
    /** Through the glass: hide the exterior and give the line its own fog and background back. */
    setInside(v) {
      if (v === inside) return;
      inside = v;
      group.visible = !v;
      scene.fog = v ? savedFog : null;
      scene.background = v ? savedBg : t.sky;
    },
    dispose() {
      scene.remove(group);
      disposeTree(group);
      clad.dispose();
      scene.fog = savedFog;
      scene.background = savedBg;
    },
  };
}
