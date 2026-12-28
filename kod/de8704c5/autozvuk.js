/** Zvuk auta pocitany vzorek po vzorku: vyfukove pulzy jednotlivych valcu, potrubi, sani, turbo, ozubena kola, pneumatiky, snih a vitr. Zadne nahravky. */
/** Motory: n valcu, poradi vyfuku ve dvou vetvich, posun nestejnych svodu, ostrost pulzu, delka potrubi (ms), formanty saní [Hz, sila], drsnost, kolik basu. */
export const MOTORY = {
  r4: { n: 4, v: [0, 0, 0, 0], a: .92, svod: 4.2, vyf: 8.5, f: [430, .5, 1500, .4], dr: 1.6, nes: .10 },
  r4t: { n: 4, v: [0, 0, 0, 0], a: 1.15, svod: 5.0, vyf: 9.5, f: [330, .5, 1100, .3], dr: 2.0, nes: .14 },
  r5: { n: 5, v: [0, 0, 0, 0, 0], a: .95, svod: 4.6, vyf: 9.0, f: [380, .6, 1250, .5], dr: 2.3, nes: .26 },
  r6: { n: 6, v: [0, 1, 0, 1, 0, 1], a: .80, svod: 3.8, vyf: 8.0, f: [520, .7, 1750, .6], dr: 1.7, nes: .07 },
  r6t: { n: 6, v: [0, 1, 0, 1, 0, 1], a: 1.05, svod: 4.4, vyf: 9.2, f: [390, .5, 1300, .35], dr: 1.8, nes: .08 },
  v6: { n: 6, v: [0, 1, 0, 1, 0, 1], posun: [0, .012], a: .72, svod: 3.4, vyf: 6.5, f: [610, .7, 2100, .7], dr: 2.2, nes: .14 },
  v8: { n: 8, v: [0, 1, 1, 0, 1, 0, 0, 1], a: .74, svod: 3.5, vyf: 7.2, f: [560, .6, 1900, .6], dr: 1.7, nes: .09 },
  b4: { n: 4, v: [0, 1, 0, 1], posun: [0, .052], a: 1.10, svod: 5.4, vyf: 10.5, f: [280, .6, 900, .3], dr: 2.0, nes: .20 },
  s2: { n: 4, v: [0, 0, 0, 0], a: .60, svod: 2.5, vyf: 5.0, f: [700, .8, 2500, .7], dr: 3.1, nes: .22, brap: 1 },
  wankel: { n: 4, v: [0, 1, 0, 1], a: .55, svod: 3.0, vyf: 7.0, f: [700, .5, 2300, .6], dr: 2.8, nes: .16, brap: 1 } };
