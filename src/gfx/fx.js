// Hiệu ứng: mọi hạt, quầng sáng, vệt chém, vòng cảnh báo là một hình vuông với hình vẽ tính trong bộ tô, gom vào một lượt vẽ.
import * as THREE from 'three';
import { HASH_TOON, time } from './toon.js';
import { KHE } from '../sim/data.js';

export const F = { GLOW: 0, SPARK: 1, RING: 2, PUFF: 3, GEM: 4, HEART: 5, ORB: 6, SLASH: 7, LINE: 8, CIRCLE: 9, FLAME: 10, BLADE: 11, SHARD: 12, BOLT: 13, STAR: 14, AURA: 15, MUI: 16, TO: 17, BAR: 20, QUAT: 21 };

const TO_THUONG = `precision highp float; ${HASH_TOON} in vec2 vU; in vec4 vC, vA, vM; out vec4 o;
        float box(vec2 p, vec2 b){ vec2 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
        void main(){ int k = int(vA.x + .5); vec2 u = vU; float r = length(u), a = 0., q = vA.w, op = vM.z; vec3 c = vC.rgb;
          if (k == 0) { a = pow(max(0., 1. - r), 2.2); }
          else if (k == 1) { float d = abs(u.x) + abs(u.y); a = smoothstep(1., .75, d); c = mix(c, vec3(1.), smoothstep(.5, .1, d) * .8); }
          else if (k == 2) { float w = vM.y; a = smoothstep(1., .985, r) * smoothstep(1. - w - .02, 1. - w, r); a *= .55 + .45 * smoothstep(1. - w * .45, 1. - w * .3, r); c = mix(c, vec3(1.), smoothstep(1. - w * .3, 1., r) * .55); if (vM.w > 0.) { float g = mod(atan(u.x, u.y) - vM.w + 10. + 25.1327, 2.0944); g = min(g, 2.0944 - g); a *= smoothstep(${KHE.toFixed(2)} - .03, ${KHE.toFixed(2)}, g); } }
          else if (k == 3) { float n = noise(vec3(u * 2.2 + vM.w, q * 1.5)); float e = r + (n - .5) * .7; a = smoothstep(.8, .74, e) * step(q * .95, n + .12); c *= .62 + .5 * smoothstep(-.3, .35, u.y - u.x * .4 + n * .5 - .2); }
          else if (k == 4) { vec2 p = vec2(u.x / max(.25, abs(cos(uTime * 3. + vM.w))), u.y); float d = abs(p.x) * 1.45 + abs(p.y); a = smoothstep(.62, .58, d); float inn = smoothstep(.48, .44, d); vec3 g = mix(c * .55, c * 1.25, step(p.x, 0.)); g = mix(g, vec3(1.), step(.12, p.y) * step(p.x, -.02) * .5); c = mix(vec3(.03, .02, .06), g, inn); float h = pow(max(0., 1. - r), 2.) * .5; c = mix(vC.rgb * h, c, a); a = max(a, 0.); o = vec4(srgb(c) * vC.a, a * vC.a); return; }
          else if (k == 5) { vec2 p = u * 1.25; p.y -= .1; p.y -= sqrt(abs(p.x)) * .42; float d = length(p * vec2(1., 1.15)); a = smoothstep(.66, .62, d); c = mix(vec3(.05, .0, .03), mix(c, vec3(1.), smoothstep(.3, .1, length(u - vec2(-.25, .25))) * .8), smoothstep(.54, .5, d)); }
          else if (k == 6) { float w = r + sin(atan(u.y, u.x) * 5. + uTime * 9.) * .03; a = smoothstep(.5, .46, w); vec3 g = mix(c, vec3(1.), smoothstep(.3, .26, w)); g = mix(vec3(.06, .01, .06), g, smoothstep(.44, .40, w)); float h = pow(max(0., 1. - r), 1.6) * .7; o = vec4(srgb(mix(c * h, g, a)) * vC.a, a * vC.a); return; }
          else if (k == 7) { float t = atan(u.x, u.y) / vM.y * (vM.w < 0. ? -1. : 1.); float head = q * 2.6 - 1.05, tail = head - 1.7 * (1. - q * .5); float th = smoothstep(tail, head, t) * step(t, head) * step(abs(t), 1.); float w = .30 * th * (1. - q * q * .7); a = step(r, .985) * smoothstep(.985 - w - .02, .985 - w, r) * step(.01, w); float e = (.985 - r) / max(w, .001); c = mix(vec3(1.), c, smoothstep(.12, .45, e)); c = mix(c, c * .35, smoothstep(.72, .8, e)); a *= 1. - smoothstep(.75, 1., q); }
          else if (k == 8) { vec2 p = abs(u); float e = max(smoothstep(.86, .9, p.x), smoothstep(.985, .99, p.y)); float ch = step(.5, fract(u.y * 7. - abs(u.x) * .5 - uTime * 2.)); a = max(e, (.16 + .14 * ch) + .3 * step((u.y + 1.) * .5, q)); }
          else if (k == 9) { float e = smoothstep(.93, .95, r) * smoothstep(1., .98, r); a = r < 1. ? max(e, .15 + .32 * step(r, q)) : 0.; }
          else if (k == 10) { vec2 p = u; p.y += .35; float n = noise(vec3(p.x * 2.5 + vM.w, p.y * 2. - uTime * 3.2, vM.w)); float w = (.42 - p.y * .32) * smoothstep(-.6, -.2, p.y); float d = abs(p.x + (n - .5) * .5 * (p.y + .5)) - w * .8; a = smoothstep(.02, -.04, d) * smoothstep(1.05, .9, p.y); float t = smoothstep(-.04, -.16, d); c = vC.b > vC.r ? mix(vC.rgb * vec3(.1, .62, .75), vec3(.72, 1., .9), t) : mix(vec3(1., .33, .04), vec3(1., .85, .35), t); }
          else if (k == 11) { vec2 p = u; float d = abs(p.x) * 2.4 + abs(p.y - .1 * p.x); float n = abs(fract(p.y * 3.) - .5) * .16; a = smoothstep(.92, .88, d + n); c = mix(vec3(.05, .02, .07), mix(c, vec3(1.), step(p.x, 0.) * .45), smoothstep(.72, .68, d + n)); }
          else if (k == 12) { float d = max(abs(u.x) * 1.8 + u.y * .5, abs(u.y)); a = step(d, .8); c *= .5 + .6 * step(u.x, .1); }
          else if (k == 13) { float y = u.y, j = (noise(vec3(y * 4. * vA.z, floor(uTime * 26.), vM.w)) - .5) * 1.5 * (1. - y * y); float d = abs(u.x - j); a = smoothstep(.28, .16, d); c = mix(c, vec3(1.), smoothstep(.16, .05, d)); a = max(a, .35 * smoothstep(1., .0, d)); }
          else if (k == 14) { float t = atan(u.y, u.x), d = r * (1. + .9 * pow(abs(sin(t * 2. + vA.y)), .5)); a = smoothstep(.8, .7, d); c = mix(c, vec3(1.), smoothstep(.55, .3, d)); }
          else if (k == 16) { float y = u.y + abs(u.x) * .95, d = max(abs(y - .25) - .3, abs(u.x) - .8); a = smoothstep(.06, .0, d); c = mix(vec3(.05, .02, .08), mix(c, vec3(1.), .35), smoothstep(-.06, -.12, d)); }
          else if (k == 17) { float t = atan(u.y, u.x) / 6.2832 * 9., s = abs(fract(t) - .5), w = r * 5.2 + s * s * 2.6; float ria = smoothstep(.06, .025, (.5 - s) * r * .7), vo = smoothstep(.17, .07, abs(fract(w) - .5)) * step(.08, r); a = max(ria, vo) * smoothstep(1., .9, r + s * s * .5) * .9; a = max(a, .13 * smoothstep(1., .95, r + s * s * .5)); }
          else if (k == 21) { // ba vùng đỏ hình quạt của chiêu chuông: vM.w hướng khe hở, vM.y mép trong, q độ đầy
            if (r > 1. || r < vM.y) discard; float g = mod(atan(u.x, u.y) - vM.w + 10. + 25.1327, 2.0944); g = min(g, 2.0944 - g) - ${KHE.toFixed(2)}; if (g < 0.) discard; float mep = max(smoothstep(.045, .02, g * r), smoothstep(.975, .985, r)); float soc = step(.5, fract(r * 9. - uTime * 1.6)); a = max(mep, .24 + .10 * soc + .22 * step(r, vM.y + (1. - vM.y) * q)); c = mix(c, vec3(1., .8, .7), mep * .35); }
          else if (k == 20) { float e = max(abs(u.x) - .96, abs(u.y) - .7); a = step(abs(u.y), 1.) ; vec3 bg = vec3(.05,.02,.08); c = e > 0. ? bg : ((u.x + .96) / 1.92 < q ? c : bg * 2.); }
          else { float t = atan(u.y, u.x) + uTime * .8; a = smoothstep(1., .97, r) * smoothstep(.86, .89, r) * (.5 + .5 * step(.25, fract(t * 1.9099))); if (vM.y > 0.) { float g = atan(u.x, u.y) / 6.2832 + .5; a = max(a, smoothstep(.84, .82, r) * smoothstep(.70, .72, r) * step(g, vM.y)); } }
          a *= vC.a; if (a < .004) discard; o = vec4(srgb(c) * a, a * op); }`;
