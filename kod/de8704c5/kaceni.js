/** Stromy, ktere auto zlomilo, ohnulo nebo rozkyvalo. Pohyb pocita kacfyz.js, tady se kresli: parez stoji, koruna se od lomu nahoru hybe podle tyce, lom je roztrepeny a uvnitr je videt drevo.
 *  Padly strom setrese snih a spicka se za kmenem opozduje. Vzrostly strom ranu ustoji, jen se rozkyve. Kdyz hrac odjede, les zase doroste. */
import * as THREE from 'three/webgpu';
import { attribute, varying, vec4, texture, sampler, screenCoordinate, faceDirection, wgslFn, wgsl, mrt } from 'three/tsl';
import { REZIM, U, rychlost } from './spolecne.js';
import { DRUHY, KERE } from './smrk.js';
import { STROM, barvaBlizko, stinStromu, pata } from './les.js';
import { StinBlizko, SB, SBQ } from './stinblizko.js';
import { DT } from './fyzika.js';
import { Tyc, korunaDruhu, ohneSe, smerPadu } from './kacfyz.js';
const N = REZIM.lehky ? 6 : 14, F = 36, cl = (a, b, c) => Math.max(b, Math.min(c, a)), nah = Math.random, KLID = [0, 0, 0, 1];
/** V instanci: ia pata a vyska, ib natoceni, druh, nahoda a vyska modelu, iq natoceni tyce, ic bod lomu a jeho vyska nad patou, id prohnuti spicky a co se kresli (1 koruna, 2 ohnuty, 3 stoji a kyve se, -1 parez), ie stred a polomer kmene v lomu a setreseny snih, i1-i3 natoceni, lom a prohnuti v minulem snimku */
const JM = ['ia', 'ib', 'iq', 'ic', 'id', 'ie', 'i1', 'i2', 'i3'];
const OSA = wgsl('fn kacOsa(v: vec3f, q: vec4f) -> vec3f { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }');
const misto = wgslFn(/* wgsl */`
fn kacMisto(l: vec3f, d: vec4f, a: vec4f, b: vec4f, q: vec4f, c: vec4f, o: vec4f, e: vec4f, t: f32) -> vec4f {
  let k = a.w / b.w; let si = k * (.88 + .3 * b.z); var m = l * vec3f(si, k, si); if (d.z > .965 && d.z < .99) { m = vec3f((e.x + l.x * e.z) * si, c.w - l.y * sign(o.w), (e.y + l.z * e.z) * si); } var r = otoc(m, b.x * 6.2831853); let h = clamp(m.y / a.w, 0., 1.);
  if (o.w < 0.) { return vec4f(a.xyz + r, m.y); } if (o.w > 2.5) { /* stojici se dal houpe ve vetru, stejne jako ostatni (stromVrchol v les.js) */ let f = t * (1.1 + b.z) + b.x * 40.; let y = h * h * .012 * a.w; r += vec3f(sin(f) * y, sin(f * 2.3 + d.w * 20.) * d.y * d.y * .035, cos(f * .83) * y * .7); }
  return vec4f(c.xyz + kacOsa(r - vec3f(0., c.w, 0.), q) + o.xyz * h * h, m.y); }`, [STROM, OSA]);
