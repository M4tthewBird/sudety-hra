/** Teren: ctyrstrom dlazdic s plynulym prechodem (CDLOD, 0,3 m u kamery az 40 km k obzoru) a material snehu. */
import * as THREE from 'three/webgpu';
import { attribute, texture, sampler, positionWorld, wgslFn, wgsl, varying, vec3 } from 'three/tsl';
import { SPOL, U, kostkaTex, STIN_MRAKU, REZIM } from './spolecne.js';
import { SB } from './stinblizko.js';
import { KV } from './kvalita.js';
import { STOPY_RT } from './stopy.js';
import { TRAT } from './trate.js';
const N = 32, KOREN = 40960, UROVNE = 15, MAX = 1100;
const STOPA = wgsl(/* wgsl */`
fn stopa(p: vec2f, t: texture_2d<f32>) -> f32 { let q = p / 90.; let c = floor(q); let e = c.x * 7. + c.y * 13.; let id = (e - floor(e / 61.) * 61.) / 61. + .01; let f = (q - c) * 2048. - .5; let i = vec2i(floor(f)); let w = fract(f); var s = 0.; for (var k = 0; k < 4; k++) { let o = vec2i(k & 1, k >> 1); let v = textureLoad(t, (i + o + 2048) % 2048, 0).rg; let a = select(1. - w.x, w.x, o.x == 1) * select(1. - w.y, w.y, o.y == 1); s += v.r * a * step(abs(v.g - id), .006); } return s; }`);
const vrchol = wgslFn(/* wgsl */`
fn terenVrchol(g: vec3f, d: vec4f, cam: vec3f, ma: texture_2d<f32>, pr: texture_2d<f32>, zst: texture_2d<f32>, so: sampler, sk: sampler, h1: texture_2d<f32>, h2: texture_2d<f32>, h3: texture_2d<f32>) -> vec3f {
  var p = d.xy + g.xz * d.z; var krok = d.z / 32.; var dosah = d.w;
  for (var i = 0; i < 4; i++) { let l = distance(vec3f(p.x, vyska(p, h1, h2, h3, false), p.y), cam); let k = clamp((l - dosah * .70) / (dosah * .27), 0., 1.); if (k <= 0.) { break; } let q = (p + 20480.) / (2. * krok); p -= fract(q + .0001) * 2. * krok * k; krok *= 2.; dosah *= 2.; }
  var y = vyska(p, h1, h2, h3, krok < 2.) + prasan(p, ma, pr, so, sk); if (krok < .4) { y += stopa(p, zst); } return vec3f(p.x, y, p.y); }`, [SPOL, STOPA]);

