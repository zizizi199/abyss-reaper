// Vệt vũ khí: dải lưới nối các vị trí đã qua của lưỡi, nên cong đúng theo cú vung.
import * as THREE from 'three';
import { CHUA, chua } from './toon.js';
const DAI = 30, SO = 28;
export class Vet {
  constructor() {
    const g = this.g = new THREE.BufferGeometry(), n = SO * DAI * 2; this.p = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage); this.c = new THREE.BufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.p); g.setAttribute('mau', this.c); const I = []; for (let s = 0; s < SO; s++) for (let i = 0; i < DAI - 1; i++) { const a = (s * DAI + i) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(I); g.setDrawRange(0, 0);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: 'in vec4 mau; out vec4 c; void main(){ c = mau; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', uniforms: CHUA, fragmentShader: chua('precision highp float; in vec4 c; out vec4 o; void main(){ float a = c.a; vec3 k = mix(c.rgb, vec3(1.), smoothstep(.55, .95, a) * .75); o = vec4(k * a, a * .35); }') })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.m = new Map();
  }
  xoa() { this.m.clear(); }
  begin(dt) { for (const [k, v] of this.m) { v.nghi += dt; for (const q of v.d) q.t += dt; while (v.d.length && v.d[v.d.length - 1].t > 0.16) v.d.pop(); if (!v.d.length && v.nghi > 0.2) this.m.delete(k); } }
  /** a: mũi, b: giữa lưỡi, s: độ đậm (0 = ngừng). */
  them(k, a, b, mau, s) { let v = this.m.get(k); if (!v) { if (!s) return; this.m.set(k, v = { d: [], mau, nghi: 0 }); } v.nghi = 0; v.mau = mau; if (s > 0) { v.d.unshift({ a: [...a], b: [...b], t: 0, s }); if (v.d.length > DAI) v.d.pop(); } }
  end() { let n = 0; for (const v of this.m.values()) { if (n >= SO || v.d.length < 2) continue; for (let i = 0; i < DAI; i++) { const q = v.d[Math.min(i, v.d.length - 1)], j = (n * DAI + i) * 2, k = i < v.d.length ? (1 - q.t / 0.17) * q.s * (1 - i / v.d.length * 0.5) : 0; this.p.array.set(q.a, j * 3); this.p.array.set(q.b, j * 3 + 3); this.c.array.set([v.mau.r, v.mau.g, v.mau.b, Math.max(0, k)], j * 4); this.c.array.set([v.mau.r, v.mau.g, v.mau.b, 0], j * 4 + 4); } n++; } this.g.setDrawRange(0, n * (DAI - 1) * 6); if (n) this.p.needsUpdate = this.c.needsUpdate = true; }
}