export class Quads {
  constructor(max = 1400, to = TO_THUONG, them = {}) {
    this.max = max; this.n = 0;
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const a = (n) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; };
    this.a = a('qPos'); this.b = a('qCol'); this.c = a('qArg'); this.d = a('qMore'); g.instanceCount = 0; this.geo = g;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { uTime: time, uLight: { value: new THREE.Vector3(0, 1, 0) }, uRim: { value: new THREE.Color() }, ...them }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
      // qPos: tâm + cỡ; qCol: màu + độ đậm; qArg: hình, góc, tỉ lệ dài, tiến độ; qMore: nằm phẳng?, tham số, độ đục, hạt giống
      vertexShader: `in vec4 qPos, qCol, qArg, qMore; out vec2 vU; out vec4 vC, vA, vM; void main(){ vU = position.xy; vC = qCol; vA = qArg; vM = qMore; float s = sin(qArg.y), c = cos(qArg.y); vec2 p = position.xy * vec2(1., qArg.z) * qPos.w; vec3 w;
        if (qMore.x > .5) { p = position.xy * vec2(1., qArg.z) * qPos.w; w = qPos.xyz + vec3(p.x * c + p.y * s, 0., -p.x * s + p.y * c); }
        else { p = vec2(p.x * c - p.y * s, p.x * s + p.y * c); w = qPos.xyz + vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * p.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * p.y; }
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
      fragmentShader: to }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
  }
  begin() { this.n = 0; }
  /** flat: nằm trên mặt đất. op: 0 = cộng sáng, 1 = che nền. */
  put(kind, x, y, z, size, col, alpha, { rot = 0, len = 1, q = 0, flat = 0, w = 0.2, op = 1, seed = 0 } = {}) {
    if (this.n >= this.max) return;
    const i = this.n++ * 4, { a, b, c, d } = this;
    a.array[i] = x; a.array[i + 1] = y; a.array[i + 2] = z; a.array[i + 3] = size; b.array[i] = col.r; b.array[i + 1] = col.g; b.array[i + 2] = col.b; b.array[i + 3] = alpha;
    c.array[i] = kind; c.array[i + 1] = rot; c.array[i + 2] = len; c.array[i + 3] = q; d.array[i] = flat; d.array[i + 1] = w; d.array[i + 2] = op; d.array[i + 3] = seed;
  }
  end() { this.geo.instanceCount = this.n; for (const v of [this.a, this.b, this.c, this.d]) { v.clearUpdateRanges(); v.addUpdateRange(0, this.n * 4); v.needsUpdate = true; } }
}

/** Hạt bay có trọng lực, nảy trên sàn. */
export class Particles {
  constructor(max = 420) { this.list = []; this.max = max; }
  add(o) { if (this.list.length < this.max) this.list.push({ y: 1, vx: 0, vy: 0, vz: 0, t: 0, life: 0.5, size: 0.1, grow: 0, g: 9, drag: 1, kind: F.SPARK, op: 0, spin: 0, rot: 0, alpha: 1, seed: Math.random() * 50, ...o }); }
  burst(n, o, v = 4, up = 3) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = v * (0.35 + Math.random() * 0.75); this.add({ ...o, vx: Math.sin(a) * s + (o.vx || 0), vz: Math.cos(a) * s + (o.vz || 0), vy: up * (0.3 + Math.random()), life: (o.life || 0.5) * (0.7 + Math.random() * 0.6), rot: Math.random() * 6 }); } }
  step(dt, q) {
    let k = 0;
    for (const p of this.list) {
      p.t += dt; if (p.t >= p.life) continue; this.list[k++] = p;
      const f = Math.exp(-p.drag * dt); p.vx *= f; p.vz *= f; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.spin * dt;
      if (p.y < 0.05 && p.vy < 0 && p.g > 0) { p.y = 0.05; p.vy *= -0.35; p.vx *= 0.6; p.vz *= 0.6; p.spin *= 0.5; }
      const u = p.t / p.life;
      q.put(p.kind, p.x, p.y, p.z, Math.max(0.001, p.size + p.grow * p.t) * (p.kind === F.PUFF ? 1 : 1 - u * u), p.col, p.alpha * (p.kind === F.PUFF ? 1 : 1 - u * u), { rot: p.stretch ? Math.atan2(-p.vx, p.vy - p.vz * 0.6) : p.rot, len: p.stretch || 1, q: u, op: p.op, seed: p.seed, flat: p.flat || 0 });
    }
    this.list.length = k;
  }
}

/** Số sát thương: bảng chữ số vẽ một lần, mỗi chữ số một hình vuông. */
export class Numbers {
  constructor(max = 260) {
    const S = 96, c = document.createElement('canvas'); c.width = S * 8; c.height = S * 2; const g = c.getContext('2d'); g.font = `700 82px "Grenze Gotisch", serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    '0123456789+!'.split('').forEach((ch, i) => { const x = (i % 8 + 0.5) * S, y = ((i >> 3) + 0.5) * S; g.lineWidth = 15; g.strokeStyle = '#000'; g.strokeText(ch, x, y + 3); g.fillStyle = '#fff'; g.fillText(ch, x, y + 3); });
    const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; this.max = max; this.n = 0; this.list = [];
    const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage); this.b = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage); this.c = new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2).setUsage(THREE.DynamicDrawUsage);
    q.setAttribute('nPos', this.a); q.setAttribute('nCol', this.b); q.setAttribute('nArg', this.c); q.instanceCount = 0; this.geo = q;
    this.mesh = new THREE.Mesh(q, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { uMap: { value: t } }, transparent: true, depthTest: false, depthWrite: false,
      vertexShader: 'in vec4 nPos, nCol; in vec2 nArg; out vec2 vU; out vec4 vC; void main(){ vC = nCol; float i = nArg.x; vU = (vec2(mod(i, 8.), 1. - floor(i / 8.)) + position.xy * .5 + .5) / vec2(8., 2.); vec4 p = viewMatrix * vec4(nPos.xyz, 1.); p.xy += position.xy * nPos.w + vec2(nArg.y, 0.); gl_Position = projectionMatrix * p; }',
      fragmentShader: 'precision highp float; uniform sampler2D uMap; in vec2 vU; in vec4 vC; out vec4 o; void main(){ vec4 t = texture(uMap, vU); o = vec4(mix(vec3(.05,.01,.06), vC.rgb, t.r), t.a * vC.a); }' }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 9; this.toiDa = 60; this.theo = new Map();
  }
  /** Số sát thương lên quái: con vừa hiện số thì cộng dồn vào số đó, đông quá thì bỏ số nhỏ, để sân không bị chữ che kín. */
  don(id, x, y, z, v, chi, col, size) {
    const p = this.theo.get(id); if (p && p.t < 0.32 && p.con) { p.v += v; p.text = String(p.v); if (chi) { p.col = col; p.size = size; } return; }
    if (this.list.length >= this.toiDa && !chi) return; const q = this.add(x, y, z, v, col, size); q.v = v; q.con = true; q.mo = 0.8; if (this.theo.size > 300) this.theo.clear(); this.theo.set(id, q);
  }
  add(x, y, z, text, col, size = 0.2) { if (this.list.length > this.toiDa) this.list.shift().con = false; const o = { x: x + (Math.random() - 0.5) * 0.5, y, z, text: String(text), col, size, t: 0, vx: (Math.random() - 0.5) * 1.2 }; this.list.push(o); return o; }
  step(dt) {
    let n = 0; this.list = this.list.filter((p) => (p.con = p.con && p.t < 0.7, (p.t += dt) < 0.75));
    for (const p of this.list) {
      const k = p.t / 0.75, pop = p.t < 0.09 ? 0.6 + p.t / 0.09 * 0.75 : 1.35 - Math.min(0.35, (p.t - 0.09) * 3), s = p.size * pop, y = p.y + 1.5 * p.t - 1.3 * p.t * p.t;
      for (let i = 0; i < p.text.length && n < this.max; i++, n++) {
        const d = '0123456789+!'.indexOf(p.text[i]); this.a.array.set([p.x + p.vx * p.t, y, p.z, s], n * 4); this.b.array.set([p.col.r, p.col.g, p.col.b, (k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1) * (p.mo || 1)], n * 4); this.c.array.set([d, (i - (p.text.length - 1) / 2) * s * 0.98], n * 2);
      }
    }
    this.geo.instanceCount = n; for (const v of [this.a, this.b, this.c]) v.needsUpdate = true;
  }
}