const smer = wgslFn(/* wgsl */`
fn kacSmer(n: vec3f, b: vec4f, q: vec4f, o: vec4f, d: vec4f) -> vec3f { var r = otoc(n, b.x * 6.2831853); if (d.z > .965 && d.z < .99) { r.y *= -sign(o.w); } if (o.w < 0.) { return r; } return kacOsa(r, q); }`, [STROM, OSA]);
const barva = wgslFn(/* wgsl */`
fn kacBarva(y: f32, c: vec4f, o: vec4f, e: vec4f, p: vec3f, a: vec4f, b: vec4f, n0: vec3f, t0: vec3f, uv: vec2f, d: vec4f, li: f32, zi: vec4f, md: vec4f, hr: vec4f, fc: vec2f, fr: f32, ta: texture_2d<f32>, tb: texture_2d<f32>, cam: vec3f, s: vec3f, sc: vec3f, ms: texture_2d<f32>, op: vec4f, s1: texture_2d<f32>, s2: texture_2d<f32>, s3: texture_2d<f32>, nb: texture_2d<f32>, nm: mat4x4f, nq: vec4f, am: texture_2d<f32>, sky: texture_2d<f32>, sm: sampler) -> vec4f {
  let vi = d.z > .965 && d.z < .99; let sn = zi * vec4f(1., 1. - .85 * e.w, 1. - .80 * e.w, 1.); let z = stromBlizko(p, a, b, n0, t0, uv, select(d, vec4f(d.x, 0., 1., d.w), vi), li, sn, md, hr, fc, fr, ta, tb, cam, s, sc, ms, op, s1, s2, s3, nb, nm, nq, am, sky, sm);
  let n = normalize(n0) * select(-1., 1., vi); let dr = vec3f(.50, .355, .20) * select(.62 + .55 * sum2(vec2f(uv.y * 190., y * 11.)), .74 + .30 * sin(uv.x * 46.) * (.4 + .6 * sum2(uv * 9.)) + .16 * sum2(uv * vec2f(4., 60.)), vi); let w = stromBarva(p, a.y, n, dr, 0., .82, 0., stinVse(p, n * .3 + s * 1.2, a.y, s, s1, s2, s3, sm, nb, nm, nq), cam, s, sc, ms, op, s1, s2, s3, am, sky, sm);
  let rez = c.w > 0. && abs(o.w) < 1.5; if (rez && !vi) { /* trisky: okraj lomu je po obvodu kmene pokazde jinak vysoko */ let u = (uv.y - .52) * 29.92; let t1 = sum2(vec2f(uv.y * 95. + b.x * 31., b.x * 17.)); let j = select(0., .012 + .065 * (.5 + .5 * cos(u + b.x * 40.)) + .10 * t1 * t1 * t1 + .02 * sum2(vec2f(uv.y * 420., b.x * 5.)), d.z > .95); if (select((y > c.w + j), (y < c.w - j), (o.w > 0.))) { discard; } }
  if (o.w > .5 && o.w < 2.5 && d.z > .5 && d.z < .7) { discard; } /* navej u paty neleti s korunou */
  return select(z, vec4f(w, 1.), vi || (rez && d.z > .95 && li < 0.)); }`, [barvaBlizko, STROM]);
