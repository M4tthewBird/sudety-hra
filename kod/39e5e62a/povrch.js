/** Povrch u silnice: snehovy val, prasan za nim, snih na asfaltu. Stejne vzorce pocita fyzika auta (JS) i obraz (WGSL), aby kolo stalo tam, kde je videt snih.
 *  Nahoda se cte z textury prasanu (S.pb), ne z hodnot pocitanych z polohy: ty by daleko od stredu sveta na karte a na procesoru nesedely. */
const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
let pb = () => .45; /** Cteni textury prasanu: f(u, v) -> 0-1 */ export const nastavPb = (f) => { pb = f; };
/** Vyska snehu nad terenem (m): e = od kraje asfaltu, u = ujezdeno 0-1, pr = prasan v tom miste, c = stav silnic (U.cesta). */
export function valSnehu(x, z, e, u, pr, c) {
  const p = pr * (1 - .95 * ss(.15, .6, u)); if (e > 8) return p; if (e < -.6) return 0; const n = pb(x / 9.1 + .2, z / 9.1 + .7) * .6 + pb(z / 2.9, x / 2.9) * .4, v = c.w * (.22 + .85 * n) * (1 - .93 * ss(.2, .55, u)), k = e + (n - .5) * .34; return v * ss(-.12, .52, k) * (1 - .58 * ss(.8, 3.8, k)) * (1 - ss(4.2, 7.8, e)) + p * ss(1.0, 3.8, k); }
/** Kolik asfaltu je pod snehem (0-1). */
export function snihNaSilnici(x, z, e, t, w, c) {
  const n = pb(x / 5.3, z / 5.3) * .45 + pb(z / 1.7 + .3, x / 1.7) * .35 + pb(x / .61, z / .61 + .6) * .2, a = Math.abs(t), kola = Math.abs(Math.abs(a - w * .5) - .74), ko = 1 - ss(.10, .46, kola), kr = ss(-1.15, -.05, e), st = 1 - ss(.08, .55, a); return ss(.42, .60, c.x * 1.4 - .16 + kr * .55 + st * .16 - ko * .42 * (1 - c.x * .6) + (n - .45) * .75); }
export const POVRCH = /* wgsl */`
fn pb(pr: texture_2d<f32>, so: sampler, u: f32, v: f32) -> f32 { return textureSampleLevel(pr, so, vec2f(u, v), 0.).b; }
/** Vyska snehu nad terenem: val od pluhu, za nim prasan (stejne jako valSnehu v JS). */
fn valSnehu(q: vec2f, e: f32, u: f32, p0: f32, c: vec4f, pr: texture_2d<f32>, so: sampler) -> f32 { let p = p0 * (1. - .95 * smoothstep(.15, .6, u)); if (e > 8.) { return p; } if (e < -.6) { return 0.; } let n = pb(pr, so, q.x / 9.1 + .2, q.y / 9.1 + .7) * .6 + pb(pr, so, q.y / 2.9, q.x / 2.9) * .4; let v = c.w * (.22 + .85 * n) * (1. - .93 * smoothstep(.2, .55, u)); let k = e + (n - .5) * .34; return v * smoothstep(-.12, .52, k) * (1. - .58 * smoothstep(.8, 3.8, k)) * (1. - smoothstep(4.2, 7.8, e)) + p * smoothstep(1., 3.8, k); }
fn snihNaSilnici(q: vec2f, e: f32, t: f32, w: f32, c: vec4f, pr: texture_2d<f32>, so: sampler) -> f32 { let n = pb(pr, so, q.x / 5.3, q.y / 5.3) * .45 + pb(pr, so, q.y / 1.7 + .3, q.x / 1.7) * .35 + pb(pr, so, q.x / .61, q.y / .61 + .6) * .2; let a = abs(t); let kola = abs(abs(a - w * .5) - .74); let ko = 1. - smoothstep(.10, .46, kola); let kr = smoothstep(-1.15, -.05, e); let st = 1. - smoothstep(.08, .55, a); return smoothstep(.42, .60, c.x * 1.4 - .16 + kr * .55 + st * .16 - ko * .42 * (1. - c.x * .6) + (n - .45) * .75); }`;
