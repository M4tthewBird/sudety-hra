/** Mraky: objemove kupy z mapy oblacnosti a prostoroveho sumu. Plyne jimi svetlo, hybou se, rostou a mizi, na svahy vrhaji stiny.
 *  Paprsky se pocitaji v polovicnim rozliseni (pokazde jiny bod ze ctverice) a skladaji se v case do plneho. */
import * as THREE from 'three/webgpu';
import { texture, texture3D, sampler, uniform, screenCoordinate, screenUV, wgslFn, wgsl } from 'three/tsl';
import { SPOL, U, kostkaTex, STIN_MRAKU, REZIM } from './spolecne.js';
const nacti3 = async (u, n) => { const r = await fetch('assets/obloha/' + u + '.u8.gz'), a = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), t = new THREE.Data3DTexture(a, n, n, n); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
const LM = 28000, NM = 512;
/** Mapa oblacnosti 28 x 28 km (na krajich navazuje): r = sila mraku (1 uprostred, klesa ke kraji a s poradim, kdy mrak vznikne), g = vyska vrcholu. */
function mapaMraku() {
  let s = 90210; const R = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, C = [], G = Array.from({ length: 64 }, R), vel = (x, z) => { const u = x / LM * 8, v = z / LM * 8, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, f = (t) => t * t * (3 - 2 * t), g = (p, q) => G[((q % 8 + 8) % 8) * 8 + ((p % 8 + 8) % 8)]; return (g(i, j) * (1 - f(a)) + g(i + 1, j) * f(a)) * (1 - f(b)) + (g(i, j + 1) * (1 - f(a)) + g(i + 1, j + 1) * f(a)) * f(b); };
  const m = 17; for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const x = (i + .5 + (R() - .5) * .95) / m * LM, z = (j + .5 + (R() - .5) * .95) / m * LM, r = 330 + 980 * R() ** 2.2, k = 1.1 + R() * 1.0, a = .42 + (R() - .5) * .9; C.push({ x, z, rx: r * k, rz: r / Math.sqrt(k), c: Math.cos(a), s: Math.sin(a), p: Math.max(0, Math.min(1, .50 * R() + .95 * (vel(x, z) - .5) + .27)), h: Math.min(.80, (.20 + .50 * Math.min(1, r / 1100)) * (.8 + .4 * R())) }); const o = C.at(-1); for (let k = 0; k < 3; k++) if (R() < .7) { const b = R() * 6.28, v = .35 + R() * .35; C.push({ ...o, x: x + Math.cos(b) * o.rx * 1.05, z: z + Math.sin(b) * o.rz * 1.15, rx: o.rx * v, rz: o.rz * v * 1.2, h: o.h * (.5 + v * .6), p: Math.min(1, o.p + .06 + R() * .12) }); } }
  const P = new Float32Array(NM * NM).fill(-1.5), H = new Float32Array(NM * NM).fill(.4), W = new Float32Array(NM * NM), e = LM / NM;
  for (const c of C) { const r = c.rx * 1.6, i0 = Math.floor((c.x - r) / e), i1 = Math.ceil((c.x + r) / e), j0 = Math.floor((c.z - r) / e), j1 = Math.ceil((c.z + r) / e); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = (i + .5) * e - c.x, dz = (j + .5) * e - c.z, u = (dx * c.c + dz * c.s) / c.rx, v = (-dx * c.s + dz * c.c) / c.rz, v0 = 1 - (u * u + v * v) - 1.35 * c.p; if (v0 < -1.5) continue; const o = (((j % NM) + NM) % NM) * NM + (((i % NM) + NM) % NM), a = P[o], h = Math.max(0, .25 - Math.abs(a - v0)) / .25; P[o] = Math.max(a, v0) + h * h * .0625; const w = Math.exp(v0 * 6); H[o] = (H[o] * W[o] + c.h * w) / (W[o] + w); W[o] += w; } }
  const D = new Uint16Array(NM * NM * 4), h = THREE.DataUtils.toHalfFloat; for (let i = 0; i < NM * NM; i++) { D[i * 4] = h(P[i]); D[i * 4 + 1] = h(H[i]); D[i * 4 + 3] = h(1); } const t = new THREE.DataTexture(D, NM, NM, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t;
}
const HUSTOTA = wgsl(/* wgsl */`
/** Hustota 0-1. m = posun xy, pokryti, zaklad; jem: 0 jen obrys (pro hledani), 1 tvar, 2 i s drobnymi okraji. */
fn mrakHustota(p: vec3f, m: vec4f, tl: f32, ob: texture_2d<f32>, sh: texture_3d<f32>, de: texture_3d<f32>, sm: sampler, jem: i32) -> f32 {
  let y = p.y - m.w; if (y <= 0. || y >= tl) { return 0.; } let q = p.xz + m.xy; let w = textureSampleLevel(ob, sm, q / ${LM}., 0.).rg; let cov = clamp(w.r - 1.02 + 1.35 * m.z, 0., 1.); if (cov <= .004) { return 0.; }
  let hf = y / (tl * w.g); if (hf >= 1.25) { return 0.; } let am = mix(.50, 1.35, smoothstep(0., .30, hf)); var f = min(cov * 2.3, 1.15) - pow(hf, 1.6) * .92 - .22; if (jem == 0) { return max(0., f + am * .5); }
  let s1 = textureSampleLevel(sh, sm, vec3f(q.x, p.y * 1.25, q.y) / 2350., 0.).r; let s2 = textureSampleLevel(sh, sm, vec3f(q.y + 300., p.y * 1.15, q.x) / 740., 0.).r; f += am * ((s1 - .5) * .75 + (s2 - .5) * .62);
  if (jem == 2 && f > -.02 && f < .55) { let e1 = textureSampleLevel(de, sm, vec3f(q.x, p.y - m.x * .12, q.y) / 262., 0.).r; let e2 = textureSampleLevel(de, sm, vec3f(q.y, p.y, q.x) / 97., 0.).r; let e3 = textureSampleLevel(de, sm, vec3f(q.x + 9., p.y, q.y) / 37., 0.).r; let e = e1 * .55 + e2 * .30 + e3 * .15; f -= mix(e, 1. - e, smoothstep(.02, .22, hf)) * .40 * (1. - smoothstep(.12, .60, f)); }
  return clamp(f * 5.2, 0., 1.) * smoothstep(0., .035, hf); }`, [SPOL]);
