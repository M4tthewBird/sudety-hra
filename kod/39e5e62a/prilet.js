/** Prilet na misto: pod snimkem z druzice (druzice.js) se nahraje krajina, snimek se skokem priblizi a prolne do skutecneho pohledu shora,
 *  dalsi skok je par set metru nad mistem a z nej kamera slitne tam, kde ji chce mit hra. Prvni nacteni, auto, skutr, padak i vystava v nabidce. */
import * as THREE from 'three/webgpu';
import { druzice as D } from './druzice.js';
const V3 = THREE.Vector3, cl = (v, a, b) => Math.max(a, Math.min(b, v)), EX = (t) => (t >= 1 ? 1 : 1 - 2 ** (-9 * t) * (1 - t)), SL = (t) => 1 - (1 - t) ** 4, MEKCE = (t) => t * t * (3 - 2 * t), zpet = (ms) => new Promise((r) => setTimeout(r, ms)), SLET = 950, FOV = 50;
export class Prilet {
  /** o: H, S, kam, okr, strih, noc() 0-1, zamraceno() 0-1, zvuk(), test */
  constructor(o) {
    Object.assign(this, o); this.n = 0; this.f = null; this.p = new V3(); this.dolu = new THREE.Quaternion(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.vyp = !D || this.test; if (this.test && D) D.d.hidden = true; if (D) D.naSkok = (niz) => this.zvuk()?.vuf?.(niz);
    /* kdo nechce cekat, klepne: nahrana krajina se ukaze hned */ const dal = () => { if (this.f && this.f.co !== 'ceka') this.f.spech = true; }; addEventListener('pointerdown', dal, true); addEventListener('keydown', dal, true); }
  get ui() { return this.H.ovl.ui; }
  get bezi() { return !!this.f; }
  /** Bezi neco, pri cem hrac nevidi hru: nema smysl ji kreslit. */
  get zakryto() { return this.f?.co === 'ceka'; }
  /** Jak rychle zatim bezi hra: dokud je kamera vysoko, hrac jeste nic neridi. */
  get cas() { const f = this.f; return !f || f.co === 'ceka' ? 1 : f.co === 'slet' ? cl((performance.now() - f.t1) / SLET, .02, 1) : .02; }
  /** Hrac mezitim vybral neco jineho. Prvni prilet po nacteni dobehne vzdycky, jen skonci u toho, co je ted v zaberu. */
  zrus() { if (!this.H.hotovo || this.prvni_) return; this.n++; if (!this.f && !D?.je) return; this.konecF(); D?.konec(160); this.ui.classList.remove('leti'); }
  konecF() { const f = this.f; if (!f) return; this.vrat(); this.f = null; f.hotovo?.(); this.strih(); }
  /** k: { x, z, jm, pop, menu (bez napisu), rychle (vsechno uz je na miste), kde: async () => ({ x, z }) kdyz se misto teprve hleda }; nahraj = co se ma mezitim nahrat, muze vratit presnejsi misto.
   *  Vrati se, jakmile je nahrano a zacina prilet dolu: true = hrac videl jmeno mista. */
  async let_(k, nahraj) {
    if (this.vyp || k.rychle) { await nahraj(); return false; } const n = ++this.n; this.prvni_ = false; this.konecF(); const K = this.kam.position, od = { x: K.x, z: K.z }, zna = k.x !== undefined, daleko = !zna || Math.hypot(K.x - k.x, K.z - k.z) > 3000 || this.okr.vyber(k.x, k.z) !== this.okr.jm; let cil = { ...k }, ch = null;
    const o = { jm: k.menu ? '' : k.jm, pop: k.menu ? '' : k.pop, noc: this.noc(), mrak: .30 + .6 * this.zamraceno() }, p = Promise.resolve().then(nahraj).then((v) => { if (v?.x !== undefined) cil = { ...cil, x: v.x, z: v.z }; }, (e) => { ch = e; }); this.f = { co: 'ceka', n }; this.ui.classList.toggle('leti', !k.menu);
    const dl = (zna ? Promise.resolve(k) : Promise.race([k.kde(), p.then(() => cil)])).then((q) => { if (n !== this.n || q.x === undefined) return; Object.assign(cil, { x: q.x, z: q.z }); D.cil = { x: q.x, z: q.z }; D.jdi([[{ ...D.kde(), x: (od.x + q.x) / 2, z: (od.z + q.z) / 2, E: 40000 }, 500, EX]]); return D.blizko(q.x, q.z); });
    if (daleko) { D.cil = null; D.zacni({ ...od, E: 9000 }, o); D.skoc({ ...(zna ? { x: (od.x + k.x) / 2, z: (od.z + k.z) / 2 } : od), E: 40000 }, 520, .94); await Promise.all([zpet(820), Promise.race([dl, dl.then(() => 0, () => 0), zpet(7000).then(() => p)])]); } else { await Promise.race([dl, zpet(900)]); if (n !== this.n) return true; D.zacni({ x: k.x, z: k.z, E: 15000 }, o); D.ukazB(1); }
    if (n !== this.n) return true; if (cil.x === undefined) await p; if (ch) { this.zrus(); throw ch; } D.ukazB(); D.skoc({ x: cil.x, z: cil.z, E: 8600 }, 480); await Promise.all([zpet(480), p]); if (ch) { if (n === this.n) this.zrus(); throw ch; } if (n === this.n) this.dolu_(cil, n); return true; }
  /** Po prvnim nacteni: krajina uz je pod snimkem, zbyva slitnout do uvodniho zaberu. */
  async prvni(x, z) { if (this.vyp) return void D?.konec(1); const n = ++this.n; this.prvni_ = true; D.cil = null; D.ukazB(); await this.dolu_({ x, z }, n); this.prvni_ = false; }
  /** Az kamera dosedne (hlasky a odpocty pockaji). */
  async dosednuti() { await this.f?.konec; }
  /** Skok do skutecne krajiny, jeste jeden nad misto, a slet na kameru hry. */
  async dolu_(k, n) {
    const f = (this.f = { co: 'shora', n, x: k.x, z: k.z, y: this.S.vyska(k.x, k.z), sn: 0 }); f.konec = new Promise((r) => (f.hotovo = r)); this.strih(); /* par snimku se nakresli jeste pod druzici, at je obraz ustaleny */ while (f.sn < 6 && this.f === f) await zpet(16); if (this.f !== f) return; D.skoc({ x: k.x, z: k.z, E: 2300 }, 430, .86); D.konec(240, 90); await this.spis(f, 760); if (this.f !== f) return; Object.assign(f, { co: 'nad', t1: performance.now(), od: D.kde().E }); this.zvuk()?.vuf?.(true); await this.spis(f, 540); if (this.f !== f) return; Object.assign(f, { co: 'slet', t1: performance.now() }); this.zvuk()?.vuf?.(true); this.ui.classList.remove('leti'); return f.konec; }
  async spis(f, ms) { const t = performance.now(); while (this.f === f && !f.spech && performance.now() - t < ms) await zpet(16); }
  /** Pred krokem hry: vrati kameru, jak ji hra nechala. */
  vrat() { const u = this.ulo; if (!u) return; this.ulo = null; const k = this.kam; k.position.copy(u.p); k.quaternion.copy(u.q); k.up.copy(u.u); if (k.fov !== u.f) { k.fov = u.f; k.updateProjectionMatrix(); } }
  /** Po kroku hry: kamera priletu misto jeji. */
  krok() {
    const f = this.f; if (!f || f.co === 'ceka') return; const k = this.kam, t = performance.now(), hra = (this.ulo = { p: k.position.clone(), q: k.quaternion.clone(), u: k.up.clone(), f: k.fov }), L = Math.max(innerWidth, innerHeight), vys = (E) => E * innerHeight / L / (2 * Math.tan(FOV * Math.PI / 360)), yaw = this.e.setFromQuaternion(hra.q).y; f.sn++;
    if (f.co === 'shora') { const s = D.kde(t); this.dolu.setFromEuler(this.e.set(-Math.PI / 2, 0, 0)); k.position.set(s.x, f.y + vys(s.E), s.z); k.quaternion.copy(this.dolu); k.fov = FOV; }
    else {
      /* druhy skok: nad misto, kde kamera skonci, a natoceni po smeru hry */ const c = EX(cl((t - f.t1) / 380, 0, 1)); if (f.co === 'nad' || !f.a) f.a = { E: f.od * (340 / f.od) ** c * (1 - .12 * cl((t - f.t1 - 300) / 900, 0, 1)), yaw: yaw * c, kl: .16 * c, x: f.x + (hra.p.x - f.x) * c, z: f.z + (hra.p.z - f.z) * c }; const a = f.a; this.dolu.setFromEuler(this.e.set(-Math.PI / 2 + a.kl, a.yaw, 0)); this.p.set(a.x, Math.max(this.S.vyska(a.x, a.z), f.y - 250) + vys(a.E), a.z);
      if (f.co === 'nad') { k.position.copy(this.p); k.quaternion.copy(this.dolu); k.fov = FOV; } else { const u = cl((t - f.t1) / SLET, 0, 1), w = SL(u); if (u >= 1) { this.ulo = null; this.f = null; f.hotovo(); return; } k.position.copy(this.p).lerp(hra.p, w); k.quaternion.copy(this.dolu).slerp(hra.q, MEKCE(cl(u * 1.15, 0, 1))); k.fov = FOV + (hra.f - FOV) * w; } }
    k.updateProjectionMatrix(); k.updateMatrixWorld(); }
}
