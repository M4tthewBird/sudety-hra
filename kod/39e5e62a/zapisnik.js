/** Zapis letu: behem letu scita, kolik se nastoupalo, jak daleko od startu to bylo a jak hladce se letelo; po pristani to na chvili ukaze jako stranku z letoveho deniku. */
import { minut } from './letani.js';
const cislo = (n, d = 0) => n.toLocaleString('cs-CZ', { minimumFractionDigits: d, maximumFractionDigits: d }), $ = (s, o) => o.querySelector(s);
/** Slovy, jak hladky let byl (procenta). */
const JAK = [[93, 'Hladký let'], [82, 'Klidný let'], [64, 'Živější let'], [0, 'Divoký let']];
export class Zapisnik {
  constructor(ui) { this.ui = ui; this.novy(); }
  novy() { this.nast = 0; this.dal = 0; this.kyv = 0; this.t = 0; this.krk = 0; this.skryj(); }
  skryj() { if (this.o) this.o.hidden = true; this.T = 0; }
  /** Plynulost letu v procentech: kolik se kridlo naklanelo ze strany na stranu. Ustalene krouzeni nevadi. */
  get plynulost() { return this.t < 5 ? 100 : Math.max(0, Math.round(100 * (1 - Math.min(1, this.kyv / this.t / .40)))); }
  krok(dt, L, sedel) {
    if (this.T > 0) { this.T -= dt; if (this.T <= 0) this.skryj(); } if (L.na || L.letel < 1) return; if (this.o && !this.o.hidden) this.skryj();
    this.t += dt; this.kyv += Math.max(0, Math.abs(L.dn ?? 0) - .03) * dt; if (L.v[1] > 0) this.nast += L.v[1] * dt; this.dal = Math.max(this.dal, Math.hypot(L.p[0] - L.od[0], L.p[2] - L.od[1])); this.krk = Math.max(this.krk, sedel); }
  /** Po dosednuti. rek = co je novy rekord, komb = nejlepsi kombo (rychla kridla) */
  ukaz(L, rek, komb = 0) {
    if (this.t < 20) return this.novy(); const p = this.plynulost, jm = JAK.find((j) => p >= j[0])[1], R = [['Doba letu', minut(L.letel)], ['Nejvýš', `${cislo(Math.round(L.max))}\u00a0m\u00a0n.\u00a0m.`], ['Nastoupáno', `${cislo(Math.round(this.nast))}\u00a0m`], ['Od startu', this.dal > 950 ? `${cislo(this.dal / 1000, 1)}\u00a0km` : `${cislo(Math.round(this.dal))}\u00a0m`], ...(this.krk > 1 ? [['Krkavec na křídle', minut(this.krk)]] : []), ...(komb > 0 ? [['Nejlepší kombo', cislo(komb)]] : [])]; let o = this.o; if (!o) { o = this.o = document.createElement('div'); o.className = 'vysl vjizd vlet'; $('.hud', this.ui).append(o); }
    o.innerHTML = `<h3>Zápis letu</h3><p class="vb"><b>${komb > 0 ? cislo(komb) : p + '\u00a0%'}</b><span>${komb > 0 ? 'bodů' : jm}</span></p><ol>${(komb > 0 ? R.slice(0, -1) : R).map(([a, c]) => `<li><b>${a}</b><span>${c}</span></li>`).join('')}</ol>${rek.length ? `<p>Osobní rekord: ${rek.join(', ')}.</p>` : ''}`; o.hidden = false; this.T = innerWidth < 900 ? 11 : 16; const T = this.T; this.novyBezSkryti(); this.T = T; }
  novyBezSkryti() { this.nast = 0; this.dal = 0; this.kyv = 0; this.t = 0; this.krk = 0; }
}