const stinPruchod = wgslFn(/* wgsl */`
fn mrakStinPruchod(fc: vec2f, n: f32, s: vec3f, m: vec4f, tl: f32, ob: texture_2d<f32>, sh: texture_3d<f32>, de: texture_3d<f32>, sm: sampler) -> vec4f { let q = (fc / n - .5) * 30720.; let d = vec3f(s.x, max(s.y, .10), s.z); let p0 = vec3f(q.x, 900., q.y); var a = 0.; for (var i = 0; i < 9; i++) { let y = m.w + tl * (.03 + .105 * f32(i)); a += mrakHustota(p0 + d * ((y - 900.) / d.y), m, tl, ob, sh, de, sm, 1); } return vec4f(mix(.13, 1., exp(-a * tl * .105 * .012)), 0., 0., 1.); }`, [HUSTOTA]);
const pruchod = wgslFn(/* wgsl */`
fn mrakyPruchod(fc: vec2f, res: vec2f, ofs: vec2f, ip: mat4x4f, cam: vec3f, s: vec3f, sc: vec3f, m: vec4f, tl: f32, fr: f32, op: vec4f, ob: texture_2d<f32>, sh: texture_3d<f32>, de: texture_3d<f32>, sm: sampler, sky: texture_2d<f32>, sk: sampler, am: texture_2d<f32>) -> vec4f {
  let pj = fract(vec2f(.7548777, .5698403) * (floor(fr * .25) + 1.)); let uv = (floor(fc) * 2. + ofs + pj) / res; let w = ip * vec4f(uv.x * 2. - 1., 1. - uv.y * 2., 1e-4, 1.); let d = normalize(w.xyz / w.w - cam); var ou = vec4f(0., 0., 0., 1.); if (abs(d.y) <= .003) { return ou; }
  let ta_ = (m.w - cam.y) / d.y; let tb_ = (m.w + tl - cam.y) / d.y; let t0 = max(0., min(ta_, tb_)); let t1 = min(max(ta_, tb_), 48000.); if (t1 <= t0) { return ou; }
  let mu = dot(d, s); let jit = fract(52.9829189 * fract(dot(fc, vec2f(.06711056, .00583715))) + fr * .6180339);
  let kj = clamp(t0 * .0034, 11., 85.) * ${REZIM.lehky ? '1.7' : '1.'}; let kh = kj * 5.; var t = t0 + kh * jit; var td = 0.; var tw = 0.; var jemne = 0;
  var hor = okoli6(vec3f(0., 1., 0.), am); var dol = okoli6(vec3f(0., -1., 0.), am); hor = mix(vec3f(dot(hor, vec3f(.21, .72, .07))), hor, .45); dol = mix(vec3f(dot(dol, vec3f(.21, .72, .07))), dol, .45); var K = array<f32, 6>(18., 48., 105., 200., 370., 640.);
  let hg = .80 * .36 / pow(max(1.64 - 1.60 * mu, 1e-3), 1.5) + .20 * .84 / pow(1.16 + .80 * mu, 1.5);
  for (var i = 0; i < ${REZIM.lehky ? 84 : 150}; i++) { if (t > t1 || ou.a < .012) { break; } let p = cam + d * t;
    if (jemne <= 0) { if (mrakHustota(p, m, tl, ob, sh, de, sm, 0) > 0.) { t = max(t0, t - kh) + kj * jit; jemne = 7; } else { t += kh; } continue; }
    let h = mrakHustota(p, m, tl, ob, sh, de, sm, 2);
    if (h > .003) { jemne = 7; var a = 0.; var l0 = 0.; let jl = .15 + .7 * fract(jit * 7.31 + f32(i) * .618); for (var j = 0; j < 6; j++) { let l = K[j]; a += mrakHustota(p + s * mix(l0, l, jl), m, tl, ob, sh, de, sm, select(1, 2, j < 2)) * (l - l0); l0 = l; } let ta = a * .055; let hf = clamp((p.y - m.w) / (tl * .7), 0., 1.);
      let S = sc * (hg / (4. * PI) * exp(-ta) * .55 + .150 * exp(-ta * .26) + .080 * exp(-ta * .055)) + mix(dol * .62, hor * .85, smoothstep(0., .9, hf)) * mix(.62, 1., hf); let q = exp(-h * .060 * kj); let dT = ou.a * (1. - q); ou = vec4f(ou.rgb + S * dT, ou.a * q); td += t * dT; tw += dT; } else { jemne--; }
    t += kj; }
  if (tw > 1e-3) { let k = 1. - ou.a; let c = opar(ou.rgb / k, cam + d * (td / tw) * .75, cam, s, vec4f(op.x, op.y, 0., op.w), sky, sk); let z = smoothstep(.003, .030, abs(d.y)); ou = vec4f(c * k * z, 1. - k * z); } return ou; }`, [HUSTOTA]);
