// Susano'o Giáng Thế: chiến thần samurai bằng hồn lửa đứng sau lưng người chơi, vung trường đao chém quái, khi đỡ đòn thì xoay một vòng quét sạch.
// Toàn bộ dựng bằng khối trong mã: giáp ngực, giáp vai xếp lớp, mũ sừng, mặt nạ quỷ, bờm, đao. Không tải tệp nào.
import * as THREE from 'three';
import { Stone, at } from './arena.js';
import { F } from './fx.js';
import { K, M } from './phep.js';
import { gopDinh } from './luoi.js';
import { CHUA, HASH_TOON, LIGHT, chua, PITCH, TOWARD, YAW, time } from './toon.js';

const PI = Math.PI, TAU = PI * 2, cl = (t) => Math.min(1, Math.max(0, t)), ra = (t) => 1 - (1 - cl(t)) ** 3, sm = (t) => { t = cl(t); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, lech = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
// chất liệu ghi ở độ che của đỉnh: giáp, vàng, sáng, hồn, lưỡi đao, bờm, xương
const GIAP = 1, VANG = 2, SANG = 3, HON = 4, LUOI = 5, BOM = 6, NGA = 7;
const HONG = 0, NGUC = 1, DAU = 2, TAYT = 3, CANGT = 4, BANT = 5, TAYP = 6, CANGP = 7, BANP = 8, VAIT = 9, VAIP = 10, N = 11;
const CHA = [-1, 0, 1, 1, 3, 4, 1, 6, 7, 1, 1], GOC = [[0, 0, 0], [0, 0.14, 0], [0, 1.08, 0.04], [0.66, 0.84, 0], [0, -0.58, 0], [0, -0.54, 0], [-0.66, 0.84, 0], [0, -0.58, 0], [0, -0.54, 0], [0.66, 0.86, 0], [-0.66, 0.86, 0]];
const MAU = { giap: '#3a3178', giap2: '#28205a', vang: '#e2a53c', nga: '#e8def5', hon: '#5a49d0', bom: '#d9d6ff', mat_na: '#4b2f8c', ngoc: '#2fd0ff', luoi: '#cfd2ff', toi: '#0c0820', mat: '#ffc414' };
const box = (a, b, c) => new THREE.BoxGeometry(a, b, c), cau = (r, n = 12) => new THREE.SphereGeometry(r, n, Math.max(6, n * 0.7 | 0)), tru = (a, b, h, n = 12, mo = false, s = 0, l = TAU) => new THREE.CylinderGeometry(a, b, h, n, 1, mo, s, l), non = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n);
/** Ống thon dần chạy theo đường cong: sừng, bờm. */
function ong(P, r0, r1, n = 10, m = 6, det = 1) {
  const c = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(c, n, 1, m, false), p = g.attributes.position, C = c.getSpacedPoints(n); for (let i = 0; i <= n; i++) { const r = mix(r0, r1, (i / n) ** 1.2); for (let k = 0; k <= m; k++) { const j = i * (m + 1) + k; p.setXYZ(j, C[i].x + (p.getX(j) - C[i].x) * r, C[i].y + (p.getY(j) - C[i].y) * r, C[i].z + (p.getZ(j) - C[i].z) * r * det); } } return g;
}

