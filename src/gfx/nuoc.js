// Mặt nước lúc triều dâng: một tấm phẳng phủ cả sân, chừa ba bệ đá khô. Chỉ vẽ khi có triều.
import * as THREE from 'three';
import { ARENA } from '../sim/physics.js';
import { anhNhieu } from './phep.js';

export class Nuoc {
  constructor(scene) {
    this.u = { uN: { value: anhNhieu() }, uT: { value: 0 }, uK: { value: 0 }, uBe: { value: [0, 1, 2].map(() => new THREE.Vector3(0, 0, -9)) } };
    const g = new THREE.PlaneGeometry(ARENA * 2 + 2, ARENA * 2 + 2); g.rotateX(-Math.PI / 2);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `precision highp float; varying vec2 p; uniform sampler2D uN; uniform float uT, uK; uniform vec3 uBe[3];
      void main(){
        float d = 1e3; for (int i = 0; i < 3; i++) d = min(d, length(p - uBe[i].xy) - uBe[i].z);
        vec3 a = texture2D(uN, p * .055 + vec2(uT * .018, uT * .011)).rgb, b = texture2D(uN, p * .085 - vec2(uT * .014, -uT * .021)).rgb; float v = a.r + b.g - 1., s = smoothstep(.035, .0, abs(v)) * .5 + smoothstep(.012, .0, abs(v)) * .5;
        float w = d + (a.g - .5) * .35, bot = smoothstep(.32, .05, abs(w - .22 - .08 * sin(uT * 2.2))); if (w < .0) discard;
        float day = uK * smoothstep(.0, .5, w); vec3 c = mix(vec3(.02, .13, .19), vec3(.05, .34, .40), a.b); c += vec3(.25, .75, .78) * s * .55; c = mix(c, vec3(.75, .98, .96), bot);
        gl_FragColor = vec4(c, clamp(day * (.60 + s * .25) + bot * uK * .8, 0., .92));
      }` }));
    this.mesh.renderOrder = 2; this.mesh.visible = false; this.mesh.frustumCulled = false; scene.add(this.mesh); this.t = null;
  }
  /** Báo từng bệ khô (i = 0, 1, 2); bệ đầu tiên bắt đầu con triều mới. */
  bao(i, x, z, r, cho, dai) { if (!i || !this.t) { this.t = { t: 0, cho, dai, be: [] }; for (const b of this.u.uBe.value) b.set(0, 0, -9); } this.t.be[i] = { x, z, r }; this.u.uBe.value[i].set(x, z, r); }
  rut() { if (this.t) this.t.dai = Math.min(this.t.dai, Math.max(0, this.t.t - this.t.cho) + 0.01); }
  xoa() { this.t = null; this.mesh.visible = false; }
  buoc(dt, T, phep) {
    const c = this.t; if (!c) return; c.t += dt; const s = c.t - c.cho, k = s < 0 ? 0.22 * c.t / c.cho : Math.min(1, 0.22 + s * 1.6) * Math.max(0, Math.min(1, 1 + (c.dai - s) * 1.4)); if (s > c.dai + 0.8) return this.xoa();
    this.u.uT.value = T; this.u.uK.value = k; this.mesh.visible = true; this.mesh.position.y = -0.1 + 0.42 * k; phep.beKho(c.be, Math.min(1, c.t * 3, Math.max(0, c.dai + 0.8 - s) * 2), s < 0 ? c.t : 9);
  }
}
