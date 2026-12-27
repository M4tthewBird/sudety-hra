/** Telo jezdce jako rada cisel: kde jsou boky, jak je natoceny trup a hlava, kde stoji nohy, kam sahaji ruce. Postoje se daji michat a vyhlazovat a slozit() z nich spocita kosti.
 *  Osy: x vlevo, y od snehu, z po smeru jizdy, pocatek mezi chodidly. Naklon + je doleva, na snowboardu (leva noha vepredu) tedy na paty. */
import { K, KOSTI, R0, RU0, LY0, LL, ram, mm, mv, sl, nor, kr, sk, pl, mi, ik, rx, ry, rz } from './postoj.js';
export const N_ = 58, C_ = { p: 0, b: 3, t: 6, h: 9, a: 12, s: 18, k: 24, r: 30, w: 36, e: 44, u: 50, sv: 56, zem: 57 };
/** p boky [x y z]; b, t, h panev, trup a hlava [otoceni, naklon, predklon]; a kotniky (snowboard: stred prkna); s lyze [otoceni, hrana, spicky nahoru]; k kam miri kolena;
 *  r ruka od ramene [ven, nahoru, dopredu] v osach hrudniku; w ruka na danem miste [vaha, x, y, z]; e kam miri loket; u smer hulky; sv 1 = hranu dela holen; zem 1 = nohy drzi na snehu */
const PI = Math.PI, hl = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, dej = (P, o, ...v) => { for (let i = 0; i < v.length; i++) P[o + i] = v[i]; return P; }, rot = (P, o) => mm(mm(rz(-P[o + 1]), ry(P[o])), rx(P[o + 2]));
/** Ruka i (0 leva): kam saha a kam miri hulka. */
const ruka = (P, i, ven, nah, dop, u) => { dej(P, C_.r + i * 3, ven, nah, dop); if (u) dej(P, C_.u + i * 3, ...u); };
/** Vychozi hodnoty, na ktere se postoje nabaluji. */
export function zaklad(P = new Float64Array(N_)) { P.fill(0); dej(P, C_.k, 0, 0, 1, 0, 0, 1); dej(P, C_.e, .75, -.65, -.25, .75, -.65, -.25); dej(P, C_.u, .2, -.72, -.66, .2, -.72, -.66); P[C_.sv] = P[C_.zem] = 1; return P; }
export const michej = (A, B, t, O = A) => { for (let i = 0; i < N_; i++) O[i] = A[i] + (B[i] - A[i]) * t; return O; };
/** Lyze a monoski. q: fi naklon (rad), L delka nohy kycel-kotnik, sir pul rozestupu, zad boky za chodidly, pk predklon, pan trp hl otoceni panve, trupu a hlavy, tl naklon trupu navic, pluh, tuk vajicko, stoj stoji, mono */
export function lyze(P, q) {
  zaklad(P); const f = Math.abs(q.fi), s = q.fi < 0 ? -1 : 1, T = q.tuk ?? 0, S = q.stoj ?? 0, pluh = q.pluh ?? 0, vn = hl(f / .30), fl = f * 1.05 + .06 * vn, si = Math.sin(fl), co = Math.cos(fl), mono = q.mono ? 1 : 0, g = (q.sir ?? .112) + .070 * Math.sin(f) ** 2 + .125 * pluh, o = s > 0 ? 1 : 0, u = 1 - o, L = q.L;
  const kot = (i, x, z) => (mono ? dej(P, C_.a, 0, .07 * si, 0) : dej(P, C_.a + i * 3, x + s * si * .115, .115 * co + .034 * si, z)); kot(o, -s * g, -.012 - .055 * Math.sin(f)); kot(u, s * g, -.012 + .125 * Math.sin(f));
  dej(P, C_.b, q.pan ?? 0, q.fi * .52, .10 + .28 * T + .10 * (1 - S)); const B = rot(P, C_.b), yk = mv(B, [-s * .098, -.04, 0]), za = q.zad ?? -.11, dz = za - (mono ? 0 : -.012 - .055 * Math.sin(f)), Lx = Math.sqrt(Math.max(.05, L * L - dz * dz)), kx = mono ? s * si * .19 - s * .062 * co : P[C_.a + o * 3], ky = mono ? .132 * co + .07 * si + .062 * si : P[C_.a + o * 3 + 1];
  dej(P, C_.p, mix(0, kx + s * si * Lx - yk[0], vn), ky + co * Lx - yk[1], za);
  dej(P, C_.t, q.trp ?? 0, q.fi * .34 + (q.tl ?? 0), q.pk); dej(P, C_.h, q.hl ?? 0, q.fi * .12, (q.pk ?? 0) * .17 + (q.dolu ?? 0));
  if (mono) { dej(P, C_.s, 0, q.fi * 1.05 + .06 * s * vn, 0); P[C_.sv] = 0; dej(P, C_.k, .05, 0, 1, -.05, 0, 1); } else { for (let i = 0; i < 2; i++) { const m = i ? -1 : 1; dej(P, C_.s + i * 3, -m * .36 * pluh, m * -.16 * pluh + q.fi, 0); } dej(P, C_.k + o * 3, s * .24 * si - (o ? -1 : 1) * .10 * pluh, 0, 1); dej(P, C_.k + u * 3, s * .60 * si, .10 * si, 1); }
  return P; }
