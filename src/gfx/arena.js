// Sân Hầm Mộ: nền gạch tự vẽ, cột, quan tài, nến, hồ lửa, hồ hồn. Toàn bộ sinh từ hạt giống, không có file ảnh hay model.
import { gopDinh, rutGon } from './luoi.js';
import * as THREE from 'three';
import { rng } from '../sim/map.js';
import { ARENA } from '../sim/physics.js';
import { HASH_TOON, LIGHT, PITCH, RIGHT, TOWARD, YAW, time } from './toon.js';

const PI = Math.PI, TAU = PI * 2;
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

/** Sắc thái từng khu. nen: sắc, độ đậm, độ sáng gạch; da: lệch sắc của đá; hop: hoạ tiết giữa sân; am: hai màu loang của ánh sáng nền. */
const SAC = [
  { nen: [238, 22, 30], mach: '#1b1530', da: [0, 0, 0], hop: '.75, .42, .1', am: ['1.', '.75, 1.05, 1.2'] },
  { nen: [186, 26, 29], mach: '#0f2230', da: [-0.13, 0.02, 0], hop: '.25, .7, .75', am: ['.85, 1., 1.05', '.6, 1.1, 1.15'] },
  { nen: [342, 28, 27], mach: '#240c1a', da: [0.17, 0.06, -0.02], hop: '.85, .5, .16', am: ['1.08, .95, .9', '1.15, .85, .95'] },
  { nen: [262, 16, 21], mach: '#12080f', da: [0.1, -0.06, -0.08], hop: '.9, .22, .1', am: ['1.05, .9, .95', '1.2, .8, .75'] },
];
/** Một ô nền 14 mét, lặp liền mép. */
function floorTexture(seed, khu) {
  const { nen: [H0, S0, L0], mach } = SAC[khu];
  const S = 1792, U = S / 14, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), R = rng(seed);
  g.fillStyle = mach; g.fillRect(0, 0, S, S);
  const n = 10, cell = S / n, used = new Set();
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    if (used.has(i + j * n)) continue;
    let w = 1, h = 1; const r = R();
    if (r < (khu === 2 ? 0.8 : 0.22) && i < n - 1 && !used.has(i + 1 + j * n)) w = 2; else if (r < 0.4 && j < n - 1) h = 2;
    for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) used.add(i + a + (j + b) * n);
    const x = i * cell + 3, y = j * cell + 3, W = w * cell - 6, H = h * cell - 6, hue = H0 + R() * 26, l = L0 + R() * 7, k = 5;
    const jit = () => (R() - 0.5) * k * 2;
    const path = () => { g.beginPath(); g.moveTo(x + k + q[0], y + q[1]); g.lineTo(x + W - k + q[2], y + q[3]); g.lineTo(x + W + q[4] * 0.3, y + k); g.lineTo(x + W + q[5] * 0.3, y + H - k); g.lineTo(x + W - k, y + H + q[6] * 0.3); g.lineTo(x + k, y + H + q[7] * 0.3); g.lineTo(x, y + H - k); g.lineTo(x, y + k); g.closePath(); }, q = Array.from({ length: 8 }, jit);
    path(); g.fillStyle = hsl(hue, S0, l); g.fill(); g.save(); g.clip();
    for (let b = 0; b < 7; b++) { g.fillStyle = hsl(hue + (R() - 0.5) * 40, 24, l + (R() - 0.5) * 9, 0.5); g.beginPath(); const px = x + R() * W, py = y + R() * H, s = 20 + R() * 60; for (let a = 0; a < 7; a++) { const t = a / 7 * TAU, d = s * (0.6 + R() * 0.5); g.lineTo(px + Math.cos(t) * d, py + Math.sin(t) * d * 0.7); } g.fill(); }
    g.lineWidth = 7; g.strokeStyle = hsl(hue, 26, l + 13, 0.55); g.beginPath(); g.moveTo(x + 3, y + H - 4); g.lineTo(x + 3, y + 3); g.lineTo(x + W - 4, y + 3); g.stroke();
    g.strokeStyle = hsl(hue, 30, 12, 0.5); g.lineWidth = 9; g.beginPath(); g.moveTo(x + W - 3, y + 6); g.lineTo(x + W - 3, y + H - 3); g.lineTo(x + 6, y + H - 3); g.stroke();
    if (khu === 2) for (let b = 1; b < 4; b++) { g.strokeStyle = hsl(hue, 30, l - 8, 0.6); g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y + H * b / 4 + jit()); g.lineTo(x + W, y + H * b / 4 + jit()); g.stroke(); } // ván sàn
    if (R() < 0.4) { // nứt; ở Đáy Vực có nham thạch rỉ dưới khe
      const do_ = khu === 3 && R() < 0.6; g.strokeStyle = do_ ? '#ff7a26' : '#17112a'; if (do_) { g.shadowColor = '#ff4a10'; g.shadowBlur = 26; } let px = x + R() * W, py = y, a = PI / 2 + (R() - 0.5); g.lineWidth = 3.5; g.beginPath(); g.moveTo(px, py);
      for (let s = 0; s < 9; s++) { a += (R() - 0.5) * 1.1; px += Math.cos(a) * 22; py += Math.sin(a) * 22; g.lineTo(px, py); } g.stroke(); g.strokeStyle = hsl(hue, 26, l + 14, 0.35); g.lineWidth = 1.6; g.translate(3, 2); g.stroke();
    }
    g.restore();
    if (khu === 1 && R() < 0.3) { g.fillStyle = 'rgba(70, 190, 200, .22)'; g.beginPath(); g.ellipse(x + W * R(), y + H * R(), 40 + R() * 70, 24 + R() * 36, R() * 3, 0, TAU); g.fill(); } // vũng nước
    if (R() < 0.13) { g.fillStyle = hsl(150, 24, 24, 0.5); for (let b = 0; b < 12; b++) { g.beginPath(); g.arc(x + R() * W, y + (R() < 0.5 ? 0 : H) + (R() - 0.5) * 16, 4 + R() * 11, 0, TAU); g.fill(); } }
  }
  void U;
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 2; t.colorSpace = THREE.NoColorSpace; return t;
}

