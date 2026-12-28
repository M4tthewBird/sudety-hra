/** Co po aute zustava: cerne stopy smyku na asfaltu, koleje ve snehu, kour z pneumatik, zvireny snih, voda a para z vyfuku. */
import { KOUR, SNIH, PARA, VODA, JISKRA } from './dym.js';
const cl = (a, b, c) => Math.max(b, Math.min(c, a)), ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, N = Math.random;
export class AutoEfekty {
  constructor({ stopy, dym }) { this.stopy = stopy; this.dym = dym; this.L = []; this.min = [null, null, null, null]; this.zb = [0, 0, 0, 0]; this.zv = 0; this.zh = 0; this.smyk = 0; this.sneh = 0; }
  znovu() { this.min.fill(null); }
  /** Jiskry: plech po svodidle, sloupu nebo druhem aute, zelezo po suchem asfaltu. o = kdo si pamatuje zbytek (kazde auto zvlast). Vrati, jak moc to drhne (0-1), pro zvuk. */
  jiskri(dt, V, o = this) {
    let zv = 0; const d = V.dre, zem = V.K.reduce((a, k) => a + k.zy, 0) / 4, vz = Math.hypot(V.v[0], V.v[2]), hod = (x, y, z, sila, nx, nz) => { o.zj = Math.min(26, (o.zj ?? 0) + dt * sila * 260); while (o.zj > 1) { o.zj -= 1; const f = .25 + .55 * N(), v = .8 + N() * 2.6; this.dym.pust(x + (N() - .5) * .12, y + (N() - .5) * .16, z + (N() - .5) * .12, V.v[0] * f + nx * v + (N() - .5) * 2.2, .4 + N() * 2.8, V.v[2] * f + nz * v + (N() - .5) * 2.2, .0032, Math.max(.03, y - zem), .16 + .42 * N() * N() + .08, JISKRA, 0, dt); } };
    if (d && d.typ !== 'strom' && d.typ !== 'dum') { const s = Math.sqrt(d.sila) * cl((d.v - 2) / 14, 0, 1); zv = s; if (s > .02) hod(d.x, d.y, d.z, s, d.nx, d.nz); }
    const g = V.dreZ; if (g) { const s = Math.sqrt(g.sila) * cl((g.v - 2) / 14, 0, 1) * (1 - .8 * (V.K[0].mok ?? 0)); zv = Math.max(zv, s); if (s > .02) hod(g.x, g.y + .02, g.z, s * .8, 0, 0); }
    for (const k of V.K) if (k.pryc && k.Fz > 300 && k.asf > .5 && vz > 3) { const s = cl((vz - 2) / 16, 0, 1) * (1 - .8 * (k.mok ?? 0)); zv = Math.max(zv, s * .9); hod(k.P[0], k.P[1] + .02, k.P[2], s, 0, 0); } return zv; }
  /** Sprska jisker pri narazu kovu na kov. s = rychlost narazu (m/s) */
  sprska(n, s, V) { const zem = V.K.reduce((a, k) => a + k.zy, 0) / 4; for (let i = Math.min(60, s * 4.5) | 0; i > 0; i--) { const v = 1 + N() * (2 + s * .45), u = N() * 6.283; this.dym.pust(n.x, n.y, n.z, V.v[0] * .35 + n.n[0] * v + Math.cos(u) * v * .8, .5 + N() * (1.5 + s * .22), V.v[2] * .35 + n.n[2] * v + Math.sin(u) * v * .8, .0034, Math.max(.03, n.y - zem), .18 + .5 * N() * N(), JISKRA, 0); } }
  /** Useky stop od minuleho snimku pro mapu stop. */
  stopa() { return this.L.splice(0); }
  krok(dt, V, J, zima = 1) {
    const D = this.dym, R = V.R, v = Math.hypot(V.v[0], V.v[2]); let smy = 0, sne = 0; V.K.forEach((k, i) => {
      const [x, y, z] = k.P, m = this.min[i], na = k.Fz > 120; if (!na) { this.min[i] = null; return; } const d = k.dopr ?? [R[6], R[7], R[8]], l = k.vlevo ?? [R[0], R[1], R[2]], sx = k.sx ?? 0, sy = k.sy ?? 0, sv = k.skV ?? 0, sn = 1 - k.asf, zat = cl(k.Fz / (k.F0 || 3500), .3, 1.4), w = (V.A.sirka?.[i < 2 ? 0 : 1] ?? 225) / 2000;
      // stopy
      const gu = cl((sv - 1.3) / 6.5, 0, 1) * k.asf * zat * (1 - .75 * k.mok), hl = cl((k.sn ?? 0) / .16, 0, 1), si = sn > .5 ? cl(.22 + .55 * hl + sv * .05, 0, 1) : gu; if (m && si > .06) { const s = Math.hypot(x - m[0], z - m[1]); if (s < 3) { if (s > .05) { this.L.push({ x, z, px: m[0], pz: m[1], h: 0, guma: sn > .5 ? 2 : 1, sila: si, w: sn > .5 ? w + .09 : w * 1.02 }); this.min[i] = [x, z]; } } else this.min[i] = [x, z]; } else this.min[i] = [x, z];
      // kour, snih, voda
      const vyk = (k.vyk ?? 0) * k.asf, ho = ss(26, 70, k.T), ko = cl(vyk / 15000, 0, 1.2) * ho * (1 - k.mok * .85), pr = i < 2 ? .45 : 1, /* predni kola jen razi stopu, snih zveda hlavne zad */ hr = pr * sn * (cl((v - 4) / 26, 0, 1) * .42 + cl((sv - .8) / 6, 0, 1.1)) * (.30 + .70 * ss(1, 8, v)), vo = k.asf * k.mok * cl((v - 5) / 22, 0, 1) * (.35 + .65 * cl(v / 30, 0, 1)); smy = Math.max(smy, cl((sv - .7) / 5, 0, 1) * k.asf * zat); sne = Math.max(sne, sn * cl(v / 14 + sv / 5, 0, 1)); this.zb[i] += dt * (ko * 62 + hr * 46 + vo * 34);
      while (this.zb[i] > 1) { this.zb[i] -= 1; const s = ko + hr + vo, q = N() * s, za = -.16 - N() * .25, ux = V.v[0], uz = V.v[2]; if (q < ko) { const b = Math.min(sx, 14) * -.20; D.pust(x + d[0] * za + (N() - .5) * .2, y + .10 + N() * .12, z + d[2] * za + (N() - .5) * .2, ux * .22 + d[0] * b - l[0] * sy * .12 + (N() - .5) * 1.3, .25 + N() * .7, uz * .22 + d[2] * b - l[2] * sy * .12 + (N() - .5) * 1.3, .16 + .12 * N(), 1.1 + 1.9 * ko * (.5 + N() * .7), 1.0 + 1.5 * N() * (.4 + ko * .7), KOUR, .14 + .34 * Math.min(1, ko) * (.6 + .4 * N()), dt); }
        else if (q < ko + hr) { const b = -cl(sx, -2, 16) * .30 - v * .02; D.pust(x + d[0] * za + (N() - .5) * .25, y + .08 + N() * .1, z + d[2] * za + (N() - .5) * .25, ux * .38 + d[0] * b + (N() - .5) * 1.6, .7 + N() * (1.1 + hr * 1.8), uz * .38 + d[2] * b + (N() - .5) * 1.6, .14 + .12 * N(), .55 + 1.15 * hr * (.5 + .7 * N()), .7 + 1.0 * N() * (.5 + hr * .6), SNIH, .12 + .28 * Math.min(1, hr) * (.5 + .5 * N()), dt); }
        else D.pust(x + d[0] * za, y + .06, z + d[2] * za, ux * .55 + (N() - .5) * 1.4, .8 + N() * 1.3, uz * .55 + (N() - .5) * 1.4, .12, .8 + .9 * N(), .45 + .5 * N(), VODA, .10 + .16 * vo, dt); }
      if (sn > .5 && (sv > 1 || v > 9)) { const n = dt * (sv * 55 + v * 5) * sn * zat + N(); if (n >= 1) this.stopy.hod(x + d[0] * -.2, y + .05, z + d[2] * -.2, ux_(V, .35) - d[0] * cl(sx, -2, 15) * .42, 1.1 + cl(sx, 0, 15) * .20, uz_(V, .35) - d[2] * cl(sx, -2, 15) * .42, Math.min(26, n | 0), 1.2 + sv * .16); }
    });
    // naraz do snehu: valici se oblak od naraznîku
    const h = V.hrne ?? 0; if (h > .04 && v > 3) { this.zh += dt * h * 90; while (this.zh > 1) { this.zh -= 1; const m = N() < .5 ? -1 : 1, q = V.svetBod(m * (.25 + .6 * N()), -V.h + .15 + .35 * N(), V.zp + .55 + .3 * N()); D.pust(...q, V.v[0] * (.35 + .4 * N()) + R[0] * m * 2.2 * N(), 1.2 + N() * (1.4 + v * .13), V.v[2] * (.35 + .4 * N()) + R[2] * m * 2.2 * N(), .22 + .2 * N(), 1.3 + 1.6 * N(), .9 + 1.0 * N(), SNIH, .30 + .45 * Math.min(1, h) * N(), dt); } this.stopy.hod(...V.svetBod((N() - .5) * 1.5, -V.h + .3, V.zp + .7), V.v[0] * .6, 2 + v * .12, V.v[2] * .6, Math.min(30, 40 * h | 0), 2.6); sne = Math.max(sne, h); }
    // para z vyfuku: v mrazu ji je videt hlavne na volnobeh
    this.zv += dt * zima * (v < 3 ? 15 : v < 22 ? 9 : 2) * (.6 + .8 * V.plyn); while (this.zv > 1) { this.zv -= 1; const q = V.svetBod(J.vyfuk?.[0] ?? .45, (J.vyfuk?.[1] ?? .28) - V.h, -J.rozmery.zadek + (V.zp + V.zz) / 2 - .04); D.pust(...q, V.v[0] * .55 - R[6] * (1.1 + 2.2 * V.plyn) + (N() - .5) * .4, .15 + .25 * N(), V.v[2] * .55 - R[8] * (1.1 + 2.2 * V.plyn) + (N() - .5) * .4, .05, .34 + .35 * N() + .3 * V.plyn, .8 + .9 * N(), PARA, .10 + .13 * N(), dt); }
    this.smyk = smy; this.sneh = sne; D.krok(); }
}
const ux_ = (V, k) => V.v[0] * k, uz_ = (V, k) => V.v[2] * k;