function dungHinh() {
  const S = Array.from({ length: N }, () => new Stone([0, 0, 0])), TO = new THREE.Matrix4().makeScale(1.24, 1.24, 1.24), A = (b, g, c, m, v) => S[b].add(g, MAU[c] || c, b === DAU ? TO.clone().multiply(m) : m, () => v);
  // hông: đai vàng, tám vạt giáp bốn lớp
  A(HONG, tru(0.43, 0.47, 0.24, 14).scale(1, 1, 0.74), 'giap2', at(0, 0.04, 0), GIAP); A(HONG, tru(0.485, 0.49, 0.09, 14).scale(1, 1, 0.74), 'vang', at(0, 0.05, 0), VANG); A(HONG, tru(0.13, 0.13, 0.08, 6).rotateX(PI / 2), 'vang', at(0, 0.04, 0.36), VANG); A(HONG, cau(0.07, 8), 'mat', at(0, 0.04, 0.40), SANG);
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; for (let l = 0; l < 5; l++) { const r = 0.45 + l * 0.055, m = at(Math.sin(a) * r, -0.16 - l * 0.15, Math.cos(a) * r * 0.8, a, -0.30); A(HONG, box(0.37 + l * 0.03, 0.165, 0.045), l % 2 ? 'giap2' : 'giap', m, GIAP); A(HONG, box(0.38 + l * 0.03, 0.028, 0.056), 'vang', m.clone().multiply(at(0, -0.07, 0.003)), VANG); } }
  // ngực: thân giáp, hai mảng ngực, vành vàng, lõi sáng giữa ngực, nẹp dọc bụng
  A(NGUC, new THREE.LatheGeometry([[0.40, -0.06], [0.43, 0.10], [0.50, 0.32], [0.58, 0.56], [0.60, 0.74], [0.50, 0.92], [0.26, 1.03], [0.0, 1.05]].map((p) => new THREE.Vector2(...p)), 16).scale(1, 1, 0.68), 'giap2', at(0, 0, 0), GIAP);
  for (let i = 0; i < 4; i++) { const y = 0.03 + i * 0.11, r = 0.435 + i * 0.034; A(NGUC, tru(r + 0.02, r, 0.085, 16).scale(1, 1, 0.70), 'giap', at(0, y, 0), GIAP); A(NGUC, tru(r + 0.028, r + 0.024, 0.02, 16).scale(1, 1, 0.70), 'vang', at(0, y - 0.045, 0), VANG); }
  for (const s of [-1, 1]) { A(NGUC, cau(0.30, 12).scale(1, 0.80, 0.52), 'giap', at(s * 0.25, 0.68, 0.24, s * 0.25), GIAP); A(NGUC, box(0.10, 0.42, 0.05), 'vang', at(s * 0.40, 0.88, 0.20, s * 0.3, -0.85), VANG); A(NGUC, tru(0.07, 0.07, 0.05, 8).rotateX(PI / 2), 'vang', at(s * 0.36, 0.70, 0.40, s * 0.35), VANG); }
  A(NGUC, new THREE.TorusGeometry(0.135, 0.032, 6, 16), 'vang', at(0, 0.60, 0.43), VANG); A(NGUC, cau(0.115, 10).scale(1, 1, 0.5), 'mat', at(0, 0.60, 0.42), SANG); A(NGUC, new THREE.OctahedronGeometry(0.12).scale(0.75, 1.25, 0.6), 'ngoc', at(0, 0.90, 0.40), SANG); A(NGUC, tru(0.19, 0.23, 0.24, 10), 'hon', at(0, 1.06, 0.02), HON); A(NGUC, tru(0.27, 0.36, 0.12, 14, true).scale(1, 1, 0.85), 'vang', at(0, 0.98, 0), VANG);
  // đầu: mặt nạ quỷ tím tối, mắt vàng, nanh; mũ giáp, vành che gáy bốn lớp, sừng trăng lưỡi liềm vàng, bờm
  A(DAU, cau(0.27, 14).scale(0.92, 1.08, 0.92), 'toi', at(0, 0.23, 0.07), GIAP); A(DAU, tru(0.225, 0.13, 0.22, 7), 'mat_na', at(0, 0.055, 0.15), GIAP); A(DAU, tru(0.235, 0.228, 0.03, 7), 'vang', at(0, 0.165, 0.15), VANG); A(DAU, new THREE.ConeGeometry(0.05, 0.16, 4), 'mat_na', at(0, 0.235, 0.335, 0, 0.2), GIAP);
  for (const s of [-1, 1]) {
    { const e = new THREE.Shape([[-0.105, -0.045], [0.02, -0.062], [0.115, 0.045], [0.10, 0.075]].map(([x, y]) => new THREE.Vector2(x * s, y))); A(DAU, new THREE.ExtrudeGeometry(e, { depth: 0.05, bevelEnabled: false }), 'mat', at(s * 0.115, 0.265, 0.285, s * 0.28), SANG); } A(DAU, box(0.22, 0.05, 0.10), 'mat_na', at(s * 0.115, 0.350, 0.300, s * 0.28, 0, s * 0.42), GIAP);
    A(DAU, non(0.032, 0.15, 6), 'nga', at(s * 0.105, 0.125, 0.335, 0, 0.15, s * -0.12), NGA); A(DAU, box(0.030, 0.10, 0.03), 'toi', at(s * 0.035, 0.05, 0.345, 0, 0.35), GIAP); A(DAU, box(0.10, 0.20, 0.03), 'vang', at(s * 0.40, 0.34, 0.12, s * 0.9, 0, s * -0.15), VANG);
  }
  A(DAU, new THREE.SphereGeometry(0.325, 16, 8, 0, TAU, 0, PI / 2).scale(1, 0.98, 1.08), 'giap', at(0, 0.36, 0), GIAP); for (let i = 0; i < 8; i++) A(DAU, new THREE.TorusGeometry(0.327, 0.013, 4, 8, PI / 2).scale(1, 0.98, 1), 'vang', at(0, 0.36, 0, i / 8 * TAU), VANG); A(DAU, tru(0.05, 0.075, 0.07, 8), 'vang', at(0, 0.69, 0), VANG);
  A(DAU, tru(0.325, 0.405, 0.055, 12, true, -1.0, 2.0), 'giap2', at(0, 0.372, 0.02), GIAP); A(DAU, tru(0.402, 0.412, 0.022, 12, true, -1.0, 2.0), 'vang', at(0, 0.342, 0.02), VANG); A(DAU, tru(0.332, 0.336, 0.05, 16, true).scale(1, 1, 1.08), 'vang', at(0, 0.395, 0), VANG);
  for (let i = 0; i < 4; i++) { const a = 1.20 + i * 0.03, r = 0.34 + i * 0.055, y = 0.31 - i * 0.095; A(DAU, tru(r, r + 0.075, 0.115, 16, true, a, TAU - 2 * a), i % 2 ? 'giap2' : 'giap', at(0, y, -0.01), GIAP); A(DAU, tru(r + 0.074, r + 0.082, 0.022, 16, true, a, TAU - 2 * a), 'vang', at(0, y - 0.055, -0.01), VANG); }
  { const P = [], n = 18, R = 0.60, d = 0.0988, r = 0.549, A0 = 2.18, a1 = Math.atan2(R * Math.sin(A0), R * Math.cos(A0) + d); for (let i = 0; i <= n; i++) { const a = A0 * (2 * i / n - 1); P.push([Math.sin(a) * R, -Math.cos(a) * R]); } for (let i = n - 1; i > 0; i--) { const a = a1 * (2 * i / n - 1); P.push([Math.sin(a) * r, d - Math.cos(a) * r]); } // sừng trăng lưỡi liềm vàng trước trán
    A(DAU, new THREE.ExtrudeGeometry(new THREE.Shape(P.map((p) => new THREE.Vector2(...p))), { depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 }), 'vang', at(0, 1.05, 0.27, 0, -0.20), VANG); A(DAU, tru(0.075, 0.075, 0.08, 8).rotateX(PI / 2), 'vang', at(0, 0.50, 0.38), VANG); A(DAU, cau(0.05, 8), 'mat', at(0, 0.50, 0.42), SANG); }
  for (let i = 0; i < 11; i++) { const a = PI + (i - 5) * 0.27, x = Math.sin(a), z = Math.cos(a), l = 1 + ((i * 5) % 4) * 0.13; A(DAU, ong([[x * 0.28, 0.30, z * 0.28], [x * 0.50, 0.08, z * 0.52], [x * 0.60, -0.42 * l, z * 0.62 - 0.04], [x * 0.55, -0.95 * l, z * 0.55 - 0.16 - (i % 3) * 0.07]], 0.125, 0.008, 9, 5, 0.6), 'bom', at(0, 0, 0), BOM); }
  // tay: bắp tay bằng hồn, giáp ống tay có nẹp vàng, nắm tay
  for (const [s, T, C, B, V] of [[1, TAYT, CANGT, BANT, VAIT], [-1, TAYP, CANGP, BANP, VAIP]]) {
    A(T, cau(0.215, 10), 'hon', at(0, 0, 0), HON); A(T, tru(0.20, 0.155, 0.58, 10), 'hon', at(0, -0.28, 0), HON); A(T, tru(0.205, 0.195, 0.05, 10), 'vang', at(0, -0.40, 0), VANG); A(C, cau(0.175, 9), 'giap', at(0, 0, 0), GIAP); A(C, non(0.075, 0.20, 6), 'vang', at(0, 0.0, -0.20, 0, -PI / 2 - 0.3), VANG);
    A(C, tru(0.155, 0.215, 0.46, 10), 'giap2', at(0, -0.27, 0), GIAP); for (let i = 0; i < 3; i++) A(C, tru(0.178 + i * 0.022, 0.186 + i * 0.022, 0.032, 10), 'vang', at(0, -0.14 - i * 0.145, 0), VANG); A(C, box(0.05, 0.40, 0.17), 'giap', at(s * 0.185, -0.27, 0, 0, 0, s * 0.10), GIAP);
    A(B, box(0.25, 0.20, 0.25), 'giap2', at(0, -0.06, 0), GIAP); A(B, box(0.27, 0.05, 0.27), 'vang', at(0, 0.03, 0), VANG); for (let i = 0; i < 4; i++) { A(B, box(0.13, 0.13, 0.055), 'hon', at(s * -0.03, -0.19, -0.095 + i * 0.063), HON); A(B, cau(0.040, 6), 'giap', at(s * 0.05, -0.135, -0.095 + i * 0.063), GIAP); } A(B, box(0.06, 0.12, 0.08), 'hon', at(s * -0.13, -0.13, 0.06, 0, 0.5), HON);
    A(V, cau(0.27, 10).scale(0.95, 0.62, 1.12), 'giap', at(s * 0.06, 0.10, 0), GIAP); for (let i = 0; i < 5; i++) { const R = 0.62, w = 1.02 + i * 0.05, m = at(s * (0.20 + i * 0.075), 0.08 - i * 0.150, 0, s > 0 ? 0 : PI, 0, 0).multiply(at(0, 0, 0, 0, 0, 0.36)).multiply(at(-R, 0, 0)); A(V, tru(R, R, 0.175, 9, true, PI / 2 - w / 2, w), i % 2 ? 'giap2' : 'giap', m, GIAP); A(V, tru(R + 0.012, R + 0.012, 0.036, 9, true, PI / 2 - w / 2, w), 'vang', m.clone().multiply(at(0, -0.075, 0)), VANG); }
  }
  // trường đao: cán quấn, chắn tay tròn, lưỡi cong dài
  A(BANP, tru(0.036, 0.036, 0.86, 7).rotateX(PI / 2), 'toi', at(0, -0.16, 0.0), GIAP); for (let i = 0; i < 6; i++) A(BANP, tru(0.045, 0.045, 0.035, 7).rotateX(PI / 2), 'vang', at(0, -0.16, -0.38 + i * 0.05 + (i > 2 ? 0.42 : 0)), VANG); A(BANP, tru(0.16, 0.16, 0.045, 12).rotateX(PI / 2), 'vang', at(0, -0.16, 0.42), VANG);
  { const P = [], n = 16, D = 2.75, cg = (u) => 0.34 * u * u; for (let i = 0; i <= n; i++) { const u = i / n; P.push([0.44 + u * D, cg(u) - 0.105 * (1 - 0.15 * u)]); } P.push([0.44 + D * 1.075, cg(1) + 0.10]); for (let i = n; i >= 0; i--) { const u = i / n; P.push([0.44 + u * D, cg(u) + 0.075 * (1 - 0.15 * u)]); } A(BANP, new THREE.ExtrudeGeometry(new THREE.Shape(P.map((p) => new THREE.Vector2(...p))), { depth: 0.045, bevelEnabled: false }).rotateY(-PI / 2), 'luoi', at(0.022, -0.16, 0), LUOI); }
  const g = new THREE.BufferGeometry(), T = { P: [], N: [], O: [], C: [] }, X = []; S.forEach((s, b) => { for (const k in T) for (const v of s[k]) T[k].push(v); for (let i = 0; i < s.P.length / 3; i++) X.push(b); }); const D = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k)); D('position', T.P, 3); D('normal', T.N, 3); D('outn', T.O, 3); D('tone', T.C, 4); D('khuc', X, 1); return g;
}

