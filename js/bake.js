// Primal Bond — merges the static scenery (trees, rocks, ruins…) into a few big meshes per area.
// Thousands of separate meshes (plus their ink outlines) were the main cost per frame; merged, each
// material in each 48 m cell is one draw call, and far cells are still culled by the camera.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const CELL = 24;
const BAKED = [];
// hide merged scenery past a distance (fog hides the edge); cheaper on PCs without a graphics card
export function cullBaked(p, far) {
  const f2 = far * far;
  for (const m of BAKED) { const b = m.userData.baked, dx = b.center.x - p.x, dz = b.center.z - p.z, r = far + b.radius; m.visible = dx * dx + dz * dz < r * r; }
}
export function bakeStatic(scene) {
  // every scenery root made only of plain meshes and not marked dynamic (moving things set userData.dynamic)
  const ok = m => m.isMesh && !m.isSkinnedMesh && !m.isInstancedMesh && !Array.isArray(m.material) &&
    (m.material.type !== 'ShaderMaterial' || (m.material.uniforms && m.material.uniforms.thickness));
  const roots = scene.children.filter(o => {
    if (o.userData.static === false) return false;
    let good = o.isMesh || o.isGroup || o.type === 'Object3D';
    o.traverse(m => { if (m.userData.dynamic || (m !== o || o.isMesh) && !(ok(m) || m.isGroup || m.type === 'Object3D')) good = false; });
    return good && (o.isGroup || o.type === 'Object3D' ? true : ok(o));
  });
  const groups = new Map();
  scene.updateMatrixWorld(true);
  for (const root of roots) {
    const cx = Math.floor(root.position.x / CELL), cz = Math.floor(root.position.z / CELL);
    root.traverse(m => {
      if (!m.isMesh || m.isSkinnedMesh || m.isInstancedMesh || Array.isArray(m.material)) return;
      const g = m.geometry, attrs = Object.keys(g.attributes).sort().join(',') + (g.index ? '+i' : '');
      const key = `${cx},${cz}|${m.material.uuid}|${attrs}|${m.castShadow ? 1 : 0}`;
      let e = groups.get(key); if (!e) groups.set(key, e = { mat: m.material, cast: m.castShadow, recv: m.receiveShadow, geos: [] });
      const gg = g.clone(); gg.applyMatrix4(m.matrixWorld);
      for (const k of Object.keys(gg.attributes)) if (!['position', 'normal', 'color', 'uv'].includes(k)) gg.deleteAttribute(k);
      e.geos.push(gg);
    });
  }
  let before = 0, after = 0;
  for (const e of groups.values()) {
    before += e.geos.length;
    const geo = e.geos.length === 1 ? e.geos[0] : mergeGeometries(e.geos, false);
    if (!geo) continue;
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, e.mat); mesh.castShadow = e.cast; mesh.receiveShadow = e.recv; mesh.matrixAutoUpdate = false;
    mesh.userData.baked = geo.boundingSphere; BAKED.push(mesh);
    scene.add(mesh); after++;
  }
  roots.forEach(r => scene.remove(r));
  return { before, after };
}
