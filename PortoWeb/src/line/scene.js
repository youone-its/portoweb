// The assembly line (home page). Every scroll-linked state is a pure function of the line
// position `s` (station index + progress, see placement.js); only the belt, gaits and arm
// follow use time. The loop sleeps when nothing changes.
import * as THREE from 'three';
import { loadRobot, loadClip, applyClip, clipPose, setJoint, part, strideSpeed, preload, dracoFiles, robotFiles } from '../robot.js';
import { readTokens, robotMaterials, dressRobot, applyMaterialTokens, mixTokens, environment, contactTexture, contactShadow, footprint, disposeTree } from './look.js';
import { clamp01, lerp, smoothstep, span, damp, stationAt, assembly } from './timeline.js';
import { placement, showcase, groundY, BELT_Y, LINE_TO, STATION_X, GATE_X } from './placement.js';
import { lockState } from './shift.js';
import { createEffects } from './effects.js';
import { splashPath } from '../splash-state.js';
import { buildShell } from './splash-shell.js';
import { solveCCD, makeChain } from './ik.js';

const BELT_W = 1.1;
const LINE_FROM = -5;
const BELT_SPEED = 0.15; // m/s during the test run; each gait's playback rate is scaled to match
const HOOK_Y = 0.9;
const GANTRY_H = 1.35;
const SEAT_LIFT = 0.25; // m, parts fly in from above
const SEAT_TWIST = THREE.MathUtils.degToRad(25);
const GZ = BELT_W / 2 + 0.3; // gantry post offset
const TEST_FOCUS_X = 15.1;
// Token intensities are in legacy (non-physical) units; three.js lights are physical since r155.
const LIGHT_UNITS = Math.PI * 0.6;
const AWAKE_MS = 1500; // keep updating this long after the last change so damping can settle
const POINTER_AWAKE_MS = 4000; // covers the 2 s idle + return-to-rest of the cursor follow
const BLACK = new THREE.Color(0);
const WHITE = new THREE.Color(1, 1, 1);

const CAST = {
  fiamv1: {
    size: 685636, tibia: 'fl_tibia_link',
    parts: ['fl', 'fr', 'hl', 'hr'].flatMap((l) => [`${l}_coxa_link`, `${l}_femurfix_link`, `${l}_tibia_link`]),
  },
  phynix2: {
    size: 129832, tibia: 'lf_tibia_link',
    parts: ['lf_coxa_link', 'rf_coxa_link', 'lc_coxa_link', 'rc_coxa_link', 'coxa_link', 'rr_coxa_link', 'gripper_0'],
    arm: ['gripper_joint_0', 'gripper_joint_1', 'gripper_joint_2', 'gripper_joint_3', 'gripper_joint_4', 'gripper_joint_5'],
    hand: 'gripper_5', reach: 0.3,
  },
  fiammettav2: {
    size: 1006272, tibia: 'fl_tibia_link',
    arm: ['gripper1_joint', 'gripper2_joint', 'gripper3_joint', 'gripper4_joint', 'gripper5_joint', 'gripper6_joint'],
    hand: 'gripper6_link', reach: 0.7,
  },
};

// Camera keys per station: [position, target] at station progress p.
function stationPose(i, p, out) {
  const P = out.pos;
  const T = out.target;
  switch (i) {
    case 0: P.set(-3.6, 2.1, 4.6); T.set(3.2, 0.35, 0); break;
    case 1: P.set(4.75, 1.2, 1.95); T.set(3, 0.4, 0); break;
    case 2: {
      const a = THREE.MathUtils.degToRad(lerp(20, 60, smoothstep(span(p, 0.2, 1))));
      P.set(7 + Math.cos(a) * 1.55, 1.05, Math.sin(a) * 1.55);
      T.set(7, 0.42, 0);
      break;
    }
    case 3: P.set(13.7, 1.6, 2.9); T.set(11.2, 0.72, 0); break;
    case 4: P.set(TEST_FOCUS_X, 1.0, 2.9); T.set(TEST_FOCUS_X, 0.48, 0); break;
    default: P.set(22.8, 0.75, -2.6); T.set(18.2, 0.5, 0);
  }
  return out;
}

