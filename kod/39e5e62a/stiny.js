/** Stiny od slunce pro celou krajinu: pro kazde misto na mape se predem spocita, jak vysoko nad nim konci stin
 *  (teren, les i domy). Pak staci jedno cteni pro cokoli v jakekoli vysce: snih, korunu stromu, kabinu. */
import * as THREE from 'three/webgpu';
import { texture, float, vec2, screenCoordinate, wgslFn } from 'three/tsl';
import { SPOL, U, REZIM } from './spolecne.js';
const pruchod = wgslFn(/* wgsl */`
fn stinPruchod(fc: vec2f, L: f32, n: f32, st: vec2f, ok: vec4f, s: vec3f, h1: texture_2d<f32>, h2: texture_2d<f32>, h3: texture_2d<f32>, l1: texture_2d<f32>, l2: texture_2d<f32>) -> vec4f {
  if (L > 6000. && fc.x < 1. && fc.y < 1.) { return vec4f(st, st); } let p = (fc / n - .5) * L + st; let d = normalize(s.xz + vec2f(1e-6, 0.)); let e = max(s.y, .004) / max(length(s.xz), 1e-4); let h0 = vyska(p, h1, h2, h3, false); let k = L / n;
  var t = k * 1.6; var best = -80.; var bt = 0.; var bz = -80.; var bzt = 0.;
  for (var i = 0; i < 240; i++) { let q = p + d * t; let m = max(abs(q.x), abs(q.y)); let q2 = q - ok.xy; let q3 = q - ok.zw; var h = 0.; var hz = 0.;
    if (m < 2540.) { hz = bil(h1, q / 5120. + .5); h = hz + textureLoad(l1, vec2i((q / 5120. + .5) * 4096.), 0).r * 42.; }
    else if (max(abs(q2.x), abs(q2.y)) < 7600.) { let j = vec2i((q2 / 15360. + .5) * 2048.); hz = textureLoad(h2, j, 0).r; h = hz + textureLoad(l2, j, 0).r * 42.; }
    else if (max(abs(q3.x), abs(q3.y)) < 20400.) { let j = vec2i((q3 / 40960. + .5) * 2048.); hz = textureLoad(h3, j, 0).r; h = hz; } else { break; }
    let v = h - t * e - h0; let vz = hz - t * e - h0; if (vz > bz) { bz = vz; bzt = t; } if (v > best) { best = v; bt = t; } t = t * 1.022 + k * .55; if (t * e > 1300.) { break; } }
  return vec4f(best, bt, bz, bzt); }`, [SPOL]);
export class Stiny {
  constructor(renderer, S) {
    this.r = renderer; this.rt = (REZIM.lehky ? [2048, 1024, 1024] : [4096, 2048, 1024]).map((n, i) => { const t = new THREE.RenderTarget(n, n, { type: THREE.HalfFloatType, format: i ? THREE.RGFormat : THREE.RGBAFormat, depthBuffer: false }); t.texture.minFilter = t.texture.magFilter = THREE.LinearFilter; t.texture.generateMipmaps = false; return t; });
    this.quad = [5120, 15360, 40960].map((L, i) => { const m = new THREE.NodeMaterial(); m.fragmentNode = pruchod({ fc: screenCoordinate.xy, L: float(L), n: float(this.rt[i].width), st: i === 1 ? U.okr.xy : i ? U.okr.zw : vec2(0, 0), ok: U.okr, s: U.slunce, h1: texture(S.h1), h2: texture(S.h2), h3: texture(S.h3), l1: texture(S.les1), l2: texture(S.les2) }); m.depthTest = m.depthWrite = false; return new THREE.QuadMesh(m); });
  }
  get textury() { return this.rt.map((r) => r.texture); }
  /** Za jizdy: stiny se prepocitaji po prouzcich behem par desitek snimku. Naraz to i silne karte trva pres 100 ms a obraz by po tu dobu stal. od = od ktereho okruhu (po presunu stredniho staci dalsi dva, a ty rychleji) */
  postupne(od = 0) { if (this.fr?.length && this.od <= od) { this.znovu = true; return; } this.znovu = false; this.od = od; this.fr = this.rt.flatMap((t, i) => { if (i < od) return []; const k = (od ? [32, 4, 2] : [32, 8, 4])[i], v = t.height / k; return Array.from({ length: k }, (_, j) => [i, j * v, v]); }); }
  krok(n = 1) { if (!this.fr?.length) return; const R = this.r, p = R.getRenderTarget(), a = R.autoClear; R.autoClear = false; for (; n > 0 && this.fr.length; n--) { const [i, y, v] = this.fr.shift(), t = this.rt[i]; t.scissor.set(0, y, t.width, v); t.scissorTest = true; R.setRenderTarget(t); this.quad[i].render(R); t.scissorTest = false; t.scissor.set(0, 0, t.width, t.height); } R.autoClear = a; R.setRenderTarget(p); if (!this.fr.length && this.znovu) this.postupne(); }
  /** Vsechno naraz: jen pri nacitani a pri natacenich po snimcich. */
  spocti(od = 0) { this.fr = null; this.znovu = false; const p = this.r.getRenderTarget(); this.quad.forEach((q, i) => { if (i < od) return; this.r.setRenderTarget(this.rt[i]); q.render(this.r); }); this.r.setRenderTarget(p); }
}