function sigilTexture() {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), m = S / 2; g.translate(m, m); g.strokeStyle = '#fff'; g.lineCap = 'round';
  const ring = (r, w, dash) => { g.lineWidth = w; g.setLineDash(dash || []); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); g.setLineDash([]); };
  ring(490, 12); ring(455, 5); ring(400, 9); ring(150, 9); ring(120, 4); ring(428, 26, [10, 27]);
  for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * PI / 3); g.lineWidth = 8; g.beginPath(); g.moveTo(0, -150); g.bezierCurveTo(150, -220, 150, -340, 0, -395); g.bezierCurveTo(-150, -340, -150, -220, 0, -150); g.stroke(); g.lineWidth = 4; g.beginPath(); g.arc(0, -285, 34, 0, TAU); g.stroke(); g.restore(); }
  for (let i = 0; i < 3; i++) { g.rotate(PI / 3 * (i ? 2 : 0)); g.lineWidth = 6; g.beginPath(); g.moveTo(0, -112); g.lineTo(97, 56); g.lineTo(-97, 56); g.closePath(); g.stroke(); }
  g.globalCompositeOperation = 'destination-out'; const R = rng(7); for (let i = 0; i < 260; i++) { g.beginPath(); const a = R() * TAU, r = Math.sqrt(R()) * 500; g.arc(Math.cos(a) * r, Math.sin(a) * r, 2 + R() * 11, 0, TAU); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}

