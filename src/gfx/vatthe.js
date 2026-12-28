// Đồ vật dựng bằng khối: rương gỗ, rương của trùm, cổng đá sang khu mới. Vẽ cùng kiểu mảng màu và nét mực với sân.
import * as THREE from 'three';
import { Stone, at } from './arena.js';
import { HASH_TOON, LIGHT, PITCH, YAW, time } from './toon.js';

const PI = Math.PI, box = (a, b, c) => new THREE.BoxGeometry(a, b, c), EYE = new THREE.Vector3(Math.sin(YAW) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(YAW) * Math.cos(PITCH));

/** Bộ tô chung cho đồ vật có thể di chuyển. */
function voSon(view) {
  const uni = { uLight: { value: LIGHT }, uRim: { value: new THREE.Color('#8a7ad0') }, uTime: time, uView: view, uEye: { value: EYE } };
  const VS = `in vec4 tone; in vec3 outn; uniform vec2 uView; out vec3 vN, vP; out vec4 vC; void main(){ vN = mat3(modelMatrix) * normal; vP = position; vC = tone; vec4 w = modelMatrix * vec4(position, 1.); gl_Position = projectionMatrix * viewMatrix * w;
    #ifdef OUTLINE
    vec3 n = normalize((modelViewMatrix * vec4(outn, 0.)).xyz); gl_Position.xy += n.xy * 2.2 / uView; gl_Position.z += .0008;
    #endif
    }`;
  return [
    new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: uni, side: THREE.DoubleSide, vertexShader: VS, fragmentShader: `precision highp float; ${HASH_TOON} uniform vec3 uEye; in vec3 vN, vP; in vec4 vC; out vec4 o;
      void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float g = noise(vP * 5.), k = step(1.5, vC.a); vec3 b = vC.rgb * (.86 + .28 * g); vec3 c = toon(b, min(vC.a, 1.), n, uEye, g) + b * .1; if (k > .5) c = vC.rgb * (1.15 + .35 * sin(uTime * 5. + vP.x * 9. + vP.z * 7.)); o = vec4(srgb(c), 1.); }` }),
    new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: uni, side: THREE.BackSide, defines: { OUTLINE: 1 }, vertexShader: VS, fragmentShader: 'precision highp float; out vec4 o; void main(){ o = vec4(.07, .035, .11, 1.); }' }),
  ];
}
const khoi = (S, son) => { const g = S.geo([]), r = new THREE.Group(); for (const m of son) { const q = new THREE.Mesh(g, m); q.frustumCulled = false; r.add(q); } return r; };
const SANG = () => 2; // độ che 2 = chỗ tự phát sáng (vàng trong rương, mắt sọ, khe nham thạch)

/** Đầu lâu có sừng, mặt hướng +z. */
function so(S, x, y, z, k, sung, rx = 0) {
  const M = (a, b, c, ry = 0, r2 = 0, rz = 0) => at(a * k, b * k, c * k, ry, r2, rz).premultiply(at(x, y, z, 0, rx));
  S.add(new THREE.SphereGeometry(0.2 * k, 10, 8).scale(1, 1.02, 0.86), '#d8ccc0', M(0, 0.04, 0)); S.add(box(0.2 * k, 0.15 * k, 0.17 * k), '#c4b6aa', M(0, -0.16, 0.05));
  for (const s of [-1, 1]) {
    S.add(new THREE.SphereGeometry(0.055 * k, 7, 6), '#1a0c18', M(s * 0.08, 0.02, 0.15));
    if (sung) for (const [a, b, l, g] of [[0.2, 0.1, 0.2, 1.25], [0.33, 0.2, 0.22, 0.35]]) S.add(new THREE.ConeGeometry((l === 0.2 ? 0.075 : 0.055) * k, (l + 0.08) * k, 7), '#d79a4a', M(s * a, b, 0, 0, 0, -s * g));
  }
}