const barva = wgslFn(/* wgsl */`
fn snihBarva(p: vec3f, cam: vec3f, s: vec3f, sc: vec3f, zi: vec4f, ms: texture_2d<f32>, op: vec4f, nor: texture_2d_array<f32>, zst: texture_2d<f32>, pr: texture_2d<f32>, ma: texture_2d<f32>, tr: texture_2d<u32>, z2: texture_2d<f32>, z3: texture_2d<f32>, pov: texture_2d_array<f32>, sto: texture_2d_array<f32>, s1: texture_2d<f32>, s2: texture_2d<f32>, s3: texture_2d<f32>, nb: texture_2d<f32>, nm: mat4x4f, nq: vec4f, am: texture_2d<f32>, sky: texture_2d<f32>, so: sampler, sk: sampler) -> vec4f {
  let V = cam - p; let dist = length(V); let v = V / dist; let dx = dpdx(p.xz); let dy = dpdy(p.xz); let px = max(length(dx), length(dy)); let pm = min(length(dx), length(dy)); let q = p.xz;
  let a = kraj(q, 5120., 60.); let b = kraj(q, 15360., 300.); let u1 = q / 5120. + .5; let u2 = q / 15360. + .5; let u3 = q / 40960. + .5;
  var nt = vec3f(0.); var lam = 0.; if (a < 1.) { let q4 = textureSampleGrad(nor, sk, u1, 0, dx / 5120., dy / 5120.); nt = q4.rgb; lam = q4.a * (1. - a); }
  if (a > 0.) { var g = textureSampleGrad(nor, sk, u2, 1, dx / 15360., dy / 15360.).rgb; if (b > 0.) { g = mix(g, textureSampleGrad(nor, sk, u3, 2, dx / 40960., dy / 40960.).rgb, b); } nt = mix(nt, g, a); }
  let nn = nt.xy * 2. - 1.; let n0 = normalize(vec3f(nn.x, sqrt(max(.04, 1. - dot(nn, nn))), nn.y)); var n = n0;
  var m = textureSampleGrad(ma, sk, u1, dx / 5120., dy / 5120.).rgb * (1. - a); m.r = max(m.r, louka(q)); let sj = smoothstep(.25, .75, m.r); let ce = smoothstep(.2, .7, m.g) * (1. - .92 * sj); var kr = m.b;
  let velky = fbm2(q * .035, 3); let drob = sum2(q * .9);
  var alb = vec3f(.885, .905, .935) * (.965 + .06 * velky); var rou = .62; var ao = 1.; var dn = vec2f(0.); var drobne = vec2f(0.);
  // volny snih: vlny od vetru ve dvou meritkach
  var v0 = vec3f(.5, .5, 1.); var v1 = v0; if (px < 2.2) { v0 = textureSampleGrad(pov, so, q / 7.3, 0, dx / 7.3, dy / 7.3).rgb; } let v0b = textureSampleGrad(pov, so, q.yx / 31.7 + .3, 0, dx.yx / 31.7, dy.yx / 31.7).rgb; if (px < .5) { v1 = textureSampleGrad(pov, so, q / 1.35, 1, dx / 1.35, dy / 1.35).rgb; }
  let volny = (v0.xy * 2. - 1.) * 1.5 + (v0b.yx * 2. - 1.) * 1.3 + (v1.xy * 2. - 1.) * 1.0; dn = vec2f(volny.x, -volny.y) * .42; let ep = clamp(px * .7, .05, 2.5); var gp = vec2f(0.); if (dist < 900.) { let d0 = prasan(q, ma, pr, so, sk); gp = vec2f(prasan(q + vec2f(ep, 0.), ma, pr, so, sk) - d0, prasan(q + vec2f(0., ep), ma, pr, so, sk) - d0) / ep; } if (px < 2.4) { let pc = textureSampleGrad(pr, so, q / 7.9, dx / 7.9, dy / 7.9).rgb; dn += (.5 - pc.xy) * .85; } if (px < .14) { let v7 = textureSampleGrad(pov, so, q.yx / 2.9 + .6, 2, dx.yx / 2.9, dy.yx / 2.9).rgb * 2. - 1.; let vt = sum2(q * vec2f(1.1, .35)) * sum2(q * .21 + 5.); dn += vec2f(-v7.y, v7.x) * .62 * smoothstep(.10, .45, vt) * (1. - smoothstep(.03, .14, px)); } let hl = textureSampleGrad(pr, so, q / 51.2, dx / 51.2, dy / 51.2).b; ao *= mix(clamp(.62 + 1.05 * hl, .58, 1.08), 1., clamp(m.r * 1.3, 0., 1.)); let jz = 1. - smoothstep(.0015, .012, px); if (jz > 0.) { let v4 = textureSampleGrad(pov, so, q / .52, 4, dx / .52, dy / .52).rgb * 2. - 1.; let v5 = textureSampleGrad(pov, so, q.yx / .19 + .4, 4, dx.yx / .19, dy.yx / .19).rgb * 2. - 1.; drobne = vec2f(v4.x + v5.y * .7, -v4.y - v5.x * .7) * jz; }
  // sjezdovka: souradnice podel trati a napric
  if (m.r > .02) {
    let T = trat(q, tr); let sd = T.sd; let es = T.es; let ed = T.ed; let ok = T.ok;
    let uv = vec2f(sd.y / 24., sd.x / 48.); let ux = vec2f(dot(ed, dx) / 24., dot(es, dx) / 48.); let uy = vec2f(dot(ed, dy) / 24., dot(es, dy) / 48.);
    let op_ = clamp(zi.x * 1.25 - .12 + (velky - .5) * .7 - smoothstep(8., 22., abs(sd.y)) * .35 + (1. - n0.y) * .5, 0., 1.) * 2.; let l0 = i32(min(floor(op_), 1.)); let lf = clamp(op_ - f32(l0), 0., 1.);
    let t0 = textureSampleGrad(sto, so, uv, l0, ux, uy); let t1 = textureSampleGrad(sto, so, uv, l0 + 1, ux, uy); let bz = smoothstep(.3, 4., abs(T.hr)); let t = mix(vec4f(.5, .5, .5, 1.), mix(t0, t1, lf), bz);
    let man = t.a; let pruh = sd.y / 5.4 + .5; let ip = floor(pruh); let fp = fract(pruh) - .5; let smer = select(-1., 1., fract(ip * .5) < .25);
    let pxd = max(length(vec2f(dot(ed, dx), dot(ed, dy))), .0004); let zub = .7 + .6 * sum2(vec2f(sd.y * 3., sd.x * 5.)); var ryhy = 0.; var dol = 0.;               // mansestr od rolby: ryhy po spadnici, s dalkou prechazi v sirsi pruhy
    { let u = sd.y / .060 + .10 * sum2(vec2f(sd.x * 1.7, sd.y * .8)); let f = fract(u) - .5; let a1 = 1. - smoothstep(.014, .040, pxd); ryhy += sign(f) * smoothstep(.0, .16, abs(f)) * smoothstep(.5, .34, abs(f)) * 1.05 * a1 * zub; dol += (.5 - abs(f)) * a1; }
    for (var o = 0; o < 4; o++) { let per = .19 * exp2(f32(o)); let u = sd.y / per + f32(o) * 3.3; let a2 = smoothstep(per * .06, per * .14, pxd) * (1. - smoothstep(per * .24, per * .55, pxd)); if (a2 > .01) { let i0 = floor(u); let us = sd.x / 53. + hash21(vec2f(i0, 3.)) * 7.; let ks = floor(us); let ps = smoothstep(.0, 1., us - ks); let r0 = mix(hash21(vec2f(i0, f32(o) + ks)), hash21(vec2f(i0, f32(o) + ks + 1.)), ps); let r1 = mix(hash21(vec2f(i0 + 1., f32(o) + ks)), hash21(vec2f(i0 + 1., f32(o) + ks + 1.)), ps); ryhy += (r1 - r0) * .62 * a2; } } ryhy *= man; dol *= man;
    let hrana = smoothstep(.485, .5, abs(fp)); let mez = sign(fp) * hrana * (1. - smoothstep(.04, .3, px)) * .5 * (1. - lf * f32(l0));
    var td = (t.xy * 2. - 1.) * 1.25; td.x += ryhy + mez; td.y += smer * man * .05;
    let td2 = ed * td.x + es * td.y + T.hn * T.hr * 5.5 * exp(-T.hr * T.hr * 42.) * (1. - smoothstep(.05, .4, px)); let k = sj * ok; let vl = vec2f(sum2(q * .31 + 4.) + .5 * sum2(q * .83), sum2(q.yx * .29 + 9.) + .5 * sum2(q.yx * .77)) - .75; let vm = textureSampleGrad(pov, so, q / 4.9 + .2, 3, dx / 4.9, dy / 4.9).rgb * 2. - 1.;
    dn = mix(dn, td2 * 1.25 + dn * .16 + vl * .22 + vec2f(vm.x, -vm.y) * .5, k); alb = mix(alb, vec3f(.90, .915, .94) * (.985 + .022 * smer * man) * (.97 + .06 * t.b), k); ao *= 1. - k * dol * .42; { let v6 = textureSampleGrad(pov, so, q / .83, 2, dx / .83, dy / .83).rgb * 2. - 1.; dn += vec2f(v6.x, -v6.y) * .55 * k * (1. - smoothstep(.01, .05, px)); } rou = mix(rou, .50 + .12 * (1. - man), k);
    // okraj: nahrnuty a rozrezany snih
    let ok2 = .45 * smoothstep(.05, .4, m.r) * (1. - smoothstep(.55, .98, m.r)); let v2 = textureSampleGrad(pov, so, q / 2.6, 2, dx / 2.6, dy / 2.6).rgb * 2. - 1.; dn = mix(dn, vec2f(v2.x, -v2.y) * 1.6, ok2 * .75);
  }
  // cesty: ujeta brecka, misty asfalt
  if (ce > .01) { let as_ = smoothstep(.45, .75, fbm2(q * .6, 3) + ce * .25); alb = mix(alb, mix(vec3f(.60, .61, .635), vec3f(.13, .135, .145), as_ * .75), ce); dn *= 1. - ce * .6; rou = mix(rou, .45, ce * as_); }
  // mimo podrobnou mapu: zdalky zimni letecky snimek, zblizka cisty snih, pod stromy tmavsi
  var zim = vec3f(.8); let azb = a * smoothstep(110., 480., dist); if (a > 0.) { zim = textureSampleGrad(z2, sk, u2, dx / 15360., dy / 15360.).rgb; if (b > 0.) { zim = mix(zim, textureSampleGrad(z3, sk, u3, dx / 40960., dy / 40960.).rgb, b); } kr = max(kr, a * .85 * (1. - smoothstep(.10, .34, dot(zim, vec3f(.3, .5, .2))))); }
  // v lese: jehlici, jamy kolem kmenu
  let sum_ = fbm2(q * 1.7, 3); alb *= mix(vec3f(1.), vec3f(.80, .77, .72), kr * smoothstep(.48, .75, sum_) * .7); ao *= 1. - .50 * kr;
  if (a > 0.) { alb = mix(alb, zim, azb); dn *= 1. - azb * .5; rou = mix(rou, .8, azb); }
  dn += drobne * .85; if (dist < 44.) { let e = .042; let sv = stopa(q, zst); let vl_ = vec2f(sum2(q * 3.1) + .6 * sum2(q * 7.7), sum2(q.yx * 2.9 + 7.) + .6 * sum2(q.yx * 7.1)) - .8; let ry = smoothstep(.0015, .008, abs(sv)) * (1. - smoothstep(30., 44., dist)); let vz = textureSampleGrad(pov, so, q / .31, 4, dx / .31, dy / .31).rgb * 2. - 1.; dn = mix(dn, vec2f(vz.x, -vz.y) * .30 * jz + volny * .42 + vl_ * .22, ry * .86); alb *= mix(vec3f(1.), vec3f(.99, 1., 1.03), ry * .75); let sx = (stopa(q + vec2f(e, 0.), zst) - stopa(q - vec2f(e, 0.), zst)) / (2. * e); let sy = (stopa(q + vec2f(0., e), zst) - stopa(q - vec2f(0., e), zst)) / (2. * e); let kz = 1. - smoothstep(30., 44., dist); dn += vec2f(-sx, -sy) * 1.9 * kz; ao *= 1. + clamp(stopa(q, zst) * 9., -.20, .1) * kz; } let kp = 1. - smoothstep(260., 900., dist); let gs = clamp(gp, vec2f(-2.2), vec2f(2.2)) * kp; n = normalize(n0 / max(n0.y, .3) + vec3f(dn.x, 0., dn.y) * .74 - vec3f(gs.x, 0., gs.y)); n = normalize(mix(n0, n, 1.)); ao *= .82 + .36 * nt.z; 
  let st = stinVse(p, n0, p.y, s, s1, s2, s3, sk, nb, nm, nq) * stinMraku(p, s, ms, sk); let nl = dot(n, s); let nl0 = max(dot(n0, s), 0.);
  let dif = max((nl + .10) / 1.10, 0.) * smoothstep(-.02, .10, nl0 + .03); var c = alb * (sc * (dif * st / PI) + okoli6(n, am) * ao);
  c += alb * celovky(p, n, am) * ao; c += alb * vec3f(1., .69, .40) * lam * zi.w * 1.5 * (.55 + .45 * n.y) * ao; c += alb * sc * st / PI * vec3f(.010, .030, .060) * (1. - abs(nl));                                                                 // svetlo prosvitajici snehem
  let h = normalize(v + s); c += sc * st * ggx(n, v, s, rou, .03) * .8;
  if (dist < 60. && st > .02) { var j = 0.; let lod = log2(max(pm * 1.6, .0016) / .0016); for (var i = 0; i < 2; i++) { let e = floor(lod) + f32(i); let c0 = .0016 * exp2(e); let r = mat2x2f(.8, .6, -.6, .8) * q / c0 + vec2f(sum2(q * 3.1), sum2(q * 2.7 + 9.)) * 7.; let id = floor(r); let h2 = hash22(id + e * 31.); let h3 = hash22(id * 1.37 + 9.1 + e); let fa = normalize(n + vec3f(h3.x - .5, .0, h3.y - .5) * 1.9); let g = pow(max(dot(fa, h), 0.), 1400.) * step(.80, h3.x * .5 + h2.y * .5 + .22); let wl = select(1. - fract(lod), fract(lod), i == 1); j += g * wl * smoothstep(.42, .2, distance(fract(r), h2 * .6 + .2)); } c += sc * min(j, 1.) * st * 1.1 * (1. - smoothstep(18., 60., dist)) * (1. - ce); }
  return vec4f(opar(c, p, cam, s, op, sky, sk), 1.); }`, [SPOL, STOPA, TRAT]);

