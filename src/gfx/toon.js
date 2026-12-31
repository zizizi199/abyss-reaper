// Ánh sáng và cách tô kiểu truyện tranh dùng chung cho sân và hiệu ứng.
import * as THREE from 'three';

/** Góc nhìn chéo cố định kiểu 2.5D: máy quay song song, xoay 45 độ, chúc 30 độ. */
export const YAW = Math.PI / 4, PITCH = Math.PI / 6;
export const RIGHT = new THREE.Vector3(Math.cos(YAW), 0, -Math.sin(YAW)), TOWARD = new THREE.Vector3(Math.sin(YAW), 0, Math.cos(YAW));
export const LIGHT = new THREE.Vector3().addScaledVector(RIGHT, -0.5).addScaledVector(TOWARD, 0.42).add(new THREE.Vector3(0, 0.85, 0)).normalize();
export const time = { value: 0 };

/** Khoảng trống quanh nhân vật của mình: hiệu ứng vũ khí mờ đi ở đó để luôn thấy mình đứng đâu. uMe: tâm (điểm ảnh), bán kính, độ đậm ở giữa; uBo: như uMe nhưng quanh con trùm; uDam: độ đậm chung, chỉnh trong Cài đặt. */
export const CHUA = { uMe: { value: new THREE.Vector4(-1e5, -1e5, 1, 1) }, uBo: { value: new THREE.Vector4(-1e5, -1e5, 1, 1) }, uDam: { value: 1 } };
/** Bọc một bộ tô hiệu ứng để nó tự mờ theo CHUA. k: phần chịu ảnh hưởng của độ đậm chung. */
export const chua = (fs, k = 1) => `${fs.replace(/void main\(\s*\)\s*\{/, 'uniform vec4 uMe, uBo; uniform float uDam; void ve_() {')}
void main() { ve_(); vec2 g_ = (gl_FragCoord.xy - uMe.xy) / vec2(uMe.z, uMe.z * 1.2), b_ = (gl_FragCoord.xy - uBo.xy) / vec2(uBo.z, uBo.z * 1.2); o *= mix(1., uDam, ${k.toFixed(2)}) * mix(uMe.w, 1., smoothstep(.6, 1.15, length(g_))) * mix(uBo.w, 1., smoothstep(.55, 1.1, length(b_))); }`;

const HASH = /* glsl */`
  float h13(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float noise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(mix(h13(i), h13(i + vec3(1,0,0)), f.x), mix(h13(i + vec3(0,1,0)), h13(i + vec3(1,1,0)), f.x), f.y), mix(mix(h13(i + vec3(0,0,1)), h13(i + vec3(1,0,1)), f.x), mix(h13(i + vec3(0,1,1)), h13(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;
const TOON = /* glsl */`
  vec3 srgb(vec3 c) { c = clamp(c, 0., 1.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
  uniform vec3 uLight, uRim; uniform float uTime;
  vec3 toon(vec3 col, float ao, vec3 n, vec3 v, float seed) {
    float l = dot(n, uLight) * .5 + .5; l = l * mix(.55, 1., ao) + (seed - .5) * .05; float e = fwidth(l) + .008;
    vec3 ink = mix(vec3(.028, .016, .04), col * .2, .55), c = mix(ink, col * .6, smoothstep(.44 - e, .44 + e, l));
    c = mix(c, col * 1.06, smoothstep(.62 - e, .62 + e, l)); c = mix(c, col * 1.32 + .03, smoothstep(.93 - e, .93 + e, l) * .6);
    float f = 1. - max(0., dot(n, v)); return mix(c, uRim, smoothstep(.56, .62, f * .9) * .35 * ao);
  }
`;
export const HASH_TOON = HASH + TOON;
