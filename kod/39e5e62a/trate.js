/** Sjezdovky: hladka osa kazde trati, volna sirka a mapa souradnic podel trati (s) a napric (d).
 *  Mapa ma dve vrstvy, takze na krizeni jedna trat konci presne po hrane zaberu rolby a druha zacina, bez schodu. */
import * as THREE from 'three/webgpu';
import { wgsl } from 'three/tsl';
/** Zaber rolby (m). */
export const PRUH = 5.4;
const N = 2048, B = 2.5, R = 36, KROK = 3, NAV = 12;
export function pripravTrate(S) {
  const T = []; for (const s of S.m.sj) {
    const q = s.q.map(([x, z]) => new THREE.Vector2(x, z)); if (S.vyska(q[0].x, q[0].y) < S.vyska(q.at(-1).x, q.at(-1).y)) q.reverse(); const c = [0]; for (let i = 1; i < q.length; i++) c.push(c[i - 1] + q[i].distanceTo(q[i - 1])); const L = c.at(-1); if (L < 25) continue;
    const n = Math.ceil(L / KROK), P = []; for (let i = 0, k = 0; i <= n; i++) { const d = L * i / n; while (k < c.length - 2 && c[k + 1] < d) k++; const t = (d - c[k]) / (c[k + 1] - c[k] || 1); P.push([q[k].x + (q[k + 1].x - q[k].x) * t, q[k].y + (q[k + 1].y - q[k].y) * t]); }
    for (let it = 0; it < 60; it++) { let [a, b] = P[0]; for (let i = 1; i < n; i++) { const [x, z] = P[i]; P[i] = [x * .5 + (a + P[i + 1][0]) * .25, z * .5 + (b + P[i + 1][1]) * .25]; a = x; b = z; } }
    const po = S.po, volno = (x, z) => { const i = ((x + 2560) / B) | 0, j = ((z + 2560) / B) | 0; return i >= 0 && j >= 0 && i < N && j < N && po[j * N + i] <= 18; };
    const sir = P.map(([x, z], i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, m = (k) => { for (let d = 2; d < 26; d += 2.5) if (!volno(x + nx * d * k, z + nz * d * k)) return d - 2; return 26; }; return [m(1), m(-1)]; });
    const m = sir.map(([a, b]) => Math.min(a, b)).sort((a, b) => a - b)[sir.length >> 1]; T.push({ P, L, n, sir, jm: s.n, o: s.o, W: PRUH * (.5 + Math.max(1, Math.min(3, Math.round((m - PRUH * .5) / PRUH)))), lide: L >= 170 && !P.some(([x, z]) => Math.max(Math.abs(x), Math.abs(z)) > 2540) });
  }
  return T.sort((a, b) => b.L - a.L);
}
/** Kazdy bod mapy: dve nejlepsi trate { s, d, smer, poradi trati }. Posledni radek nese delku a sirku trati. */
export function mapaTrati(S, T) {
  const D = new Uint32Array(N * (2 * N + 1) * 2), K = new Float32Array(N * N * 2).fill(1e9), M = S.mpix, f = new Float32Array(1), fu = new Uint32Array(f.buffer), bity = (v) => ((f[0] = v), fu[0]);
  const zapis = (o, s, d, a, id) => { D[o] = Math.max(0, Math.min(65535, Math.round((s + 64) * 16))) | (Math.max(0, Math.min(65535, Math.round((d + 48) / 96 * 65535))) << 16); D[o + 1] = (((Math.round(a / 6.283185307 * 65536) % 65536) + 65536) % 65536 << 16) | id; };
  T.slice(0, 250).forEach((t, k) => {
    const id = k + 1, r = (2 * N * N + id) * 2; D[r] = bity(t.L); D[r + 1] = bity(t.W); const P = [], a = t.P[0], b = t.P[Math.min(3, t.n)], c = t.P[t.n], e = t.P[Math.max(0, t.n - 3)], ds = t.L / t.n, j = (p, q) => { const l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1; return [(p[0] - q[0]) / l, (p[1] - q[1]) / l]; }, u0 = j(a, b), u1 = j(c, e); for (let i = NAV; i > 0; i--) P.push([a[0] + u0[0] * ds * i, a[1] + u0[1] * ds * i]); P.push(...t.P); for (let i = 1; i <= NAV; i++) P.push([c[0] + u1[0] * ds * i, c[1] + u1[1] * ds * i]);
    const G = P.map((_, i) => j(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)]));
    for (let i = 0; i < P.length - 1; i++) {
      const [x0, z0] = P[i], [x1, z1] = P[i + 1], [ax, az] = G[i], [bx, bz] = G[i + 1], ex = x1 - x0, ez = z1 - z0, vx = bx - ax, vz = bz - az, X = [x0 - az * R, x0 + az * R, x1 - bz * R, x1 + bz * R], Z = [z0 + ax * R, z0 - ax * R, z1 + bx * R, z1 - bx * R], i0 = Math.max(0, Math.floor((Math.min(...X) + 2560) / B)), i1 = Math.min(N - 1, Math.ceil((Math.max(...X) + 2560) / B)), j0 = Math.max(0, Math.floor((Math.min(...Z) + 2560) / B)), j1 = Math.min(N - 1, Math.ceil((Math.max(...Z) + 2560) / B)), qa = -(ex * vx + ez * vz), l0 = ex * ax + ez * az;
      for (let y = j0; y <= j1; y++) for (let x = i0; x <= i1; x++) {
        const o = y * N + x; if (!M[o * 4]) continue; const px = (x + .5) * B - 2560 - x0, pz = (y + .5) * B - 2560 - z0, qb = px * vx + pz * vz - l0, qc = px * ax + pz * az; if (qb > -l0 * .15) continue; let u = -qc / qb; if (u < -.5 || u > 1.5) continue; for (let it = 0; it < 2; it++) u -= (qa * u * u + qb * u + qc) / (2 * qa * u + qb); if (!(u >= -1e-5 && u < 1)) continue;
        let tx = ax + vx * u, tz = az + vz * u; const l = Math.hypot(tx, tz); tx /= l; tz /= l; const d = -(px - ex * u) * tz + (pz - ez * u) * tx; if (Math.abs(d) > R) continue; const s = (i - NAV + u) * ds, uvn = Math.abs(d) <= t.W && s > -2 && s < t.L + 2, key = uvn ? (s > 10 && s < t.L - 10 ? 0 : 1e4) + id : 2e4 + Math.abs(d) * 10, p0 = o * 2, p1 = (o + N * N) * 2, ida = D[p0 + 1] & 255, idb = D[p1 + 1] & 255, k0 = K[o], k1 = K[o + N * N], g = Math.atan2(tz, tx);
        if (ida === id) { if (key < k0) { zapis(p0, s, d, g, id); K[o] = key; } } else if (key < k0) { D[p1] = D[p0]; D[p1 + 1] = D[p0 + 1]; K[o + N * N] = k0; zapis(p0, s, d, g, id); K[o] = key; } else if (idb === id ? key < k1 : key < k1) { zapis(p1, s, d, g, id); K[o + N * N] = key; }
      }
    }
  });
  // zbytek masky (vnitrky ostrych zatacek): protazeni ze souseda
  for (let it = 0; it < 6; it++) { const nove = []; for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const o = y * N + x; if (!M[o * 4] || D[o * 2 + 1] & 255) continue; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = (y + dy) * N + x + dx, g = D[q * 2 + 1]; if (!(g & 255)) continue; const a = (g >>> 16) / 65536 * 6.283185307, c = Math.cos(a), s = Math.sin(a), rx = -dx * B, rz = -dy * B; nove.push([o * 2, (D[q * 2] & 65535) / 16 - 64 + rx * c + rz * s, (D[q * 2] >>> 16) / 65535 * 96 - 48 - rx * s + rz * c, a, g & 255]); break; } } if (!nove.length) break; for (const n of nove) zapis(...n); }
  const t = new THREE.DataTexture(D, N, 2 * N + 1, THREE.RGIntegerFormat, THREE.UnsignedIntType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
}
export const TRAT = wgsl(/* wgsl */`
/** sd = metry podel trati a napric, es a ed jejich smery, ok = je tu trat, hr a hn = vzdalenost ke hrane krizeni a jeji smer. */
struct Trat { sd: vec2f, es: vec2f, ed: vec2f, ok: f32, hr: f32, hn: vec2f }
fn trat(q: vec2f, t: texture_2d<u32>) -> Trat {
  let f = (q / 5120. + .5) * 2048. - .5; let i = vec2i(floor(f)); let w0 = f - floor(f); let w = w0 * w0 * (3. - 2. * w0); var o = Trat(vec2f(0.), vec2f(1., 0.), vec2f(0., 1.), 0., 9., vec2f(0.)); if (any(i < vec2i(1)) || any(i > vec2i(2045))) { return o; }
  var ID = array<i32, 4>(-1, -1, -1, -1); var SD = array<vec2f, 4>(); var TT = array<vec2f, 4>(); var WW = array<f32, 4>();
  for (var k = 0; k < 8; k++) { let e = vec2i(k & 1, (k >> 1) & 1); let c = i + e; let v = textureLoad(t, c + vec2i(0, (k >> 2) * 2048), 0).rg; let id = i32(v.g & 255u); if (id == 0) { continue; }
    let a = f32(v.g >> 16u) / 65536. * 6.2831853; let tg = vec2f(cos(a), sin(a)); let r = q - ((vec2f(c) + .5) * 2.5 - 2560.); let sd = vec2f(f32(v.r & 65535u) / 16. - 64. + dot(r, tg), f32(v.r >> 16u) / 65535. * 96. - 48. + dot(r, vec2f(-tg.y, tg.x))); let b = select(1. - w.x, w.x, e.x == 1) * select(1. - w.y, w.y, e.y == 1) + 1e-5;
    for (var j = 0; j < 4; j++) { if (ID[j] < 0 || (ID[j] == id && distance(SD[j] / WW[j], sd) < 5.)) { ID[j] = id; SD[j] += sd * b; TT[j] += tg * b; WW[j] += b; break; } } }
  var bk = 1e9; var n = 0; for (var j = 0; j < 4; j++) { if (ID[j] < 0) { break; } n++; let sd = SD[j] / WW[j]; let r = textureLoad(t, vec2i(ID[j], 4096), 0).rg; let L = bitcast<f32>(r.x); let W = bitcast<f32>(r.y); let podel = sd.x > -2. && sd.x < L + 2.; let vn = abs(sd.y) <= W && podel; let key = select(2e4 + abs(sd.y) * 10., select(1e4, 0., sd.x > 10. && sd.x < L - 10.) + f32(ID[j]), vn); let tg = normalize(TT[j]); let ng = vec2f(-tg.y, tg.x); if (podel && abs(abs(sd.y) - W) < abs(o.hr)) { o.hr = abs(sd.y) - W; o.hn = ng * sign(sd.y); } if (key < bk) { bk = key; o.sd = sd; o.es = tg; o.ed = ng; o.ok = 1.; } }
  if (n < 2) { o.hr = 9.; } return o; }
/** Kolik je v bode hromady od snezneho dela 0-1 (hromady.js ji zapsal do volnych osmi bitu mapy). */
fn hromada(q: vec2f, t: texture_2d<u32>) -> f32 { let f = (q / 5120. + .5) * 2048. - .5; let i = vec2i(floor(f)); if (any(i < vec2i(1)) || any(i > vec2i(2045))) { return 0.; } let w = f - floor(f); let a = vec4f(f32((textureLoad(t, i, 0).g >> 8u) & 255u), f32((textureLoad(t, i + vec2i(1, 0), 0).g >> 8u) & 255u), f32((textureLoad(t, i + vec2i(0, 1), 0).g >> 8u) & 255u), f32((textureLoad(t, i + vec2i(1, 1), 0).g >> 8u) & 255u)); return mix(mix(a.x, a.y, w.x), mix(a.z, a.w, w.x), w.y) / 255.; }`);
