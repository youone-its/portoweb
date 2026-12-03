// Cyclic coordinate descent for a hinge chain. Joint ranges are null in joints.json,
// so every joint gets an explicit clamp around its rest angle.
import * as THREE from 'three';
import { setJoint } from '../robot.js';

const jp = new THREE.Vector3();
const ax = new THREE.Vector3();
const toE = new THREE.Vector3();
const toT = new THREE.Vector3();
const q = new THREE.Quaternion();
const cr = new THREE.Vector3();

/**
 * chain: [{ joint, min, max }] from base to tip. effector: Object3D at the hand.
 * Mutates joint angles toward reaching `target` (world). Returns remaining distance.
 */
export function solveCCD(chain, effector, target, { iterations = 6, root } = {}) {
  const eff = new THREE.Vector3();
  for (let it = 0; it < iterations; it++) {
    for (let k = chain.length - 1; k >= 0; k--) {
      const { joint, min, max } = chain[k];
      const node = joint.node;
      root.updateMatrixWorld(true);
      effector.getWorldPosition(eff);
      node.getWorldPosition(jp);
      node.parent.getWorldQuaternion(q);
      ax.copy(joint.axis).applyQuaternion(q).normalize();
      toE.subVectors(eff, jp).projectOnPlane(ax);
      toT.subVectors(target, jp).projectOnPlane(ax);
      if (toE.lengthSq() < 1e-8 || toT.lengthSq() < 1e-8) continue;
      toE.normalize();
      toT.normalize();
      let a = Math.acos(Math.min(1, Math.max(-1, toE.dot(toT))));
      if (cr.crossVectors(toE, toT).dot(ax) < 0) a = -a;
      setJoint(joint, Math.min(max, Math.max(min, joint.angle + a * 0.8)));
    }
  }
  root.updateMatrixWorld(true);
  effector.getWorldPosition(eff);
  return eff.distanceTo(target);
}

/** Build a clamped chain from joint names. `limit` (rad) applies around each rest angle. */
export function makeChain(robot, names, rest = {}, limit = 1.4) {
  return names.filter((n) => robot.joints[n]).map((n) => {
    const r = rest[n] ?? 0;
    return { joint: robot.joints[n], min: r - limit, max: r + limit };
  });
}
