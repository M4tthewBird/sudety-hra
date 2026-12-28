/** Kresli se jen to, co je videt: kus lesa, domy a veci schovane za kopcem se preskoci. Kopec staci spocitat z vysek terenu, takze to
 *  grafickou kartu nestoji nic. Kazdy snimek se projde jen cast seznamu, za desetinu vteriny je na rade kazdy. */
const ROHY = [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]];
export class Viditelnost {
  constructor(S) { this.S = S; this.L = []; this.i = 0; this.schovano = 0; }
  /** x, z = stred, r = pulka sirky, vrch = nejvyssi bod (m n. m.), nastav(true/false) */
  pridej(x, z, r, vrch, nastav) { this.L.push({ x, z, r, vrch: vrch + 4, nastav, pryc: false }); return this.L.at(-1); }
  uber(o) { const i = this.L.indexOf(o); if (i >= 0) { if (o.pryc) this.schovano--; this.L.splice(i, 1); if (this.i >= this.L.length) this.i = 0; } }
  krok(kam, hned) {
    if (!this.L.length) return; const p = kam.position, n = hned ? this.L.length : Math.ceil(this.L.length / 12), t = performance.now(); for (let j = 0; j < n; j++) { if (!hned && j % 8 === 7 && performance.now() - t > 1.6) return; /* zbytek priste */ const o = this.L[this.i]; this.i = (this.i + 1) % this.L.length; const s = this.zaKopcem(p, o); if (s !== o.pryc) { o.pryc = s; this.schovano += s ? 1 : -1; o.nastav(!s); } } }
  zaKopcem(p, o) { if (Math.hypot(o.x - p.x, o.z - p.z) < o.r * 1.5 + 160) return false; for (const [a, b] of ROHY) if (!this.zakryto(p, o.x + a * o.r, o.vrch, o.z + b * o.r)) return false; return true; }
  /** Lezi po ceste z oka k bodu teren vys nez paprsek? */
  zakryto(p, x, y, z) { const dx = x - p.x, dy = y - p.y, dz = z - p.z, n = Math.min(48, Math.ceil(Math.hypot(dx, dz) / 40)); for (let i = 1; i < n; i++) { const t = i / n; if (this.S.vyska(p.x + dx * t, p.z + dz * t) > p.y + dy * t + 2.5) return true; } return false; }
}
