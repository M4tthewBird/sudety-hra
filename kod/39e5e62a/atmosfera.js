/** Obloha a svetlo dne pro obraz: textura oblohy, barvy slunce v ruznych vyskach a svetlo ze sesti stran. Pocita to vzdusi.js;
 *  pri nacitani hned tady, za jizdy ve vlakne na pozadi, at se obraz nezadrhne. */
import * as THREE from 'three/webgpu';
import { Vzdusi, NU, NV, VYSKY, E0 } from './vzdusi.js';
import { smerSlunce } from './slunce.js';
export { E0 };
const f16 = THREE.DataUtils.toHalfFloat, V3 = THREE.Vector3;
/** Mesic v uplnku stoji vzdy naproti slunci: za soumraku vyjde na vychode a pred svitanim zapada na zapade. */
export function smerMesice(s) { const e = Math.asin(s.y) * 57.29578, v = Math.max(12, Math.min(52, 9 - e * .95)) / 57.29578, a = Math.atan2(s.x, s.z) + Math.PI; return new V3(Math.sin(a) * Math.cos(v), Math.sin(v), Math.cos(a) * Math.cos(v)); }
export class Atmosfera {
  constructor() {
    this.data = new Uint16Array(NU * NV * 4); this.pole = new Float32Array(NU * NV * 3); this.textura = new THREE.DataTexture(this.data, NU, NV, THREE.RGBAFormat, THREE.HalfFloatType); this.textura.minFilter = this.textura.magFilter = THREE.LinearFilter; this.textura.wrapS = this.textura.wrapT = THREE.ClampToEdgeWrapping; this.textura.needsUpdate = true;
    this.V = new Vzdusi(); this.slunce = new V3(); /** skutecne slunce, i kdyz uz sviti mesic */ this.pravda = new V3(); this.barva = new V3(); this.kostka = Array.from({ length: 6 }, () => new V3()); this.bila = new V3(1, 1, 1); /** barva primeho svetla ve vyskach VYSKY */ this.vysky = VYSKY.map(() => new V3()); this.expo = .1; this.noc = 0; this.tma = false; this.jas = 1; }
  /** Hned, na hlavnim vlakne (par desitek ms). */
  spocti(den, hod) { const s = smerSlunce(den, hod), m = smerMesice(s); this.cislo = (this.cislo ?? 0) + 1; this.nasad(this.V.den(s.toArray(), m.toArray()), s); }
  /** Ve vlakne na pozadi. Vrati true, az je nove svetlo nasazene (kdyz mezitim hrac neprepnul cas). */
  async vedle(den, hod) { if (this.bezi) return false; const s = smerSlunce(den, hod), m = smerMesice(s), c = (this.cislo = (this.cislo ?? 0) + 1); this.vl ??= new Worker(new URL('./vzdusi_vlakno.js', import.meta.url), { type: 'module' }); this.bezi = true; const D = await new Promise((r) => { this.vl.onmessage = (e) => r(e.data); this.vl.onerror = () => r(null); this.vl.postMessage([s.toArray(), m.toArray()]); }); this.bezi = false; if (!D || c !== this.cislo) return false; this.nasad(D, s); return true; }
  /** Cas prepnul hrac nebo zmena rezimu: pocita se taky stranou a plati vzdy jen posledni prani (posuvnik jich posle desitky). */
  async prepni(den, hod) { const n = (this.prani = (this.prani ?? 0) + 1); while (this.bezi) await new Promise((r) => setTimeout(r, 4)); return n === this.prani && this.vedle(den, hod); }
  nasad(D, s) { const P = (this.pole = D.P), d = this.data; for (let i = 0, j = 0, k = 0; i < NU * NV; i++, j += 3, k += 4) { d[k] = f16(P[j]); d[k + 1] = f16(P[j + 1]); d[k + 2] = f16(P[j + 2]); d[k + 3] = 15360; } this.textura.needsUpdate = true; this.pravda.copy(s); this.slunce.fromArray(D.smer); this.barva.fromArray(D.barva); D.vysky.forEach((v, i) => this.vysky[i].fromArray(v)); D.kostka.forEach((v, i) => this.kostka[i].fromArray(v)); this.bila.fromArray(D.bila); this.expo = D.expo; this.noc = D.noc; this.tma = D.tma; this.jas = D.jas; this.vyska = D.vyskaSlunce; }
  /** Jas oblohy ve smeru (pro JS). */
  smer(x, y, z) { const s = this.slunce, el = Math.asin(Math.max(-1, Math.min(1, y))), v = (.5 + .5 * Math.sign(el) * Math.sqrt(Math.abs(el) / (Math.PI / 2))) * NV - .5, a = Math.hypot(x, z) || 1, b = Math.hypot(s.x, s.z) || 1, u = Math.acos(Math.max(-1, Math.min(1, (x * s.x + z * s.z) / a / b))) / Math.PI * NU - .5, i = Math.max(0, Math.min(NU - 1, Math.round(u))), j = Math.max(0, Math.min(NV - 1, Math.round(v))), o = (j * NU + i) * 3; return [this.pole[o], this.pole[o + 1], this.pole[o + 2]]; }
}