const VS = `in vec4 tone; in vec3 outn; in float khuc; uniform mat4 uB[${N}]; uniform vec2 uView; uniform float uTime, uGam; out vec3 vN, vR; out vec4 vC; out float vK;
  void main(){ int b = int(khuc + .5); mat4 m = uB[b]; vec3 p = position; float bm = step(5.5, tone.a) * step(tone.a, 6.5), d = max(0., .30 - p.y); if (bm > .5) p += vec3(sin(uTime * 3.1 + p.y * 3.5 + p.x * 5.) * .13, 0., sin(uTime * 2.6 + p.y * 3. + p.x * 3.) * .11 - .10) * d; vR = p + vec3(0., khuc * 1.7, 0.); vK = khuc < .5 ? p.y : 9.; vC = tone; vN = mat3(m) * normal; vec4 w = m * vec4(p, 1.);
  #ifdef HAO
  vec3 hn = normalize(mat3(m) * outn); w.xyz += hn * (.11 + .05 * uGam);
  #endif
  gl_Position = projectionMatrix * viewMatrix * w;
  #ifdef HAO
  gl_Position.z += .035;
  #endif
  #ifdef RIA
  vec2 e = (viewMatrix * vec4(mat3(m) * outn, 0.)).xy; gl_Position.xy += e / max(length(e), .3) * RIA / uView; gl_Position.z += LUI;
  #endif
  }`;
