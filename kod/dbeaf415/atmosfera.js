/** Fyzikalni atmosfera spocitana v JS (Hillaire 2020 zjednodusene): textura oblohy, barva slunce a svetlo ze sesti stran.
 *  Vse je relativni ke slunci nad atmosferou = E0. Prepocita se jen kdyz se slunce pohne. */
import * as THREE from 'three/webgpu';
const RP = 6360e3, RT = 6460e3, HR = 8000, HM = 1200, bR = [5.802e-6, 13.558e-6, 33.1e-6], oz = [.36e-6, 1.02e-6, .05e-6];
export const E0 = 20;
const NU = 128, NV = 128;                                                              // azimut od slunce x vyska nad obzorem
const f16 = THREE.DataUtils.toHalfFloat;
export class Atmosfera {
  constructor() {
    this.data = new Uint16Array(NU * NV * 4); this.pole = new Float32Array(NU * NV * 3);
    this.textura = new THREE.DataTexture(this.data, NU, NV, THREE.RGBAFormat, THREE.HalfFloatType); this.textura.minFilter = this.textura.magFilter = THREE.LinearFilter; this.textura.wrapS = this.textura.wrapT = THREE.ClampToEdgeWrapping; this.textura.needsUpdate = true;
    this.slunce = new THREE.Vector3(); this.barva = new THREE.Vector3(); this.kostka = Array.from({ length: 6 }, () => new THREE.Vector3()); this.zakal = 1.5; this.zem = .75;
  }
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
  spocti(sun, h0 = 1100) {
    this.slunce.copy(sun); if (this.pro === undefined || this.zk !== this.zakal) { this.zk = this.zakal; this.tabulka(); } const { pro, bMs, bMe } = this, sy = sun.y, g = .78, P = this.pole;
    for (let v = 0; v < NV; v++) { const q = (v + .5) / NV * 2 - 1, el = Math.sign(q) * q * q * Math.PI / 2, dy = Math.sin(el), dh = Math.cos(el);
      const r0 = RP + h0, b = r0 * dy, D = b * b - r0 * r0 + RP * RP, L = dy < 0 && D > 0 ? -b - Math.sqrt(D) : -b + Math.sqrt(b * b - r0 * r0 + RT * RT);
      for (let u = 0; u < NU; u++) { const az = (u + .5) / NU * Math.PI, mu = Math.max(-1, Math.min(1, dy * sy + dh * Math.sqrt(Math.max(0, 1 - sy * sy)) * Math.cos(az))), pR = 3 / (16 * Math.PI) * (1 + mu * mu), pM = 3 / (8 * Math.PI) * (1 - g * g) * (1 + mu * mu) / ((2 + g * g) * (1 + g * g - 2 * g * mu) ** 1.5);
        const T = [1, 1, 1], C = [0, 0, 0], n = 28; let s0 = 0; for (let k = 0; k < n; k++) { const s1 = L * ((k + 1) / n) ** 2, ds = s1 - s0, s = s0 + ds * .5; s0 = s1; const r = Math.sqrt(r0 * r0 + s * s + 2 * r0 * dy * s), h = Math.max(0, r - RP), dR = Math.exp(-h / HR), dM = Math.exp(-h / HM), dO = Math.max(0, 1 - Math.abs(h - 25e3) / 15e3);
          const ms = (r0 * sy + s * mu) / r; for (let c = 0; c < 3; c++) { const sR = bR[c] * dR, sM = bMs * dM, ex = sR + bMe * dM + oz[c] * dO, S = pro(h, ms, c) * (sR * pR + sM * pM) + this.ms(h, ms, c) * (sR + sM), Ts = Math.exp(-ex * ds); C[c] += T[c] * S * (1 - Ts) / Math.max(ex, 1e-12); T[c] *= Ts; } }
        const o = (v * NU + u) * 3, d = (v * NU + u) * 4; for (let c = 0; c < 3; c++) { P[o + c] = C[c] * E0; this.data[d + c] = f16(P[o + c]); } this.data[d + 3] = f16(1); } }
    this.textura.needsUpdate = true; this.barva.set(...[0, 1, 2].map((c) => E0 * pro(h0, Math.max(sy, -.19), c) * Math.min(1, Math.max(0, (sy + .012) / .02))));
    // svetlo ze sesti stran (ozareni / pi) vcetne odrazu od zasnezene zeme
    const N = 300, osy = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], E = osy.map(() => [0, 0, 0]), up = [0, 0, 0], sm = [];
    for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), a = i * 2.399963, d = [Math.cos(a) * r, y, Math.sin(a) * r]; sm.push([d, y > 0 ? this.smer(d[0], y, d[2]) : null]); if (y > 0) for (let c = 0; c < 3; c++) up[c] += sm[i][1][c] * y * 4 / N; }
    const zem = [0, 1, 2].map((c) => this.zem * (up[c] + this.barva.getComponent(c) * Math.max(0, sy) / Math.PI) * .8);
    for (const [d, L] of sm) osy.forEach((o, k) => { const w = Math.max(0, d[0] * o[0] + d[1] * o[1] + d[2] * o[2]); if (w > 0) for (let c = 0; c < 3; c++) E[k][c] += (L ? L[c] : zem[c]) * w * 4 / N; }); E.forEach((e, k) => { const l = e[0] * .2126 + e[1] * .7152 + e[2] * .0722; this.kostka[k].set(...e.map((c) => c + (l - c) * .22)); });
    // vyvazeni bile podle osvetleneho snehu
    const sn = [0, 1, 2].map((c) => this.barva.getComponent(c) * Math.max(.05, sy) / Math.PI + this.kostka[2].getComponent(c)), sl = sn[0] * .2126 + sn[1] * .7152 + sn[2] * .0722; this.bila = (this.bila ??= new THREE.Vector3()).set(...sn.map((c) => (sl / Math.max(1e-6, c)) ** (.70 - .22 * Math.max(0, 1 - Math.max(0, sy) / .22)))); this.jas = sl; { const k = Math.max(0, 1 - Math.max(0, sy) / .24); this.bila.y *= 1 - .085 * k; this.bila.z *= 1 + .05 * k; }
  }
  /** Jas oblohy ve smeru (pro JS). */
  smer(x, y, z) { const s = this.slunce, el = Math.asin(Math.max(-1, Math.min(1, y))), v = (.5 + .5 * Math.sign(el) * Math.sqrt(Math.abs(el) / (Math.PI / 2))) * NV - .5, a = Math.hypot(x, z) || 1, b = Math.hypot(s.x, s.z) || 1, u = Math.acos(Math.max(-1, Math.min(1, (x * s.x + z * s.z) / a / b))) / Math.PI * NU - .5, i = Math.max(0, Math.min(NU - 1, Math.round(u))), j = Math.max(0, Math.min(NV - 1, Math.round(v))), o = (j * NU + i) * 3; return [this.pole[o], this.pole[o + 1], this.pole[o + 2]]; }
}
