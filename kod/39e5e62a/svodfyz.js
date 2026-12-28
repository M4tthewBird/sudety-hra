/** Pocty prohnuteho svodidla (bez kresleni, bezi i ve zkouskach). Kazde pole (4 m) ma pet uzlu a u kazdeho je, o kolik je vytlacene ven ze silnice. Kdyz do nej auto tlaci vic, nez pasnice unese,
 *  uzly povoli natrvalo a sousedni pole se svezou s nimi. Velka rana pasnici strhne a auto projede. pole o: pr a da = sousedi, D = prohnuti uzlu (m), C = zmackani uzlu (0-1). */
const cl = (a, b, c) => Math.max(b, Math.min(c, a));
/** Kolik snese jeden bod dotyku (N), o kolik vic na metr prohnuti, jak rychle povoluje (N na m/s), nejvetsi sklon pasnice, kdy se strhne (m). */
const UNOS = 24e3, PRIBYVA = 40e3, VAZ = 3.6e3, SKLON = .25, STRZENI = 1.75;
export class Ohyb {
  constructor() { this.L = []; this.zm = new Set(); }
  /** Prohnuti a jeho zmena po delce v miste t (0-1) pole o. */
  static v(o, t) { const D = o.D; if (!D) return 0; const g = cl(t, 0, 1) * 4, i = Math.min(3, g | 0), u = g - i; return D[i] + (D[i + 1] - D[i]) * u; }
  static sklon(o, t) { const D = o.D; if (!D) return 0; const i = Math.min(3, (cl(t, 0, 1) * 4) | 0); return D[i + 1] - D[i]; }
  uzly(o) { if (!o.D) { o.D = new Float32Array(5); o.C = new Float32Array(5); if (o.pr?.D) o.D[0] = o.pr.D[4]; if (o.da?.D) o.D[4] = o.da.D[0]; this.L.push(o); this.nove = true; } return o.D; }
  /** Auto tlaci v miste t silou F (N) po dobu dt; barva = lak auta v sRGB. Vrati true, kdyz se pole strhlo. */
  tlac(o, t, F, dt, barva) {
    const de = Ohyb.v(o, t), mez = UNOS + PRIBYVA * de; if (F <= mez || o.strzene) return false; const D = this.uzly(o), g = cl(t, 0, 1) * 4, i = Math.min(3, g | 0), u = g - i, r = Math.min(15, (F - mez) / VAZ) * dt; D[i] += r * (1 - u); D[i + 1] += r * u; const c = Math.min(.12, r * 9); o.C[i] = Math.min(1, o.C[i] + c * (1 - u)); o.C[i + 1] = Math.min(1, o.C[i + 1] + c * u); if (barva) o.lak = [...barva]; this.srovnej(o); this.zm.add(o); if (de + r > STRZENI) { o.strzene = true; o.kde = t; o.padT = 0; this.nove = true; return true; } return false; }
  /** Pasnice je jeden pas: vedle vytlaceneho mista se prohne i okoli, dal a dal, az tam sklon staci. */
  srovnej(o) {
    let a = o; for (let k = 0; k < 4 && a.pr; k++) a = a.pr; const P = []; for (let q = a, k = 0; q && k < 9; q = q.da, k++) P.push(q); const v = []; for (const q of P) for (let j = v.length ? 1 : 0; j < 5; j++) v.push(q.D ? q.D[j] : 0); /* sdilene uzly: plati ten vic prohnuty */ for (let k = 1; k < P.length; k++) { const x = Math.max(P[k - 1].D?.[4] ?? 0, P[k].D?.[0] ?? 0); v[k * 4] = x; } for (let k = 1; k < v.length; k++) v[k] = Math.max(v[k], v[k - 1] - SKLON); for (let k = v.length - 2; k >= 0; k--) v[k] = Math.max(v[k], v[k + 1] - SKLON);
    P.forEach((q, k) => { let m = 0; for (let j = 0; j < 5; j++) m = Math.max(m, v[k * 4 + j]); if (m < .012 && !q.D) return; const D = this.uzly(q); for (let j = 0; j < 5; j++) if (Math.abs(D[j] - v[k * 4 + j]) > .001) { D[j] = v[k * 4 + j]; this.zm.add(q); } }); }
  /** Vsechno zase rovne. */
  obnov() { for (const o of this.L) { o.D = o.C = null; o.strzene = false; o.lak = null; this.zrus(o); } this.L.length = 0; this.zm.clear(); this.nove = true; }
  zrus() { /* sit uklidi svodidla.js */ }
}
