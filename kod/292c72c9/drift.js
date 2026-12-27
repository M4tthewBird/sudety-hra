/** Body za smyk: retez dovednosti s nasobicem (cim dyl, prudceji a bliz ke kraji, tim vic), driftove zony s hvezdami. Kdo neco trefi, o rozdelany retez prijde. */
const cl = (a, b, c) => Math.max(b, Math.min(c, a)), ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, KLIC = 'cerna-hora.drift';
/** Zony: trasa, od, do, body na jednu, dve a tri hvezdy. */
export const ZONY = [
  { id: 'babi1', jm: 'Babí, serpentiny', tr: 'babi', od: 6350, do_: 7650, hv: [20000, 60000, 130000] },
  { id: 'babi2', jm: 'Babí, spodní zatáčky', tr: 'babi', od: 4100, do_: 5400, hv: [20000, 60000, 130000] },
  { id: 'okraj1', jm: 'Okraj, polské vracečky', tr: 'okraj', od: 900, do_: 2200, hv: [20000, 65000, 140000] },
  { id: 'okraj2', jm: 'Okraj, dolní vracečky', tr: 'okraj', od: 2850, do_: 4150, hv: [20000, 60000, 130000] },
  { id: 'kowary', jm: 'Kowary, lesní esíčka', tr: 'kowary', od: 3150, do_: 4450, hv: [20000, 60000, 130000] },
  { id: 'cernydul', jm: 'Černý Důl, sešup do vsi', tr: 'cernydul', od: 7050, do_: 8350, hv: [20000, 60000, 130000] },
  { id: 'pomezi', jm: 'Pomezky, údolí', tr: 'pomezi', od: 1900, do_: 3200, hv: [20000, 55000, 120000] }];
const JMENA = [[2.2, 'Pěkný smyk', 400], [4.5, 'Skvělý smyk', 900], [7.5, 'Parádní smyk', 1800], [11, 'Mistrovský smyk', 3500], [16, 'Legendární smyk', 7000]];
export class Drift {
  constructor() { this.P = 0; this.M = 1; this.T = 0; this.t = 0; this.stupen = 0; this.znam = 0; this.tz = 9; this.co = ''; this.celkem = 0; this.nej = {}; try { this.nej = JSON.parse(localStorage.getItem(KLIC) ?? '{}'); } catch { /* soukrome okno */ } this.zona = null; this.ud = []; this.hrana = 0; }
  uloz() { try { localStorage.setItem(KLIC, JSON.stringify(this.nej)); } catch { /* soukrome okno */ } }
  bonus(jm, b) { this.P += b; this.co = jm; this.cot = 1.6; this.T = 2.6; }
  /** V = fyzika, n = misto na silnici, naraz = nejsilnejsi pevny naraz v tomhle snimku (m/s) */
  krok(dt, V, n, naraz) {
    const v = Math.hypot(V.v[0], V.v[2]), b = V.beta, ub = Math.abs(b) * 57.3, je = ub > 12 && ub < 95 && v > 5.5 && V.naZemi > 1; this.je = je; this.cot = (this.cot ?? 0) - dt; if (this.cot < 0) this.co = '';
    if (naraz > 5.5 && this.P > 0) { this.ud.push(['ztrata', Math.round(this.P * this.M)]); this.konecR(); this.klid = 1.2; } this.klid = Math.max(0, (this.klid ?? 0) - dt); if (this.klid > 0) return;
    if (je) { const kr = n ? n.e + .95 : 9, hr = n && kr > -.9 && kr < .9; this.hrana = hr ? 1 : 0; const r = v * 3.6 * (ub / 30) ** .85 * 9.5 * (hr ? 1.35 : 1) * (.55 + .45 * ss(5, 16, v)); this.P += r * dt; this.t += dt; this.T = 2.6; if (hr && this.cot <= 0) { this.co = 'Po hraně'; this.cot = .3; } const J = JMENA[this.stupen]; if (J && this.t > J[0]) { this.bonus(J[1], J[2]); this.stupen++; } const zn = Math.sign(b); if (zn !== this.znam && this.znam && this.tz < 1.4 && ub > 15) { this.bonus('Přehození', 700); this.stupen = Math.max(0, this.stupen); } if (ub > 15) { this.znam = zn; this.tz = 0; } } else { if (this.P > 0) { this.T -= dt; if (this.T <= 0) { const z = Math.round(this.P * this.M); this.celkem += z; if (z > (this.nej.retez ?? 0)) { this.nej.retez = z; this.uloz(); this.ud.push(['rekord', z]); } else this.ud.push(['zisk', z]); if (this.zona) this.zona.b += z; this.konecR(); } } if (this.T < 2.0) { this.t = 0; this.stupen = 0; } } this.tz += dt; const M = Math.min(10, 1 + Math.floor(Math.sqrt(this.P / 900))); if (M > this.M) { this.M = M; this.ud.push(['nasobic', M]); }
    this.zony(n); }
  konecR() { this.P = 0; this.M = 1; this.T = 0; this.t = 0; this.stupen = 0; this.znam = 0; this.co = ''; }
  sraz(jm) { if (this.P > 0) this.bonus(jm, 250); }
  zony(n) { if (this.zona) { const z = this.zona.z; if (!n || n.T.id !== z.tr || n.s < z.od - 12 || n.s > z.do_ + 12) { const cel = Math.round(this.zona.b + this.P * this.M), hv = z.hv.filter((h) => cel >= h).length, cely = Math.abs((n?.T.id === z.tr ? n.s : this.zona.s) - this.zona.s) > (z.do_ - z.od) * .8; if (cely) { const st = this.nej[z.id]; if (!st || cel > st) { this.nej[z.id] = cel; this.uloz(); } this.ud.push(['zona', cel, hv, z, !st || cel > st]); } this.zona = null; } return; } if (!n) return; for (const z of ZONY) if (n.T.id === z.tr && n.s > z.od && n.s < z.do_ && Math.min(n.s - z.od, z.do_ - n.s) < 25) { if (this.minZ === z && this.minT > 0) continue; this.zona = { z, b: 0, s: n.s }; this.ud.push(['vstup', z]); } }
}