/** Snowboard. q: fi, H vyska boku, pk predklon, op otevreni ramen ke spicce, opp otevreni panve, hl pohled, tl, tuk, stoj, vych posun boku podel prkna */
export function prkno(P, q) {
  zaklad(P); const fi = q.fi, f = Math.abs(fi), np = hl(Math.max(0, fi) / .95), ns = hl(Math.max(0, -fi) / .95), ro = fi * 1.04 + Math.sign(fi) * .07 * hl(f / .3), H = q.H - .160 * np - .105 * ns, x0 = .012 + .155 * np - .050 * ns, a = fi, c = Math.cos(a), si = Math.sin(a);
  dej(P, C_.a, 0, .115 * Math.abs(Math.sin(ro)), 0); dej(P, C_.s, 0, ro, 0); P[C_.sv] = 0; dej(P, C_.p, c * x0 + si * H, c * H - si * x0 + .10 * (1 - np * .3), q.vych ?? -.02);
  dej(P, C_.b, -PI / 2 + (q.opp ?? .22), fi * .72, .12 + .30 * np - .06 * ns); dej(P, C_.t, -PI / 2 + (q.op ?? .44), fi * mix(.46, .40, np) + (q.tl ?? 0), (q.pk ?? .36) + .30 * np - .14 * ns); dej(P, C_.h, q.hl ?? -.30, fi * .14, .05 + (q.dolu ?? 0));
  dej(P, C_.k, -1, 0, .36, -1, 0, -.36); return P; }
