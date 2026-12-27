/** Ujete trasy v krajine: posuvna mapa 2 x 2 km kolem hrace. V kazdem bode je, jak daleko je kraj trasy (+ uvnitr), kolik metru je to od osy (+ vlevo) a jak moc je trasa upravena rolbou.
 *  Podle ni je snih na trase slehly, ma mansestr a beh skutru po nem je stejny, jako to, co je videt (stejny vzorec je v hory.js). */
import * as THREE from 'three/webgpu';
import { texture, wgsl } from 'three/tsl';
import { nahraj } from './okruhy.js';
const N = 1024, M = 2, D = 64, DM = D * M, PUL = 7, MIMO = -4, F = THREE.DataUtils.toHalfFloat;
const nic = new THREE.DataTexture(new Uint16Array([F(MIMO), 0, 0, 0]), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType); nic.wrapS = nic.wrapT = THREE.RepeatWrapping; nic.minFilter = nic.magFilter = THREE.LinearFilter; nic.needsUpdate = true;
/** Textura pro teren; dokud nejsou trasy nahrane, je to jediny bod "nikde nic". */
export const TR = texture(nic);
/** Vyska slehleho snehu na trase (m nad zemi). */
export const NA_TRASE = .42;
export const TRASY = wgsl(/* wgsl */`
fn trasaT(q: vec2f, t: texture_2d<f32>, so: sampler) -> vec4f { return textureSampleLevel(t, so, q / 2048., 0.); }
/** Kolik je v bode ujete trasy (0-1): e = od kraje dovnitr (m), px = jak velky je bod obrazu. */
fn trasaK(q: vec2f, e: f32, px: f32, pr: texture_2d<f32>, so: sampler) -> f32 { return smoothstep(-.30 - px, .34 + px, e + (textureSampleLevel(pr, so, q.yx / 2.9, 0.).b - .5) * .5); }`);
export class Trasy {
  constructor(R, hory) { this.R = R; this.h = hory; this.K = new Map(); const t = (this.t = new THREE.DataTexture(new Uint16Array(N * N * 4), N, N, THREE.RGBAFormat, THREE.HalfFloatType)); for (let i = 0, m = F(MIMO); i < N * N; i++) t.image.data[i * 4] = m; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; R.initTexture(t); t.image.data = null; TR.value = t; }
  /** Dopocita, co je kolem hrace potreba: od nejblizsiho, nejvys `kolik` ctvercu najednou. */
  krok(x, z, kolik = 3) {
    const ci = Math.floor(x / DM), cj = Math.floor(z / DM); if (ci === this.ci && cj === this.cj && !this.zbyva) return; this.ci = ci; this.cj = cj; const L = []; for (let j = -PUL; j <= PUL; j++) for (let i = -PUL; i <= PUL; i++) { const a = ci + i, b = cj + j, k = ((((b % 16) + 16) % 16) * 16) + ((a % 16) + 16) % 16; if (this.K.get(k) !== a * 100000 + b) L.push([i * i + j * j, a, b, k]); } L.sort((p, q) => p[0] - q[0]); this.zbyva = Math.max(0, L.length - kolik); for (let q = 0; q < Math.min(kolik, L.length); q++) { const [, a, b, k] = L[q]; this.K.set(k, a * 100000 + b); this.ctverec(a, b); } }
  ctverec(a, b) {
    const h = this.h, x0 = a * DM, z0 = b * DM, E = (this.e ??= new Float32Array(D * D)), P = (this.p ??= new Uint16Array(D * D * 4)), { X, Z } = h; E.fill(MIMO); P.fill(0); const m = F(MIMO); for (let i = 0; i < D * D; i++) P[i * 4] = m; const vid = (this.vid ??= new Set()); vid.clear();
    h.useky(x0 - 7, z0 - 7, x0 + DM + 7, z0 + DM + 7, (e, i) => { if (vid.has(i)) return; vid.add(i); const dr = h.druh(e), w = dr.w, r = w + 3.6, ax = X[i - 1] - x0, az = Z[i - 1] - z0, ux = X[i] - X[i - 1], uz = Z[i] - Z[i - 1], l = Math.hypot(ux, uz); if (l < .05) return; const i0 = Math.max(0, Math.floor((Math.min(ax, ax + ux) - r) / M)), i1 = Math.min(D - 1, Math.ceil((Math.max(ax, ax + ux) + r) / M)), j0 = Math.max(0, Math.floor((Math.min(az, az + uz) - r) / M)), j1 = Math.min(D - 1, Math.ceil((Math.max(az, az + uz) + r) / M)); for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) { const px = (k + .5) * M - ax, pz = (j + .5) * M - az, t = Math.max(0, Math.min(1, (px * ux + pz * uz) / (l * l))), d = Math.hypot(px - ux * t, pz - uz * t), v = w - d, o = j * D + k; if (v <= E[o]) continue; E[o] = v; P[o * 4] = F(v); P[o * 4 + 1] = F(px * uz / l - pz * ux / l); P[o * 4 + 2] = F(dr.m); P[o * 4 + 3] = F(dr.s); } });
    const g = this.R.backend.get(this.t).texture; this.R.backend.device.queue.writeTexture({ texture: g, origin: [(((a % 16) + 16) % 16) * D, (((b % 16) + 16) % 16) * D, 0] }, P, { bytesPerRow: D * 8, rowsPerImage: D }, [D, D, 1]); }
  znovu() { this.K.clear(); this.ci = undefined; }
}
void nahraj;
