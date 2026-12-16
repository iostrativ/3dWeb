// subject.js — Cinema 1. STEP 1 PLACEHOLDER: the engine scaffold must come
// up green before the subject exists. Step 2 replaces this file with the
// real subject per subject.md: room shell (16 × 22 m, risers), the 38 ft ×
// 17 ft screen, and 80 La-Z-Boy James recliners as one InstancedMesh.
import * as THREE from 'three';

export const info = { name: 'Cinema 1 (placeholder)' };

// real.js imports `shots` as a bare named export (the real layer flies
// between shots), and scene.js imports all seven names at link time — so
// every subject.js must provide all of them; the optional ones stay
// undefined until their step (scene.js guards each with ?. / if)
export const shots = {};
export const look = undefined;    // step 3: interior look preset
export const context = undefined; // step 3: the room set
export const choices = undefined; // step 5: the choose-your-recliner tree
export const product = undefined; // step 5+: the store panel data

export function buildSubject() {
  const root = new THREE.Group();
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: '#9a9a9a', roughness: 0.8, metalness: 0 })
  );
  box.position.y = 0.5;
  root.add(box);
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { root, parts: { placeholder: box } };
}