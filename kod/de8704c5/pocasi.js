/** Pocasi: jasno, polojasno, zatazeno, inverze, mlha, snezeni a vanice. Meni mraky, svetlo, mlhu, vitr a vlocky kolem kamery; prechody jsou plynule. */
import * as THREE from 'three/webgpu';
import { attribute, texture, varying, uniform, wgslFn } from 'three/tsl';
import { U, SPOL, kostkaTex, bezPohybu, REZIM } from './spolecne.js';
import { MLHA } from './mlha.js';
import { vektor } from './vzduch.js';
const v = wgslFn(/* wgsl */`
fn vlockaV(q: vec3f, a: vec4f, cam: vec3f, t: f32, vi: vec4f, po: vec3f) -> vec3f { let B = vec3f(30., 19., 30.); let r = a.w; let pad = 1.1 + r * .9; var p = a.xyz * B + vec3f(po.x, -pad * t, po.z) * vec3f(1. + .25 * (r - .5), 1., 1. + .25 * (r - .5)); p += vec3f(sin(t * (1.1 + r) + a.x * 40.), .3 * sin(t * (1.7 + r) + a.y * 50.), cos(t * (.9 + r) + a.z * 40.)) * (.25 + .3 * r) * (1. + vi.w); p = (fract((p - cam) / B + .5) - .5) * B; let l = length(p); let d = normalize(p); let s = max(.013 + .017 * r, l * .0013) * step(a.x * .97 + .015, vi.z); let rych = normalize(vec3f(vi.x, -pad, vi.y)); var y = rych - d * dot(rych, d); let ly = length(y); y = y / max(ly, .05); let x = normalize(cross(y, d)); return cam + p + (x * q.x * (1. - .35 * vi.w) + y * q.y * (1. + 3.4 * vi.w * ly)) * s; }`);
const b = wgslFn(/* wgsl */`
fn vlockaB(p: vec3f, q: vec2f, a: vec4f, cam: vec3f, s: vec3f, sc: vec3f, am: texture_2d<f32>) -> vec4f { let l = distance(p, cam); let r = length(q); let mu = max(dot(normalize(p - cam), s), 0.); let c = celovky(p, vec3f(0.), am) * 1.6 + okoli6(vec3f(0., 1., 0.), am) * 1.25 + sc * (.10 + .9 * pow(mu, 6.)) * .35; let o = smoothstep(1., .25, r) * smoothstep(.35, 1.4, l) * (1. - smoothstep(10., 15., l)) * min(1., (.013 + .017 * a.w) / (l * .0013) * 1.4); return vec4f(c, o * .85); }`, [SPOL]);
/** nebe = [beranky, rasy] vysoko nad kupami, mraky = pokryti, tma = kolik slunce uberou, seda = sediva obloha bez tvaru, snih = vlocky, vitr (m/s), zakal = opar do dalky, mlha = [hladina, hustota, vlny, mekkost, mnozstvi] */
export const DRUHY = {
  jasno: { jm: 'Jasno', nebe: [.10, .62], mraky: .10, tma: 0, seda: 0, snih: 0, zakal: .75, mlha: [500, .010, 40, 30, 0] },
  polojasno: { jm: 'Polojasno', nebe: [.46, .55], mraky: .53, tma: 0, seda: 0, snih: 0, zakal: 1, mlha: [500, .010, 40, 30, 0] },
  zatazeno: { jm: 'Zataženo', mraky: 1.35, tma: .88, seda: .80, snih: 0, zakal: 2.6, mlha: [500, .010, 40, 30, 0] },
  inverze: { jm: 'Inverze', nebe: [.30, .70], mraky: .20, tma: 0, seda: 0, snih: 0, zakal: 1.05, mlha: [905, .017, 62, 34, 1] },
  mlha: { jm: 'Mlha', jas: .92, mraky: .60, tma: .55, seda: .45, snih: 0, zakal: 3, mlha: [1520, .0125, 210, 120, 1] },
  snezi: { jm: 'Sněží', jas: .95, mraky: 1.15, tma: 1, seda: 1, snih: .95, zakal: 7, mlha: [2300, .0014, 100, 200, 1] },
  vanice: { jm: 'Vánice', jas: .95, mraky: 1.15, tma: 1, seda: 1, snih: 1, zakal: 9, mlha: [2300, .0105, 260, 200, 1], prot: 1 } };
