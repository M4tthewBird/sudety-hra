/** Zavod v obrim slalomu: cas bezi od startovniho oblouku do cile, branky se objizdeji zvenku, za minutou jsou dve sekundy navic. Nejlepsi cas si pamatuje prohlizec. */
const KLIC = 'cerna-hora.zavod', TREST = 2;
export const casTextem = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')},${Math.floor((s % 1) * 10)}`;
export class Zavod {
  constructor(lide, zavod) {
    this.z = zavod; this.stav = 'mimo'; this.nej = 0; try { this.nej = +localStorage.getItem(KLIC) || 0; } catch { /* soukrome okno */ } if (!zavod) return;
    const b = (s) => { const [x, z, tx, tz] = lide.bod(zavod.t, s); return { x, z, tx, tz }; }; this.start = b(zavod.start + 5); this.cil = b(zavod.cil); this.n = zavod.G.length;
  }
  /** Prejel jezdec caru napric trati? Vrati, jak daleko od stredu (kladne vlevo), jinak null. */
  pres(b, h, w) { const a = (h.px - b.x) * b.tx + (h.pz - b.z) * b.tz, c = (h.x - b.x) * b.tx + (h.z - b.z) * b.tz, d = (h.x - b.x) * b.tz - (h.z - b.z) * b.tx; return a < 0 && c >= 0 && Math.abs(d) < w ? d : null; }
  zrus() { this.stav = 'mimo'; }
  /** Vrati udalost: start, minuta (minuta branka), cil, nebo nic. */
  krok(dt, h) {
    if (!this.z) return; if (this.stav !== 'bezi') { if (this.pres(this.start, h, 4.6) === null) return; Object.assign(this, { stav: 'bezi', cas: 0, i: 0, minute: 0, pryc: 0 }); return 'start'; }
    this.cas += dt; const G = this.z.G; let u; if (this.i < this.n) { const g = G[this.i], d = this.pres(g, h, 40); if (d !== null) { this.i++; if (d * g.st < -.45) { this.minute++; u = 'minuta'; } } this.pryc = Math.hypot(h.x - g.x, h.z - g.z) > 75 ? this.pryc + dt : 0; if (this.pryc > 1.5) return void this.zrus(); }
    if (this.pres(this.cil, h, 9) !== null) { this.minute += this.n - this.i; this.i = this.n; this.vysledek = this.cas + this.minute * TREST; this.rekord = !this.nej || this.vysledek < this.nej; this.stav = 'mimo'; if (this.rekord) { this.nej = this.vysledek; try { localStorage.setItem(KLIC, this.nej.toFixed(2)); } catch { /* soukrome okno */ } } return 'cil'; }
    return u; }
}
