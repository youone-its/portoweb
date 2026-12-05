// Soft bloom (BRIEF §10 A4.2). Loaded only when the device tier allows it (never on phones).
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export const DARK_FLOOR = 2.0;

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
    /**
     * strength/threshold from --scene-bloom / --scene-bloom-threshold (DESIGN-v2 §2). Deviation: in the
     * bright lab the lit surfaces sit around 1-3 in HDR, so a 0.95 threshold ghosts the graphite robots
     * (seen in v1.1); light mode keeps a 3.2 floor so only sparks, laser and beacons glow.
     */
    setLook(strength, threshold, lightTheme) {
      bloom.strength = strength;
      // Dark: the v2 white/silver bodies under the work-lamp sit above 0.9 in HDR here (light units, see
      // scene.js), so a floor keeps them out of the glow; lamps, window, sparks and scan stay above it.
      bloom.threshold = lightTheme ? Math.max(3.2, threshold || 0) : Math.max(DARK_FLOOR, threshold || 0.9);
    },
    dispose() { composer.dispose(); bloom.dispose(); },
  };
}
