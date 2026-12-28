/** Smrky: vyrostou v pocitaci z karet skutecnych vetvi (assets/stromy). Kazda vetev je pas se stresovitym prurezem. */
import { Stavba, lisejniky } from './kere.js';
export const DRUHY = [
  { jm: 'lesni', h: 26, r: 2.55, od: .34, krok: .46, n: 6, uzky: .74, dolu: .30, s: 3 },
  { jm: 'okrajovy', h: 24, r: 3.25, od: .07, krok: .46, n: 6, uzky: .80, dolu: .36, s: 11 },
  { jm: 'ridky', h: 25, r: 2.15, od: .50, krok: .55, n: 5, uzky: .70, dolu: .26, s: 23 },
  { jm: 'stredni', h: 15, r: 2.35, od: .08, krok: .38, n: 6, uzky: .82, dolu: .30, s: 31 },
  { jm: 'mlady', h: 6.5, r: 1.55, od: .03, krok: .27, n: 6, uzky: .88, dolu: .14, s: 43 },
  { jm: 'horsky', h: 12, r: 1.38, od: .03, krok: .30, n: 6, uzky: .60, dolu: .52, s: 57 },
  /* kere (kere.js); m = polovina sirky a vysky otisku v nasobcich vysky */
  { jm: 'kosodrevina', h: 2.0, r: 2.25, s: 71, m: [1.42, 1.30] },
  { jm: 'krovi', h: 3.2, r: 1.5, s: 83, m: [.62, .66] },
  { jm: 'jerab', h: 5.6, r: 1.9, s: 97, m: [.42, .56] },
];
/** Kolik z vysky zabira otisk do stran a nahoru od stredu. */
export const ROZMER = DRUHY.map((d) => d.m ?? [.27, .54]);
/** Prvni druh, ktery neni strom s kmenem. */
export const KERE = 6;
const rnd = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** lod 0 = zblizka, 1 = z dalky. Vraci pole vrcholu: poloha, normala, tecna (podel vetve), uv, a (zastineni, ohebnost, kmen, nahoda). */
export function smrk(d, lod) {
  const R = rnd(d.s * 977 + 5), P = [], N = [], T = [], UV = [], A = [], I = []; const v = (p, n, t, u, a) => { P.push(...p); N.push(...n); T.push(...t); UV.push(...u); A.push(...a); return P.length / 3 - 1; };
  const H = d.h, kr = H * d.od, seg = lod ? 3 : 6, st = lod ? 6 : 9, r0 = .0075 * H + .05, prohyb = (y) => [Math.sin(y * .22 + d.s) * .05 * H * .06, Math.cos(y * .19 + d.s * 2) * .05 * H * .06];
  // kmen
  const rady = []; for (let j = 0; j <= seg; j++) { const q = j / seg, y = q * H * .985, r = r0 * (1 - q) ** 1.05 + .010 + (j ? 0 : r0 * .35), [ox, oz] = prohyb(y), ra = []; for (let i = 0; i <= st; i++) { const a = i / st * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); ra.push(v([ox + c * r, y - (j ? 0 : .6), oz + s * r], [c, 0, s], [0, 1, 0], [((j & 1 ? 1 : 0) * .96 + .02) * .5, .5 + (.02 + .21 * i / st)], [Math.min(1, .5 + .5 * Math.abs(q - .5)) * (y > kr ? .45 : .9), 0, 1, .5])); } rady.push(ra); }
  for (let j = 0; j < seg; j++) for (let i = 0; i < st; i++) { const a = rady[j][i], b = rady[j][i + 1], c = rady[j + 1][i], e = rady[j + 1][i + 1]; I.push(a, c, b, b, c, e); }
  // navej snehu u paty
  { const s2 = lod ? 8 : 14, rr = [[r0 * .95, .30 + r0 * .3], [r0 * 1.45, .13], [r0 * 2.3, -.06], [r0 * 3.3 + .1, -.75]], ra = rr.map(([r, y], j) => Array.from({ length: s2 + 1 }, (_, i) => { const a = i / s2 * 6.2832, c = Math.cos(a), s = Math.sin(a), k = 1 + .18 * Math.sin(a * 2 + d.s) + .1 * Math.sin(a * 3 + 1), l = [.30, .34, .18, .10][j], ny = Math.sqrt(1 - l * l); return v([c * r * k, y * (1 + .25 * Math.sin(a + d.s)) + .74, s * r * k], [c * l, ny, s * l], [0, 1, 0], [.02, .52], [[.62, .8, .95, 1][j], 0, .6, .5]); })); for (let j = 0; j < 3; j++) for (let i = 0; i < s2; i++) I.push(ra[j][i], ra[j][i + 1], ra[j + 1][i], ra[j][i + 1], ra[j + 1][i + 1], ra[j + 1][i]); }
  // vetve v preslenech
  const sts = lod ? [0, .5, 1] : [0, .16, .38, .60, .82, 1]; let y = kr, k = 0, faze = R() * 6.28;
  const nizke = [], vetev = (y0, az, L, sklon, pr, dl, ao0, uz = 1) => { if (y0 < kr + 3.2) nizke.push([y0, az, L, sklon, pr, dl]); const ca = Math.cos(az), sa = Math.sin(az), W = uz * L * (dl === 3 ? .40 : .30) * (.9 + .25 * R()) * (lod ? 1.05 : 1), [ox, oz] = prohyb(y0), cs = Math.cos(sklon), tg = Math.sin(sklon), f = R(), zr = R() < .5 ? -1 : 1, u0 = (dl & 1) * .5, v0 = (dl >> 1) * .25, sto = .30 + .25 * R(), tc = (R() - .5) * .35; let pre = null;
    for (const s of sts) { const x = s * L * cs, w = W, py = y0 + L * (tg * s - pr * s * s + pr * .42 * s * s * s), dy = tg - 2 * pr * s + pr * 1.26 * s * s, l = Math.hypot(cs, dy), t = [ca * cs / l, dy / l, sa * cs / l], n = [-ca * dy / l, cs / l, -sa * dy / l], b = [-sa, 0, ca], c = [ox + ca * x, py, oz + sa * x], ao = ao0 * (.42 + .58 * Math.min(1, s * 1.25)), rw = [];
      for (const q of [-1, 0, 1]) { const dol = (q ? -w * sto : 0) + q * w * tc * .5, nn = [n[0] + b[0] * q * sto * .9, n[1], n[2] + b[2] * q * sto * .9], nl = Math.hypot(...nn); rw.push(v([c[0] + b[0] * q * w, c[1] + dol, c[2] + b[2] * q * w], nn.map((z) => z / nl), t, [u0 + (.012 + .976 * s) * .5, v0 + (.5 + .488 * q * zr) * .25], [ao, s, zr < 0 ? .25 : 0, f])); }
      if (pre) for (const q of [0, 1]) I.push(pre[q], pre[q + 1], rw[q], pre[q + 1], rw[q + 1], rw[q]); pre = rw; } };
  while (y < H * .985) { const q = (y - kr) / (H - kr), R1 = d.r * (1 - q) ** d.uzky * Math.min(1, .55 + q * 5) + .17, n = Math.max(3, Math.round(d.n * (q > .85 ? .7 : 1) * (lod ? .86 : 1))); for (let i = 0; i < n; i++) { if (R() < .06 + .10 * (q < .12)) continue; const L = R1 * (.74 + .42 * R()), sk = (.30 * q ** 2 - d.dolu * (1 - q * .8) - .08) + (R() - .5) * .22, dl = R() < .10 + .15 * (q < .15) ? 3 : [0, 1, 2, 0][(R() * 4) | 0]; vetev(y + (R() - .5) * d.krok * .8, faze + (i + (R() - .5) * .45) / n * 6.283, L, sk, .16 + .20 * (1 - q) * R() + .04, dl, .62 + .38 * q, 1 + .45 * q); } faze += 2.4; y += d.krok * (1.05 - .55 * q); k++; }
  for (let i = 0; i < 3; i++) vetev(H * .955, i * 2.09 + faze, H * .034 + .22, 1.50, .0, 1, 1, .42); for (let i = 0; i < 5; i++) vetev(H * (.962 - .012 * (i % 2)), i * 1.257 + faze, H * .010 + .22, .75, .0, 1, 1, 1.1);                                      // spicka
  if (kr > 5) for (let i = 0; i < (lod ? 5 : 12); i++) vetev(kr * (.35 + .62 * R()), R() * 6.28, .7 + R() * 1.1, -.35 + R() * .3, .1, 3, .5);       // suche vetve pod korunou
  if (!lod && H > 11) { const B = []; for (const [y0, az, L, sk, pr, dl] of nizke) for (let i = 0; i < (dl === 3 ? 2 : 1); i++) { if (R() < (dl === 3 ? .18 : .55)) continue; const s = .22 + (dl === 3 ? .42 : .62) * R(), [ox, oz] = prohyb(y0), x = s * L * Math.cos(sk); B.push([[ox + Math.cos(az) * x, y0 + L * (Math.sin(sk) * s - pr * s * s + pr * .42 * s * s * s) - .02, oz + Math.sin(az) * x], az]); } lisejniky(Object.assign(Object.create(Stavba.prototype), { R, P, N, T, UV, A, I }), B, (y) => { const q = y / (H * .985); return [...prohyb(y), r0 * (1 - q) ** 1.05 + .010]; }, H, kr); }
  return { P: new Float32Array(P), N: new Float32Array(N), T: new Float32Array(T), UV: new Float32Array(UV), A: new Float32Array(A), I: new Uint32Array(I) };
}
