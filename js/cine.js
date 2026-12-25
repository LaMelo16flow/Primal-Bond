// Primal Bond — cinema pass for PCs with a graphics card (High and Ultra). Works from the picture and its depth only:
// soft contact shadows where things meet, sun rays through trees and hills, and a soft background in conversations.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const DEPTH = `uniform sampler2D tDepth; uniform mat4 uInv; uniform vec2 uNF;
  float rawD(vec2 u){ return texture2D(tDepth, u).x; }
  float viewZ(float d){ return uNF.x * uNF.y / ((uNF.y - uNF.x) * d - uNF.y); }
  vec3 viewPos(vec2 u, float d){ vec4 p = uInv * vec4(vec3(u, d) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }`;
export class CinePass extends Pass {
  constructor(camera) {
    super(); this.camera = camera; this.scale = 0.5; this.ao = 1; this.rays = 1; this.dof = 0; this.focus = 3;
    this.sunDir = new THREE.Vector3(0, 1, 0); this.sunCol = new THREE.Color(1, 0.9, 0.7);
    const rt = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }); this.a = rt(); this.b = rt();
    const base = () => ({ tDepth: { value: null }, uInv: { value: new THREE.Matrix4() }, uNF: { value: new THREE.Vector2() } });
    // red: contact shadow; green: sun rays
    this.mAO = new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false, uniforms: { ...base(), uProj: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2() }, uSun: { value: new THREE.Vector3() } },
      fragmentShader: `varying vec2 vUv; uniform mat4 uProj; uniform vec2 uPx; uniform vec3 uSun; ${DEPTH}
      float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
      void main(){
        float d = rawD(vUv), n = ign(gl_FragCoord.xy), ao = 1.0;
        if (d < 0.99999) {
          vec3 P = viewPos(vUv, d), R = viewPos(vUv + vec2(uPx.x, 0.0), rawD(vUv + vec2(uPx.x, 0.0))), L = viewPos(vUv - vec2(uPx.x, 0.0), rawD(vUv - vec2(uPx.x, 0.0))),
               U = viewPos(vUv + vec2(0.0, uPx.y), rawD(vUv + vec2(0.0, uPx.y))), D = viewPos(vUv - vec2(0.0, uPx.y), rawD(vUv - vec2(0.0, uPx.y)));
          vec3 dx = abs(R.z - P.z) < abs(P.z - L.z) ? R - P : P - L, dy = abs(U.z - P.z) < abs(P.z - D.z) ? U - P : P - D, N = normalize(cross(dx, dy));   // the surface's facing, from its neighbours
          float dist = -P.z, rad = 0.85, occ = 0.0;
          if (dist < 90.0) {
            for (int i = 0; i < 14; i++) {
              float k = (float(i) + n) / 14.0, a = float(i) * 2.39996 + n * 6.2831; vec2 o = vec2(cos(a), sin(a)) * k * rad;
              vec4 q = uProj * vec4(P + vec3(o, 0.0), 1.0); vec2 u = q.xy / q.w * 0.5 + 0.5; if (u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0) continue;
              vec3 V = viewPos(u, rawD(u)) - P; float l = length(V); occ += max(0.0, dot(N, V / max(l, 1e-4)) - 0.12) * smoothstep(rad * 1.8, rad * 0.4, l);
            }
            ao = 1.0 - clamp(occ / 14.0 * 2.6, 0.0, 0.85) * (1.0 - smoothstep(55.0, 90.0, dist));
          }
        }
        float ray = 0.0;
        if (uSun.z > 0.0) { vec2 s = (uSun.xy - vUv) / 26.0, u = vUv + s * n; float w = 1.0; for (int i = 0; i < 26; i++) { if (u.x > 0.0 && u.y > 0.0 && u.x < 1.0 && u.y < 1.0) ray += step(0.99995, rawD(u)) * w; w *= 0.955; u += s; }
          vec2 q = (vUv - uSun.xy) * vec2(uPx.y / uPx.x, 1.0); ray = ray / 15.0 * exp(-dot(q, q) * 2.2) * uSun.z; }
        gl_FragColor = vec4(ao, ray, 0.0, 1.0);
      }` });
    this.mBlur = new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false, uniforms: { ...base(), tA: { value: null }, uDir: { value: new THREE.Vector2() } },
      fragmentShader: `varying vec2 vUv; uniform sampler2D tA; uniform vec2 uDir; ${DEPTH}
      void main(){ float z = viewZ(rawD(vUv)), ws = 0.0, wr = 0.0; vec2 s = vec2(0.0); for (int i = -3; i <= 3; i++) { vec2 u = vUv + uDir * float(i); vec2 v = texture2D(tA, u).rg; float g = exp(-float(i * i) * 0.14), w = g * exp(-abs(viewZ(rawD(u)) - z) * 3.0 / max(1.0, -z * 0.12)); s += vec2(v.x * w, v.y * g); ws += w; wr += g; } gl_FragColor = vec4(s.x / ws, s.y / wr, 0.0, 1.0); }` });
    this.mOut = new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false, uniforms: { ...base(), tC: { value: null }, tA: { value: null }, uAO: { value: 1 }, uCol: { value: new THREE.Color() }, uDof: { value: 0 }, uFocus: { value: 3 }, uAsp: { value: 1 } },
      fragmentShader: `varying vec2 vUv; uniform sampler2D tC, tA; uniform float uAO, uDof, uFocus, uAsp; uniform vec3 uCol; ${DEPTH}
      float coc(vec2 u){ float z = -viewZ(rawD(u)); return uDof * (z > uFocus ? smoothstep(uFocus + 1.2, uFocus + 16.0, z) : 0.6 * smoothstep(uFocus - 0.8, uFocus * 0.35, z)); }
      void main(){
        vec3 c = texture2D(tC, vUv).rgb;
        if (uDof > 0.01) { float k = coc(vUv); if (k > 0.02) { vec3 s = c; float w = 1.0; for (int i = 0; i < 28; i++) { float r = sqrt((float(i) + 0.5) / 28.0) * 0.0105 * k, a = float(i) * 2.39996; vec2 u = vUv + vec2(cos(a) / uAsp, sin(a)) * r; float q = smoothstep(0.0, 0.25, coc(u)) + 0.02; s += texture2D(tC, u).rgb * q; w += q; } c = s / w; } }
        vec2 a = texture2D(tA, vUv).rg; float sh = mix(1.0, a.x, uAO);
        c *= mix(vec3(0.42, 0.36, 0.56), vec3(1.0), sh);          // contact shadows lean violet, like the toon shadow band
        c += uCol * a.y;
        gl_FragColor = vec4(c, 1.0);
      }` });
    this.q = new FullScreenQuad(null); this._v = new THREE.Vector3();
  }
  setSize(w, h) { const W = Math.max(2, Math.round(w * this.scale)), H = Math.max(2, Math.round(h * this.scale)); this.a.setSize(W, H); this.b.setSize(W, H); this.asp = w / h; }
  render(renderer, writeBuffer, readBuffer) {
    const cam = this.camera, dt = readBuffer.depthTexture, tone = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
    for (const m of [this.mAO, this.mBlur, this.mOut]) { m.uniforms.tDepth.value = dt; m.uniforms.uInv.value.copy(cam.projectionMatrixInverse); m.uniforms.uNF.value.set(cam.near, cam.far); }
    const px = 1 / this.a.width, py = 1 / this.a.height, U = this.mAO.uniforms; U.uProj.value.copy(cam.projectionMatrix); U.uPx.value.set(px, py);
    const v = this._v.copy(this.sunDir).multiplyScalar(100).add(cam.position); v.project(cam); const fwd = cam.getWorldDirection(new THREE.Vector3()).dot(this.sunDir);
    U.uSun.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, fwd > 0 ? this.rays * Math.min(1, fwd * 2.5) : 0);
    this.q.material = this.mAO; renderer.setRenderTarget(this.a); this.q.render(renderer);
    this.q.material = this.mBlur; this.mBlur.uniforms.tA.value = this.a.texture; this.mBlur.uniforms.uDir.value.set(px, 0); renderer.setRenderTarget(this.b); this.q.render(renderer);
    this.mBlur.uniforms.tA.value = this.b.texture; this.mBlur.uniforms.uDir.value.set(0, py); renderer.setRenderTarget(this.a); this.q.render(renderer);
    const O = this.mOut.uniforms; O.tC.value = readBuffer.texture; O.tA.value = this.a.texture; O.uAO.value = this.ao; O.uCol.value.copy(this.sunCol); O.uDof.value = this.dof; O.uFocus.value = this.focus; O.uAsp.value = this.asp;
    this.q.material = this.mOut; renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.q.render(renderer); renderer.toneMapping = tone;
  }
}

// ---------- mirror for the sea and the lakes (Ultra): the world drawn once more, upside down, at half size ----------
export class Mirror {
  constructor(y) { this.y = y; this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }); this.cam = new THREE.PerspectiveCamera(); this.on = false; this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(y - 0.05)); }
  setSize(w, h) { this.rt.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); }
  render(renderer, scene, cam, hide) {
    const c = this.cam, y = this.y; c.fov = cam.fov; c.aspect = cam.aspect; c.near = cam.near; c.far = Math.min(cam.far, 220); c.updateProjectionMatrix();
    const dir = cam.getWorldDirection(new THREE.Vector3()), p = cam.position; c.position.set(p.x, 2 * y - p.y, p.z); c.up.set(0, 1, 0); c.lookAt(p.x + dir.x, 2 * y - p.y - dir.y, p.z + dir.z); c.updateMatrixWorld(true);
    const was = hide.map(o => o.visible); hide.forEach(o => (o.visible = false));
    const sh = renderer.shadowMap.autoUpdate, tone = renderer.toneMapping, clip = renderer.clippingPlanes; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.NoToneMapping; renderer.clippingPlanes = [this.plane];
    renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(scene, c); renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = sh; renderer.toneMapping = tone; renderer.clippingPlanes = clip; hide.forEach((o, i) => (o.visible = was[i]));
  }
}