/** Kod pro zvukove vlakno. Je to obycejna trida, takze ho umi spustit i zkouska v node. */
export const KOD = `
const cl = (a, b, c) => (a < b ? b : a > c ? c : a);
class Pas { constructor(fs) { this.fs = fs; this.x1 = this.x2 = this.y1 = this.y2 = 0; this.t = -1; } nastav(f, q) { if (Math.abs(f - this.t) < f * .01) return; this.t = f; const w = 6.283185307 * Math.min(f, this.fs * .45) / this.fs, a = Math.sin(w) / (2 * q), n = 1 / (1 + a); this.b = a * n; this.a1 = -2 * Math.cos(w) * n; this.a2 = (1 - a) * n; } krok(x) { const y = this.b * (x - this.x2) - this.a1 * this.y1 - this.a2 * this.y2; this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y; } }
class Roura { constructor(n) { this.b = new Float32Array(n); this.n = n; this.i = 0; this.l = 0; } krok(x, d, r, h) { const p = this.i - d, k = Math.floor(p), u = p - k, a = this.b[(k + this.n * 2) % this.n], c = this.b[(k + 1 + this.n * 2) % this.n]; this.l += (a + (c - a) * u - this.l) * h; const y = x - r * this.l; this.b[this.i] = y; this.i = (this.i + 1) % this.n; return y; } }
class Syntez {
  constructor(fs) { this.fs = fs; this.c = { rpm: 900, zat: 0, boost: 0, smyk: 0, sneh: 0, mokro: 0, v: 0, uvnitr: 0, sila: 0, pres: 0, vyrez: 0, zub: 0, plech: 0 }; this.s = { ...this.c }; this.fa = 0; this.M = null; this.P = [new Roura(1200), new Roura(1200)]; this.V = new Roura(2400); this.F = Array.from({ length: 12 }, () => new Pas(fs)); this.lp = [0, 0, 0, 0, 0, 0]; this.hp = 0; this.bov = 0; this.bp = 0; this.ft = 0; this.fk = [0, 0, 0]; this.fz = 0; this.pop = 0; this.t = 0; this.sd = 1; this.g = []; this.vyn = new Float32Array(12); }
  motor(M) { this.M = M; let r = 7; this.g = Array.from({ length: M.n }, () => { r = (r * 16807) % 2147483647; return 1 + (r / 2147483647 - .5) * 2 * M.nes; }); }
  sum() { this.sd = (this.sd * 48271) % 2147483647; return this.sd / 1073741823.5 - 1; }
  blok(L, R) {
    const { c, s, fs, M, lp, F } = this, n = L.length, T = 1 / fs; if (!M) { L.fill(0); R.fill(0); return; } const z = 1 - Math.exp(-T * 60), ma = this.max ?? 7500; F[0].nastav(M.f[0], 1.6); F[1].nastav(M.f[2], 1.8); F[2].nastav(860 + 420 * s.smyk, 5); F[3].nastav(1650, 1.2); F[4].nastav(520, .8); F[5].nastav(1900, .7); F[6].nastav(3400, .8); F[7].nastav(260 + 2.2 * s.v, .5); F[8].nastav(95 + s.rpm * .004, 1.1); F[9].nastav(870 + 9 * s.v, 7); F[10].nastav(2130 + 16 * s.v, 9); F[11].nastav(4700, 3);
    for (let i = 0; i < n; i++) {
      for (const k in c) s[k] += (c[k] - s[k]) * z; const w0 = this.sum(), w1 = this.sum(), rpm = Math.max(200, s.rpm + 14 * lp[5]), za = cl(s.zat, 0, 1), ot = rpm / ma; lp[5] += (w0 - lp[5]) * .0009 * 60 * T * fs * .02; this.t += T;
      // pulzy valcu: rychly nabeh, exponencialni dozneni
      const df = rpm / 120 * T, a = (.0009 * M.a * rpm / 120 + .010 * M.a), A = .15 + .85 * za; this.fa += df; if (this.fa >= 1) this.fa -= 1; let e0 = 0, e1 = 0, ob = 0; for (let k = 0; k < M.n; k++) { let x = this.fa + k / M.n + (M.posun ? M.posun[M.v[k]] : 0); x -= Math.floor(x); if (x < df) { /* novy zapal: volnobeh vynechava, na omezovaci se nezapaluje */ this.vyn[k] = (M.brap && ot < .25 && this.sum() > .1) || (ot < .16 && this.sum() > .86) ? .25 : s.vyrez > .5 && this.sum() > -.35 ? .12 : 1; if (za < .12 && ot > .45 && this.sum() > 1 - .10 * (this.lup ?? 1)) this.pop = .8 + .6 * (this.lup ?? 1); } const u = x / a; if (u > 14) continue; const p = u * Math.exp(1 - u) * this.g[k] * this.vyn[k]; ob += p; if (M.v[k]) e1 += p; else e0 += p; }
      const vir = 1 + w0 * (.16 + .34 * za) * Math.min(1, ob); e0 = (e0 - .4 * M.n / 8 * ot) * A * vir; e1 = (e1 - .4 * M.n / 8 * ot) * A * vir; if (this.pop > .01) { const q = this.pop * w1; e0 += q * 2.2; this.pop *= 1 - T * 95; }
      const d0 = M.svod * .001 * fs, y0 = this.P[0].krok(e0, d0, .52, .55), y1 = this.P[1].krok(e1, d0 * 1.13, .52, .55); let y = this.V.krok(y0 + y1, M.vyf * .001 * fs, .34, .16 + .30 * za);
      this.hp += (y - this.hp) * 160 * T; y -= this.hp; const fo = F[0].krok(y) * M.f[1] * (.5 + 1.6 * za) + F[1].krok(y + w1 * .10 * za * ob) * M.f[3] * (.25 + 1.5 * za * ot), bas = F[8].krok(y) * 1.1; y = (y * .55 + fo * 1.5 + bas) * .62; const dr = M.dr * (.7 + 1.1 * za); y = Math.tanh(y * dr) / Math.sqrt(dr); const kf = cl((520 + 5200 * za * (.45 + .55 * ot) + 1500 * ot) * 6.283 * T, 0, .85); lp[0] += (y - lp[0]) * kf; lp[1] += (lp[0] - lp[1]) * Math.min(.9, kf * 1.5); let m = lp[1] * (.42 + .40 * za + .22 * ot);
      // turbo: piskot kola a vypusteni tlaku
      if (s.boost > .02 || this.bov > .01) { this.ft += (1900 + 6800 * s.boost) * T; m += Math.sin(this.ft * 6.283) * .010 * s.boost * s.boost + F[6].krok(w1) * (.030 * s.boost * za); if (this.bp > .35 && za < .25 && this.zp >= .25) this.bov = this.bp; if (this.bov > .01) { const fl = .55 + .45 * Math.sin(this.t * 6.283 * 21); m += F[5].krok(w0) * this.bov * .34 * fl; this.bov *= 1 - T * 7.5; } } this.zp = za; this.bp = Math.max(s.boost, this.bp * (1 - T * 5));
      if (s.zub > .01) { this.fz += (s.v * 11.5) * T; m += (Math.sin(this.fz * 6.283) + .5 * Math.sin(this.fz * 6.283 * 2.01)) * .014 * s.zub * (.35 + .65 * za) * cl(s.v / 12, 0, 1); }
      if (s.uvnitr > .01) { lp[2] += (m - lp[2]) * 1150 * 6.283 * T; m = m * (1 - s.uvnitr) + lp[2] * 1.25 * s.uvnitr; }
      // pneumatiky na asfaltu, snih, valeni, vitr
      let g = 0; if (s.smyk > .01) { const q = s.smyk, f = (610 + 330 * q + 60 * lp[4]) * T; lp[4] += (w1 - lp[4]) * .004; this.fk[0] += f; this.fk[1] += f * 1.506; this.fk[2] += f * 2.02; g += ((Math.sin(this.fk[0] * 6.283) + .55 * Math.sin(this.fk[1] * 6.283) + .3 * Math.sin(this.fk[2] * 6.283)) * .075 * (.8 + .5 * lp[4]) + F[2].krok(w0) * .55) * Math.pow(q, 1.3) * .42 * (1 - .8 * s.mokro); g += F[4].krok(w1) * .20 * q; }
      if (s.sneh > .01) { const p = this.sum() > .985 ? 1 : 0; g += (F[3].krok(w0 * (.6 + 2.2 * p)) * .20 + F[4].krok(w1) * .26) * s.sneh; } lp[3] += (w0 - lp[3]) * cl((90 + 9 * s.v) * 6.283 * T, 0, 1); g += lp[3] * cl(s.v / 40, 0, 1.2) * .30 * (1 - .4 * s.uvnitr) + F[7].krok(w1) * Math.pow(cl(s.v / 60, 0, 1.3), 2) * .5 * (1 - .55 * s.uvnitr) + F[5].krok(w1) * s.mokro * cl(s.v / 30, 0, 1) * .12;
      if (s.plech > .01) { /* plech drhne o svodidlo nebo o zem: drsny sum trima rezonancemi, ktery poskakuje */ this.dr ??= 0; if (this.sum() > .9992) this.dr = this.sum(); const ch = .55 + .45 * Math.sin(this.t * 6.283 * (23 + 17 * this.dr)) * w0, x = w0 * ch * s.plech; g += (F[9].krok(x) * 1.5 + F[10].krok(x) * 1.1 + F[11].krok(x) * .35) * .62; }
      const o = (m * 1.15 + g) * s.sila; L[i] = o + lp[3] * .02 * s.sila; R[i] = o - lp[3] * .02 * s.sila; } }
}`;
const VLAKNO = KOD + `
registerProcessor('auto', class extends AudioWorkletProcessor { constructor() { super(); this.x = new Syntez(sampleRate); this.port.onmessage = ({ data: d }) => { if (d.motor) { this.x.motor(d.motor); this.x.max = d.max; this.x.lup = d.lup; } if (d.c) Object.assign(this.x.c, d.c); }; } process(_, o) { const [L, R] = o[0]; this.x.blok(L, R ?? L); return true; } });`;
export class AutoZvuk {
  /** zv = spolecny zvuk hry (vypinac, hlasitost) */
  constructor(zv) { this.zv = zv; this.u = null; }
  async pripoj() { const c = this.zv.c; if (!c?.audioWorklet || this.ceka) return; this.ceka = true; try { const u = URL.createObjectURL(new Blob([VLAKNO], { type: 'text/javascript' })); await c.audioWorklet.addModule(u); URL.revokeObjectURL(u); this.u = new AudioWorkletNode(c, 'auto', { numberOfInputs: 0, outputChannelCount: [2] }); this.u.connect(this.zv.hl); if (this.A) this.auto(this.A); } catch (e) { console.warn('zvuk auta', e); } }
  auto(A) { this.A = A; const t = A.motor.turbo; this.u?.port.postMessage({ motor: MOTORY[A.motor.zv] ?? MOTORY.r4, max: A.motor.max, lup: t?.antilag ? 2.2 : A.abs === false ? 1.3 : .55 }); this.zub = A.abs === false && A.tr !== 'silnice' ? 1 : .12; }
  /** Kazdy snimek: V = fyzika, efe = smyk a snih, uvnitr = pohled z mista ridice. */
  krok(V, efe, uvnitr, mokro) { if (!this.zv.zap) return; if (!this.u) return void this.pripoj(); this.u.port.postMessage({ c: { rpm: V.rpm, zat: V.razeni > 0 ? 0 : V.plyn, boost: V.A.motor.turbo ? V.boost : 0, smyk: Math.min(1, efe.smyk), sneh: Math.min(1, efe.sneh), plech: Math.min(1, efe.plech ?? 0), mokro, v: Math.hypot(V.v[0], V.v[2]), uvnitr: uvnitr ? 1 : 0, sila: 1, vyrez: V.omez > 0 ? 1 : 0, zub: this.zub } }); }
  ticho() { this.u?.port.postMessage({ c: { sila: 0 } }); }
}
