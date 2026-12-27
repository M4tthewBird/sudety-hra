/** Mirna doprava: par obycejnych aut jede po silnici ve svem pruhu, zpomaluje do zatacek a ve vsi, drzi odstup a brzdi pred hracem. Dokud do nich nikdo nenabourá, jedou po ose silnice;
 *  pri narazu dostanou vlastni fyziku i zmackatelnou karoserii (fyzika.js, plech.js) a zustanou stat tam, kam je to hodilo. */
import * as THREE from 'three/webgpu';
import { Vuz, kvat } from './fyzika.js';
import { AUTA, udaje } from './auta_data.js';
import { AutoModel } from './automodel.js';
import { Auto } from './auto.js';
import { OBEC } from './silnice.js';
import { REZIM } from './spolecne.js';
import { KV } from './kvalita.js';
const cl = (a, b, c) => Math.max(b, Math.min(c, a)), N = Math.random, OBYC = ['troj88', 'troj95', 'troj03', 'kopi9', 'obz92', 'hrom86', 'plejrs', 'troj08'], ZNACKY = ['UPA 118', 'HOF 270', 'KLEC 9', 'MARS 40', 'LUC 1410', 'ZAC 552', 'SVOB 73', 'BABI 811', 'PEC 104', 'JANSKE 6'], STOP = { plyn: 0, brzda: 1, rucka: 0, volant: 0 }, V3 = THREE.Vector3;
const SKODY = ['naraz', 'utrhni', 'poZboreni', 'utrhniKolo', 'letiKola', 'dymi', 'rozbij', 'stredDilu', 'letiDily', 'opravit'];
/** Jedno auto v provozu. Poskozeni ma stejne jako auto hrace (metody si pujci od nej). */
class Cizi {
  constructor(D, id, model, J) {
    if (!Cizi.prototype.naraz) for (const k of SKODY) Cizi.prototype[k] = Auto.prototype[k]; const o = D.auto; this.D = D; this.id = id; this.model = model; this.J = J; this.S = o.S; this.zv = o.zv; this.dym = o.dym; this.jis = o.efe; this.stopy = o.stopy; this.dlaz = o.dlaz; this.A = udaje(id, J[id]); this.A.pneu = 'zimni'; this.bl = [null, null, null, null, null]; this.M = new THREE.Matrix4(); this.a = new V3(); this.b = new V3(); this.leti = []; this.dily = {}; this.poskozeni = 0; this.otres = 0; this.cas = N() * 9;
    this.vuz = new Vuz(this.A, { zem: (x, z, q, i) => o.zem.call(this.ja, x, z, q, i), prekazky: (x, z, r) => o.prekazky(x, z, r), zlom: (q, v, s) => o.zlom(q, v, s) }); this.ja = { S: o.S, dlaz: o.dlaz, bl: this.bl }; this.stav = 'pryc'; this.uhel = 0; this.v = 0; this.a_ = 0; }
  rekni() {}
  get dotekem() { return true; }
  /** Zaradi se do provozu: silnice, metr, smer. */
  zarad(T, s, sm) { this.opravit(); this.T = T; this.s = s; this.sm = sm; this.t = -1.5 * sm; this.v = 14; this.stav = 'jede'; this.vuz.reset(); this.vuz.povel = STOP; this.klid = 0; const B = AUTA[this.id].barvy; this.model.lak([...B, '#c9ccd0', '#2f3337', '#e8e8e5'][Math.floor(N() * (B.length + 3))]); this.model.sp.value.x = .25 + N() * .5; this.model.novy(); this.cil0 = 17 + N() * 5; this.troub = 0; this.pose(0); this.model.ukaz(true); }
  schovej() { this.stav = 'pryc'; this.model.ukaz(false); }
  /** Po ose silnice. hr = hrac: { T, s, t, vx, vz } nebo null, L = ostatni auta */
  jed(dt, hr, L) {
    const sil = this.dlaz.sil, T = this.T, sm = this.sm; let cil = this.cil0; for (const d of [4, 16, 32, 54]) { const i = cl(Math.round(this.s + sm * d), 0, T.n - 1), k = Math.abs(T.K[i]), v = Math.min(T.F[i] & OBEC ? 13 : 24, Math.sqrt(this.D.bokem / Math.max(k, 1e-4))); cil = Math.min(cil, Math.sqrt(v * v + 2 * 2.2 * d)); }
    let a = 1.9 * (1 - (this.v / Math.max(cil, .5)) ** 4), cilT = -1.5 * sm; const pred = (ds, dt_, vp) => { const g = ds * sm - 5; if (g < -3 || g > 95 || Math.abs(dt_ - this.t) > 1.75) return; const q = 3.5 + this.v * 1.25 + this.v * (this.v - vp) / 4.9; if (q > 0) a = Math.min(a, 1.9 * (1 - (this.v / Math.max(cil, .5)) ** 4 - (q / Math.max(g, .6)) ** 2)); if (g < 34 && this.v - vp > 7 && this.troub <= 0) { this.troub = 4 + N() * 3; this.D.zatrub(this); } if (g < 60 && this.v - vp > 3) cilT = -2.35 * sm; };
    if (hr && hr.T === T) pred(hr.s - this.s, hr.t, (hr.vx * T.TX[hr.i] + hr.vz * T.TZ[hr.i]) * sm); for (const q of L) if (q !== this && q.stav !== 'pryc') { if (q.stav === 'jede') { if (q.T === T && q.sm === sm) pred(q.s - this.s, q.t, q.v); } else { const n = (q.nn = sil.nej(q.vuz.p[0], q.vuz.p[2], 9, q.nn)); if (n && n.T === T) pred(n.s - this.s, n.t, 0); } }
    a = cl(a, -8.5, 2.2); this.troub -= dt; this.a_ += (a - this.a_) * Math.min(1, dt * 8); this.v = Math.max(0, this.v + this.a_ * dt); this.t += (cilT - this.t) * Math.min(1, dt * 1.4) * Math.min(1, this.v / 4); this.s += sm * this.v * dt; this.uhel += this.v / this.A.r[0] * dt; this.pose(dt); }
  /** Matice auta z mista na silnici; kdyz je blizko hrace, dostane stejnou polohu i fyzika. */
  pose(dt) {
    const sil = this.dlaz.sil, T = this.T, sm = this.sm, p = sil.misto(T, this.s, this.t), i = cl(Math.floor(this.s), 0, T.n - 2), F = this.a.set(p.tx * sm, p.sk * sm, p.tz * sm).normalize(), L = this.b.set(p.tz * sm, T.E[i] * sm, -p.tx * sm).normalize(), U = (this.c ??= new V3()).crossVectors(F, L).normalize(); L.crossVectors(U, F).normalize(); this.p = p; this.M.set(L.x, U.x, F.x, p.x, L.y, U.y, F.y, p.y, L.z, U.z, F.z, p.z, 0, 0, 0, 1); this.st = Math.atan(this.A.rozvor * T.K[i] * sm); const V = this.vuz;
    if (this.blizko) { const zm = (V.zp + V.zz) / 2; V.q = kvat([L.x, L.y, L.z], [U.x, U.y, U.z], [F.x, F.y, F.z]); V.matice(); V.p = [p.x + U.x * V.h - F.x * zm, p.y + U.y * V.h - F.y * zm, p.z + U.z * V.h - F.z * zm]; V.v = [F.x * this.v, F.y * this.v, F.z * this.v]; V.w = [0, 0, 0]; for (const k of V.K) { k.w = this.v / k.R; k.s = k.ds = 0; } V.kontakty(0); }
    this.model.poloz(this.M, [0, 1, 2, 3].map((j) => ({ s: 0, uhel: this.uhel, d: j < 2 ? this.st : 0 })), this.st * 13, p.y); void dt; }
  /** Po narazu: poloha z fyziky a vsechno, co se pri nem rozbije. */
  bourej(dt) {
    const V = this.vuz, R = V.R, zm = (V.zp + V.zz) / 2, o = V.svetBod(0, -V.h, zm, this.oo ??= [0, 0, 0]), m = this.model; if (!Number.isFinite(V.p[0]) || V.p[1] < 100) return this.schovej(); this.M.set(R[0], R[3], R[6], o[0], R[1], R[4], R[7], o[1], R[2], R[5], R[8], o[2], 0, 0, 0, 1); m.zmackni(V.plech, V.h, zm); m.poloz(this.M, V.K.map((k, j) => ({ s: k.s, uhel: k.uhel, d: k.d, dx: k.x - k.x0, dy: k.y0 - k.y00, dz: k.z - k.z0, nakl: k.nakl ?? 0, M: this.kolaV?.[j]?.M })), V.delta * 13, V.K.reduce((a, k) => a + k.zy, 0) / 4); this.naraz(); this.letiDily(dt); this.letiKola(dt); this.dymi(dt); this.jis.jiskri(dt, V, this); const v = Math.hypot(...V.v); this.klid = v < .12 && Math.hypot(...V.w) < .12 ? this.klid + dt : 0; }
}
export class Doprava {
  constructor(auto) { this.auto = auto; this.L = []; this.zap = true; this.cek = 0; this.bokem = 3; try { this.zap = localStorage.getItem('cerna-hora.doprava') !== '0'; } catch { /* soukrome okno */ } }
  prepni() { this.zap = !this.zap; try { localStorage.setItem('cerna-hora.doprava', this.zap ? '1' : '0'); } catch { /* soukrome okno */ } if (!this.zap) this.uklid(); return this.zap; }
  /** Kolik aut nejvys: podle vykonu. */
  get nejvic() { return REZIM.lehky ? 2 : [2, 4, 6][KV.u]; }
  uklid() { for (const c of this.L) c.schovej(); const V = this.auto.vuz; if (V) { V.auta = null; V.spolu = null; } }
  /** Nahraje modely (stahuji se jen ty, ktere jeste nejsou). Bezi na pozadi po jednom, at hra necuka. */
  async pridej() { this.tvori = true; const A = this.auto, D = OBYC.filter((q) => q !== A.id), u = this.L.map((q) => q.id), id = this.druhy?.length >= 3 ? this.druhy[Math.floor(N() * 3)] : D.filter((q) => !u.includes(q))[Math.floor(N() * D.filter((q) => !u.includes(q)).length)]; (this.druhy ??= []).includes(id) || this.druhy.push(id); try { const m = await AutoModel.nacti(id, A.veci, null, ZNACKY[Math.floor(N() * ZNACKY.length)], .4); m.lk.value.w = -1; A.scena.add(m.skup); m.ukaz(false); this.L.push(new Cizi(this, id, m, A.J)); } finally { this.tvori = false; this.cek = 1.2; } }
  /** Volne misto na silnici hrace: dost daleko, aby nebylo videt, jak se auto objevi. */
  misto(n, V) { const T = n.T, sm0 = Math.sign(V.R[6] * T.TX[n.i] + V.R[8] * T.TZ[n.i]) || 1, proti = this.L.some((c) => c.stav === 'jede' && c.sm === -sm0), pred = !proti || N() < .72, d = pred ? 300 + N() * 260 : -(150 + N() * 160), s = n.s + sm0 * d; if (s < 40 || s > T.L - 40) return null; const sm = pred ? (!proti || N() < .72 ? -sm0 : sm0) : sm0; for (const c of this.L) if (c.stav !== 'pryc' && c.T === T && Math.abs(c.s - s) < 45) return null; return { T, s, sm }; }
  /** hned po fyzice hrace; n = nejblizsi silnice k hraci */
  krok(dt, n) {
    const A = this.auto, V = A.vuz; if (!this.zap || A.naCas || A.rally.bezi || A.vyst) { if (this.L.some((c) => c.stav !== 'pryc')) this.uklid(); return; } this.cek -= dt; if (n && !this.tvori && this.cek <= 0 && this.L.length < this.nejvic && A.cas > 2.5) this.pridej(); this.bokem = ['snih', 'led', 'brecka'].includes(A.stavTed) ? 1.5 : 2.9;
    const hr = n && Math.abs(n.t) < n.w + 1.2 ? { T: n.T, s: n.s, t: n.t, i: n.i, vx: V.v[0], vz: V.v[2] } : null, B = [], Z = []; let nej = null, nd = 1e9;
    for (const c of this.L) {
      if (c.stav === 'pryc') { if (n && (c.ceka = (c.ceka ?? N() * 3) - dt) < 0) { const q = this.misto(n, V); c.ceka = .6 + N() * 2.5; if (q) c.zarad(q.T, q.s, q.sm); } continue; }
      const P = c.stav === 'jede' ? [c.p.x, c.p.y, c.p.z] : c.vuz.p, d = Math.hypot(P[0] - V.p[0], P[2] - V.p[2]); c.dal = d; c.blizko = d < 30;
      if (c.stav === 'jede') { c.jed(dt, hr, this.L); /* kdo jede dlouho za hracem, jednou odboci */ const zady = (P[0] - V.p[0]) * V.R[6] + (P[2] - V.p[2]) * V.R[8] < 0; c.zaMnou = zady && hr && c.sm * (hr.vx * hr.T.TX[hr.i] + hr.vz * hr.T.TZ[hr.i]) > 0 ? (c.zaMnou ?? 0) + dt : 0; if (d > 640 || c.s < 20 || c.s > c.T.L - 20 || (c.zaMnou > 25 && d > 48)) { c.schovej(); c.zaMnou = 0; continue; } if (c.vuz.narazy.some((q) => q.nove) || (c.blizko && c.vuz.ext?.some((e) => e))) { c.stav = 'boura'; c.vuz.povel = { ...STOP, brzda: .55 + N() * .45, volant: (N() - .5) * .8 }; } }
      if (c.stav === 'boura') { c.bourej(dt); if (c.klid > 2.5 && !c.vuz.narazy.some((q) => q.nove) && c.vuz.plech.zive <= 0) c.vuz.spi = true; if (c.vuz.ext?.some((e) => Math.abs(e) > 1)) { c.vuz.spi = false; c.klid = 0; } if (!c.vuz.spi) Z.push(c.vuz); if (d > 260) { c.schovej(); c.ceka = 3; continue; } }
      if (c.blizko) B.push(c.vuz); if (d < nd) { nd = d; nej = c; } this.svetla(c, dt); c.model.zdaleka(d > (REZIM.lehky ? 18 : 34)); c.model.skup.visible = d < 640; }
    V.auta = B.length ? B : null; V.spolu = Z.length ? Z : null; this.zvuk(nej, nd, V); }
  svetla(c, dt) { const m = c.model, A = this.auto, noc = A.maSvitit(); c.cas += dt; const b = c.stav === 'boura', bl = b && Math.sin(c.cas * 8) > 0 ? 1 : 0; m.sv.value.set(1 + (noc ? 0 : 0), b || c.a_ < -1.1 ? 1 : 0, bl, bl); m.sp.value.y = ['snezi', 'vanice'].includes(A.pocasi.jm) ? .55 : .04; }
  /** Projizdejici auto: hukot pneumatik a motoru se zesili a ztisi podle vzdalenosti a vyska tonu podle rychlosti priblizovani. */
  zvuk(c, d, V) { const z = this.auto.zv, x = z.c; if (!x) return; if (!this.g) { const s = x.createBufferSource(), F = x.createBiquadFilter(), g = (this.g = x.createGain()), o = x.createOscillator(), q = x.createGain(); s.buffer = z.sum; s.loop = true; F.type = 'bandpass'; F.frequency.value = 420; F.Q.value = .6; g.gain.value = 0; o.type = 'sawtooth'; o.frequency.value = 70; q.gain.value = .10; const L = x.createBiquadFilter(); L.type = 'lowpass'; L.frequency.value = 420; o.connect(q).connect(L).connect(g); s.connect(F).connect(g); g.connect(z.hl); s.start(); o.start(); this.F = F; this.o = o; this.zs = s; }
    const t = x.currentTime; if (!c || d > 160) return void this.g.gain.setTargetAtTime(0, t, .2); const P = c.stav === 'jede' ? [c.p.x, c.p.z] : [c.vuz.p[0], c.vuz.p[2]], ux = (P[0] - V.p[0]) / (d || 1), uz = (P[1] - V.p[2]) / (d || 1), cv = c.stav === 'jede' ? [c.a.x * c.v, c.a.z * c.v] : [c.vuz.v[0], c.vuz.v[2]], pri = (V.v[0] - cv[0]) * ux + (V.v[2] - cv[1]) * uz, dop = cl(1 + pri / 340, .8, 1.25), v = Math.hypot(...cv); this.g.gain.setTargetAtTime(Math.min(.55, .55 * (v / 20) / (1 + (d / 9) ** 1.6)), t, .06); this.zs.playbackRate.setTargetAtTime(dop * (.7 + v / 45), t, .05); this.o.frequency.setTargetAtTime((46 + v * 3.1) * dop, t, .05); }
  zatrub(c) { const z = this.auto.zv, x = z.c; if (!x || !z.zap) return; const d = c.dal ?? 60, g = x.createGain(), t = x.currentTime, L = .25 + N() * .5; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22 / (1 + d / 18), t + .02); g.gain.setValueAtTime(.22 / (1 + d / 18), t + L); g.gain.linearRampToValueAtTime(0, t + L + .05); g.connect(z.hl); for (const f of [415, 520]) { const o = x.createOscillator(), F = x.createBiquadFilter(); o.type = 'square'; o.frequency.value = f; F.type = 'lowpass'; F.frequency.value = 1500; o.connect(F).connect(g); o.start(t); o.stop(t + L + .1); } }
  /** Pro minimapu: kde kdo je. */
  body() { return this.L.filter((c) => c.stav !== 'pryc').map((c) => (c.stav === 'jede' ? [c.p.x, c.p.z] : [c.vuz.p[0], c.vuz.p[2]])); }
}
