/** Body za smyk: retez dovednosti s nasobicem (cim dyl, prudceji a bliz ke kraji, tim vic), driftove zony s hvezdami. Kdo neco trefi, o rozdelany retez prijde. */
const cl = (a, b, c) => Math.max(b, Math.min(c, a)), ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, KLIC = 'cerna-hora.drift';
/** Zony: trasa, od, do, kterym smerem je to do kopce (drifuje se jen nahoru), body na jednu, dve a tri hvezdy. */
export const ZONY = [
  { id: 'babi2', jm: 'Babí, spodní zatáčky', tr: 'babi', od: 4100, do_: 5400, sm: 1, hv: [20000, 60000, 130000] },
  { id: 'babi1', jm: 'Babí, serpentiny', tr: 'babi', od: 6350, do_: 7650, sm: -1, hv: [20000, 60000, 130000] },
  { id: 'kowary', jm: 'Kowary, lesní esíčka', tr: 'kowary', od: 3150, do_: 4450, sm: -1, hv: [20000, 60000, 130000] },
  { id: 'okraj2', jm: 'Okraj, dolní vracečky', tr: 'okraj', od: 2850, do_: 4150, sm: -1, hv: [20000, 60000, 130000] },
  { id: 'okraj1', jm: 'Okraj, horní vracečky', tr: 'okraj', od: 900, do_: 2200, sm: -1, hv: [20000, 65000, 140000] },
  { id: 'cernydul', jm: 'Černý Důl, vracečky nad vsí', tr: 'cernydul', od: 7050, do_: 8260, sm: -1, hv: [20000, 60000, 130000] },
  { id: 'pomezi', jm: 'Pomezky, údolí', tr: 'pomezi', od: 1900, do_: 3200, sm: 1, hv: [20000, 55000, 120000] }];
/** Dolni a horni konec zony na ose silnice. */
export const dole = (z) => (z.sm > 0 ? z.od : z.do_), nahore = (z) => (z.sm > 0 ? z.do_ : z.od);
const JMENA = [[2.2, 'Pěkný smyk', 400], [4.5, 'Skvělý smyk', 900], [7.5, 'Parádní smyk', 1800], [11, 'Mistrovský smyk', 3500], [16, 'Legendární smyk', 7000]];
/** Urovne ridice: kolik bodu celkem a jak se jmenuje. */
export const UROVNE = [[0, 'Nováček'], [15e3, 'Klouzák'], [45e3, 'Smykař'], [1e5, 'Zatáčkář'], [2e5, 'Drifter'], [35e4, 'Král vraceček'], [6e5, 'Pán Babí'], [1e6, 'Mistr hřebenů'], [2e6, 'Legenda Krkonoš']];
export const urovenZ = (b) => { let u = 0; while (u + 1 < UROVNE.length && b >= UROVNE[u + 1][0]) u++; return u; };
/** Ukoly: jeden bezi porad, za splneny je bonus. f(D, q) = jak daleko je (0-1). */
const UKOLY = [
  ['Drž smyk 5 sekund', (D) => D.t / 5], ['Třikrát přehoď auto v jednom kombu', (D) => D.poc.prehozeni / 3], ['Nasbírej 8 000 v jednom kombu', (D) => D.P * D.M / 8000], ['Smyk pod úhlem přes 55 stupňů', (D, q) => q.uhel / .7],
  ['Dostaň násobič na ×4', (D) => (D.M - 1) / 3], ['Jeď dvě sekundy po hraně silnice', (D) => D.poc.hrana / 2], ['Smyk nad 80 km/h', (D, q) => q.rychle / 1.2], ['Projeď celou zatáčku jedním smykem', (D) => D.poc.zatacky], ['Projeď smykem těsně kolem auta', (D) => D.poc.tesne], ['Dvě celé zatáčky v jednom kombu', (D) => D.poc.zatacky / 2],
  ['Nasbírej 25 000 v jednom kombu', (D) => D.P * D.M / 25000], ['Drž smyk 9 sekund', (D) => D.t / 9], ['Dostaň násobič na ×7', (D) => (D.M - 1) / 6]];
