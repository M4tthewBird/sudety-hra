/** Oko si zvyka na stin: jak velka cast toho, na co se kamera diva, nema prime slunce (kopec nebo les ho zakryva). Kazdy snimek se zjisti jen jedno misto. */
const M = [[7, 0], [16, -5], [16, 5], [30, 0], [46, -9], [46, 9]];
export class Oko {
  constructor(S) { this.S = S; this.i = 0; this.v = 0; this.d = M.map(() => 0); }
  /** Vidi misto slunce? s = smer ke slunci. 1 = je ve stinu */
  stin(x, z, s) { const S = this.S, L = Math.hypot(s.x, s.z) || 1, y = S.vyska(x, z) + .5, k = s.y / L; for (let d = 4; d < 280; d += 3 + d * .05) { const a = x + s.x / L * d, b = z + s.z / L * d, l = S.les(a, b); if (S.vyska(a, b) + (l > 1 ? l + 2 : 0) > y + k * d) return 1; } return 0; }
  /** Podil stinu 0-1; vse = po strihu se zjisti vsechna mista najednou. */
  krok(kam, s, vse) {
    if (s.y < .03) return (this.v = 0); const e = kam.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1, fx = -e[8] / l, fz = -e[10] / l, p = kam.position;
    for (let n = vse ? M.length : 1; n > 0; n--) { this.i = (this.i + 1) % M.length; const [a, b] = M[this.i]; this.d[this.i] = this.stin(p.x + fx * a - fz * b, p.z + fz * a + fx * b, s); } return (this.v = this.d.reduce((a, b) => a + b, 0) / M.length); }
}
