/** Fyzikalni atmosfera (Hillaire 2020 zjednodusene): jas oblohy ve vsech smerech, barva slunce u zeme i ve vysce mraku a svetlo ze sesti stran.
 *  Vse je relativni ke slunci nad atmosferou = E0. Bez three, aby to mohlo bezet i ve vlakne na pozadi, kdyz cas plyne (vzdusi_vlakno.js). */
const RP = 6360e3, RT = 6460e3, HR = 8000, HM = 1200, bR = [5.802e-6, 13.558e-6, 33.1e-6], oz = [.36e-6, 1.02e-6, .05e-6];
export const E0 = 20, NU = 128, NV = 128;                                             // azimut od slunce x vyska nad obzorem
/** Vysky (m n. m.), pro ktere se pocita barva slunce: spodek a vrch kupovitych mraku, beranky, rasy. */
export const VYSKY = [2200, 3700, 5600, 10500];
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, jas3 = (c) => c[0] * .2126 + c[1] * .7152 + c[2] * .0722, mix = (a, b, t) => a + (b - a) * t;
export class Vzdusi {
  constructor() { this.zakal = 1.5; this.zem = .75; this.mez = new Map(); }
  /** Propustnost k okraji atmosfery z vysky h pod uhlem mu (tabulka). */
  tabulka() {
    const A = 64, B = 32, bMs = 3.996e-6 * this.zakal, bMe = 4.44e-6 * this.zakal, t = this.T ??= new Float32Array(A * B * 3);
    for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const r = RP + 100e3 * (j / (B - 1)) ** 2, mu = -.2 + 1.2 * (i / (A - 1)) ** 1.5, b = r * mu, L = -b + Math.sqrt(Math.max(0, b * b - r * r + RT * RT)), hit = b * b - r * r + RP * RP >= 0 && mu < 0;
      let oR = 0, oM = 0, oO = 0; const n = 40; for (let k = 0; k < n; k++) { const s = L * ((k + .5) / n), h = Math.sqrt(r * r + s * s + 2 * r * mu * s) - RP, d = L / n; oR += Math.exp(-h / HR) * d; oM += Math.exp(-h / HM) * d; oO += Math.max(0, 1 - Math.abs(h - 25e3) / 15e3) * d; }
      for (let c = 0; c < 3; c++) t[(j * A + i) * 3 + c] = hit ? 0 : Math.exp(-(bR[c] * oR + bMe * oM + oz[c] * oO)); }
    this.pro = (h, mu, c) => { const x = Math.max(0, (mu + .2) / 1.2) ** (1 / 1.5) * (A - 1), y = Math.sqrt(Math.max(0, h) / 100e3) * (B - 1), i = Math.min(A - 2, x | 0), j = Math.min(B - 2, y | 0), fx = Math.min(1, x - i), fy = Math.min(1, y - j), g = (a, b) => t[(b * A + a) * 3 + c]; return (g(i, j) * (1 - fx) + g(i + 1, j) * fx) * (1 - fy) + (g(i, j + 1) * (1 - fx) + g(i + 1, j + 1) * fx) * fy; };
    this.bMs = bMs; this.bMe = bMe; this.vicenasobny();
  }
  /** Vicenasobny rozptyl (Hillaire 2020): tabulka vyska x vyska slunce, vcetne odrazu od zasnezene zeme. */
  vicenasobny() {
    const NM = 24, NH = 14, NS = 48, n = 18, { pro, bMs, bMe } = this, t = (this.M = new Float32Array(NM * NH * 3)), sm = []; for (let i = 0; i < NS; i++) { const y = 1 - 2 * (i + .5) / NS, r = Math.sqrt(1 - y * y), a = i * 2.399963; sm.push([Math.cos(a) * r, y]); }
    for (let j = 0; j < NH; j++) for (let i = 0; i < NM; i++) { const h0 = 60e3 * (j / (NH - 1)) ** 2 + 5, r0 = RP + h0, sy = -.25 + 1.25 * i / (NM - 1), sx = Math.sqrt(Math.max(0, 1 - sy * sy)), L2 = [0, 0, 0], F = [0, 0, 0];
      for (const [dx, dy] of sm) { const b = r0 * dy, D = b * b - r0 * r0 + RP * RP, hit = dy < 0 && D > 0, L = hit ? -b - Math.sqrt(D) : -b + Math.sqrt(b * b - r0 * r0 + RT * RT), T = [1, 1, 1]; let s0 = 0;
        for (let k = 0; k < n; k++) { const s1 = L * ((k + 1) / n) ** 2, ds = s1 - s0, s = s0 + ds * .5; s0 = s1; const r = Math.sqrt(r0 * r0 + s * s + 2 * r0 * dy * s), h = Math.max(0, r - RP), dR = Math.exp(-h / HR), dM = Math.exp(-h / HM), dO = Math.max(0, 1 - Math.abs(h - 25e3) / 15e3), ms = (r0 * sy + s * (dx * sx + dy * sy)) / r;
          for (let c = 0; c < 3; c++) { const sc = bR[c] * dR + bMs * dM, ex = bR[c] * dR + bMe * dM + oz[c] * dO, Ts = Math.exp(-ex * ds), I = (1 - Ts) / Math.max(ex, 1e-12) * T[c]; L2[c] += I * sc * pro(h, ms, c) / (4 * Math.PI) / NS; F[c] += I * sc / NS; T[c] *= Ts; } }
        if (hit) { const mu = Math.max(0, (r0 * sy + L * (dx * sx + dy * sy)) / RP); for (let c = 0; c < 3; c++) L2[c] += T[c] * pro(0, mu, c) * mu * this.zem / Math.PI / NS; } }
      for (let c = 0; c < 3; c++) t[(j * NM + i) * 3 + c] = L2[c] / (1 - Math.min(.92, F[c])); }
    this.ms = (h, mu, c) => { const x = Math.max(0, Math.min(.9999, (mu + .25) / 1.25)) * (NM - 1), y = Math.min(.9999, Math.sqrt(Math.max(0, h) / 60e3)) * (NH - 1), i = x | 0, j = y | 0, u = x - i, v = y - j, g = (a, b) => t[(b * NM + a) * 3 + c]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
  }
  /** Obloha od jednoho zdroje svetla ve vysce sy (sinus) nad obzorem: jas v [azimut od zdroje][vyska]. */
  pole(sy, h0) {
    const { pro, bMs, bMe } = this, g = .78, P = new Float32Array(NU * NV * 3), sh = Math.sqrt(Math.max(0, 1 - sy * sy)), r0 = RP + h0; for (let v = 0; v < NV; v++) { const q = (v + .5) / NV * 2 - 1, el = Math.sign(q) * q * q * Math.PI / 2, dy = Math.sin(el), dh = Math.cos(el);
      const b = r0 * dy, D = b * b - r0 * r0 + RP * RP, L = dy < 0 && D > 0 ? -b - Math.sqrt(D) : -b + Math.sqrt(b * b - r0 * r0 + RT * RT);
      for (let u = 0; u < NU; u++) { const az = (u + .5) / NU * Math.PI, mu = Math.max(-1, Math.min(1, dy * sy + dh * sh * Math.cos(az))), pR = 3 / (16 * Math.PI) * (1 + mu * mu), pM = 3 / (8 * Math.PI) * (1 - g * g) * (1 + mu * mu) / ((2 + g * g) * (1 + g * g - 2 * g * mu) ** 1.5);
        const T = [1, 1, 1], C = [0, 0, 0], n = 28; let s0 = 0; for (let k = 0; k < n; k++) { const s1 = L * ((k + 1) / n) ** 2, ds = s1 - s0, s = s0 + ds * .5; s0 = s1; const r = Math.sqrt(r0 * r0 + s * s + 2 * r0 * dy * s), h = Math.max(0, r - RP), dR = Math.exp(-h / HR), dM = Math.exp(-h / HM), dO = Math.max(0, 1 - Math.abs(h - 25e3) / 15e3);
          const ms = (r0 * sy + s * mu) / r; for (let c = 0; c < 3; c++) { const sR = bR[c] * dR, sM = bMs * dM, ex = sR + bMe * dM + oz[c] * dO, S = pro(h, ms, c) * (sR * pR + sM * pM) + this.ms(h, ms, c) * (sR + sM), Ts = Math.exp(-ex * ds); C[c] += T[c] * S * (1 - Ts) / Math.max(ex, 1e-12); T[c] *= Ts; } }
        const o = (v * NU + u) * 3; for (let c = 0; c < 3; c++) P[o + c] = C[c] * E0; } } return P; }
  /** Barva primeho svetla ve vysce h. Lom ve vzduchu zdvihne zdroj u obzoru o pul stupne. */
  prime(h, sy, zem = false) { const y = Math.max(zem ? sy : sy + .0105, -.19); return [0, 1, 2].map((c) => E0 * this.pro(h, y, c) * (zem ? Math.min(1, Math.max(0, (sy + .012) / .02)) : 1)); }
  /** Slozka od jednoho zdroje: obloha, prime svetlo, svetlo ze sesti stran, jas snehu a oblohy u zdroje. zr = zrcadlene (zdroj je naproti hlavnimu). */
  slozka(s, h0) {
    const sy = s[1], P = this.pole(sy, h0), barva = this.prime(h0, sy, true), az0 = Math.atan2(s[0], s[2]), smer = (d) => { const el = Math.asin(cl(d[1], -1, 1)), v = (.5 + .5 * Math.sign(el) * Math.sqrt(Math.abs(el) / (Math.PI / 2))) * NV - .5; let a = Math.abs(Math.atan2(d[0], d[2]) - az0); if (a > Math.PI) a = 2 * Math.PI - a; const u = a / Math.PI * NU - .5, i = Math.max(0, Math.min(NU - 1, Math.round(u))), j = Math.max(0, Math.min(NV - 1, Math.round(v))), o = (j * NU + i) * 3; return [P[o], P[o + 1], P[o + 2]]; };
    // svetlo ze sesti stran (ozareni / pi) vcetne odrazu od zasnezene zeme
    const N = 300, osy = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], E = osy.map(() => [0, 0, 0]), up = [0, 0, 0], sm = [];
    for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), a = i * 2.399963, d = [Math.cos(a) * r, y, Math.sin(a) * r]; sm.push([d, y > 0 ? smer(d) : null]); if (y > 0) for (let c = 0; c < 3; c++) up[c] += sm[i][1][c] * y * 4 / N; }
    const zem = [0, 1, 2].map((c) => this.zem * (up[c] + barva[c] * Math.max(0, sy) / Math.PI) * .8); for (const [d, L] of sm) osy.forEach((o, k) => { const w = Math.max(0, d[0] * o[0] + d[1] * o[1] + d[2] * o[2]); if (w > 0) for (let c = 0; c < 3; c++) E[k][c] += (L ? L[c] : zem[c]) * w * 4 / N; });
    const sn = [0, 1, 2].map((c) => barva[c] * Math.max(.05, sy) / Math.PI + E[2][c]); let jo = 0, n = 0; for (let da = -50; da <= 50; da += 10) for (let el = 2; el <= 26; el += 4) { const a = az0 + da * Math.PI / 180, e = el * Math.PI / 180; jo += jas3(smer([Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)])); n++; }
    return { P, barva, E, sn, jasS: jas3(sn), jasO: jo / n, vysky: VYSKY.map((h) => this.prime(h, sy)) }; }
  /** Cele svetlo dne: s = smer ke slunci, m = mesic (vzdy naproti slunci), ev = kolik svetla prida clovek. Vraci vsechno, co potrebuje obraz. */
  den(s, m, h0 = 1100, ev = 1) {
    if (!this.T || this.zk !== this.zakal) { this.zk = this.zakal; this.tabulka(); } const e = Math.asin(s[1]) * 57.29578, kM = ss(-4.0, -7.4, e), hl = e > -4.7 ? 0 : 1, S = e > -9.5 ? this.slozka(s, h0) : null, M = kM > 0 ? this.slozka(m, h0) : null;
    /* expozice: u nizkeho slunce rozhoduje obloha kolem nej, jinak by byla prepalena a bez barev; v noci je obraz schvalne tmavy */ const J = S ? Math.cbrt(S.jasS ** 3 + (S.jasO * mix(.55, .92, ss(12, 0, e))) ** 3) : 1, Es = S ? .585 / Math.max(.013, J) ** .88 * ev * mix(1, .90, ss(0, -4, e)) * (1 - .15 * ss(9, 3, e) * ss(-2.5, .5, e)) : 1, Em = M ? .585 / Math.max(.02, M.jasS) ** .88 * .20 * ev : 1, E = S ? (M ? Math.exp(mix(Math.log(Es), Math.log(Em), kM)) : Es) : Em, A = S ? Es / E * (1 - ss(.55, 1, kM)) : 0, B = M ? kM * Em / E : 0;
    /* nizke slunce: zjednoduseny rozptyl by obzor naproti nemu obarvil dozelena, ve skutecnosti je rudofialovy */ const z = ss(11, 2.5, e) * ss(-7, -3, e), od = S ? [1.012 + .058 * z, .972 - .057 * z, 1.004 + .026 * z] : [1, 1, 1]; if (S) { for (let i = 0; i < S.P.length; i += 3) { S.P[i] *= od[0]; S.P[i + 1] *= od[1]; S.P[i + 2] *= od[2]; } for (const q of S.E) for (let c = 0; c < 3; c++) q[c] *= od[c]; }
    const P = new Float32Array(NU * NV * 3), Q = [[hl ? M : S, hl ? B : A, false], [hl ? S : M, hl ? A : B, true]]; for (const [q, k, zr] of Q) { if (!q || !k) continue; for (let v = 0; v < NV; v++) for (let u = 0; u < NU; u++) { const o = (v * NU + u) * 3, z = (v * NU + (zr ? NU - 1 - u : u)) * 3; P[o] += q.P[z] * k; P[o + 1] += q.P[z + 1] * k; P[o + 2] += q.P[z + 2] * k; } }
    const sum = (f) => { const a = S && A ? f(S) : null, b = M && B ? f(M) : null; return [0, 1, 2].map((c) => (a ? a[c] * A : 0) + (b ? b[c] * B : 0)); }, kostka = Array.from({ length: 6 }, (_, i) => { const x = sum((q) => q.E[i]), l = jas3(x); return x.map((c) => c + (l - c) * .22); }), H = hl ? M : S, kH = hl ? B : A;
    /* vyvazeni bile podle osvetleneho snehu: pres den skoro uplne, u nizkeho slunce jen trochu, at zapad zustane teply */ const bi = (q, k) => { const l = q.jasS, sy = hl && q === M ? .5 : Math.max(0, s[1]), t = Math.max(0, 1 - sy / .30) * (q === M ? 1 : ss(-3.2, .8, e)), so = q === M ? 0 : ss(.3, -1.6, e); /* po zapadu uz teple svetlo nedopada a snih zmodra */ const w = q.sn.map((c) => (l / Math.max(1e-6, c)) ** (.70 - .34 * t)); const mo = q === M ? 0 : ss(-2, -5, e); w[0] *= 1 - .05 * so - .09 * mo; w[1] *= 1 - .06 * t; w[2] *= 1 + .05 * t + .14 * so + .14 * mo; void k; return w; }, b0 = S ? bi(S) : null, b1 = M ? bi(M).map((v, i) => v * [.74, .90, 1.18][i]) : null, bila = b0 && b1 ? b0.map((v, i) => mix(v, b1[i], kM)) : (b0 ?? b1);
    return { smer: hl ? m : s, vyskaSlunce: e, noc: kM, tma: e < -4.7, P, barva: H.barva.map((c) => c * kH), vysky: H.vysky.map((v) => v.map((c) => c * kH)), kostka, bila, expo: E, jas: jas3(sum((q) => q.sn)) }; }
}
