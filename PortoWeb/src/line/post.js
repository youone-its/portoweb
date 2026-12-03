// Soft bloom (BRIEF §10 A4.2). Loaded only when the device tier allows it (never on phones).
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export function createBloom(renderer, scene, camera) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  // Half resolution is plenty for a soft glow and halves the cost.
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.45, 0.8);
  composer.addPass(bloom);
  composer.addPass(new OutputPass()); // tone mapping + sRGB, as the plain renderer would do
  return {
    render: () => composer.render(),
    setSize(w, h, dpr) {
      composer.setPixelRatio(dpr);
      composer.setSize(w, h);
      bloom.resolution.set(w / 2, h / 2);
    },
    /** strength from --scene-bloom; a high threshold in the bright lab so only emitters glow. */
    setLook(strength, lightTheme) {
      bloom.strength = strength;
      // The lit white lab sits around 1-3 in HDR; only sparks, laser and beacons go above 3.2.
      bloom.threshold = lightTheme ? 3.2 : 0.72;
    },
    dispose() { composer.dispose(); bloom.dispose(); },
  };
}
