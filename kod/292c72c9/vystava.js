/** Vystava v nabidce: pred kamerou stoji to, s cim hrac pojede, na miste, odkud vyrazi. Lyzar na zacatku trate, pilot s kridlem, auto na silnici. Kamera se kolem pomalu pohupuje. */
import * as THREE from 'three/webgpu';
import { Jizda } from './jizda.js';
const V3 = THREE.Vector3, NIC = { zat: 0, brz: 0, beh: 0, spd: 0, usi: 0, ostre: 0, l: 0, p: 0 };
export class Vystava {
  constructor(ovl) { this.o = ovl; this.co = null; this.t = 0; this.c = new V3(); this.p = new V3(); }
  /** co: lyze, padak, auto, nebo null. Volá se i po kazde zmene vyberu. */
  ukaz(co) {
    const O = this.o, pred = this.co; if (pred && pred !== co) this.uklid(pred); this.co = co; this.hotovo = false; if (!co) return; this.t = 0; const st = O.ui.querySelector('.stmiv'); if (pred !== co) { st.classList.add('je'); setTimeout(() => st.classList.remove('je'), 140); }
    if (co === 'lyze') { const [x, z, tx, tz] = O.odkudTed(), J = (O.jz ??= new Jizda(O.S, O.les, O.ploty)), e = 1.4, S = O.S, gx = (S.vyskaB(x + e, z) - S.vyskaB(x - e, z)) / (2 * e), gz = (S.vyskaB(x, z + e) - S.vyskaB(x, z - e)) / (2 * e), yaw = Math.atan2(tx, tz) + 1.15, h = (this.h = J.start(x, z, yaw, 0)); J.gx = gx; J.gz = gz; h.uh = Math.atan(gx * Math.cos(yaw) - gz * Math.sin(yaw)); Object.assign(h, { stoj: 1, v: 0 }); this.az = Math.atan2(tx, tz) + .15; this.hotovo = true; }
    if (co === 'padak') { const T = O.letani; T.naStart(T.kde); T.ud.length = 0; this.az = (T.L.yaw ?? 0) + (T.kde.y ? 2.5 : .55); this.hotovo = true; }
    if (co === 'auto') { const A = O.auto, z = (this.zad = {}); A.vystav().then(() => { if (this.co !== 'auto' || this.zad !== z) return; this.az = this.odkud(A.vuz.yaw); this.hotovo = true; this.t = 0; O.strih(); O.nab.sync(); }, (e) => console.warn('vystava', e)); }
    if (co === 'skutr') { const K = O.sk, z = (this.zad = {}); K.vystav().then(() => { if (this.co !== 'skutr' || this.zad !== z) return; this.az = this.odkud(K.s.yaw, 1.6); this.hotovo = true; this.t = 0; O.strih(); O.nab.sync(); }, (e) => console.warn('vystava', e)); }
    O.strih(); }
  uklid(co) { const O = this.o; O.lide.hrac = null; if (co === 'padak') { O.letani.konec(); O.kam.up.set(0, 1, 0); } if (co === 'auto') O.auto.konecVystavy(); if (co === 'skutr') O.sk.konecVystavy(); O.ruce?.ukaz(false, O.jz?.typ ?? 0); }
  /** Obleti bod c ve vzdalenosti r. Na vysku je telo v horni pulce, dole je vyber. */
  kolem(dt, c, r, rv, el, kyv, fov) { const k = this.o.kam, S = this.o.S, sir = k.aspect < 1, a = this.az + Math.sin(this.t * .21) * kyv, R = sir ? rv : r, p = this.p.set(c.x + Math.sin(a) * Math.cos(el) * R, c.y + Math.sin(el) * R, c.z + Math.cos(a) * Math.cos(el) * R); p.y = Math.max(p.y, S.vyska(p.x, p.z) + S.sneh(p.x, p.z)[0] + .45); k.position.copy(p); k.up.set(0, 1, 0); k.fov = fov; k.updateProjectionMatrix(); const bok = !sir && innerHeight <= 480 ? R * Math.tan(fov / 114.6) * k.aspect * .46 : 0; /* telefon nalezato: vpravo je vyber, telo stoji v leve pulce */ k.lookAt(c.x + Math.cos(a) * bok, c.y - (sir ? R * Math.tan(fov / 114.6) * .46 : 0), c.z - Math.sin(a) * bok); void dt; }
  /** Odkud se na auto divat: zepredu nebo zezadu sikmo, hlavne at ma slunce za zady ten, kdo se diva. */
  odkud(yaw, pr = .55) { const s = this.o.H.atm.slunce, l = Math.hypot(s.x, s.z) || 1; let b = yaw + .62, m = -9; for (const [u, c] of [[.62, pr], [-.62, pr], [2.45, 0], [-2.45, 0]]) { const a = yaw + u, v = (Math.sin(a) * s.x + Math.cos(a) * s.z) / l + c; if (v > m) { m = v; b = a; } } return b; }
  krok(dt) {
    const O = this.o, L = O.lide; this.t += dt; if (!this.co) return false; if (!this.hotovo) { O.prehled.krok(dt); return true; }
    if (this.co === 'lyze') { const J = O.jz, h = this.h; if (O.jz.h !== h) return true; h.typ = J.typ; h.px = h.x; h.py = h.y; h.pz = h.z; J.osy(dt); const w = J.telo(dt, this.t, L.postoj); L.hrac = { x: h.x + w.x, y: h.y + w.y, z: h.z + w.z, f: J.f, n: J.n, typ: h.typ, vx: 0, vy: 0, vz: 0, zem: h.y }; this.kolem(dt, this.c.set(h.x, h.y + .92, h.z), 4.3, 6.4, .13, .38, 34); }
    if (this.co === 'padak') { const T = O.letani, p = T.L.p; T.krok(dt, NIC); T.ud.length = 0; const na = T.L.na; this.kolem(dt, this.c.set(p[0], p[1] + (na ? .1 : 2.6), p[2]), na ? 7.5 : 15, na ? 10 : 22, na ? .20 : .10, .42, 42); }
    if (this.co === 'auto') { const A = O.auto, V = A.vuz; A.krok(dt); this.kolem(dt, this.c.set(V.p[0], V.p[1] + .10, V.p[2]), 7.4, 14.5, .15, .50, 34); }
    if (this.co === 'skutr') { const s = O.sk.s; s.krok(dt); this.kolem(dt, this.c.set(s.p[0], s.p[1] + .28, s.p[2]), 5.6, 9.6, .14, .50, 34); }
    return true; }
}