export class DoVat {
  constructor(scene, view) { this.scene = scene; this.son = voSon(view); this.kho = [[], []]; this.congs = {}; }
  /** Rương: thân và nắp riêng để nắp mở được. to: rương của trùm. */
  dungRuong(to) {
    const T = new Stone([0, 0, 0]), N = new Stone([0, 0, 0]), k = to ? 1.25 : 1, W = 1.05 * k, H = 0.46 * k, D = 0.66 * k, go = to ? '#5e1f4e' : '#8a5a3c', go2 = to ? '#431238' : '#6d432c', dai = to ? '#d9a441' : '#6f78b4', foot = (y) => Math.min(1, 0.4 + y * 2);
    T.add(box(W, H, D), go2, at(0, H / 2 + 0.05, 0), foot); for (const y of [0.17, 0.36]) T.add(box(W + 0.02, 0.13 * k, D + 0.02), go, at(0, y * k + 0.03, 0), foot);
    for (const s of [-1, 1]) { T.add(box(0.13 * k, H + 0.05, D + 0.08), dai, at(s * W * 0.33, H / 2 + 0.06, 0), foot); for (const z of [-1, 1]) T.add(box(0.17 * k, 0.12 * k, 0.17 * k), dai, at(s * (W / 2 - 0.03), 0.06, z * (D / 2 - 0.02))); }
    T.add(box(W + 0.06, 0.06, D + 0.06), dai, at(0, H + 0.05, 0)); T.add(box(W - 0.1, 0.05, D - 0.1), '#ffcf5a', at(0, H + 0.07, 0), SANG);
    const R = (i) => { const q = Math.sin(i * 91.7) * 437.5; return q - Math.floor(q); };
    for (let i = 0; i < 26; i++) T.add(i % 5 === 4 ? new THREE.OctahedronGeometry(0.075 * k) : new THREE.CylinderGeometry(0.065 * k, 0.065 * k, 0.025, 8), i % 5 === 4 ? (to ? '#ff4a6a' : '#5affd0') : i % 2 ? '#ffd76a' : '#e8982e', at((R(i) - 0.5) * (W - 0.24), H + 0.1 + R(i + 50) * 0.07, (R(i + 99) - 0.5) * (D - 0.24), R(i) * 6, R(i + 7) * 0.8), SANG);
    // nắp: nửa ống tròn, gốc toạ độ ở bản lề phía sau
    const vom = (r, w, c, x) => { const g = new THREE.CylinderGeometry(r, r, w, 14, 1, false, 0, PI).rotateZ(PI / 2); g.scale(1, 0.82, 1); N.add(g, c, at(x, 0.03, D / 2)); };
    // CylinderGeometry xoay quanh z: nửa cung nằm phía trên
    vom(D / 2, W, go, 0); for (const s of [-1, 1]) vom(D / 2 + 0.035, 0.13 * k, dai, s * W * 0.33); N.add(box(W + 0.05, 0.07, 0.05), dai, at(0, 0.03, D)); N.add(box(W - 0.06, 0.02, D - 0.06), to ? '#7a2c5e' : '#c06a34', at(0, 0.01, D / 2));
    if (to) { so(N, 0, 0.13, D + 0.09, 0.85, true); for (const x of [-0.24, 0, 0.24]) N.add(new THREE.ConeGeometry(0.05, 0.2, 6), '#e8b04a', at(x * k, D * 0.41 + 0.12, D / 2)); }
    else { N.add(box(0.17, 0.17, 0.05), '#e8b04a', at(0, -0.02, D + 0.04)); N.add(box(0.045, 0.075, 0.03), '#2a1420', at(0, -0.03, D + 0.06)); }
    const r = new THREE.Group(), nap = khoi(N, this.son); nap.position.set(0, H + 0.08, -D / 2); r.add(khoi(T, this.son), nap); r.userData = { nap, to, cao: H }; r.rotation.y = YAW - 0.5; return r;
  }
  dungCong(khu) {
    const S = new Stone([0, 0, 0]), [da, da2, vien] = [['#8078b8', '#5f5894', '#a79fe0'], ['#5f86a0', '#42657e', '#8fd0c4'], ['#96632f', '#5c2f4c', '#e2a94c'], ['#5e2430', '#3f1522', '#c88a6a']][khu], foot = (y) => Math.min(1, 0.45 + y);
    S.add(box(3.3, 0.2, 1.7), da2, at(0, 0.1, 0), foot); S.add(box(2.9, 0.18, 1.25), da, at(0, 0.28, 0), foot);
    // vòm nhọn kiểu nhà thờ: trụ thẳng rồi hai cung gặp nhau ở đỉnh
    const vien_ = (w, h, top) => { const L = [[-w, 0], [-w, h]]; for (let i = 1; i <= 10; i++) { const a = i / 10 * PI / 2; L.push([-w * Math.cos(a) ** 0.92, h + (top - h) * Math.sin(a) ** 0.9]); } return [...L, ...L.slice(0, -1).reverse().map(([x, y]) => [-x, y])]; };
    const vom = (w, h, t, w2, h2, t2, d, z, c) => { const s = new THREE.Shape(vien_(w, h, t).map((v) => new THREE.Vector2(...v))); s.holes.push(new THREE.Path(vien_(w2, h2, t2).map(([x, y]) => new THREE.Vector2(x, y + (y ? 0 : 0.001))))); S.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 }), c, at(0, 0.34, z), foot); };
    vom(1.34, 1.55, 2.85, 0.84, 1.4, 2.3, 0.5, -0.3, da); vom(0.98, 1.44, 2.46, 0.83, 1.38, 2.28, 0.12, 0.2, vien);
    for (const s of [-1, 1]) {
      for (const y of [0.75, 1.3]) S.add(box(0.56, 0.07, 0.62), da2, at(s * 1.09, 0.34 + y, -0.03)); S.add(box(0.62, 0.16, 0.7), da, at(s * 1.13, 1.98, -0.05)); S.add(new THREE.ConeGeometry(0.17, 0.62, 6), vien, at(s * 1.22, 2.36, -0.05));
      if (khu === 1) for (const [x, y, r] of [[1.2, 0.7, 0.2], [1.12, 1.5, 0.15], [0.9, 2.4, 0.17]]) S.add(new THREE.IcosahedronGeometry(r, 1).scale(1.1, 0.8, 0.5), '#4f8a4a', at(s * x, y + 0.2, 0.24)); // rêu
      if (khu === 3) for (let i = 0; i < 4; i++) { const g = new THREE.TorusGeometry(1.15 - i * 0.12, 0.075 - i * 0.008, 6, 10, 1.7); S.add(g, '#c49a88', at(s * 0.62, 1.05 + i * 0.35, 0.3 - i * 0.12, s > 0 ? 0 : PI, 0, -0.75)); } // xương sườn ôm hai bên
    }
    S.add(new THREE.ConeGeometry(0.15, 0.6, 6), vien, at(0, 3.45, -0.05)); so(S, 0, 2.86, 0.32, 1.25, khu >= 2);
    if (khu === 3) for (let i = 0; i < 6; i++) S.add(box(0.05, 0.02, 0.3 + (i % 3) * 0.14), '#ff7a2a', at(-1.2 + i * 0.48, 0.385, 0.35 - (i % 2) * 0.2, i * 1.3), SANG);
    const g = khoi(S, this.son), M = [['#1a1050', '#7a5aff', '#cfc4ff'], ['#04283a', '#1fb8b0', '#c8fff0'], ['#3a1405', '#e8872a', '#ffe9a8'], ['#2a0208', '#e02a2a', '#ffc08a']][khu].map((c) => new THREE.Color(c));
    const mat = new THREE.Mesh(new THREE.PlaneGeometry(1.76, 2.4), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: time, uA: { value: M[0] }, uB: { value: M[1] }, uC: { value: M[2] }, uMo: { value: 0 }, uLight: { value: LIGHT }, uRim: { value: M[1] } }, vertexShader: 'out vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `precision highp float; ${HASH_TOON} uniform vec3 uA, uB, uC; uniform float uMo; in vec2 u; out vec4 o; void main(){ vec2 p = (u - vec2(.5, .47)) * vec2(1.76, 2.4); float w = p.y > .27 ? .86 * pow(max(0., 1. - pow((p.y - .27) / .95, 2.)), .55) : .86; if (abs(p.x) > w) discard; float r = length(p * vec2(1., .8)), a = atan(p.y, p.x); float s = noise(vec3(cos(a + r * 5. - uTime * 1.6) * 1.7, sin(a + r * 5. - uTime * 1.6) * 1.7, r * 3. - uTime * .7)); s = s + (1. - r) * .32; float m = uMo * 1.5 - r * .5; if (m < s * .4) discard; vec3 c = mix(uA, uB, step(.52, s)); c = mix(c, mix(uB, uC, .5), step(.7, s)); c = mix(c, uC, step(.85, s) + smoothstep(.12, .0, w - abs(p.x)) * .6); o = vec4(srgb(c), 1.); }` }));
    mat.position.set(0, 1.55, 0.02); mat.renderOrder = 1; g.add(mat); g.userData = { mat, mau: M[1], sang: M[2] }; g.rotation.y = YAW; return g;
  }
  /** Dựng sẵn mọi món trước trận để lúc xuất hiện không khựng. */
  lamNong() { for (const to of [0, 1]) this.lay(to); for (const k of [1, 2, 3]) this.cong(k); this.xong(); }
  /** Lấy một rương rảnh trong kho. Gọi lại mỗi khung hình cho từng rương đang có. */
  lay(to) { const L = this.kho[to]; let r = L.find((q) => !q.userData.ban); if (!r) { r = this.dungRuong(!!to); L.push(r); this.scene.add(r); } r.userData.ban = true; r.visible = true; return r; }
  cong(khu) { let g = this.congs[khu]; if (!g) { g = this.congs[khu] = this.dungCong(khu); this.scene.add(g); } g.visible = true; g.userData.ban = true; return g; }
  bat() { for (const r of [...this.kho.flat(), ...Object.values(this.congs)]) r.userData.ban = false; }
  xong() { for (const r of [...this.kho.flat(), ...Object.values(this.congs)]) if (!r.userData.ban) r.visible = false; }
}