/** Ảnh hạt lặp liền mép, dùng thay cho hàm nhiễu trong bộ tô. */
function hatTexture() {
  const S = 128, d = new Uint8Array(S * S * 4), R = rng(99), G = [8, 16, 32].map((n) => ({ n, v: Array.from({ length: n * n }, () => R()) })), s = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let v = 0, a = 0.55; for (const { n, v: V } of G) { const u = x / S * n, w = y / S * n, i = u | 0, j = w | 0, f = s(u - i), g = s(w - j), q = (a1, b1) => V[(a1 % n) + (b1 % n) * n]; v += a * ((q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g); a *= 0.55; } const o = (y * S + x) * 4; d[o] = d[o + 1] = d[o + 2] = Math.min(255, v * 255); d[o + 3] = 255; }
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

/** Gom hình tĩnh vào một lưới, màu nằm ở đỉnh. */
export class Stone {
  constructor(lech) { this.lech = lech; this.P = []; this.N = []; this.C = []; this.O = []; }
  add(geo, col, m, ao = null) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m); g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal, c = new THREE.Color(col), avg = new Map(), key = (i) => `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`;
    if (c.b > c.r) c.offsetHSL(...this.lech); // chỉ đá đổi sắc theo khu, sáp nến và xương giữ màu
    for (let i = 0; i < p.count; i++) { const v = avg.get(key(i)) || avg.set(key(i), [0, 0, 0]).get(key(i)); v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); }
    for (let i = 0; i < p.count; i++) { this.P.push(p.getX(i), p.getY(i), p.getZ(i)); this.N.push(n.getX(i), n.getY(i), n.getZ(i)); const v = avg.get(key(i)), l = Math.hypot(...v) || 1; this.O.push(v[0] / l, v[1] / l, v[2] / l); this.C.push(c.r, c.g, c.b, ao ? ao(p.getY(i)) : 1); }
  }
  /** Ánh sáng nến và hồ chiếu lên đá: đá đứng yên nên tính một lần ở đỉnh. */
  geo(lights) { const L = lights.map((l) => ({ x: l[0], z: l[1], r: l[2], c: new THREE.Color(l[3]) })), D = []; for (let i = 0; i < this.P.length; i += 3) { const c = [0, 0, 0]; for (const l of L) { const dx = l.x - this.P[i], dy = 0.7 - this.P[i + 1], dz = l.z - this.P[i + 2], d = Math.hypot(dx, dy, dz), q = 1 - d / l.r; if (q <= 0) continue; const w = Math.max(0, (this.N[i] * dx + this.N[i + 1] * dy + this.N[i + 2] * dz) / (d + 0.001) + 0.15) * q * 1.9; c[0] += l.c.r * w; c[1] += l.c.g * w; c[2] += l.c.b * w; } D.push(...c); }
    const g = new THREE.BufferGeometry(), A = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k)); A('position', this.P, 3); A('normal', this.N, 3); A('outn', this.O, 3); A('tone', this.C, 4); A('lum', D, 3); return g; }
}
export const at = (x, y, z, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z);

const VEIL = /* glsl */`
  // cột đứng che trước người chơi thì thưa dần để vẫn nhìn thấy người
  void veil(vec3 p) { if (p.y < .35) return; for (int i = 0; i < 4; i++) if (uNear[i].z > 0.) { vec3 d = p - vec3(uNear[i].x, 0., uNear[i].y); float t = dot(d, uT), r = dot(d, uRt), y = d.y * .866 - t * .5; if (t < .35) continue; float k = length(vec2(r / 1.25, (y - .85) / 1.5)); vec2 q = floor(mod(gl_FragCoord.xy, 4.)); float b = mod(q.x * 5. + q.y * 7. + q.x * q.y * 3., 16.) / 16.; if (k < 1. && b > smoothstep(.35, 1., k) * .9 + .12) discard; } }
`;