const slozeni = wgslFn(/* wgsl */`
fn mrakySlozeni(fc: vec2f, res: vec2f, ofs: vec2f, ip: mat4x4f, pv: mat4x4f, cam: vec3f, nov: f32, no: texture_2d<f32>, hi: texture_2d<f32>, sk: sampler) -> vec4f {
  let n = vec2i(textureDimensions(no)) - 1; let z = vec2i(0); let q = (fc - .5 - ofs) * .5; let b = vec2i(floor(q + .5)); let i = vec2i(floor(q)); let w = q - floor(q); let A = textureLoad(no, clamp(i, z, n), 0); let B = textureLoad(no, clamp(i + vec2i(1, 0), z, n), 0); let C = textureLoad(no, clamp(i + vec2i(0, 1), z, n), 0); let D = textureLoad(no, clamp(i + vec2i(1, 1), z, n), 0); let li = mix(mix(A, B, w.x), mix(C, D, w.x), w.y); if (nov > .5) { return li; }
  let muj = all(vec2i(floor(fc)) - vec2i(ofs) == 2 * b); var mi = vec4f(1e9); var ma = vec4f(-1e9); for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) { let v = textureLoad(no, clamp(b + vec2i(x, y), z, n), 0); mi = min(mi, v); ma = max(ma, v); } } let e = (ma - mi) * .35 + .002;
  let uv = fc / res; let v = ip * vec4f(uv.x * 2. - 1., 1. - uv.y * 2., 1e-4, 1.); let d = normalize(v.xyz / v.w - cam); let r = pv * vec4f(cam + d * 6000., 1.); let pu = vec2f(r.x / r.w * .5 + .5, .5 - r.y / r.w * .5); if (r.w <= 0. || any(pu < vec2f(.0005)) || any(pu > vec2f(.9995))) { return li; }
  let vo = (1. - smoothstep(.02, .6, length((pu - uv) * res))) * (ma - mi + .02) * 3.; let h = clamp(textureSampleLevel(hi, sk, pu, 0.), mi - e - vo, ma + e + vo); return mix(h, select(li, textureLoad(no, clamp(b, z, n), 0), muj), select(.02, .11, muj)); }`);
