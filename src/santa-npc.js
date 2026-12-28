import * as THREE from "../vendor/three.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// Standalone loader helper used by CIA TRAFFIC 3D's Santa roadside NPC.
export function loadSantaModel(scene, onReady, onError = console.warn) {
  const loader = new GLTFLoader();
  loader.load("./public/models/santa-claus-animated.glb", gltf => {
    const root = gltf.scene;
    root.traverse(node => { if (node.isMesh) { node.castShadow = true; node.receiveShadow = true; } });
    const bounds = new THREE.Box3().setFromObject(root);
    const size = bounds.getSize(new THREE.Vector3());
    root.scale.setScalar(1.78 / Math.max(size.y, 0.001));
    const scaled = new THREE.Box3().setFromObject(root);
    root.position.y -= scaled.min.y;
    scene.add(root);
    const mixer = new THREE.AnimationMixer(root);
    const actions = Object.fromEntries(gltf.animations.map(clip => [clip.name, mixer.clipAction(clip)]));
    onReady({ root, mixer, actions, clips: gltf.animations });
  }, undefined, onError);
}