export function buildArena(obstacles, seed, view, gl, khu = 0) {
  const root = new THREE.Group(), R = rng(seed ^ 0xbeef), pools = obstacles.filter((o) => o.kind === 'fire' || o.kind === 'soul'), lights = [];
  for (const o of pools) lights.push([o.x, o.z, 4.6, o.kind === 'fire' ? '#ff7a2a' : '#37d8d0', 0.6]);
  for (const o of obstacles) if (o.kind === 'candle') lights.push([o.x, o.z, 2.9, '#ffab4a', 0.62]);

  // nền: màu sáng của nến và hồ được tính một lần rồi cất vào ảnh; mỗi khung hình chỉ còn tra ảnh, nên card tích hợp cũng nhẹ
  const pit = new Float32Array(16 * 4), lp = new Float32Array(24 * 4), lc = new Float32Array(24 * 3), col = new THREE.Color(), near = Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0)), SIZE = ARENA * 2 + 1.2;
  pools.forEach((o, i) => pit.set([o.x, o.z, o.hw, o.hd], i * 4));
  lights.slice(0, 24).forEach((l, i) => { lp.set([l[0], l[1], l[2], l[4]], i * 4); col.set(l[3]); lc.set([col.r, col.g, col.b], i * 3); });
  root.userData.den = lights.map((l) => ({ x: l[0], z: l[1], r: l[2], s: l[4], c: new THREE.Color(l[3]) })); root.userData.near = near;
  const bake = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter }), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, uniforms: { uPit: { value: pit }, uLp: { value: lp }, uLc: { value: lc }, uLight: { value: LIGHT }, uRim: { value: new THREE.Color() } }, vertexShader: 'out vec2 u; void main(){ u = position.xy; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `precision highp float; ${HASH_TOON} uniform vec4 uPit[16]; uniform vec4 uLp[24]; uniform vec3 uLc[24]; in vec2 u; out vec4 o;
      void main(){ vec2 p = u * ${(SIZE / 2).toFixed(2)}; float edge = 9.; for (int i = 0; i < ${Math.max(1, pools.length)}; i++) { vec2 d = abs(p - uPit[i].xy) - uPit[i].zw; edge = min(edge, max(max(d.x, d.y), 0.)); }
        float k0 = .62 + .75 * noise(vec3(p * .16, 3.)); vec3 l = vec3(0.); for (int i = 0; i < ${Math.max(1, Math.min(24, lights.length))}; i++) { float d = length(p - uLp[i].xy) / uLp[i].z, k = max(0., 1. - d); l += uLc[i] * (k * k * 1.25 + smoothstep(.62, .7, k) * .16) * uLp[i].w; }
        float m = k0 * mix(.4, 1., smoothstep(0., .55, edge)); vec2 w = ${(ARENA + 0.6).toFixed(1)} - abs(p); m *= smoothstep(-.2, 3.2, min(w.x, w.y)) * .75 + .25; vec3 tint = mix(vec3(${SAC[khu].am[0]}), vec3(${SAC[khu].am[1]}), smoothstep(.35, .75, noise(vec3(p * .11, 9.))));
        o = vec4((tint * (.95 + l * 2.3)) * m / 3. + (h13(vec3(p * 91., 2.)) - .5) / 255., 1.); }` })), old = gl.getRenderTarget(); quad.frustumCulled = false; const sc = new THREE.Scene(); sc.add(quad); gl.setRenderTarget(bake); gl.render(sc, new THREE.Camera()); gl.setRenderTarget(old); quad.geometry.dispose(); quad.material.dispose(); root.userData.bake = bake;
  const holes = pools.map((o) => [o.x - o.hw, o.x + o.hw, o.z - o.hd, o.z + o.hd]), fp = [], fi = [], xs = [...new Set([-SIZE / 2, SIZE / 2, ...holes.flatMap((h) => [h[0], h[1]])])].sort((a, b) => a - b); // khoét hồ bằng lưới, khỏi phải bỏ điểm ảnh
  for (let i = 0; i < xs.length - 1; i++) { const x0 = xs[i], x1 = xs[i + 1], cut = holes.filter((h) => h[0] < x1 - 1e-4 && h[1] > x0 + 1e-4).sort((a, b) => a[2] - b[2]); let z = -SIZE / 2; for (const h of [...cut, [0, 0, SIZE / 2, SIZE / 2]]) { if (h[2] > z) { const n = fp.length / 3; fp.push(x0, 0, z, x1, 0, z, x1, 0, h[2], x0, 0, h[2]); fi.push(n, n + 2, n + 1, n, n + 3, n + 2); } z = Math.max(z, h[3]); } }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(fp), 3)); fg.setIndex(fi);
  const fu = { uMap: { value: floorTexture(seed, khu) }, uSig: { value: sigilTexture() }, uBake: { value: bake.texture }, uTime: time, uNear: { value: near } };
  const floor = new THREE.Mesh(fg, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: fu,
    vertexShader: 'uniform vec4 uNear[4]; out vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `precision highp float; uniform sampler2D uMap, uSig, uBake; uniform float uTime; uniform vec4 uNear[4]; in vec2 vP; out vec4 o;
      void main(){ vec2 p = vP; vec3 c = texture(uMap, p / 14.).rgb; c *= c; float r = dot(p, p); if (r < 18.5) { float a = texture(uSig, p / 8.6 + .5).a; c = mix(c, vec3(${SAC[khu].hop}) * (.8 + .2 * sin(uTime * 1.4)), a * .5); }
        vec3 l = texture(uBake, p / ${SIZE.toFixed(2)} + .5).rgb * 3.; vec2 d = p - uNear[0].xy; l += vec3(.46, .40, .58) * uNear[0].z * max(0., 1. - dot(d, d) * .024); o = vec4(sqrt(c * l), 1.); }` }));
  floor.renderOrder = -10; root.add(floor);

  const S = new Stone(SAC[khu].da), foot = (y) => Math.min(1, 0.35 + y * 1.6);
  for (const o of obstacles) {
    if (o.kind === 'column') {
      const h = R() < 0.35 ? 1.1 + R() * 0.8 : 3.0 + R() * 0.7, c = '#7d74a6', y = R() * PI;
      S.add(new THREE.BoxGeometry(1.24, 0.22, 1.24), '#5f5788', at(o.x, 0.11, o.z, y), foot); S.add(new THREE.CylinderGeometry(0.5, 0.58, 0.2, 14), c, at(o.x, 0.32, o.z, y), foot);
      const fl = new THREE.Shape(); for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, r = 0.42 + (i % 4 === 0 ? -0.055 : i % 4 === 2 ? 0.012 : 0); if (i) fl.lineTo(Math.cos(a) * r, Math.sin(a) * r); else fl.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
      const sh = new THREE.ExtrudeGeometry(fl, { depth: h, bevelEnabled: false, steps: 4 }).rotateX(-PI / 2), p = sh.attributes.position; if (h < 2) for (let i = 0; i < p.count; i++) if (p.getY(i) > h - 0.01) p.setY(i, h + Math.sin(p.getX(i) * 9 + o.x) * 0.16 + Math.sin(p.getZ(i) * 13) * 0.1);
      S.add(sh, c, at(o.x, 0.42, o.z, y), foot);
      if (h > 2) { S.add(new THREE.CylinderGeometry(0.62, 0.45, 0.24, 14), c, at(o.x, 0.52 + h, o.z, y)); S.add(new THREE.BoxGeometry(1.3, 0.22, 1.3), '#8d84b6', at(o.x, 0.75 + h, o.z, y)); }
      else for (let i = 0; i < 4; i++) S.add(new THREE.DodecahedronGeometry(0.13 + R() * 0.12, 0), '#6a6292', at(o.x + (R() - 0.5) * 2, 0.08, o.z + (R() - 0.5) * 2, R() * 6, R() * 6), foot);
    } else if (o.kind === 'coffin') {
      const f = (s, d, b) => { const q = new THREE.Shape([[-0.32, -1.1], [0.32, -1.1], [0.52, -0.45], [0.36, 1.1], [-0.36, 1.1], [-0.52, -0.45]].map((v) => new THREE.Vector2(v[0] * s, v[1] * (1 - (1 - s) * 0.5)))); return new THREE.ExtrudeGeometry(q, { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1 }).rotateX(-PI / 2); };
      S.add(f(1, 0.4, 0.03), '#5d5288', at(o.x, 0.04, o.z, -o.a), foot); S.add(f(1.06, 0.07, 0.04), '#7a70a8', at(o.x, 0.52, o.z, -o.a + (R() < 0.35 ? 0.13 : 0)));
      S.add(new THREE.BoxGeometry(0.09, 0.05, 1.0), '#b7a7d4', at(o.x, 0.65, o.z, -o.a)); const c = Math.cos(-o.a), s = Math.sin(-o.a); S.add(new THREE.BoxGeometry(0.46, 0.05, 0.09), '#b7a7d4', at(o.x + s * -0.2, 0.65, o.z + c * -0.2, -o.a));
    } else if (o.kind === 'candle') {
      S.add(new THREE.CylinderGeometry(0.3, 0.36, 0.07, 9), '#3f3658', at(o.x, 0.035, o.z), foot);
      for (let i = 0; i < 4; i++) { const a = i * 1.7 + o.x, r = i ? 0.17 : 0, h = 0.2 + R() * 0.26 + (i ? 0 : 0.14), x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r; S.add(new THREE.CylinderGeometry(0.05, 0.065, h, 7), '#e6d3ae', at(x, 0.07 + h / 2, z)); (o.wicks ||= []).push([x, 0.1 + h, z]); }
    } else {
      const c = o.kind === 'fire' ? '#8c5f86' : '#5f7fae', w = 0.42; // viền hồ
      for (const [x, z, a, b] of [[0, -1, o.hw + w, w / 2], [0, 1, o.hw + w, w / 2], [-1, 0, w / 2, o.hd], [1, 0, w / 2, o.hd]]) S.add(new THREE.BoxGeometry(a * 2, 0.16, b * 2), c, at(o.x + x * (o.hw + w / 2), 0.08, o.z + z * (o.hd + w / 2)));
      for (const [x, z, ry, L] of [[0, -1, 0, o.hw], [-1, 0, PI / 2, o.hd]]) S.add(new THREE.PlaneGeometry(L * 2, 1.0), o.kind === 'fire' ? '#b8505a' : '#3f8fa8', at(o.x + x * o.hw, -0.515, o.z + z * o.hd, ry));
      for (const x of [-1, 1]) for (const z of [-1, 1]) S.add(new THREE.BoxGeometry(0.6, 0.3, 0.6), '#7d74a6', at(o.x + x * (o.hw + 0.2), 0.15, o.z + z * (o.hd + 0.2), PI / 4));
    }
  }
  const W = ARENA + 0.6; // tường bao
  for (let i = -5; i <= 5; i++) for (const [x, z] of [[i * W / 5, -W - 0.4], [-W - 0.4, i * W / 5], [W + 0.4, i * W / 5], [i * W / 5, W + 0.4]]) {
    const front = z > W || x > W; S.add(new THREE.BoxGeometry(1.1, front ? 0.7 : 2.4, 1.1), '#5b5282', at(x, front ? 0.35 : 1.2, z), foot); if (!front) S.add(new THREE.ConeGeometry(0.8, 0.7, 4), '#453d68', at(x, 2.75, z, PI / 4));
  }
  for (const [x, z, a, b, h] of [[0, -W - 0.4, W, 0.35, 1.6], [-W - 0.4, 0, 0.35, W, 1.6], [W + 0.4, 0, 0.35, W, 0.4], [0, W + 0.4, W, 0.35, 0.4]]) S.add(new THREE.BoxGeometry(a * 2, h, b * 2), '#4a4270', at(x, h / 2, z), foot);
  const bones = new THREE.CapsuleGeometry(0.035, 0.26, 2, 6); for (let i = 0; i < 34; i++) { const x = (R() * 2 - 1) * (ARENA - 1), z = (R() * 2 - 1) * (ARENA - 1); if (Math.hypot(x, z) < 5 || pools.some((o) => Math.abs(o.x - x) < o.hw + 0.8 && Math.abs(o.z - z) < o.hd + 0.8)) continue; if (R() < 0.3) S.add(new THREE.IcosahedronGeometry(0.12, 1), '#b6aac0', at(x, 0.09, z)); for (let k = 0; k < 3; k++) S.add(bones, '#a89cb4', at(x + (R() - 0.5) * 0.7, 0.04, z + (R() - 0.5) * 0.7, R() * 6, 0, PI / 2)); }

  const geo = gopDinh(S.geo(lights)), uni = { uLight: { value: LIGHT }, uRim: { value: new THREE.Color('#5d5a9c') }, uTime: time, uOut: { value: 2 }, uView: view, uNear: fu.uNear, uGrain: { value: hatTexture() }, uT: { value: TOWARD }, uRt: { value: RIGHT }, uEye: { value: new THREE.Vector3(Math.sin(YAW) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(YAW) * Math.cos(PITCH)) } };
  const VS = 'in vec4 tone; in vec3 outn, lum; out vec3 vL; uniform float uOut; uniform vec2 uView; out vec3 vN, vP; out vec4 vC; void main(){ vN = normal; vP = position; vC = tone; vL = lum; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);\n#ifdef OUTLINE\n vec3 n = normalize((viewMatrix * vec4(outn, 0.)).xyz); gl_Position.xy += n.xy * uOut / uView * gl_Position.w; gl_Position.z += .0008 * gl_Position.w;\n#endif\n}';
  const body = new THREE.Mesh(geo, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: uni, vertexShader: VS, fragmentShader: `precision highp float; ${HASH_TOON} uniform sampler2D uGrain; uniform vec4 uNear[4]; uniform vec3 uEye, uT, uRt; in vec3 vN, vP, vL; in vec4 vC; out vec4 o; ${VEIL}
    void main(){ veil(vP); vec3 n = normalize(vN); vec2 q = abs(n.y) > .7 ? vP.xz : vec2(vP.x + vP.z, vP.y); float g = texture(uGrain, q * .23).r, g2 = texture(uGrain, q * .9 + .3).r; vec3 b = vC.rgb * (.7 + .34 * g + .24 * g2); vec3 c = toon(b, vC.a, n, uEye, g2) * .8 + b * vL; float near = 0.; for (int i = 0; i < 4; i++) near = max(near, uNear[i].z * smoothstep(9., 3., length(vP.xz - uNear[i].xy))); c *= .72 + .4 * near; o = vec4(srgb(c), 1.); }` }));
  const line = new THREE.Mesh(rutGon(geo, 'position', 'outn'), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: uni, side: THREE.BackSide, defines: { OUTLINE: 1 }, vertexShader: VS, fragmentShader: `precision highp float; uniform vec4 uNear[4]; uniform vec3 uT, uRt; in vec3 vP; out vec4 o; ${VEIL} void main(){ veil(vP); o = vec4(.09, .05, .14, 1.); }` }));
  const shade = new THREE.Mesh(rutGon(geo, 'position'), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: uni, transparent: true, depthWrite: false, stencilWrite: true, stencilFunc: THREE.NotEqualStencilFunc, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp, side: THREE.DoubleSide,
    vertexShader: 'uniform vec3 uLight; void main(){ vec3 w = position; float h = max(0., w.y); w.xz -= uLight.xz / uLight.y * h * .8; w.y = position.y < -.01 ? -9. : .015; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }', fragmentShader: 'precision highp float; out vec4 o; void main(){ o = vec4(.03, .0, .08, .42); }' }));
  shade.renderOrder = -6; body.renderOrder = 0; line.renderOrder = 0; for (const m of [body, line, shade]) { m.frustumCulled = false; root.add(m); }

  // mặt hồ: dung nham và nước hồn
  for (const kind of ['fire', 'soul']) {
    const ps = pools.filter((o) => o.kind === kind); if (!ps.length) continue;
    const P = [], I = []; ps.forEach((o, i) => { for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push(o.x + x * o.hw, -0.55, o.z + z * o.hd); I.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I);
    const [a, b, d, e] = kind === 'fire' ? ['.30,.03,.03', '.95,.16,.02', '1.,.5,.06', '1.,.9,.45'] : ['.02,.10,.16', '.04,.35,.42', '.12,.72,.70', '.75,1.,.95'];
    root.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { uTime: time, uGrain: uni.uGrain, uLight: { value: LIGHT }, uRim: { value: new THREE.Color() } }, vertexShader: 'out vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      fragmentShader: `precision highp float; ${HASH_TOON} uniform sampler2D uGrain; in vec3 vP; out vec4 o; void main(){ vec2 p = vP.xz; float t = uTime * .35; vec2 w = vec2(texture(uGrain, p * .12 + t * .03).r, texture(uGrain, p * .12 + vec2(.4, .7) - t * .025).r) * .3; float n = texture(uGrain, p * .2 + w + vec2(t * .02, 0.)).r * .7 + texture(uGrain, p * .43 - w + vec2(0., t * .04)).r * .3 + .03;
        vec3 c = vec3(${a}); c = mix(c, vec3(${b}), smoothstep(.36, .40, n)); c = mix(c, vec3(${d}), smoothstep(.52, .55, n)); c = mix(c, vec3(${e}), smoothstep(.68, .70, n)); o = vec4(srgb(c), 1.); }` })));
  }
  root.userData.wicks = obstacles.flatMap((o) => o.wicks || []); root.userData.pools = pools; root.userData.nen = obstacles.map((o) => (o.kind === 'candle' ? { x: o.x, z: o.z } : null));
  return root;
}