/* vlocky, mlhu i vlajky zene tentyz vitr, ve kterem se leta */ for (const j in DRUHY) DRUHY[j].vitr = vektor(j);
export class Pocasi {
  constructor() {
    const n = REZIM.lehky ? 12000 : 34000, g = new THREE.InstancedBufferGeometry(), A = new Float32Array(n * 4); let s = 7; for (let i = 0; i < n * 4; i++) A[i] = ((s = (s * 16807) % 2147483647) - 1) / 2147483646; g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]); g.setAttribute('vl', new THREE.InstancedBufferAttribute(A, 4)); g.instanceCount = n;
    /** xy vitr, z mnozstvi vlocek, w protazeni ve vichru */ this.vitr = uniform(new THREE.Vector4(1.6, .8, 0, 0)); /** kam uz vitr vlocky odnesl */ this.posun = uniform(new THREE.Vector3()); const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), q = attribute('position', 'vec3'), a = attribute('vl', 'vec4'), p = varying(v({ q, a, cam: U.kam, t: U.cas, vi: this.vitr, po: this.posun })); m.positionNode = p; m.colorNode = b({ p, q: varying(q.xy), a: varying(a), cam: U.kam, s: U.slunce, sc: U.barva, am: texture(kostkaTex) }); this.mesh = new THREE.Mesh(g, bezPohybu(m)); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.jm = 'polojasno'; this.cil = DRUHY.polojasno; this.tma = 0;
  }
  static DRUHY = DRUHY;
  nastav(j, hned) { this.jm = j; this.cil = DRUHY[j]; const m = MLHA.m.value, c = this.cil.mlha; if (MLHA.v.value.w < .02 || hned) m.set(c[0], c[1], c[2], c[3]); if (hned) { this.krok(1e3); } }
  krok(dt) {
    const k = 1 - Math.exp(-dt * .8), c = this.cil, l = (o, p, a) => (o[p] += (a - o[p]) * k), V = this.vitr.value, m = MLHA.m.value, w = MLHA.v.value; /* oblacnost sama kolisa: chvili je mraku vic, chvili min */ const tt = U.cas.value; l(U.mraky.value, 'z', c.mraky + (c.mraky < 1 ? (.050 * Math.sin(tt * .0131) + .035 * Math.sin(tt * .0297 + 1.3)) * Math.min(1, c.mraky * 2) : 0)); l(U.nebe.value, 'z', c.nebe?.[0] ?? 0); l(U.nebe.value, 'w', c.nebe?.[1] ?? 0); l(U.opar.value, 'x', c.zakal); l(V, 'x', c.vitr[0]); l(V, 'y', c.vitr[1]); l(V, 'z', c.snih); l(V, 'w', c.prot ?? 0); l(U.seda, 'value', c.seda); if (c.mlha[4]) l(MLHA.jas, 'value', c.jas ?? .42); l(w, 'w', c.mlha[4]); if (c.mlha[4]) ['x', 'y', 'z', 'w'].forEach((o, i) => l(m, o, c.mlha[i])); const d = Math.min(dt, .1); this.posun.value.x += V.x * d; this.posun.value.z += V.y * d; w.x += V.x * d * 2.2; w.y += V.y * d * 2.2; w.z = c.mlha[4] && c.mlha[0] < 1100 ? 1 : 0;
    this.mesh.visible = V.z > .01; const z = this.tma + (c.tma - this.tma) * k; if (Math.abs(z - (this.zat ?? 0)) > .004 || (z !== this.zat && Math.abs(z - c.tma) < .003)) { this.zat = z; this.naZmenu?.(z); } this.tma = z;
  }
}
