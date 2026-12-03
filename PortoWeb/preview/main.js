// Dev-only check that converted robots + motion clips play correctly. Not the site.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { loadRobot, loadClip, applyClip } from '../src/robot.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0d0f12);
const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.01, 50);
camera.position.set(1.6, 0.9, 2.2);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.2, 0);

scene.add(new THREE.HemisphereLight(0xdde6f0, 0x20242a, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(2, 4, 3);
scene.add(sun);

// Conveyor: a striped floor that scrolls under the robots (treadmill playback).
const stripes = document.createElement('canvas');
stripes.width = 64; stripes.height = 64;
const g = stripes.getContext('2d');
g.fillStyle = '#1b1f25'; g.fillRect(0, 0, 64, 64);
g.fillStyle = '#2a3038'; g.fillRect(0, 0, 64, 8);
const belt = new THREE.CanvasTexture(stripes);
belt.wrapS = belt.wrapT = THREE.RepeatWrapping;
belt.repeat.set(4, 16);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(3, 4), new THREE.MeshStandardMaterial({ map: belt, roughness: 0.9 }));
floor.rotation.x = -Math.PI / 2;
scene.add(floor);

const cast = [
  { model: 'phynix2', clip: 'phynix2_walk', x: -0.7, speed: 0.08 },
  { model: 'fiamv1', clip: 'fiamv1_walk', x: 0, speed: 0.16 },
  { model: 'fiammettav2', clip: 'fiammettav2_walk', x: 0.8, speed: 0.23 },
];
for (const c of cast) {
  [c.robot, c.motion] = await Promise.all([loadRobot(c.model), loadClip(c.clip)]);
  c.robot.root.position.x = c.x;
  c.robot.root.rotation.y = Math.PI / 2; // MuJoCo +x (forward) faces the camera side
  scene.add(c.robot.root);
}

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const t = clock.getElapsedTime();
  for (const c of cast) applyClip(c.robot, c.motion, t);
  belt.offset.y = -t * 0.3;
  controls.update();
  renderer.render(scene, camera);
});

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