const FS = `precision highp float; ${HASH_TOON} uniform vec3 uEye; uniform float uTan, uHien, uGam; in vec3 vN, vR; in vec4 vC; in float vK; out vec4 o;
  void main(){
    #if defined(RIA) || defined(SAU)
    if (vK < -.10 || uTan > 0.) { float s = noise(vR * vec3(4.2, 2.6, 4.2) - vec3(0., uTime * 1.7, 0.)) * .62 + noise(vR * vec3(9., 6., 9.) - vec3(0., uTime * 3., 0.)) * .38; if (1.2 * smoothstep(-.92, -.12, vK) + .10 - s * .95 - uTan * 1.5 < 0.) discard; } // chỉ vạt giáp và lúc đang tan mới cần nhiễu
    #else
    float s1 = noise(vR * vec3(4.2, 2.6, 4.2) - vec3(0., uTime * 1.7, 0.)), s2 = noise(vR * vec3(9., 6., 9.) - vec3(0., uTime * 3., 0.)), s = s1 * .62 + s2 * .38, g = 1.2 * smoothstep(-.92, -.12, vK) + .10 - s * .95 - uTan * 1.5; if (g < 0.) discard; // vạt giáp tan thành lửa ở phía dưới
    #endif
    float mt = floor(vC.a + .5);
    #ifdef SAU
    o = vec4(0.);
    #elif defined(MUC)
    o = vec4(vec3(.018, .008, .05) * uHien, uHien);
    #elif defined(RIA)
    vec3 c = mix(vec3(.20, .17, .95), vec3(1., .30, .06), uGam * .6); o = vec4(srgb(c) * uHien * .85, 0.);
    #elif defined(HAO)
    vec3 n = normalize(vN); float f = 1. - abs(dot(n, uEye)), a = smoothstep(.40, .78, s + f * .30 - .10) * (.30 + .45 * uGam) * uHien; o = vec4(srgb(mix(vec3(.16, .12, .85), vec3(1., .28, .05), uGam * .55)) * a, 0.);
    #else
    vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float l = dot(n, uLight), e = fwidth(l) + .015, k = smoothstep(.06 - e, .06 + e, l), k2 = smoothstep(.60 - e, .60 + e, l), f = 1. - max(0., dot(n, uEye)); vec3 c = vC.rgb; float a = 1.;
    if (mt == 3.) { c = c * (1.05 + .15 * sin(uTime * 6.)) + .10 * k2; }
    else if (mt == 4.) { c = mix(c * .35, c * 1.25, smoothstep(.35, .7, s)) + vec3(.25, .22, 1.) * pow(f, 1.6) * .9; a = .80; }
    else if (mt == 5.) { float m = smoothstep(-.02, -.10, vR.y - ${(BANP * 1.7 - 0.16).toFixed(3)} - .34 * pow(max(0., (vR.z - .44) / 2.75), 2.)); c = mix(vec3(.20, .16, .75), vec3(.85, .88, 1.), max(m, smoothstep(.45, .75, s) * .6)); c = mix(c, vec3(1., .55, .18), uGam * (1. - m) * .28) * 1.15; }
    else { float to = mt == 2. ? .42 + .60 * k + .55 * k2 : mt == 7. ? .34 + .50 * k + .22 * k2 : mt == 6. ? .30 + .42 * k + .30 * k2 : .30 + .70 * k + .75 * k2; c *= to; if (mt < 1.5) c += vec3(.10, .08, .55) * smoothstep(.55, .75, s) * .35; c += vec3(.18, .16, .95) * pow(f, 2.4) * .55; }
    c += vec3(1., .26, .04) * uGam * .30 * pow(f, 1.6); c = mix(c, mix(vec3(.45, .45, 1.), vec3(1., .5, .14), uGam) * 1.2, smoothstep(.13, .0, g)); a *= uHien; o = vec4(srgb(c) * a, a);
    #endif
  }`;