const stin = wgslFn(/* wgsl */`
fn kacStin(z: f32, y: f32, c: vec4f, o: vec4f, uv: vec2f, d: vec4f, ta: texture_2d<f32>, tb: texture_2d<f32>, sm: sampler) -> vec4f { let r = stinStromu(z, uv, d, ta, tb, sm); if (c.w > 0. && abs(o.w) < 1.5 && select((y > c.w), (y < c.w), (o.w > 0.))) { discard; } return r; }`, [stinStromu]);
export class Kaceni {
  /** les, S, sb (stiny), stopy (snehovy prach), zem(x, z, k) = kam az se koruna zabori (k = jaka cast snehu ji unese, 1 povrch), zv() = zvuk */
  constructor(o) { Object.assign(this, o); this.skup = new THREE.Group(); this.L = []; this.T = []; this.dluh = []; this.I = [0, 0, 0, 0, 0, 0]; this.m = this.materialy(); this.tvar(4); }
  materialy() {
    const A = (n, t = 'vec4') => attribute(n, t), [ia, ib, iq, ic, id, ie, i1, i2, i3] = JM.map((n) => A(n)), l = A('position', 'vec3'), d = A('dal'), M = misto({ l, d, a: ia, b: ib, q: iq, c: ic, o: id, e: ie, t: U.cas }), m = varying(M), les = this.les, ta = texture(les.ta), tb = texture(les.tb), sm = (n) => varying(smer({ n: A(n, 'vec3'), b: ib, q: iq, o: id, d })), uv = varying(A('uv', 'vec2')), vd = varying(d), vc = varying(ic), vo = varying(id);
    const b = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, alphaToCoverage: !REZIM.taa }); b.positionNode = m.xyz; b.colorNode = barva({ y: m.w, c: vc, o: vo, e: varying(ie), p: m.xyz, a: varying(ia), b: varying(ib), n0: sm('normal'), t0: sm('tecna'), uv, d: vd, li: faceDirection, zi: U.zima, md: vec4(0, 0, 1e5, 1e6), hr: U.hrac, fc: screenCoordinate.xy, fr: U.sn, ta, tb, sm: sampler(ta), nb: texture(SB.rt.texture), nm: SB.m, nq: SBQ, ...les.spol() });
    if (REZIM.taa) b.mrtNode = mrt({ velocity: rychlost(varying(misto({ l, d, a: ia, b: ib, q: i1, c: i2, o: vec4(i3.xyz, id.w), e: ie, t: U.cas }).xyz)) }); const s = StinBlizko.material(M.xyz, (z) => stin({ z, y: varying(M.w), c: vc, o: vo, uv, d: vd, ta, tb, sm: sampler(ta) })); return { b, s }; }
  /** Sit druhu v: cely strom a zvlast jen kmen u zeme (navej u paty zmizi s korunou, sama by trcela), k obojimu pribude vicko lomu. */
  tvar(v) {
    if (this.T[v]) return this.T[v]; const g0 = this.les.geo[v][REZIM.lehky ? 1 : 0], z = (n) => g0.getAttribute(n).array, P = z('position'), D = z('dal'), n = P.length / 3, I0 = g0.index.array, H = DRUHY[v].h, m = 11, vic = { position: [0, .03, 0], normal: [0, 1, 0], tecna: [1, 0, 0], uv: [0, 0], dal: [.8, 0, .98, .5] }, iv = [];
    for (let i = 0; i < m; i++) { const a = i / m * 6.28319, c = Math.cos(a), s = Math.sin(a), y = -.02 + .075 * ((i * 7 + v * 3) % 5) / 5; vic.position.push(c * .96, y, s * .96); vic.normal.push(c * .3, .95, s * .3); vic.tecna.push(1, 0, 0); vic.uv.push(1, i / m); vic.dal.push(.7, 0, .98, .5); iv.push(n, n + 1 + (i + 1) % m, n + 1 + i); }
    const at = {}; for (const [k, r] of Object.entries(vic)) { const a = z(k), b = new Float32Array(a.length + r.length); b.set(a); b.set(r, a.length); at[k] = new THREE.BufferAttribute(b, g0.getAttribute(k).itemSize); } const dole = []; for (let i = 0; i < I0.length; i += 3) { const T = [I0[i], I0[i + 1], I0[i + 2]]; if (T.every((q) => D[q * 4 + 2] > .995 && P[q * 3 + 1] < H * .36)) dole.push(...T); }
    const sit = (I) => { const g = new THREE.InstancedBufferGeometry(), b = new THREE.InstancedInterleavedBuffer(new Float32Array(N * F), F, 1); b.setUsage(THREE.DynamicDrawUsage); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(new THREE.BufferAttribute(new Uint32Array([...I, ...iv]), 1)); JM.forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, i * 4))); g.instanceCount = 0; const me = new THREE.Mesh(g, this.m.b), st = new THREE.Mesh(g, this.m.s); me.frustumCulled = st.frustumCulled = me.visible = st.visible = false; this.skup.add(me); this.sb.scena.add(st); return { g, b, me, st, n: 0 }; };
    return (this.T[v] = { kor: sit(I0), par: sit(dole), H, rada: v < KERE ? this.rady(P, REZIM.lehky ? 7 : 10) : null }); }
  /** Prvni dva prstence kmene (smrk.js): kde je v dane vysce stred a jak je tlusty. */
  rady(P, st) { return [0, 1].map((j) => { let x = 0, z = 0; const o = j * st * 3; for (let i = 0; i < st - 1; i++) { x += P[o + i * 3]; z += P[o + i * 3 + 2]; } x /= st - 1; z /= st - 1; return [P[o + 1], x, z, Math.hypot(P[o] - x, P[o + 2] - z)]; }); }
  kmen(T, y) { if (!T.rada) return [0, 0, .06]; const [a, b] = T.rada, t = cl((y - a[0]) / (b[0] - a[0]), 0, 1); return [1, 2, 3].map((i) => a[i] + (b[i] - a[i]) * t); }
  /** Vezme strom z lesa; dokud ho kresli tohle, v lese neni videt. stoji = do kmene jde dal narazit */
  vezmi(k, i, stoji) { const A = k.A, B = k.B, v = B[i + 1], t = { k, i, x: A[i], y: A[i + 1], z: A[i + 2], h: A[i + 3], v, b: [B[i] / 255, v / 255, B[i + 2] / 255], t: 0, o: [0, 0, 0], ov: [0, 0, 0], sh: 0, shC: 0, sy: 0, f: null, mi: null }; if (t.y < -500) return null; this.les.skryj(k, i, stoji ? t.y - 5000 : -999); t.T = this.tvar(v); this.L.push(t); while (this.L.length > N) this.pust(this.L.findIndex((q) => q !== t), true); return t; }
  /** Prestane ho kreslit. Stojici se vrati hned, lezici az daleko od hrace. */
  pust(j, dluh) { const [t] = this.L.splice(j, 1); if (!t) return; if (dluh && t.f) this.dluh.push(t); else this.vrat(t); }
  vrat(t) { if (this.les.kusy.includes(t.k) && t.k.A[t.i] === t.x) this.les.skryj(t.k, t.i, t.y); }
  /** Auto zlomilo strom o (Auto.prekazky). vp = rychlost auta v tom miste, s = sila narazu (m/s), V = auto */
  zlom(o, vp, s, V) {
    const k = o.kus, i = o.i, A = k.A, j = this.L.findIndex((t) => t.k === k && t.i === i); if (j >= 0) this.pust(j); /* uz se kyval od predchozi rany */ const v = k.B[i + 1], x = A[i], y = A[i + 1], z = A[i + 2], h = A[i + 3], prach = (Y, u, q) => this.stopy.oblak(x, Y, z, [vp[0] * u, 1.6, vp[2] * u], q); prach(o.y + 1, .4, 1); prach(o.y + .4, .6, 1);
    if (v === 6 || v === 7) return void this.les.skryj(k, i, y < this.S.vyska(x, z) - .36 ? -999 : y - Math.min(.8, h * .42)); /* ker se jen zamackne do snehu, podruhe zmizi */
    const t = this.vezmi(k, i); if (!t) return; const sn = this.zem(x, z, 1), D = DRUHY[v], kor = korunaDruhu(D, h, t.b[2]), r = .045 + h * .0085, oh = ohneSe(h, s), hz = Math.max(.12, sn - y + (oh ? -.05 : cl(.14 + .24 * nah(), .1, h * .08)));
    t.f = new Tyc({ x, y, z, h, hz, kor, rk: r, m: (h < 4.6 ? 17 : 34) * h, s, ohne: oh ? smerPadu(V, vp, o) : null }); t.hz = hz; t.oh = oh; t.kor = kor; t.sn = sn; t.shC = .45 + .25 * nah(); const l = Math.hypot(vp[0], vp[2]) || 1; for (const j of [0, 2]) t.ov[j] = -vp[j] / l * Math.min(5, s * .28); const zv = this.zv?.(); zv?.uder?.(oh ? 900 : 420, Math.min(.9, .3 + s * .03), .12); if (!oh) { zv?.uder?.(1700, .5, .09); zv?.uder?.(130, .7, .3); } }
  /** Rana do kmene, ktery vydrzel: strom se rozkyve a snih se sesype. smer (dx, dz) = kam ho rana tlaci, s = sila (m/s) */
  zatres(x, z, dx, dz, s) {
    let b = 2.6, K = null, I = 0; for (const k of this.les.kusy) { if (Math.abs(k.x - x) > k.s / 2 + 3 || Math.abs(k.z - z) > k.s / 2 + 3) continue; const A = k.A; for (let i = 0, n = k.n * 4; i < n; i += 4) { const d = (A[i] - x) ** 2 + (A[i + 2] - z) ** 2; if (d < b && pata(A[i + 1]) > -500 && k.B[i + 1] !== 6 && k.B[i + 1] !== 7) { b = d; K = k; I = i; } } } if (!K) return; const t = this.L.find((q) => q.k === K && q.i === I) ?? this.vezmi(K, I, true); if (!t || t.f) return;
    const l = Math.hypot(dx, dz) || 1, v = Math.min(3.4, s * .30) * Math.min(1, 11 / t.h); t.ov[0] += dx / l * v; t.ov[2] += dz / l * v; t.t = 0; t.shC = Math.max(t.shC, Math.min(.7, .2 + s * .035)); }
  krok(dt, kam, V) {
    if (this.dluh.length && (this.td = (this.td ?? 0) + dt) > 1) { this.td = 0; this.dluh = this.dluh.filter((t) => { if ((t.x - kam.x) ** 2 + (t.z - kam.z) ** 2 < 72900) return true; this.vrat(t); return false; }); } if (!this.L.length) { if (this.byl) { this.byl = false; for (const T of this.T) for (const q of T ? [T.kor, T.par] : []) q.me.visible = q.st.visible = false; } return; } this.byl = true; const I = this.I.fill(0);
    for (let j = this.L.length - 1; j >= 0; j--) { const t = this.L[j], d2 = (t.x - kam.x) ** 2 + (t.z - kam.z) ** 2; t.t += dt; if (t.f ? d2 > 72900 : t.t > 3 && Math.hypot(...t.o) + Math.hypot(...t.ov) * .3 < .012 || t.t > 14 || d2 > 40000) { this.pust(j); continue; } if (t.f) this.pohni(t, dt, V, I); this.prohni(t, dt); this.snih(t, dt); }
    if (V && I.some((q) => q)) { const l = Math.hypot(I[0], I[1], I[2]) / (V.m * 1.2), k = 1 / DT / Math.max(1, l), e = (V.ext ??= [0, 0, 0, 0, 0, 0]); for (let i = 0; i < 6; i++) e[i] += I[i] * k; } this.zapis(); }
  pohni(t, dt, V, I) { const f = t.f; f.krok(dt, this.zem, V, I); if (f.tuk > 2.2 && !(t.tk > 0)) { /* dosedl do snehu */ t.tk = .5; const s = cl(f.tuk / 9, .25, 1); this.zv?.()?.uder?.(70, .5 * s, .4); t.shC = Math.min(.8, t.shC + .2); for (const b of f.B) if (b.tl > 0 && b.me) for (const m of [-1, 1]) this.stopy.oblak(b.X + f.u[2] * m * b.r, this.zem(b.X, b.Z, 1) + .1, b.Z - f.u[0] * m * b.r, [f.u[2] * m * 9 * s, 0, -f.u[0] * m * 9 * s], .35 + .5 * s); } if (t.tk > 0) t.tk -= dt; }
  /** Spicka se za kmenem opozduje jako pruzina. */
  prohni(t, dt) {
    const f = t.f, h = t.h, W = 6.2832 * cl(2.3 - h * .085, .5, 2), o = t.o, v = t.ov; let u = [0, 1, 0], ax = 0, ay = 0, az = 0; if (f) { u = f.u; const s = f.L - f.lc, T = [f.p[0] + u[0] * s, f.p[1] + u[1] * s, f.p[2] + u[2] * s]; if (t.sp && dt > 0) { const r = T.map((q, i) => (q - t.sp[i]) / dt); if (t.sv) [ax, ay, az] = r.map((q, i) => cl((q - t.sv[i]) / dt, -160, 160) * -.42); t.sv = r; } t.sp = T; }
    const n = Math.max(1, Math.ceil(dt * 120)), g = dt / n, tl = f?.lezi ? 9 : f ? 4.5 : .9; for (let k = 0; k < n; k++) { const a = [ax, ay, az]; for (let i = 0; i < 3; i++) { v[i] += (a[i] - W * W * o[i] - tl * v[i]) * g; o[i] += v[i] * g; } } const p = o[0] * u[0] + o[1] * u[1] + o[2] * u[2], l = Math.hypot(...o), m = h * .13; for (let i = 0; i < 3; i++) o[i] = (o[i] - u[i] * p) * (l > m ? m / l : 1); }
  /** Snih z vetvi: utrhne se v ruznych mistech po cele korune. */
  snih(t, dt) { if (t.shC - t.sh < .01) return; const d = (t.shC - t.sh) * (1 - Math.exp(-dt * 3.2)); t.sh += d; if (!t.f) return; t.sy += d * t.h * 5.5; const f = t.f; while (t.sy > 1) { t.sy -= 1; const s = -f.lc + f.L * (.12 + .8 * nah()), r = t.kor(cl((s + f.lc + t.hz) / t.h, 0, 1)) * .8, a = nah() * 6.283; this.stopy.oblak(f.p[0] + f.u[0] * s + Math.cos(a) * r, f.p[1] + f.u[1] * s, f.p[2] + f.u[2] * s + Math.sin(a) * r, [f.v[0] * .6, 0, f.v[2] * .6], .22 + .3 * nah()); } }
  zapis() {
    for (const T of this.T) if (T) T.kor.n = T.par.n = 0; for (const t of this.L) { const T = t.T, f = t.f, k = t.h / T.H, co = f ? (t.oh ? 2 : 1) : 3, q = f ? f.q : KLID, c = f ? [f.p[0] - f.u[0] * f.lc, f.p[1] - f.u[1] * f.lc, f.p[2] - f.u[2] * f.lc] : [t.x, t.y, t.z], hz = f ? t.hz : 0, [ox, oz, r] = this.kmen(T, hz / k), m = (t.mi ??= { q: [...q], c: [...c], o: [...t.o] }), y0 = f ? Math.min(t.y, c[1]) : t.y;
      const pis = (S, a, w) => { if (S.n >= N) return; S.b.array.set([...a, t.h, ...t.b, T.H, ...q, ...c, hz, ...t.o, w, ox, oz, r, t.sh, ...m.q, ...m.c, hz, ...m.o, 0], S.n++ * F); }; pis(T.kor, [c[0], y0, c[2]], co); if (f) pis(T.par, [t.x, t.y, t.z], -1); m.q = [...q]; m.c = c; m.o = [...t.o]; }
    for (const T of this.T) for (const S of T ? [T.kor, T.par] : []) { S.g.instanceCount = S.n; S.me.visible = S.st.visible = S.n > 0; if (S.n) { S.b.clearUpdateRanges(); S.b.addUpdateRange(0, S.n * F); S.b.needsUpdate = true; } } }
  /** Vsechno zpatky na svem miste (jiny rezim, novy zavod). */
  uklid() { for (const t of [...this.L, ...this.dluh]) this.vrat(t); this.L = []; this.dluh = []; this.zapis(); }
}