const NOHA = (LL.kk + LL.ko) * .998;
/** Z cisel P kosti: D = 12 cisel na kost, druh = vybaveni 0 lyze, 1 snowboard, 2 monoski, toc = otoceni celeho jezdce kolem svisle osy. Vraci { hlava, pohled, tez }. */
export function slozit(D, P, druh, toc = 0) {
  const C = toc ? ry(toc) : null, kost = (b, M, a, c) => { if (C) { M = mm(C, M); c = mv(C, c); } const o = b * 12, t = mi(c, mv(M, a)); for (let r = 0; r < 3; r++) { D[o + r * 4] = M[r * 3]; D[o + r * 4 + 1] = M[r * 3 + 1]; D[o + r * 4 + 2] = M[r * 3 + 2]; D[o + r * 4 + 3] = t[r]; } }, J = {}, F = {}, z1 = [0, 0, 1], B = rot(P, C_.b), T = rot(P, C_.t), H = rot(P, C_.h), pn = [P[0], P[1], P[2]], jedno = druh === 1 || druh === 2, V3 = (o) => [P[o], P[o + 1], P[o + 2]];
  const Mb = jedno ? mm(mm(ry(P[C_.s]), rz(-P[C_.s + 1])), rx(-P[C_.s + 2])) : null, cb = V3(C_.a), kot = [0, 1].map((i) => (druh === 1 ? pl(cb, mv(Mb, [.050, .125, i ? -.265 : .265])) : druh === 2 ? pl(cb, mv(Mb, [i ? -.062 : .062, .132, -.012])) : V3(C_.a + i * 3))), kyc0 = ['L', 'R'].map((s) => mv(B, mi(K['kyc' + s], K.panev)));
  if (P[C_.zem] > .5) for (let k = 0; k < 4; k++) for (let i = 0; i < 2; i++) { const d = mi(kot[i], pl(pn, kyc0[i])), l = Math.hypot(...d); if (l > NOHA) for (let r = 0; r < 3; r++) pn[r] += d[r] / l * (l - NOHA) * .8; }
  J.panev = pn; J.pas = pl(pn, mv(B, mi(K.pas, K.panev))); J.krk = pl(J.pas, mv(T, mi(K.krk, K.pas))); const hk = mi(K.hlava, K.krk); J.hlava = pl(pl(J.krk, mv(T, hk), .5), mv(H, hk), .5); J.temeno = pl(J.hlava, mv(H, mi(K.temeno, K.hlava))); F.panev = mv(B, z1); F.pas = mv(T, z1); F.hlava = mv(H, z1); const Q = mm(rz(-P[C_.t + 1] * .7), ry(P[C_.t]));
  ['L', 'R'].forEach((s, i) => {
    const m = i ? -1 : 1, ky = pl(pn, kyc0[i]), smk = V3(C_.k + i * 3); J['kyc' + s] = ky; [J['kol' + s], J['kot' + s]] = ik(ky, kot[i], LL.kk, LL.ko, smk); let st; if (jedno) st = druh === 1 ? mm(Mb, ry(-PI / 2 + (i ? -.16 : .30))) : Mb; else { const o = C_.s + i * 3, y0 = P[o], n = P[o + 2], z = [Math.sin(y0) * Math.cos(n), Math.sin(n), Math.cos(y0) * Math.cos(n)], ro = P[o + 1], ho = nor(mi(J['kol' + s], J['kot' + s])), w = P[C_.sv]; let y = [Math.sin(ro) * (1 - w) + ho[0] * w, Math.cos(ro) * (1 - w) + ho[1] * w, ho[2] * w]; if (w < .01) y = mv(mm(mm(ry(y0), rz(-ro)), rx(-n)), [0, 1, 0]); y = nor(pl(y, z, -sk(y, z))); st = sl(kr(y, z), y, z); }
    J['spi' + s] = pl(J['kot' + s], mv(st, mi(K['spi' + s], K['kot' + s]))); F['kyc' + s] = F['kol' + s] = nor(smk); F['kot' + s] = mv(st, [0, 1, 0]);
    const r = pl(J.pas, mv(T, mi(K['ram' + s], K.pas))), o = C_.r + i * 3, w = C_.w + i * 4; J['ram' + s] = r; let cil = pl(r, mv(Q, [m * P[o], P[o + 1], P[o + 2]])); if (P[w] > .001) cil = cil.map((v, k) => v + (P[w + 1 + k] - v) * P[w]); [J['lok' + s], J['zap' + s]] = ik(r, cil, LL.rl, LL.lz, mv(Q, [m * P[C_.e + i * 3], P[C_.e + i * 3 + 1], P[C_.e + i * 3 + 2]]));
    const d = nor(mi(J['zap' + s], J['lok' + s])), y = nor(mv(Q, [-m * P[C_.u + i * 3], -P[C_.u + i * 3 + 1], -P[C_.u + i * 3 + 2]])), zz = nor(pl(d, y, -sk(d, y))); F['ram' + s] = F['lok' + s] = mv(Q, [m * .3, .5, .8]); kost(13 + i, mm(sl(kr(y, zz), y, zz), RU0[s]), K['zap' + s], J['zap' + s]);
    if (jedno) kost(15 + i, Mb, LY0[s], i ? [0, -99, 0] : pl(cb, mv(Mb, [0, .002, 0]))); else kost(15 + i, st, LY0[s], pl(J['kot' + s], mv(st, [0, -.110, .06]))); });
  KOSTI.forEach(([a, b], i) => kost(i, mm(ram(J[a], J[b], F[a]), R0[i]), K[a], J[a])); const hl_ = pl(J.hlava, F.hlava, .13), te = [0, 1, 2].map((r) => pn[r] * .46 + J.krk[r] * .34 + (J.kolL[r] + J.kolR[r]) * .10); return { hlava: C ? mv(C, hl_) : hl_, pohled: C ? mv(C, F.hlava) : F.hlava, tez: C ? mv(C, te) : te, J }; }