// dáng: góc xoay (độ) của hông, ngực, đầu, tay trái, cẳng trái, bàn trái, tay phải, cẳng phải; rồi hướng mũi đao và hướng sống đao, cổ tay phải tự tính theo đó
const DANG = {
  nghi: [[0, 0, 0], [-2, 8, 0], [-24, -6, 0], [6, 0, 30], [-62, 0, -10], [0, 0, 0], [-14, 0, -40], [-52, 0, 6], [-0.42, 0.90, 0.12], [0, 0, -1]],
  gio: [[-6, 0, 0], [-16, -16, 0], [10, 12, 0], [-70, 0, 30], [-60, 0, 0], [0, 0, 0], [-168, 0, -14], [-34, 0, 0], [0.12, -0.30, -0.94], [0, -0.94, 0.30]],
  bo: [[14, 0, 0], [34, 18, 0], [-22, -12, 0], [24, 0, 42], [-40, 0, 0], [0, 0, 0], [-62, 0, 12], [-6, 0, 0], [0.05, -0.40, 0.92], [0, 0.92, 0.40]],
  ngang0: [[4, -24, 0], [2, -52, 0], [-6, 54, 0], [-50, 0, 24], [-70, 0, 0], [0, 0, 0], [-72, -46, -10], [-34, 0, 0], [-0.86, 0.20, -0.42], [0.42, 0, -0.86]],
  ngang1: [[10, 22, 0], [16, 52, 0], [-12, -46, 0], [20, 0, 50], [-30, 0, 0], [0, 0, 0], [-70, 44, 10], [-6, 0, 0], [0.80, -0.30, 0.50], [-0.50, 0, 0.80]],
  xoay: [[8, 0, 0], [12, -20, -10], [-10, 14, 0], [-20, 0, 80], [-16, 0, 0], [0, 0, 0], [-6, 0, -74], [-4, 0, 0], [-0.90, -0.36, 0.10], [0, 0, 1]],
  gam: [[-8, 0, 0], [-18, 0, 0], [-22, 0, 0], [-16, 0, 72], [-62, 0, 0], [0, 0, 0], [-20, 0, -72], [-58, 0, 0], [-0.55, 0.83, 0], [0, 0, -1]],
}, DO = PI / 180, E3 = new THREE.Euler();
for (const k in DANG) { const d = DANG[k], q = d.slice(0, 8).map((e) => new THREE.Quaternion().setFromEuler(E3.set(e[0] * DO, e[1] * DO, e[2] * DO, 'YXZ'))), z = new THREE.Vector3(...d[8]).normalize(), x = new THREE.Vector3(...d[9]).cross(z).normalize(), y = z.clone().cross(x), w = q[HONG].clone().multiply(q[NGUC]).multiply(q[TAYP]).multiply(q[CANGP]); q.push(w.invert().multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)))); DANG[k] = q; }