export const vrstvy = async (us, n, alfa) => { const c = new OffscreenCanvas(n, n), g = c.getContext('2d', { willReadFrequently: true }), o = new Uint8Array(n * n * 4 * us.length); for (let i = 0; i < us.length; i++) { const b = await createImageBitmap(await (await fetch(us[i])).blob(), { colorSpaceConversion: 'none' }); g.globalCompositeOperation = 'copy'; g.drawImage(b, 0, 0, n, n); o.set(g.getImageData(0, 0, n, n).data, i * n * n * 4); if (alfa) { const a = await createImageBitmap(await (await fetch(alfa[i])).blob(), { colorSpaceConversion: 'none' }); g.drawImage(a, 0, 0, n, n); const d = g.getImageData(0, 0, n, n).data; for (let k = 0; k < n * n; k++) o[(i * n * n + k) * 4 + 3] = d[k * 4]; } }
  const t = new THREE.DataArrayTexture(o, n, n, us.length); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; };

export class Teren {
  static async vytvor(S, stiny, sky) { const p = 'assets/snih/', [pov, sto] = await Promise.all([vrstvy([0, 1, 2, 3, 4].map((i) => `${p}povrch${i}.webp`), 1024), vrstvy([0, 1, 2].map((i) => `${p}stopy${i}.webp`), REZIM.lehky ? 1024 : 2048, [0, 1, 2].map((i) => `${p}mansestr${i}.webp`))]); return Object.assign(new Teren(S, stiny, sky, pov, sto), { pov, sto }); }
  constructor(S, stiny, sky, pov, sto) {
    this.S = S; const g = new THREE.InstancedBufferGeometry(), M = N + 1, v = new Float32Array(M * M * 3), ix = []; for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) v.set([i / N, 0, j / N], (j * M + i) * 3);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * M + i, b = a + 1, c = a + M, d = c + 1; if ((i + j) & 1) ix.push(a, c, b, b, c, d); else ix.push(a, d, b, a, c, d); }
    g.setAttribute('position', new THREE.BufferAttribute(v, 3)); g.setIndex(ix); this.dil = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); this.dil.setUsage(THREE.DynamicDrawUsage); g.setAttribute('dil', this.dil); g.instanceCount = 0;
    const T = { h1: texture(S.h1), h2: texture(S.h2), h3: texture(S.h3) }, m = new THREE.MeshBasicNodeMaterial(), tMa = texture(S.masky), tPr = texture(S.prasan), tSt = texture(STOPY_RT.texture); const pw = varying(vrchol({ g: attribute('position', 'vec3'), d: attribute('dil', 'vec4'), cam: U.kam, ma: tMa, pr: tPr, zst: tSt, so: sampler(tPr), sk: sampler(tMa), ...T }), 'vTeren'); m.positionNode = pw;
    const st = stiny.textury, po = texture(pov), tk = texture(S.nor), tx = (t) => texture(t);
    m.colorNode = barva({ p: pw, cam: U.kam, s: U.slunce, sc: U.barva, zi: U.zima, ms: texture(STIN_MRAKU.texture), op: U.opar, nor: tk, zst: tSt, pr: tPr, ma: tMa, tr: tx(S.trat), z2: tx(S.zima2), z3: tx(S.zima3), pov: po, sto: tx(sto), s1: tx(st[0]), s2: tx(st[1]), s3: tx(st[2]), nb: tx(SB.rt.texture), nm: SB.m, nq: SB.q, am: tx(kostkaTex), sky: tx(sky), so: sampler(po), sk: sampler(tk) });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 900; /* az po lese: co je za stromy, se uz nepocita */ this.rozsah = new Map(); this.f = new THREE.Frustum(); this.pm = new THREE.Matrix4(); this.b = new THREE.Box3();
  }
  /** Nejnizsi a nejvyssi bod dlazdice (jednou spocitane). */
  mez(x, z, s, l) { const k = l * 1e8 + (x + KOREN / 2) / s * 8192 + (z + KOREN / 2) / s; let r = this.rozsah.get(k); if (!r) { let a = 1e9, b = -1e9; const n = Math.min(24, Math.max(3, s / 20 | 0)); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const h = this.S.vyska(x + s * i / n, z + s * j / n); a = Math.min(a, h); b = Math.max(b, h); } const q = 2 + s / n * .35; this.rozsah.set(k, r = [a - q, b + q]); } return r; }
  krok(cam) {
    this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.f.setFromProjectionMatrix(this.pm, cam.coordinateSystem, cam.reversedDepth); const c = cam.position, A = this.dil.array, K = KV.teren; let n = 0; const box = this.b;
    const vzd = (x, z, s, r) => Math.hypot(Math.max(x - c.x, 0, c.x - x - s), Math.max(r[0] - c.y, 0, c.y - r[1]), Math.max(z - c.z, 0, c.z - z - s));
    const jdi = (x, z, s, l) => { const r = this.mez(x, z, s, l); box.min.set(x, r[0], z); box.max.set(x + s, r[1], z + s); if (!this.f.intersectsBox(box)) return; const d = vzd(x, z, s, r); if (l > 0 && d < s * .5 * K) { const h = s / 2; jdi(x, z, h, l - 1); jdi(x + h, z, h, l - 1); jdi(x, z + h, h, l - 1); jdi(x + h, z + h, h, l - 1); return; } if (n < MAX) { A.set([x, z, s, s * K], n * 4); n++; } };
    jdi(-KOREN / 2, -KOREN / 2, KOREN, UROVNE - 1); this.mesh.geometry.instanceCount = n; this.dil.needsUpdate = true; this.pocet = n;
  }
}