export class Mraky {
  static async vytvor(R, atm) { const [a, b] = await Promise.all([nacti3('tvar128', 128), nacti3('okraj32', 32)]); return new Mraky(R, atm, a, b); }
  constructor(R, atm, tvar, okraj) {
    this.R = R; this.tvar = tvar; const rt = () => new THREE.RenderTarget(4, 4, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); this.pul = rt(); this.rt = [rt(), rt()]; this.i = 0;
    this.u = { res: uniform(new THREE.Vector2()), ofs: uniform(new THREE.Vector2()), ip: uniform(new THREE.Matrix4()) }; this.pv = uniform(new THREE.Matrix4()); this.tl = uniform(980); this.fr = uniform(0); this.nov = uniform(1); const T = texture3D(tvar), D = texture3D(okraj), M = texture(mapaMraku()), sk = texture(atm.textura); this.hist = texture(this.rt[1].texture); this.vystup = texture(this.rt[0].texture, screenUV);
    const q = (f) => { const m = new THREE.NodeMaterial(); m.depthTest = m.depthWrite = false; m.fragmentNode = f; return new THREE.QuadMesh(m); }, spol = { m: U.mraky, tl: this.tl, ob: M, sh: T, de: D, sm: sampler(T) };
    this.quad = q(pruchod({ fc: screenCoordinate.xy, ...this.u, fr: this.fr, cam: U.kam, s: U.slunce, sc: U.barva, op: U.opar, ...spol, sky: sk, sk: sampler(sk), am: texture(kostkaTex) })); this.qk = q(slozeni({ fc: screenCoordinate.xy, ...this.u, pv: this.pv, cam: U.kam, nov: this.nov, no: texture(this.pul.texture), hi: this.hist, sk: sampler(this.hist) })); this.qs = q(stinPruchod({ fc: screenCoordinate.xy, n: uniform(STIN_MRAKU.width), s: U.slunce, ...spol })); this.vp = new THREE.Matrix4(); this.sz = new THREE.Vector2(); this.k = 0;
  }
  /** Strih kamery: zapomen minuly obraz. */
  strih() { this.k = 0; }
  krok(cam) {
    const R = this.R, p = R.getRenderTarget(), s = R.getDrawingBufferSize(this.sz), w = Math.ceil(s.x / 2), h = Math.ceil(s.y / 2); if (this.pul.width !== w || this.pul.height !== h) { this.pul.setSize(w, h); this.rt.forEach((r) => r.setSize(s.x, s.y)); this.k = 0; }
    this.u.res.value.copy(s); this.u.ofs.value.set(...[[0, 0], [1, 1], [1, 0], [0, 1]][this.k % 4]); this.pv.value.copy(this.vp); this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.u.ip.value.copy(this.vp).invert(); this.fr.value = this.k % 64; this.nov.value = this.k ? 0 : 1; this.k++;
    R.setRenderTarget(STIN_MRAKU); this.qs.render(R); R.setRenderTarget(this.pul); this.quad.render(R); const a = this.i, b = 1 - a; this.hist.value = this.rt[b].texture; R.setRenderTarget(this.rt[a]); this.qk.render(R); this.vystup.value = this.rt[a].texture; this.i = b; R.setRenderTarget(p);
  }
}
