/** Popisky v krajine: vrcholy, sjezdovky, lanovky a (na mape) nazvy, na ktere se da kliknout. Na obrazovce jich je najednou jen par a kazdy je
 *  vlastni vrstva, ktera se jen posouva: prohlizec je neprekresluje, takze letani nezdrzuji. Ktere to jsou, se vybira ctyrikrat za vterinu. */
import * as THREE from 'three/webgpu';
import { KV } from './kvalita.js';
const V3 = THREE.Vector3, BARVY = { novice: 'zel', easy: 'mod', intermediate: 'cer', advanced: 'crn', expert: 'crn' }, DOSAH = { cedule: 14000, vrch: 15000, lan: 3500, sj: 1800 };
export class Popisky {
  constructor(ui, kam, S, lan) { this.o = ui.querySelector('.popisky'); this.kam = kam; this.S = S; this.lan = lan; this.L = null; this.pool = []; this.t = 9; this.v = new V3(); }
  get zap() { return !!this.L; }
  /** Body v krajine; cedule = [text, barva, bod, co se stane po kliknuti]. */
  ukaz(v, cedule = []) {
    this.o.innerHTML = ''; this.pool = []; this.L = null; if (!v) return; const L = [], uz = new Set(cedule.map((c) => c[0])), S = this.S; for (const [t, b, p, f] of cedule) L.push({ t, tr: b, p, f, k: 'cedule', d0: 0 }); for (const l of this.lan.L) if (l.jm && l.len > 1000) L.push({ t: l.jm, tr: 'lan', k: 'lan', p: l.osa[(l.osa.length * .55) | 0].clone().add(new V3(0, 8, 0)) }); const mam = new Set(uz);
    for (const s of [...S.m.sj].sort((a, b) => b.q.length - a.q.length)) { const jm = s.n.replace('Ford ', ''); if (!jm || mam.has(jm)) continue; mam.add(jm); const [x, z] = s.q[(s.q.length / 2) | 0]; if (Math.max(Math.abs(x), Math.abs(z)) < 2500) L.push({ t: jm, tr: 'sj', zn: BARVY[s.o] ?? 'mod', k: 'sj', p: new V3(x, S.vyska(x, z) + 14, z) }); }
    for (const q of S.m.vr) if (+q.v > 1000 && Math.hypot(...q.p) < 15000) L.push({ t: q.n.split(' / ').pop(), m: Math.round(+q.v), tr: 'vrch', k: 'vrch', p: new V3(q.p[0], S.vyska(...q.p) + 30, q.p[1]), vys: +q.v }); this.L = L; this.t = 9; }
  prvek(q) { const e = document.createElement(q.f ? 'button' : 'span'); e.className = q.tr; if (q.zn) { const z = document.createElement('i'); z.className = 'zn ' + q.zn; e.append(z); } e.append(q.t); if (q.m) { const s = document.createElement('small'); s.textContent = q.m + ' m'; e.append(s); } if (q.f) e.addEventListener('click', (u) => { u.stopPropagation(); q.f(); }); this.o.append(e); return e; }
  /** Vyber toho, co je videt a neprekryva se; blizke a vysoke vrcholy maji prednost. */
  vyber(mapa) {
    const k = this.kam.position, W = innerWidth, H = innerHeight, M = [], nej = mapa ? 34 : [7, 10, 14][KV.u], v = this.v, C = []; for (const q of this.L) { const d = q.p.distanceTo(k); q.vid = false; if (d > (mapa && q.k !== 'cedule' && q.k !== 'vrch' ? 3600 : DOSAH[q.k])) continue; v.copy(q.p).project(this.kam); if (v.z < 0 || v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.1) continue; q.x = (v.x + 1) / 2 * W; q.y = (1 - v.y) / 2 * H; q.w ??= q.t.length * 8.2 + (q.zn ? 34 : 24); C.push([q.k === 'cedule' ? d * .01 : q.k === 'vrch' ? d * .35 - q.vys * 2 + 3000 : d, q]); }
    C.sort((a, b) => a[0] - b[0]); for (const [, q] of C) { if (M.length >= nej) break; const h = q.k === 'cedule' ? 38 : 34, pres = () => M.find((m) => Math.abs(m.x - q.x) < (m.w + q.w) / 2 + 6 && Math.abs(m.y - (m.nad ?? 0) - (q.y - (q.nad ?? 0))) < h); q.nad = 0; if (q.k === 'cedule' && mapa) for (let i = 0, m; i < 9 && (m = pres()); i++) q.nad = q.y - (m.y - (m.nad ?? 0)) + h; else if (pres()) continue; q.vid = true; M.push(q); }
    for (const q of this.L) { if (q.vid && !q.e) q.e = this.prvek(q); if (q.e && q.je !== q.vid) { q.je = q.vid; q.e.classList.toggle('je', q.vid); } } this.M = M; }
  krok(dt, mapa) { if (!this.L) return; if ((this.t += dt) > .25) { this.t = 0; this.vyber(mapa); } const W = innerWidth, H = innerHeight, v = this.v; for (const q of this.M) { v.copy(q.p).project(this.kam); const x = Math.round((v.x + 1) / 2 * W), y = Math.round((1 - v.y) / 2 * H - (q.nad ?? 0)); if (x === q.px && y === q.py) continue; q.px = x; q.py = y; q.e.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-100%)`; } }
}