export class Drift {
  constructor() { this.P = 0; this.M = 1; this.T = 0; this.t = 0; this.stupen = 0; this.znam = 0; this.tz = 9; this.co = ''; this.celkem = 0; this.nej = {}; try { this.nej = JSON.parse(localStorage.getItem(KLIC) ?? '{}'); } catch { /* soukrome okno */ } this.zona = null; this.ud = []; this.hrana = 0; this.poc = this.nula(); this.q = { uhel: 0, rychle: 0 }; this.ukol = this.nej.ukol ?? 0; this.podil = 0; this.ub = 0; }
  nula() { return { prehozeni: 0, hrana: 0, zatacky: 0, tesne: 0 }; }
  uloz() { try { localStorage.setItem(KLIC, JSON.stringify(this.nej)); } catch { /* soukrome okno */ } }
  get uroven() { return urovenZ(this.nej.sum ?? 0); }
  /** Jak daleko je do dalsi urovne 0-1. */
  get doDalsi() { const u = this.uroven, a = UROVNE[u][0], b = UROVNE[u + 1]?.[0]; return b ? cl(((this.nej.sum ?? 0) - a) / (b - a), 0, 1) : 1; }
  bonus(jm, b) { this.P += b; this.co = jm; this.cot = 1.6; this.T = 2.6; this.ud.push(['dovednost', jm, b]); }
  pripis(z) { const u = this.uroven; this.nej.sum = (this.nej.sum ?? 0) + z; if (this.uroven > u) this.ud.push(['uroven', this.uroven, UROVNE[this.uroven]]); }
  /** V = fyzika, n = misto na silnici, naraz = nejsilnejsi pevny naraz v tomhle snimku (m/s), auta = ostatni auta v provozu */
  krok(dt, V, n, naraz, auta = []) {
    const v = Math.hypot(V.v[0], V.v[2]), b = V.beta, ub = Math.abs(b) * 57.3, je = ub > 12 && ub < 95 && v > 5.5 && V.naZemi > 1, q = this.q; this.je = je; this.ub = je ? ub : 0; this.cot = (this.cot ?? 0) - dt; if (this.cot < 0) this.co = '';
    if (naraz > 5.5 && this.P > 0) { this.ud.push(['ztrata', Math.round(this.P * this.M)]); this.konecR(); this.klid = 1.2; } this.klid = Math.max(0, (this.klid ?? 0) - dt); if (this.klid > 0) return;
    q.uhel = je && ub > 55 ? q.uhel + dt : 0; q.rychle = je && v > 22.2 && ub > 18 ? q.rychle + dt : 0; if (q.uhel > .9 && !q.u) { q.u = 1; this.bonus('Velký úhel', 1100); } if (!je) q.u = 0; if (q.rychle > 1.1 && !q.r) { q.r = 1; this.bonus('Rychlý smyk', 1300); } if (!q.rychle) q.r = 0;
    /* zatacka projeta od zacatku do konce jednim smykem */ const kr_ = n && n.T.K ? Math.abs(n.T.K[Math.min(n.T.n - 1, n.i)]) : 0; if (kr_ > 1 / 48) { this.zat = (this.zat ?? 0) + (je ? dt : 0); this.zatv = (this.zatv ?? 0) + dt; } else { if ((this.zatv ?? 0) > 1 && this.zat / this.zatv > .72) { this.poc.zatacky++; this.bonus(this.poc.zatacky > 1 ? `${this.poc.zatacky}. zatáčka v řadě` : 'Celá zatáčka', 1200 + 500 * this.poc.zatacky); } this.zat = this.zatv = 0; }
    for (const a of auta) { const d = a.dal ?? 99; if (d < 4.6 && je && !a.tes) { a.tes = 1; this.poc.tesne++; this.bonus('Těsně kolem', 1800); } else if (d > 14) a.tes = 0; }
    if (je) { const kr = n ? n.e + .95 : 9, hr = n && kr > -.9 && kr < .9; this.hrana = hr ? 1 : 0; if (hr) this.poc.hrana += dt; const r = v * 3.6 * (ub / 30) ** .85 * 9.5 * (hr ? 1.35 : 1) * (.55 + .45 * ss(5, 16, v)); this.P += r * dt; this.t += dt; this.T = 2.6; if (hr && this.poc.hrana > (this.hrB ?? 0) + 1.4) { this.hrB = this.poc.hrana; this.bonus('Po hraně', 500); } const J = JMENA[this.stupen]; if (J && this.t > J[0]) { this.bonus(J[1], J[2]); this.stupen++; } const zn = Math.sign(b); if (zn !== this.znam && this.znam && this.tz < 1.4 && ub > 15) { const k = ++this.poc.prehozeni; this.bonus(k > 3 ? 'Kyvadlo' : k > 1 ? `Přehození ${k}×` : 'Přehození', 600 + 300 * Math.min(k, 6)); this.stupen = Math.max(0, this.stupen); } if (ub > 15) { this.znam = zn; this.tz = 0; } } else { this.hrana = 0; if (this.P > 0) { this.T -= dt; if (this.T <= 0) { const z = Math.round(this.P * this.M); this.celkem += z; this.pripis(z); if (z > (this.nej.retez ?? 0)) { this.nej.retez = z; this.ud.push(['rekord', z]); } else this.ud.push(['zisk', z]); this.uloz(); if (this.zona) this.zona.b += z; this.konecR(); } } if (this.T < 2.0) { this.t = 0; this.stupen = 0; } } this.tz += dt;
    const m = Math.sqrt(this.P / 900), M = Math.min(10, 1 + Math.floor(m)); this.podil = M >= 10 ? 1 : m - Math.floor(m); if (M > this.M) { this.M = M; this.ud.push(['nasobic', M]); } if (!this.prekonal && this.nej.retez > 3000 && this.P * this.M > this.nej.retez) { this.prekonal = true; this.ud.push(['rekordZive', this.nej.retez]); }
    { const U = UKOLY[this.ukol % UKOLY.length], d = cl(U[1](this, q), 0, 1); this.ukolD = d; if (d >= 1) { const z = 2500 + 500 * this.ukol; this.bonus('Úkol splněn', 1500); this.pripis(z); this.ud.push(['ukol', U[0], z]); this.ukol++; this.nej.ukol = this.ukol; this.uloz(); } }
    this.zony(n, V); }
  get ukolJm() { return UKOLY[this.ukol % UKOLY.length][0]; }
  konecR() { this.P = 0; this.M = 1; this.T = 0; this.t = 0; this.stupen = 0; this.znam = 0; this.co = ''; this.poc = this.nula(); this.hrB = 0; this.prekonal = false; this.podil = 0; }
  sraz(jm) { if (this.P > 0) this.bonus(jm, 250); }
  /** Kolik bodu je v zone, ktera prave bezi. */
  get zonaB() { return this.zona ? Math.round(this.zona.b + this.P * this.M) : 0; }
  /** Zona zacne dole, kdyz do ni auto vjede nahoru, a pocita se, jen kdyz dojede az na horni konec. */
  zony(n, V) {
    const Z = this.zona, u = (z) => (n && n.T.id === z.tr ? (n.s - dole(z)) * z.sm : -99);
    if (Z) { const z = Z.z, L = z.do_ - z.od, k = u(z); if (k >= -12 && k <= L) { Z.u = k; return; } if (k > L) { const cel = this.zonaB, hv = z.hv.filter((h) => cel >= h).length, st = this.nej[z.id]; if (!st || cel > st) { this.nej[z.id] = cel; this.uloz(); } this.ud.push(['zona', cel, hv, z, !st || cel > st]); } this.zona = null; return; }
    for (const z of ZONY) { const k = u(z); if (k > 0 && k < 25 && (V.v[0] * n.T.TX[n.i] + V.v[2] * n.T.TZ[n.i]) * z.sm > 2) { this.zona = { z, b: 0, u: k }; this.ud.push(['vstup', z]); return; } } }
}
