// Eye candy on the line (BRIEF §10 A4.1-3, quieted by DESIGN-v2 §0.3): welding sparks + flash per part;
// camera shake + one laser scan only at lock-in; lamp glow + beam +
// dust haze, laser scan line, holographic dimension bracket (+ DOM callout chips, solid backgrounds).
// Motion effects only run when `animate` (not reduced motion, not Pause line).
import * as THREE from 'three';

const GRAVITY = -6;
const SPARKS = 240;
const DUST = 260;

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.35)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function beamTexture() {
  // Bright under the lamp, fading toward the floor (cone UV v runs bottom -> top).
  const c = document.createElement('canvas');
  c.width = 4; c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#fff');
  grad.addColorStop(1, '#000');
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 128);
  return new THREE.CanvasTexture(c);
}

const additive = (extra) => ({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...extra });

export function createEffects({ scene, tier }) {
  const fx = { dust: !tier.mobile, sparkScale: tier.mobile ? 0.5 : 1 };
  const glowTex = glowTexture();

  // ---------- Sparks ----------
  const sPos = new Float32Array(SPARKS * 3);
  const sCol = new Float32Array(SPARKS * 3);
  const sVel = new Float32Array(SPARKS * 3);
  const sLife = new Float32Array(SPARKS);
  const sMax = new Float32Array(SPARKS);
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  sGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
  const sparks = new THREE.Points(sGeo, new THREE.PointsMaterial(additive({ size: 0.014, map: glowTex, vertexColors: true })));
  sparks.frustumCulled = false;
  scene.add(sparks);
  let sNext = 0;
  let alive = 0;

  const flash = new THREE.PointLight(0xffd2a0, 0, 1.6, 2);
  scene.add(flash);
  let flashT = 1;
  let shakeT = 1;
  const shakeOut = new THREE.Vector3();

  // ---------- Lamp glow, beam, dust ----------
  const glow = new THREE.Sprite(new THREE.SpriteMaterial(additive({ map: glowTex, color: 0xffb27a })));
  glow.scale.setScalar(0.5);
  scene.add(glow);
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(1, 1, 32, 1, true),
    new THREE.MeshBasicMaterial(additive({ alphaMap: beamTexture(), side: THREE.DoubleSide, color: 0xffb27a, fog: false })),
  );
  scene.add(beam);
  const dPos = new Float32Array(DUST * 3);
  const dSeed = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST * 3; i++) dSeed[i] = Math.random();
  const dGeo = new THREE.BufferGeometry();
  dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  const dust = new THREE.Points(dGeo, new THREE.PointsMaterial(additive({ size: 0.012, map: glowTex, color: 0xffd8b0 })));
  dust.frustumCulled = false;
  scene.add(dust);

  // ---------- Scan line + dimension bracket ----------
  const scanGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-0.5, 0, -0.5), new THREE.Vector3(0.5, 0, -0.5), new THREE.Vector3(0.5, 0, 0.5), new THREE.Vector3(-0.5, 0, 0.5),
  ]);
  const scan = new THREE.LineLoop(scanGeo, new THREE.LineBasicMaterial(additive({ color: 0xff6a20 })));
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial(additive({ color: 0xff6a20, opacity: 0.08, side: THREE.DoubleSide })));
  sheet.rotation.x = -Math.PI / 2;
  scan.add(sheet);
  scene.add(scan);
  const bracket = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ transparent: true, depthWrite: false }));
  bracket.frustumCulled = false;
  scene.add(bracket);
  let scanT = 0;
  let scanBody = null;
  const box = new THREE.Box3();

  let look = { laser: new THREE.Color(), holo: new THREE.Color(), haze: 0, beam: 0, dark: false, spark: { k: 1, count: 28, life: 1, flash: 3, shake: 1 } };
  let flashDur = 0.15;
  let flashPeak = 3;
  let shakeDur = 0.25;
  let shakeAmp = 0.012;

  return {
    fx,
    setTokens(t) {
      const dark = t.bg.r + t.bg.g + t.bg.b < 1.5;
      look = {
        dark,
        haze: t.haze,
        beam: t.beam,
        laser: new THREE.Color(t['robot-accent']).multiplyScalar(dark ? 2.5 : 4), // above the bloom threshold
        holo: dark ? new THREE.Color(t.rim) : new THREE.Color(t['robot-accent']),
        lamp: new THREE.Color(t.lamp),
        // Weld strength per theme (tokens): dark mode is calmer because bloom amplifies it.
        spark: { k: t['spark-intensity'], count: t['spark-count'], life: t['spark-life'], flash: t.flash, shake: t.shake },
      };
      scan.material.color.copy(look.laser);
      sheet.material.color.copy(look.laser);
      bracket.material.color.copy(look.holo);
      beam.material.color.copy(look.lamp);
      dust.material.color.copy(look.lamp).lerp(new THREE.Color(1, 1, 1), 0.4);
    },

    /** A part seated at `at` (world): sparks + flash. (v2: the camera shake moved to lock-in only.) */
    weld(at) {
      const sp = look.spark;
      const count = Math.round(sp.count * fx.sparkScale);
      for (let k = 0; k < count; k++) {
        const i = sNext;
        sNext = (sNext + 1) % SPARKS;
        sPos.set([at.x, at.y, at.z], i * 3);
        const a = Math.random() * Math.PI * 2;
        const up = 0.4 + Math.random() * 1.1;
        const out = 0.4 + Math.random() * 1.2;
        sVel.set([Math.cos(a) * out, up, Math.sin(a) * out], i * 3);
        sMax[i] = sLife[i] = (0.3 + Math.random() * 0.45) * sp.life;
      }
      alive = 0.8 * sp.life;
      flash.position.copy(at);
      flashPeak = sp.flash;
      flashDur = 0.08 + 0.07 * Math.min(1, sp.flash / 3); // dimmer flashes are also shorter
      flashT = 0;

    },

    /**
     * Lock-in (DESIGN-v2 §1.4 step 2-3): one small camera shake and ONE laser scan over `body`.
     * The scan and the shake no longer fire on anything else.
     */
    lockIn(body) {
      const sp = look.spark;
      shakeAmp = 0.012 * sp.shake;
      shakeDur = 0.25 * (0.5 + 0.5 * sp.shake);
      shakeT = sp.shake > 0 ? 0 : 1;
      scanBody = body;
      scanT = -0.2; // starts 200 ms into the lock-in
    },

    /** Camera shake offset for this frame (zero when idle). */
    shake(dt) {
      if (shakeT >= 1) return shakeOut.set(0, 0, 0);
      shakeT = Math.min(1, shakeT + dt / shakeDur);
      const amp = shakeAmp * (1 - shakeT) ** 2;
      return shakeOut.set((Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp);
    },

    /**
     * Per frame. lamp: {pos, target, k (0..1 on), angle}. showcase: robot root/body to scan, or null.
     * Returns the bracket anchors (world) for the DOM callouts, or null.
     */
    update(dt, t, { animate, lamp, showcase }) {
      // Sparks
      if (alive > 0) {
        alive -= dt;
        for (let i = 0; i < SPARKS; i++) {
          if (sLife[i] <= 0) { sCol[i * 3] = sCol[i * 3 + 1] = sCol[i * 3 + 2] = 0; continue; }
          sLife[i] -= dt;
          const k = Math.max(0, sLife[i] / sMax[i]) * look.spark.k;
          sVel[i * 3 + 1] += GRAVITY * dt;
          for (let j = 0; j < 3; j++) sPos[i * 3 + j] += sVel[i * 3 + j] * dt;
          sCol[i * 3] = 5 * k; sCol[i * 3 + 1] = 3.2 * k * k; sCol[i * 3 + 2] = 1.2 * k * k * k; // white-hot -> orange (HDR: blooms)
        }
        sGeo.attributes.position.needsUpdate = true;
        sGeo.attributes.color.needsUpdate = true;
      }
      sparks.visible = alive > 0;
      flashT = Math.min(1, flashT + dt / flashDur);
      flash.intensity = flashT < 1 ? flashPeak * (1 - flashT) ** 2 : 0;

      // Lamp: glow sprite at the head, cone down to the belt, dust drifting inside it.
      const h = lamp.pos.y - lamp.target.y;
      const on = lamp.k;
      glow.position.copy(lamp.pos);
      glow.material.opacity = (look.dark ? 0.9 : 0.25) * on;
      glow.visible = on > 0.01;
      beam.position.set(lamp.pos.x, lamp.target.y + h / 2, lamp.pos.z);
      const r = Math.tan(lamp.angle * 0.8) * h;
      beam.scale.set(r, h, r);
      beam.material.opacity = look.beam * on;
      beam.visible = on > 0.01 && look.beam > 0;
      dust.visible = fx.dust && on > 0.01 && look.haze > 0;
      if (dust.visible) {
        dust.material.opacity = look.haze * on;
        const tt = animate ? t : 0;
        for (let i = 0; i < DUST; i++) {
          const a = dSeed[i * 3] * Math.PI * 2 + tt * 0.05 * (dSeed[i * 3 + 2] - 0.5);
          const y = (dSeed[i * 3 + 1] + tt * 0.012 * (0.5 + dSeed[i * 3 + 2])) % 1; // slow rise
          const rr = Math.sqrt(dSeed[i * 3 + 2]) * r * (1 - y * 0.6) * 0.9;
          dPos[i * 3] = lamp.pos.x + Math.cos(a) * rr;
          dPos[i * 3 + 1] = lamp.target.y + 0.05 + y * (h - 0.25);
          dPos[i * 3 + 2] = lamp.pos.z + Math.sin(a) * rr;
        }
        dGeo.attributes.position.needsUpdate = true;
      }

      // One laser scan per lock-in (armed by lockIn()), plus a dimension bracket beside the unit on show.
      scan.visible = false;
      bracket.visible = false;
      if (scanBody) {
        scanT += animate ? dt : 1e9;
        const k = scanT / 1.6;
        if (k >= 1 || !animate) scanBody = null;
        else if (k > 0) {
          box.setFromObject(scanBody);
          const sz = box.getSize(new THREE.Vector3());
          scan.visible = true;
          scan.position.set((box.min.x + box.max.x) / 2, box.min.y + sz.y * k, (box.min.z + box.max.z) / 2);
          scan.scale.set(sz.x * 1.15, 1, sz.z * 1.15);
          scan.material.opacity = Math.sin(Math.PI * k);
          sheet.material.opacity = 0.1 * Math.sin(Math.PI * k);
        }
      }
      if (!showcase) return null;
      box.setFromObject(showcase);
      const size = box.getSize(new THREE.Vector3());
      const x = box.max.x + 0.06;
      const z = box.max.z;
      const tick = 0.03;
      bracket.geometry.setFromPoints([
        new THREE.Vector3(x, box.min.y, z), new THREE.Vector3(x, box.max.y, z),
        new THREE.Vector3(x - tick, box.min.y, z), new THREE.Vector3(x + tick, box.min.y, z),
        new THREE.Vector3(x - tick, box.max.y, z), new THREE.Vector3(x + tick, box.max.y, z),
      ]);
      bracket.material.opacity = 0.9;
      bracket.visible = true;
      return {
        height: size.y,
        width: Math.max(size.x, size.z),
        mid: new THREE.Vector3(x, (box.min.y + box.max.y) / 2, z),
        top: new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y + 0.05, (box.min.z + box.max.z) / 2),
      };
    },

    busy: () => alive > 0 || flashT < 1 || shakeT < 1 || !!scanBody,
    setDust(on) { fx.dust = on; },
  };
}