/** Postoj jezdce na lyzich, snowboardu a monoski podle stavu jizdy h (jizda.js). w = 0 az 1 vahy: T vajicko, S stoji, V ve vzduchu. */
export function zJizdy(P, h, J, t) {
  const fi = h.uh, f = Math.abs(fi), s = fi < 0 ? -1 : 1, n = Math.min(1, f / .95), T = h.tuk, S = h.stoj, V = h.vz, br = h.br, o = h.od, zv = hl(o / .30) * (1 - hl((o - .30) / .42)) * h.odj, zo = hl((o - .30) / .42) * (1 - hl((o - .78) / .22)) * h.odj, tr = Math.min(1, h.v / 20), dy = Math.sin(t * 5.1) * .006 + Math.sin(t * 8.3) * .004, ch = Math.sin(t * 23) * .005 * tr + Math.sin(t * 17.3) * .004 * tr, pre = h.pre ?? 0;
  if (h.typ === 1) return prknoZ(P, h, J, t, { fi, f, s, n, T, S, V, br, zv, zo, dy, ch, pre });
  // delka nohy: v prechodu mezi oblouky se nohy skrci, ve vrcholu natahnou
  let L = .722 + .078 * hl(n * 1.15) - .115 * pre + h.stl * .75 + ch * .5; L = mix(L, .60, T); L = mix(L, .795, S * (1 - T)) - .08 * zo; L = Math.max(.42, Math.min(.808, L)); const pl_ = h.pluh ?? 0, sm = h.toc - (h.tocA ?? 0);
  lyze(P, { fi, L, sir: mix(mix(.112, .148, T), .120, S), zad: mix(mix(-.115 + .06 * n, -.20, T), -.05, S) - .05 * zo, pk: mix(mix(.50 + .10 * n + .10 * pre - h.stl * .6, 1.17, T), .15, S) + .30 * zo + .08 * br, pan: -s * .10 * n - sm * .35, trp: -s * .24 * n - sm * .68, hl: s * .16 * n - sm * .92, tl: (h.tl ?? 0), pluh: pl_, tuk: T, stoj: S, dolu: -.12 * T, mono: h.typ === 2 });
  // ruce: vnejsi niz a vepredu, vnitrni zvednuta nad snih; zapich hulky na zacatku oblouku
  for (let i = 0; i < 2; i++) { const m = i ? -1 : 1, vni = m === s ? n : 0, vne = m === s ? 0 : n, z = J.zapich(i); let ven = .225 + .05 * br + .05 * vni, nah = -.215 - .055 * vne + .085 * vni + .03 * z, dop = .345 + .05 * vne + .02 * vni + .13 * z, u = [.22 + .20 * vni, -.72 + .10 * vni, -.66 - .05 * vne]; const na = (v, n_, d, U, w) => { ven = mix(ven, v, w); nah = mix(nah, n_, w); dop = mix(dop, d, w); u = u.map((x, k) => mix(x, U[k], w)); }; u = u.map((x, k) => mix(x, [.10, -1, .10][k], z * .92)); na(-.04, .02, .50, [.10, -.16, -.98], T); na(.15, -.32, .29, [.10, -1, .10], S * (1 - T)); na(.20, -.10, .47, [.06, -.97, -.16], zv); na(.20, -.42, -.26, [.10, -.45, -.89], zo); ruka(P, i, ven, nah + dy + ch, dop, u); }
  return P; }
function prknoZ(P, h, J, t, { fi, f, s, n, T, S, V, br, zv, zo, dy, ch, pre }) {
  const np = Math.max(0, fi) > 0 ? n : 0, ns = fi < 0 ? n : 0, sm = h.toc - (h.tocA ?? 0) - (h.sw ? PI : 0), sw = h.sw ? -1 : 1; let H = .735 + .02 * (1 - n) - .10 * pre + h.stl * .75 + ch * .5 - .13 * zv + .05 * zo; H = mix(H, .60, T); H = mix(H, .755, S * (1 - T)); H = Math.max(.42, Math.min(.775, H));
  // pohled po smeru jizdy: pri brzdeni a jizde pozpatku se hlava a ramena otoci za nim
  const kam = -sm + (sw < 0 ? PI : 0), hlv = sw < 0 ? -PI + .42 + Math.max(-.5, Math.min(.5, sm)) * .5 : Math.max(-2.15, Math.min(.35, -.26 - sm * .80 - s * .10 * n)); void kam;
  prkno(P, { fi, H, pk: mix(mix(.36, .86, T), .14, S * (1 - T)) - h.stl * .5, op: sw < 0 ? -.40 : .46 - .16 * ns + .20 * np - sm * .45, opp: sw < 0 ? -.18 : .22 + .10 * np - sm * .2, hl: hlv, tl: (h.tl ?? 0), vych: -.02 + .03 * n });
  const A = [[mix(.33, .12, S) + .03 * np, mix(-.24, -.40, S) + .15 * np - .05 * ns, .15 + .16 * np - .10 * ns], [mix(.34, .12, S) - .02 * np, mix(-.23, -.40, S) + .20 * np + .20 * ns, .13 + .20 * np - .14 * ns]]; for (let i = 0; i < 2; i++) { const [v, q, d] = A[sw < 0 ? 1 - i : i]; ruka(P, i, v, q + (i ? -dy : dy + ch), d, [0, -.55, -.84]); }
  return P; }