export async function createLine({ host, state, tier, onProgress, onLog, onEvent, onLost, onCallouts }) {
  const renderer = new THREE.WebGLRenderer({ antialias: !tier.mobile, powerPreference: 'high-performance' });
  const canvas = renderer.domElement;
  let dprCap = tier.mobile ? 1.5 : 2;
  renderer.setPixelRatio(Math.min(devicePixelRatio, dprCap));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(tier.mobile ? 42 : 34, 1, 0.05, 80);
  let disposed = false;
  let running = false;

  // ---------- Set ----------
  const mats = robotMaterials();
  const floorMat = new THREE.MeshStandardMaterial();
  const railMat = new THREE.MeshStandardMaterial();
  const codeMat = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false });
  const beaconMat = new THREE.MeshStandardMaterial({ emissive: 0x000000 });
  const beltCanvas = document.createElement('canvas');
  beltCanvas.width = 8; beltCanvas.height = 64;
  const beltTex = new THREE.CanvasTexture(beltCanvas);
  beltTex.wrapS = beltTex.wrapT = THREE.RepeatWrapping;
  beltTex.colorSpace = THREE.SRGBColorSpace;
  const SLAT = 0.18; // m between slat lines
  beltTex.repeat.set((LINE_TO - LINE_FROM) / SLAT, 1);
  beltTex.rotation = Math.PI / 2;
  beltTex.center.set(0.5, 0.5);
  const beltMat = new THREE.MeshStandardMaterial({ map: beltTex });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 30), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.x = 8;
  floor.receiveShadow = true;
  scene.add(floor);

  const beltLen = LINE_TO - LINE_FROM;
  const beltMid = (LINE_FROM + LINE_TO) / 2;
  const bed = new THREE.Mesh(new THREE.BoxGeometry(beltLen, BELT_Y - 0.01, BELT_W + 0.08), railMat);
  bed.position.set(beltMid, (BELT_Y - 0.01) / 2, 0);
  bed.receiveShadow = true;
  scene.add(bed);
  const belt = new THREE.Mesh(new THREE.PlaneGeometry(beltLen, BELT_W), beltMat);
  belt.rotation.x = -Math.PI / 2;
  belt.position.set(beltMid, BELT_Y, 0);
  belt.receiveShadow = true;
  scene.add(belt);
  for (const z of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(beltLen, 0.07, 0.05), railMat);
    rail.position.set(beltMid, BELT_Y + 0.02, z * (BELT_W / 2 + 0.025));
    rail.castShadow = rail.receiveShadow = true;
    scene.add(rail);
  }
  for (const x of [LINE_FROM, LINE_TO]) {
    const roller = new THREE.Mesh(new THREE.CylinderGeometry(BELT_Y / 2, BELT_Y / 2, BELT_W + 0.1, 24), railMat);
    roller.rotation.x = Math.PI / 2;
    roller.position.set(x, BELT_Y / 2, 0);
    scene.add(roller);
  }

  // Gantries, beacons, painted floor codes (decorative; duplicated in the DOM).
  const beacons = [];
  const codeMeshes = [];
  const box = (w, h, d, m = railMat) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.castShadow = true; return b; };
  STATION_X.forEach((x, i) => {
    const g = new THREE.Group();
    g.position.x = x;
    if (i > 0) {
      for (const z of [-GZ, GZ]) { const post = box(0.05, GANTRY_H, 0.05); post.position.set(0, GANTRY_H / 2, z); g.add(post); }
      const beam = box(0.06, 0.06, GZ * 2 + 0.05); beam.position.set(0, GANTRY_H, 0); g.add(beam);
      const beacon = box(0.06, 0.04, 0.06, beaconMat.clone()); beacon.position.set(0, GANTRY_H + 0.05, GZ); g.add(beacon);
      beacons[i] = beacon;
    }
    const code = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.32), codeMat.clone());
    code.material.map = codeTexture(`OP ${String(i * 10).padStart(2, '0')}`);
    code.rotation.x = -Math.PI / 2;
    code.position.set(0, 0.002, BELT_W / 2 + 0.75);
    g.add(code);
    codeMeshes.push(code);
    scene.add(g);
  });
  // OP 10 hook, OP 20 parts rack, OP 30 work-order tag rack, OP 50 gate.
  const hook = box(0.015, 0.12, 0.015); hook.position.set(STATION_X[1], GANTRY_H - 0.08, 0); scene.add(hook);
  for (let k = 0; k < 3; k++) {
    const shelf = box(0.9, 0.03, 0.35); shelf.position.set(STATION_X[2] - 0.2, 0.3 + k * 0.32, -(GZ + 0.45)); scene.add(shelf);
    for (let j = 0; j < 3; j++) { const bin = box(0.22, 0.12, 0.25); bin.position.set(STATION_X[2] - 0.5 + j * 0.3, 0.38 + k * 0.32, -(GZ + 0.45)); scene.add(bin); }
  }
  const tagRack = new THREE.Group();
  tagRack.position.set(STATION_X[3] + 0.75, 0, -0.95);
  { const post = box(0.04, 1.25, 0.04); post.position.y = 0.625; tagRack.add(post); }
  const rackTags = [];
  const tagMeshes = [];
  for (let k = 0; k < 6; k++) {
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.1), new THREE.MeshStandardMaterial({ map: codeTexture(`WO-0${k + 1}`, true), roughness: 0.8 }));
    tag.position.set(-0.12 + (k % 2) * 0.24, 1.2 - Math.floor(k / 2) * 0.15, 0.03);
    tag.rotation.y = -0.3;
    tagRack.add(tag);
    rackTags.push(tag);
    tagMeshes.push(tag);
  }
  scene.add(tagRack);
  const gate = box(0.06, 0.6, BELT_W + 0.1); gate.position.set(GATE_X, BELT_Y + 0.3, 0); scene.add(gate);

  // ---------- Lights ----------
  const hemi = new THREE.HemisphereLight();
  scene.add(hemi);
  const key = new THREE.DirectionalLight();
  key.castShadow = true;
  key.shadow.mapSize.setScalar(tier.mobile ? 512 : 1024);
  Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 0.5, far: 14 });
  key.shadow.bias = -0.0005;
  scene.add(key, key.target);
  const lamp = new THREE.SpotLight(0xffffff, 0, 6, THREE.MathUtils.degToRad(34), 0.6, 2);
  lamp.castShadow = true;
  lamp.shadow.mapSize.setScalar(tier.mobile ? 512 : 1024);
  lamp.shadow.bias = -0.0005;
  scene.add(lamp, lamp.target);
  const rim = new THREE.DirectionalLight();
  scene.add(rim, rim.target);
  const contactTex = contactTexture();
  const effects = createEffects({ scene, tier });
  let bloom = null; // post.js, loaded at boot only if tier.bloom
  const fogLinear = new THREE.Fog(0xffffff, 1, 2);
  const fogExp = new THREE.FogExp2(0xffffff, 0);

  // ---------- Theme ----------
  let tok = null;
  let tween = null;
  const tagTint = new THREE.Color();
  const robots = {};
  let dirty = true;
  function applyTokens(t) {
    tok = t;
    scene.background = t.bg;
    if (t['fog-density'] > 0) { fogExp.color.copy(t.fog); fogExp.density = t['fog-density']; scene.fog = fogExp; }
    else { fogLinear.color.copy(t.fog); fogLinear.near = t['fog-near']; fogLinear.far = t['fog-far']; scene.fog = fogLinear; }
    renderer.toneMappingExposure = t.exposure;
    scene.environmentIntensity = t['env-intensity'];
    applyMaterialTokens(mats, t);
    floorMat.color.copy(t.floor); floorMat.roughness = t['floor-roughness']; floorMat.metalness = 0;
    railMat.color.copy(t.rail); railMat.metalness = t['rail-metalness']; railMat.roughness = t['rail-roughness'];
    beltMat.roughness = t['belt-roughness'];
    const g = beltCanvas.getContext('2d');
    g.fillStyle = `#${t.belt.getHexString()}`; g.fillRect(0, 0, 8, 64);
    g.fillStyle = `#${t['belt-slat'].getHexString()}`; g.fillRect(0, 0, 8, 6);
    beltTex.needsUpdate = true;
    tagTint.copy(t.bg).lerp(WHITE, 0.6);
    for (const m of codeMeshes) m.material.color.copy(t['floor-code']);
    for (const m of tagMeshes) m.material.color.copy(tagTint);
    hemi.color.copy(t['hemi-sky']); hemi.groundColor.copy(t['hemi-ground']); hemi.intensity = t['hemi-intensity'] * LIGHT_UNITS;
    key.color.copy(t.key);
    lamp.color.copy(t.lamp);
    rim.color.copy(t.rim); rim.intensity = tier.mobile ? 0 : t['rim-intensity'] * LIGHT_UNITS;
    for (const r of Object.values(robots)) if (r.shadow) r.shadow.material.opacity = t['contact-shadow-opacity'];
    beaconMat.color.copy(t.beacon);
    effects.setTokens(t);
    bloom?.setLook(t.bloom, t['bloom-threshold'], t.bg.r + t.bg.g + t.bg.b > 1.5);
    dirty = true;
  }
  function setTheme() {
    const to = readTokens();
    if (!tok || state.reduced) { applyTokens(to); wake(); return; }
    tween = { from: tok, to, t0: performance.now(), dur: 600 };
    wake();
  }

  // ---------- Robots ----------
  const loading = {};
  async function loadCast(name) {
    const cfg = CAST[name];
    await preload(robotFiles(name, cfg.size));
    const [robot, clip] = await Promise.all([loadRobot(name), loadClip(`${name}_walk`)]);
    if (disposed) { disposeTree(robot.root); return null; }
    dressRobot(robot, mats, { shadows: true });
    robot.cfg = cfg;
    robot.clip = clip;
    robot.stand = clipPose(clip, 0);
    robot.standZ = clip.frames[0][2];
    robot.speed = strideSpeed(robot, clip, cfg.tibia) || 0.1;
    // Rest pose (all joints 0): lift so the lowest point touches the belt.
    for (const j of Object.values(robot.joints)) setJoint(j, 0);
    robot.body.position.set(0, 0, 0);
    robot.body.quaternion.copy(ZUPQ);
    robot.root.updateMatrixWorld(true);
    robot.restZ = -new THREE.Box3().setFromObject(robot.body).min.y;
    robot.parts = (cfg.parts || []).map((n) => makePart(robot, n)).filter(Boolean);
    if (cfg.arm) {
      robot.chain = makeChain(robot, cfg.arm, robot.stand, 1.6);
      robot.hand = part(robot, cfg.hand);
      robot.armSolved = cfg.arm.map((n) => robot.stand[n] ?? 0);
      robot.aim = new THREE.Vector3();
      robot.lastAim = new THREE.Vector3(Infinity, 0, 0);
      robot.tgt = new THREE.Vector3();
      robot.aimReady = false;
    }
    applyStand(robot, 1);
    const fp = footprint(robot);
    robot.shadow = contactShadow(contactTex, fp.w, fp.d);
    robot.shadow.material.opacity = tok['contact-shadow-opacity'];
    robot.shadow.position.y = 0.003;
    robot.root.add(robot.shadow);
    robot.root.visible = false;
    robot.gaitT = 0;
    scene.add(robot.root);
    robots[name] = robot;
    if (name === 'fiammettav2') attachHeldTag(robot);
    wake();
    return robot;
  }
  // A failed load is forgotten after 10 s so a later visit to that station can retry.
  function ensure(name) {
    loading[name] ??= loadCast(name).catch((err) => {
      setTimeout(() => { delete loading[name]; }, 10000);
      throw err;
    });
    return loading[name];
  }
  const prefetch = (name) => {
    if (!loading[name]) ensure(name).catch((err) => console.warn(`${name} failed to load; the line continues without it.`, err));
  };

  function makePart(robot, name) {
    const node = part(robot, name);
    if (!node) return null;
    const jChild = node.children.find((c) => c.name.startsWith('J'));
    const joint = jChild && robot.joints[jChild.name.slice(1)];
    return { node, pos: node.position.clone(), quat: node.quaternion.clone(), axis: joint ? joint.axis.clone() : new THREE.Vector3(0, 0, 1) };
  }

  const up = new THREE.Vector3();
  const pq = new THREE.Quaternion();
  const tq = new THREE.Quaternion();
  function applyPart(pt, f, visible) {
    pt.node.visible = visible;
    if (f <= 0.0001) { pt.node.position.copy(pt.pos); pt.node.quaternion.copy(pt.quat); return; }
    pt.node.parent.getWorldQuaternion(pq);
    up.set(0, 1, 0).applyQuaternion(pq.invert());
    pt.node.position.copy(pt.pos).addScaledVector(up, SEAT_LIFT * f);
    pt.node.quaternion.copy(pt.quat).multiply(tq.setFromAxisAngle(pt.axis, SEAT_TWIST * f));
  }

  const ZUPQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  function applyStand(robot, k) {
    for (const [name, j] of Object.entries(robot.joints)) setJoint(j, (robot.stand[name] ?? 0) * k);
    robot.body.position.set(0, lerp(robot.restZ, robot.standZ, k), 0);
    robot.body.quaternion.copy(ZUPQ);
  }

  // Held work-order tag in FiammettaV2's gripper.
  let heldTag = null;
  let heldWO = -1;
  let litWO = -2;
  const tagTextures = [];
  function attachHeldTag(robot) {
    for (let k = 0; k < 6; k++) tagTextures.push(codeTexture(`WO-0${k + 1}`, true));
    heldTag = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.085), new THREE.MeshStandardMaterial({ map: tagTextures[0], side: THREE.DoubleSide, roughness: 0.8 }));
    heldTag.material.color.copy(tagTint);
    tagMeshes.push(heldTag);
    heldTag.position.set(0.12, 0, -0.03);
    heldTag.rotation.set(Math.PI / 2, 0, 0);
    robot.hand.add(heldTag);
  }

  // ---------- Arm ----------
  const pose = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
  const prev = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane();
  const tmp = new THREE.Vector3();
  const base = new THREE.Vector3();
  const hit = new THREE.Vector3();

  // Writes the arm target (world) into robot.tgt. mode: 'present' | 'follow' | { tag }.
  function armTarget(robot, mode) {
    const out = robot.tgt;
    robot.chain[0].joint.node.getWorldPosition(base);
    if (typeof mode === 'object') return rackTags[mode.tag].getWorldPosition(out);
    if (mode === 'follow' && state.pointer) {
      ray.setFromCamera(state.pointer, camera);
      camera.getWorldDirection(tmp);
      plane.setFromNormalAndCoplanarPoint(tmp.negate(), base);
      if (ray.ray.intersectPlane(plane, hit)) {
        hit.sub(base);
        hit.y = Math.max(hit.y, -0.05);
        hit.setLength(Math.min(hit.length(), robot.cfg.reach * 0.9));
        return out.copy(hit).add(base);
      }
    }
    const r = robot.cfg.reach;
    return out.set(base.x + r * 0.55, base.y + r * 0.45, base.z + r * 0.35);
  }

  function driveArm(robot, mode, k, dt) {
    if (!robot.chain) return;
    const rest = (n) => robot.stand[robot.cfg.arm[n]] ?? 0;
    if (k <= 0) { robot.chain.forEach((c, n) => setJoint(c.joint, rest(n))); return; }
    const target = armTarget(robot, mode);
    if (!robot.aimReady) { robot.aim.copy(target); robot.aimReady = true; }
    const lambda = typeof mode === 'object' ? 12 : 6;
    robot.aim.set(damp(robot.aim.x, target.x, lambda, dt), damp(robot.aim.y, target.y, lambda, dt), damp(robot.aim.z, target.z, lambda, dt));
    // Solve only when the aim point moved; otherwise reuse the last solution.
    if (robot.aim.distanceToSquared(robot.lastAim) > 1e-10) {
      robot.chain.forEach((c, n) => setJoint(c.joint, robot.armSolved[n]));
      solveCCD(robot.chain, robot.hand, robot.aim, { root: robot.root, iterations: 4 });
      robot.chain.forEach((c, n) => { robot.armSolved[n] = c.joint.angle; });
      robot.lastAim.copy(robot.aim);
      dirty = true;
    }
    robot.chain.forEach((c, n) => setJoint(c.joint, lerp(rest(n), robot.armSolved[n], k)));
  }

  // ---------- Per-frame line state ----------
  let sSmooth = state.s;
  let cutStation = -1;
  let beltTime = 0;
  let powered = 0; // 0..1 power-on ramp after boot
  let poweredOn = false;
  let gateOpened = false;
  let noShadows = false;
  let lastPointerMove = -1e9;
  let shell = null; // splash exterior (only while the splash runs)
  const lockedPrev = {};
  const heroPose = () => {
    const p = stationPose(0, 0, { pos: new THREE.Vector3(), target: new THREE.Vector3() });
    if (tier.mobile && !tier.wide) p.pos.sub(p.target).multiplyScalar(1.55).add(p.target);
    return { pos: p.pos.toArray(), target: p.target.toArray() };
  };
  let lampK = 0;
  const weldAt = new THREE.Vector3();
  const seatedPrev = new Map();
  const mobileOnly = (name) => tier.mobile && !tier.wide && state.logRobot != null && ['fiamv1', 'phynix2', 'fiammettav2'][state.logRobot % 3] !== name;

  function cameraAt(s) {
    const { i, p } = stationAt(s);
    if (state.reduced) stationPose(i, 1, pose);
    else {
      stationPose(i, Math.max(p, 0.2), pose);
      if (i > 0 && p < 0.2) {
        stationPose(i - 1, 1, prev);
        const k = smoothstep(p / 0.2);
        pose.pos.lerpVectors(prev.pos, pose.pos, k);
        pose.target.lerpVectors(prev.target, pose.target, k);
      }
    }
    // Phones: the viewing window is short and narrow, so pull the camera back.
    if (tier.mobile && !tier.wide) pose.pos.sub(pose.target).multiplyScalar(1.55).add(pose.target);
    return pose;
  }

  const easeDrop = (t) => {
    // Lowering with a servo seat at the end (the final 15 % eases in the last 3 %).
    t = clamp01(t);
    return t < 0.85 ? smoothstep(t / 0.85) * 0.97 : 0.97 + 0.03 * Math.sin(((t - 0.85) / 0.15) * Math.PI * 0.5);
  };

  // Footfall ticks: two contact groups per gait cycle (tripod / trot).
  function footfall(r, dtClip) {
    const half = r.clip.duration / 2;
    if (Math.floor((r.gaitT - dtClip) / half) !== Math.floor(r.gaitT / half)) onEvent?.('footfall');
  }

  /** Time-based animation is running (belt crawl, test-run gaits). */
  const continuous = (s) => !state.paused && !state.reduced && poweredOn && ((s >= 4.25 && s < 5) || s < 1);

  function update(dt, now) {
    const animate = !state.paused && !state.reduced;
    const target = state.s;
    const prevS = sSmooth;
    sSmooth = state.reduced ? target : damp(sSmooth, target, 10, dt);
    if (Math.abs(sSmooth - target) < 1e-4) sSmooth = target;
    if (sSmooth !== prevS) dirty = true;
    const s = sSmooth;
    const { i, p } = stationAt(s);
    const R = state.reduced;

    // Lazy loading ahead of the visitor.
    if (s >= 1.3) prefetch('phynix2');
    if (s >= 2.3) prefetch('fiammettav2');

    // Power-on ramp (M2) and the belt.
    if (poweredOn && powered < 1) { powered = R ? 1 : Math.min(1, powered + dt / 0.3); dirty = true; }
    const beltScrub = 2.5 * smoothstep(span(s, 3, 3.15)) + (15.85 - STATION_X[3]) * smoothstep(span(s, 4, 4.25));
    const testing = s >= 4.25 && s < 5;
    if (continuous(s)) { beltTime += dt * (testing ? BELT_SPEED : BELT_SPEED * 0.2); dirty = true; }
    beltTex.offset.y = -(beltScrub - beltTime) / SLAT;

    const pointerActive = animate && state.pointer && now / 1000 - lastPointerMove < 2;

    for (const [name, r] of Object.entries(robots)) {
      const pl = placement(name, s, R);
      r.root.visible = pl.visible;
      if (!pl.visible) continue;
      r.root.position.set(pl.x, BELT_Y, 0);
      r.root.rotation.set(0, 0, 0);
      let armMode = 'present';
      let armK = 0;

      switch (pl.phase) {
        case 'hook':
          // Fiamv1's bare chassis waits on the OP 10 hook.
          applyStand(r, 0);
          r.root.updateMatrixWorld(true);
          r.parts.forEach((pt) => applyPart(pt, 1, false));
          r.root.position.y = BELT_Y + HOOK_Y;
          break;
        case 'assembly': {
          const pp = pl.p;
          const isF = name === 'fiamv1';
          const drop = isF ? easeDrop(span(pp, 0.1, 0.3)) : easeDrop(span(pp, 0, 0.1));
          const [a0, a1, s0, s1] = isF ? [0.3, 0.8, 0.8, 0.95] : [0.1, 0.8, 0.8, 0.9];
          applyStand(r, smoothstep(span(pp, s0, s1)));
          r.root.position.y = BELT_Y + (isF ? HOOK_Y : 0.6) * (1 - drop);
          r.root.updateMatrixWorld(true);
          const asm = assembly(pp, r.parts.length, a0, a1);
          asm.parts.forEach((st, k) => {
            applyPart(r.parts[k], st.f, st.visible);
            const seated = st.t >= 1;
            if (seated && seatedPrev.get(r.parts[k]) === false && target > prevS) {
              onEvent?.('seat');
              if (animate) { effects.weld(r.parts[k].node.getWorldPosition(weldAt)); onEvent?.('spark'); }
            }
            seatedPrev.set(r.parts[k], seated);
          });
          if (isF) r.root.rotation.x = 0.035 * Math.sin(Math.PI * 2 * span(pp, 0.95, 1));
          if (!isF && pp > 0.9) { armMode = pointerActive ? 'follow' : 'present'; armK = 1; }
          break;
        }
        case 'present': {
          // FiammettaV2 at OP 30: arrives on the belt, unfolds its arm, points at work orders.
          r.parts.forEach((pt) => applyPart(pt, 0, true));
          applyStand(r, 1);
          armK = smoothstep(span(pl.p, 0.15, 0.35));
          if (R) armMode = 'present';
          else if (state.wo >= 0) armMode = { tag: state.wo };
          else armMode = pointerActive && pl.p > 0.35 ? 'follow' : 'present';
          const wo = Math.max(0, state.wo);
          if (heldTag && wo !== heldWO) { heldWO = wo; heldTag.material.map = tagTextures[wo]; dirty = true; }
          if (litWO !== state.wo) {
            litWO = state.wo;
            rackTags.forEach((t, k) => { t.material.emissive.copy(k === state.wo ? tok.beacon : BLACK); t.material.emissiveIntensity = k === state.wo ? 0.5 : 0; });
            dirty = true;
          }
          break;
        }
        case 'test':
          // OP 40 test run: on the belt, walking against it (treadmill).
          r.parts.forEach((pt) => applyPart(pt, 0, true));
          if (pl.walking) {
            if (animate) {
              const dClip = dt * (BELT_SPEED / r.speed);
              r.gaitT += dClip;
              footfall(r, dClip);
            }
            applyClip(r, r.clip, r.gaitT);
          } else applyStand(r, 1);
          if (mobileOnly(name)) r.root.visible = false;
          break;
        case 'dispatch':
          // OP 50: walk off the end (scrubbed root motion, gait phase from distance), or stand past the gate.
          r.parts.forEach((pt) => applyPart(pt, 0, true));
          r.root.position.y = groundY(pl.x);
          if (pl.walk == null) applyStand(r, 1); else applyClip(r, r.clip, pl.walk / r.speed);
          break;
        default: // waiting
          r.parts.forEach((pt) => applyPart(pt, 0, true));
          applyStand(r, 1);
      }
      if (r.root.visible && r.cfg.arm) driveArm(r, armMode, armK, dt);
    }

    // Lock-in (DESIGN-v2 §1.4): first forward crossing of a unit's last seat -> one shake + one scan.
    const locks = lockState(s, R);
    for (const id of Object.keys(locks)) {
      if (locks[id] && !lockedPrev[id] && target > prevS && animate && robots[id]?.root.visible) effects.lockIn(robots[id].body);
      lockedPrev[id] = locks[id];
    }

    // Gate rises at Dispatch.
    const gateK = i === 5 ? (R ? 1 : smoothstep(span(p, 0, 0.12))) : 0;
    gate.position.y = BELT_Y + 0.3 + gateK * 0.7;
    if (i === 5 && gateK > 0 && !gateOpened && target > prevS) { gateOpened = true; onEvent?.('gate'); }
    if (i < 5) gateOpened = false;

    // Camera (scrubbed, or cut with a cross-fade under reduced motion).
    cameraAt(s);
    if (R && cutStation !== i) {
      cutStation = i;
      canvas.classList.add('is-cut');
      requestAnimationFrame(() => requestAnimationFrame(() => canvas.classList.remove('is-cut')));
    }
    camera.position.copy(pose.pos);
    if (animate) camera.position.add(effects.shake(dt));
    camera.lookAt(pose.target);

    // Splash (DESIGN-v2 §3.5): one camera spline from the street, through the window, to this exact
    // hero pose. state.splash.t() is the splash clock in seconds.
    if (state.splash && shell) {
      const sp = splashPath(state.splash.t(), heroPose());
      camera.position.set(...sp.pos);
      camera.lookAt(...sp.target);
      shell.setInside(sp.inside);
      shell.update(camera.position);
      if (state.splash.t() >= 2.0 && !poweredOn) { poweredOn = true; } // shot 4: line powers on
      dirty = true;
    }

    // Lights follow the active station.
    const stationK = i === 0 ? powered : smoothstep(span(p, 0.1, 0.25)) * powered;
    const dim = i === 5 ? lerp(1, 0.3, span(p, 0.6, 0.8)) : 1;
    const focus = i === 4 ? TEST_FOCUS_X : STATION_X[i];
    key.position.set(focus - 2.5, 5, 3.5);
    key.target.position.set(focus, BELT_Y, 0);
    key.intensity = tok['key-intensity'] * LIGHT_UNITS;
    key.castShadow = tok['key-intensity'] > 0 && !noShadows;
    lamp.position.set(focus, GANTRY_H + 0.6, 0.5);
    lamp.target.position.set(focus, BELT_Y, 0);
    lamp.distance = i === 4 ? 8 : 6;
    lamp.angle = THREE.MathUtils.degToRad(i === 4 ? 48 : 34);
    lamp.intensity = tok['lamp-intensity'] * stationK * dim;
    lamp.castShadow = lamp.intensity > 0 && !noShadows;
    rim.position.set(focus + 1, 3, -4);
    rim.target.position.set(focus, BELT_Y, 0);
    beacons.forEach((b, k) => {
      b.material.emissive.copy(tok.beacon);
      b.material.emissiveIntensity = k === i ? tok['beacon-emissive'] * stationK * dim : 0;
    });

    // Effects: lamp glow/beam/dust, scan line + callouts over the finished robot on show.
    const sc = showcase(s, R);
    const scRobot = sc && robots[sc]?.root.visible ? robots[sc] : null;
    lampK = stationK * dim;
    const anchors = effects.update(dt, now / 1000, {
      animate,
      lamp: { pos: lamp.position, target: lamp.target.position, k: lampK, angle: lamp.angle },
      showcase: scRobot?.body ?? null,
    });
    if (onCallouts) onCallouts(anchors && scRobot ? callouts(scRobot, anchors) : null);
  }

  // Screen positions (CSS px) for the DOM callout chips; text sits on solid chips (AA).
  const proj = new THREE.Vector3();
  function toScreen(v) {
    proj.copy(v).project(camera);
    return { x: (proj.x + 1) / 2 * (host.clientWidth || innerWidth), y: (1 - proj.y) / 2 * (host.clientHeight || innerHeight), front: proj.z < 1 };
  }
  function callouts(robot, a) {
    return {
      name: robot.name.toUpperCase(),
      dof: Object.keys(robot.joints).length,
      height: a.height,
      width: a.width,
      mid: toScreen(a.mid),
      top: toScreen(a.top),
    };
  }

  // ---------- Frame loop (sleeps when idle) ----------
  let awakeUntil = 0;
  const wake = (ms = AWAKE_MS) => { awakeUntil = Math.max(awakeUntil, performance.now() + ms); };
  const seen = { s: NaN, pointer: null, wo: NaN, paused: null, reduced: null, logRobot: null };
  function noticeChanges(now) {
    if (state.s !== seen.s) { seen.s = state.s; wake(); }
    if (state.pointer !== seen.pointer) { seen.pointer = state.pointer; lastPointerMove = now / 1000; wake(POINTER_AWAKE_MS); }
    if (state.wo !== seen.wo || state.paused !== seen.paused || state.reduced !== seen.reduced || state.logRobot !== seen.logRobot) {
      Object.assign(seen, { wo: state.wo, paused: state.paused, reduced: state.reduced, logRobot: state.logRobot });
      dirty = true;
      wake();
    }
  }

  const times = [];
  let guardStep = 0;
  function guard(ms, now) {
    times.push([now, ms]);
    while (times.length && now - times[0][0] > 3000) times.shift();
    if (times.length < 60 || now - times[0][0] < 2900) return;
    const sorted = times.map((t) => t[1]).sort((a, b) => a - b);
    if (sorted[Math.floor(sorted.length * 0.95)] > 28) {
      times.length = 0;
      // Shed effects in order of cost/benefit: bloom, resolution, dust haze, shadows.
      if (bloom) { bloom.dispose(); bloom = null; dirty = true; }
      else if (dprCap > 1) { dprCap = Math.max(1, dprCap - 0.5); renderer.setPixelRatio(Math.min(devicePixelRatio, dprCap)); resize(); }
      else if (effects.fx.dust) effects.setDust(false);
      else noShadows = true;
      guardStep++;
    }
  }

  let last = performance.now();
  let frameNo = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    noticeChanges(now);
    // Ambient-only animation (dust drift, scan sweep) runs at 30 fps to save power.
    const animate = !state.paused && !state.reduced;
    const ambient = animate && effects.fx.dust && lampK > 0.01; // (the scan is one-shot now: effects.busy())
    const driven = tween || continuous(sSmooth) || now <= awakeUntil || sSmooth !== state.s || dirty || effects.busy() || !!state.splash;
    if (!driven && !(ambient && (frameNo++ & 1) === 0)) return;
    if (!driven) dirty = true;
    if (tween) {
      const k = clamp01((now - tween.t0) / tween.dur);
      applyTokens(mixTokens(tween.from, tween.to, smoothstep(k)));
      if (k >= 1) { applyTokens(tween.to); tween = null; }
    }
    update(dt, now);
    if (dirty) {
      if (bloom) bloom.render(); else renderer.render(scene, camera);
      dirty = false;
      guard(dt * 1000, now);
    }
  }

  function resize() {
    const w = host.clientWidth || innerWidth;
    const h = host.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Frame the subject in the visible part of the viewport (right of the panel on desktop,
    // the viewing window on phones).
    const fx = state.frameX ?? 0.5;
    const fy = state.frameY ?? 0.5;
    camera.setViewOffset(w, h, (0.5 - fx) * w, (0.5 - fy) * h, w, h);
    camera.updateProjectionMatrix();
    bloom?.setSize(w, h, renderer.getPixelRatio());
    dirty = true;
    wake();
  }

  const onVis = () => {
    if (disposed) return;
    if (document.hidden && running) { renderer.setAnimationLoop(null); running = false; }
    else if (!document.hidden && !running) { last = performance.now(); renderer.setAnimationLoop(frame); running = true; }
  };
  const onContextLost = (e) => {
    e.preventDefault();
    dispose();
    onLost?.();
  };

  function dispose() {
    if (disposed) return;
    disposed = true;
    renderer.setAnimationLoop(null);
    running = false;
    document.removeEventListener('visibilitychange', onVis);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    bloom?.dispose();
    disposeTree(scene);
    for (const t of [...tagTextures, beltTex, contactTex]) t.dispose();
    scene.environment?.dispose();
    for (const m of Object.values(mats)) m.dispose();
    renderer.renderLists.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }

  // ---------- Boot ----------
  try {
    canvas.addEventListener('webglcontextlost', onContextLost);
    host.appendChild(canvas);
    scene.environment = environment(renderer);
    if (tier.bloom) bloom = (await import('./post.js')).createBloom(renderer, scene, camera);
    applyTokens(readTokens());
    resize();
    onLog?.('scene', 'ok');
    await preload([...dracoFiles, ...robotFiles('fiamv1', CAST.fiamv1.size)], {
      onProgress: (k) => onProgress?.(k),
      onItem: (it, bytes) => onLog?.(it.label, it.as === 'json' ? 'ok' : `${Math.round(bytes / 1024)} KB  ok`),
    });
    await ensure('fiamv1');
    if (disposed) throw new Error('3D line disposed during boot');
    if (state.splash) shell = buildShell(scene, heroPose());
    update(0, performance.now());
    renderer.render(scene, camera);
    document.addEventListener('visibilitychange', onVis);
    running = true;
    renderer.setAnimationLoop(frame);
  } catch (err) {
    dispose();
    throw err;
  }

  return {
    resize,
    setTheme,
    powerOn() { poweredOn = true; dirty = true; wake(); },
    /** Splash over (played out or skipped): drop the exterior, the scroll camera takes over in place. */
    endSplash() {
      state.splash = null;
      shell?.dispose();
      shell = null;
      poweredOn = true;
      dirty = true;
      wake();
    },
    invalidate() {
      dirty = true;
      wake();
      if (!running && !disposed && !document.hidden) { last = performance.now(); renderer.setAnimationLoop(frame); running = true; }
    },
    /** Leaving the page: stop rendering (the canvas keeps its last frame for the transition snapshot). */
    freeze() { renderer.setAnimationLoop(null); running = false; },
    dispose,
  };
}

// Station codes / tag labels drawn once into a canvas (white on transparent; tinted by material colour).
function codeTexture(text, tag = false) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = tag ? 320 : 160;
  const g = c.getContext('2d');
  if (tag) {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = '#15181C'; g.lineWidth = 10; g.strokeRect(5, 5, c.width - 10, c.height - 10);
    g.fillStyle = '#15181C';
  } else g.fillStyle = '#ffffff';
  g.font = `600 ${tag ? 120 : 132}px "Martian Mono", ui-monospace, monospace`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, c.height / 2 + 6);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