const VETM = new THREE.Color('#b9adff');
export class QuyVuong {
  constructor(scene, phep, vet, view) { this.scene = scene; this.phep = phep; this.vet = vet; this.view = view; this.kho = []; }
  /** Một hồn: khung xương, lưới năm lớp vẽ (che sâu, thân, nét mực, viền sáng, hào quang). */
  tao() {
    this.geo ||= gopDinh(dungHinh()); const g = new THREE.Group(), x = Array.from({ length: N }, (_, i) => { const o = new THREE.Object3D(); o.position.set(...GOC[i]); return o; }), goc = new THREE.Object3D(); x.forEach((o, i) => (CHA[i] < 0 ? goc : x[CHA[i]]).add(o));
    const u = { uB: { value: x.map((o) => o.matrixWorld) }, uView: this.view, uTime: time, uLight: { value: LIGHT }, uRim: { value: new THREE.Color() }, uEye: { value: new THREE.Vector3(Math.sin(YAW) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(YAW) * Math.cos(PITCH)) }, uTan: { value: 1 }, uHien: { value: 1 }, uGam: { value: 0 } };
    const lop = (defines, order, them = {}) => { const m = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: Object.assign(u, CHUA), defines, vertexShader: VS, fragmentShader: chua(FS, 0.35), side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, ...them })); m.frustumCulled = false; m.renderOrder = order; g.add(m); };
    lop({ SAU: 1 }, 2, { colorWrite: false, depthWrite: true }); lop({ THAN: 1 }, 3); lop({ RIA: '1.9', LUI: '.0012', MUC: 1 }, 3.2, { side: THREE.BackSide, depthWrite: true }); lop({ RIA: '4.6', LUI: '.035' }, 3.4, { side: THREE.BackSide }); lop({ HAO: 1 }, 3.6, { side: THREE.BackSide }); g.visible = false; this.scene.add(g); return { g, x, goc, u, q: Array.from({ length: N }, () => new THREE.Quaternion()), ban: false };
  }
  /** Dựng sẵn để lần đầu hiện ra không khựng. */
  lamNong() { if (!this.kho.length) this.kho.push(this.tao()); }
  begin() { for (const k of this.kho) k.ban = false; }
  end() { for (const k of this.kho) { k.g.visible = k.ban; k.g.children[4].visible = !this.phep.nhe; } } // máy yếu bỏ lớp hào quang

  /** Ra lệnh đánh tại x, z. tay: 0 bổ dọc, 1 quét ngang, 2 đòn trả xoay một vòng quanh người. */
  danh(h, x, z, cho, tay) { const q = h.qv ||= this.moi(h); q.lenh = { x, z, cho, tay, t: 0, x0: q.x, z0: q.z, a: Math.atan2(x - h.x, z - h.z) }; }
  moi(h) { return { x: h.x - TOWARD.x * 1.2, z: h.z - TOWARD.z * 1.2, y: 0.9, yaw: YAW, co: 1.1, tan: 1, gam: 0, moi: true }; }

  /** Mỗi khung hình. o: { n số lần đỡ còn lại, gam, m độ hiện } */
  ve(h, o, T, dt, face, slot) {
    const ph = this.phep; ph.dat(K.AN, h.x, h.z, 1.45, M.quy, 0.55 * o.m, { q: 0.6, w: 6, seed: 2.9, op: 0.1 });
    for (let i = 0; i < o.n; i++) { const a = T * 1.3 + i / o.n * TAU; ph.cao.put(K.KHIEN, h.x + Math.sin(a) * 1.3, 0.85 + 0.08 * Math.sin(T * 3 + i), h.z + Math.cos(a) * 1.3, 0.34, M.quy, o.m, { q: 0, op: 1, seed: i }); }
    let R = this.kho.find((k) => !k.ban && k.chu === slot) || this.kho.find((k) => !k.ban); if (!R) this.kho.push(R = this.tao()); R.ban = true; R.chu = slot;
    const q = h.qv ||= this.moi(h), L = q.lenh, nx = h.x - TOWARD.x * 1.2, nz = h.z - TOWARD.z * 1.2, na = YAW + Math.max(-0.8, Math.min(0.8, lech(YAW, face))); let d0 = 'nghi', d1 = 'nghi', k = 0, nhanh = 9, hien = o.n ? 0.80 : 0.56, y = 1.0 + 0.08 * Math.sin(T * 1.7), co = 1.1, tx = nx, tz = nz, ty = na, bam = 7, vet = 0, xoay = 0;
    if (L) {
      L.t += dt; const t = L.t, C = L.cho; hien = 0.96; nhanh = 60;
      if (L.tay === 2) { // lùi vào ôm lấy người, xoay tròn một vòng, rồi gầm
        const g0 = 0.13, x1 = 0.36; tx = h.x; tz = h.z; bam = 22; ty = YAW; co = 1.45; y = 0.95; d0 = d1 = 'xoay'; if (t > g0) { xoay = -TAU * 1.25 * sm((t - g0) / x1); vet = t < g0 + x1 + 0.04 ? 1 : 0; } if (t > g0 + x1 + 0.05) { d0 = 'xoay'; d1 = 'gam'; k = ra((t - g0 - x1 - 0.05) / 0.22); tx = nx; tz = nz; xoay = -TAU * 1.25 + 0; xoay = mix(xoay, -TAU, k); hien = mix(0.96, 0.8, k); } if (t > 1.15) q.lenh = null; hien *= 0.92; q.gam = Math.min(1, q.gam + dt * 7);
      } else { // tiến tới vừa tầm đao rồi chém
        const xa = Math.max(-1.2, Math.hypot(L.x - h.x, L.z - h.z) - 3.0), w = C * 0.60; tx = h.x + Math.sin(L.a) * xa - TOWARD.x * 0.5; tz = h.z + Math.cos(L.a) * xa - TOWARD.z * 0.5; ty = L.a; bam = 13; co = 1.22; const A = L.tay ? ['ngang0', 'ngang1'] : ['gio', 'bo']; if (t < w) { d0 = 'nghi'; d1 = A[0]; k = ra(t / w); } else { d0 = A[0]; d1 = A[1]; k = ra((t - w) / (C - w + 0.08)); vet = t < C + 0.12 ? 1 : 0; } y = L.tay ? 1.0 : 1.0 + 0.45 * Math.sin(cl(t / C) * PI) - 0.15 * cl((t - C) * 8);
        if (t > C + 0.12) hien = mix(0.96, 0.62, cl((t - C - 0.12) * 5)); q.gam = Math.min(0.65, q.gam + dt * 4); if (t > C + 0.36) q.lenh = null;
      }
    }
    if (!L || L.tay !== 2) q.gam = Math.max(0, q.gam - dt * (L ? 0 : 1.5)); q.tan = Math.max(0, q.tan - dt * 2.4); const e = 1 - Math.exp(-dt * bam); q.x += (tx - q.x) * e; q.z += (tz - q.z) * e; q.yaw += lech(q.yaw, ty) * (1 - Math.exp(-dt * (L ? 26 : 6))); q.co += (co - q.co) * Math.min(1, dt * 14); q.y += (y - q.y) * Math.min(1, dt * 16);
    const { x, goc, u } = R, Q = this.Q ||= new THREE.Quaternion(), ea = 1 - Math.exp(-dt * nhanh); goc.position.set(q.x, q.y * q.co, q.z); goc.rotation.set(0, q.yaw + xoay, 0); goc.scale.setScalar(q.co); for (let i = 0; i < 9; i++) { Q.copy(DANG[d0][i]).slerp(DANG[d1][i], k); if (q.moi) x[i].quaternion.copy(Q); else x[i].quaternion.slerp(Q, ea); } q.moi = false;
    const tho = Math.sin(T * 1.9); x[NGUC].position.y = GOC[NGUC][1] + 0.012 * tho; for (const [v, t] of [[VAIT, TAYT], [VAIP, TAYP]]) x[v].quaternion.identity().slerp(x[t].quaternion, 0.42); goc.updateMatrixWorld(true); u.uTan.value = Math.max(q.tan, 1 - o.m); u.uHien.value = hien; u.uGam.value = q.gam;
    const P = R.p ||= Array.from({ length: 6 }, () => new THREE.Vector3()), [mui, giua, tam, mui0, giua0, tam0] = P, B = x[BANP].matrixWorld, V = this.v ||= [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]; mui0.copy(mui); giua0.copy(giua); tam0.copy(tam); mui.set(0, 0.24, 3.36).applyMatrix4(B); giua.set(0, -0.10, 1.05).applyMatrix4(B); tam.set(0, 0, 0).applyMatrix4(x[TAYP].matrixWorld);
    if (vet && R.vet) for (const c of [0.33, 0.67]) { const T0 = V[0].copy(tam0).lerp(tam, c), noi = (a, b, v) => { const l = mix(a.distanceTo(tam0), b.distanceTo(tam), c); return v.copy(a).sub(tam0).lerp(V[2].copy(b).sub(tam), c).setLength(l).add(T0); }; this.vet.them('qv' + slot, noi(mui0, mui, this.v1 ||= new THREE.Vector3()), noi(giua0, giua, V[1]), VETM, 1); } R.vet = vet; this.vet.them('qv' + slot, mui, giua, VETM, vet); if (u.uTan.value > 0.8) return;
    if (Math.random() < dt * (10 + 50 * q.gam)) { const v = Math.random(), S = (a, b) => (Math.random() - 0.5) * a + b; ph.parts.add({ x: vet ? mix(giua.x, mui.x, v) : q.x + S(1.6, 0), y: vet ? Math.max(0.1, mix(giua.y, mui.y, v)) : q.y + S(2, 0.8), z: vet ? mix(giua.z, mui.z, v) : q.z + S(1.6, 0), vy: 1.5, g: -1.4, drag: 0.8, life: 0.9, size: 0.08, col: Math.random() < 0.3 + q.gam * 0.5 ? M.lua : M.quy }); }
    if (Math.random() < dt * 22) { const a = Math.random() * TAU; ph.parts.add({ kind: F.FLAME, x: q.x + Math.sin(a) * 0.55, y: q.y * q.co - 0.55, z: q.z + Math.cos(a) * 0.55, vy: -0.5, g: -1.8, drag: 1.4, life: 0.6, size: 0.26, grow: -0.2, col: q.gam > 0.4 ? M.lua : M.quy, op: 0.85, alpha: 0.7 }); }
  }
}
