/** Ostre stiny: pohled ze slunce ve dvou krocich (16 m a 85 m od kamery) na stromy, lanovky, lyzare a domy. Dal plati spocitane stiny krajiny (stiny.js).
 *  Obe mapy lezi nad sebou v jedne texture; posun a polomer te blizsi nese ctvrty radek matice. */
import * as THREE from 'three/webgpu';
import { uniform, vec4, positionView, attribute } from 'three/tsl';
import { REZIM, STIN_N } from './spolecne.js';
export const N = STIN_N, POL = REZIM.lehky ? 60 : 85, POL2 = REZIM.lehky ? 13 : 16;
/** Jak casto se obnovi stiny dal od kamery (snimky). Slunce stoji a zdalky opozdeni o snimek nikdo nepozna. */
const KDY = REZIM.lehky ? 4 : 2;
export const SB = { m: uniform(new THREE.Matrix4()), /** x bod mapy v metrech, y natoceni vzorku, z polomer, w zapnuto */ q: uniform(new THREE.Vector4(2 * POL / N, 0, POL, 0)), rt: new THREE.RenderTarget(N, 2 * N, { type: THREE.FloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }) };
export class StinBlizko {
  constructor(R) { this.R = R; this.scena = new THREE.Scene(); this.kam = new THREE.OrthographicCamera(-POL, POL, POL, -POL, 1, 900); this.kam2 = new THREE.OrthographicCamera(-POL2, POL2, POL2, -POL2, 1, 900); this.stred = new THREE.Vector3(); this.stred2 = new THREE.Vector3(); this.b = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]; this.tesne = []; }
  /** Smaze jen svou pulku mapy (druha zustava z minula). */
  vytvorGumu() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const m = new THREE.NodeMaterial(); m.vertexNode = vec4(attribute('position', 'vec3').xy, this.R.reversedDepthBuffer ? 0 : 1, 1); m.fragmentNode = vec4(1, 1, 1, 1); m.depthFunc = THREE.AlwaysDepth; m.side = THREE.DoubleSide; const s = new THREE.Scene(), me = new THREE.Mesh(g, m); me.frustumCulled = false; s.add(me); return s; }
  /** Material vrhace: stejna poloha vrcholu, do mapy se zapise vzdalenost od slunce. */
  static material(pos, zahod, side = THREE.DoubleSide) { const m = new THREE.NodeMaterial(); m.side = side; m.positionNode = pos; const z = positionView.z.negate(); m.fragmentNode = zahod ? zahod(z) : vec4(z, 0, 0, 1); return m; }
  krok(cam, slunce, fr, hned) {
    const s = slunce, S = this.stred, Q = this.stred2, [f, r, u] = this.b; if (s.y < .01) { SB.q.value.w = 0; return; } SB.q.value.w = 1; f.set(0, 0, -1).applyQuaternion(cam.quaternion); f.y = 0; f.normalize(); const novy = (this.novy ??= new THREE.Vector3()).copy(cam.position).addScaledVector(f, POL * .55), dal = hned || !this.byl || s.x !== this.byl.x || s.y !== this.byl.y || novy.distanceToSquared(S) > 200 || (this.cit = (this.cit ?? 0) + 1) % KDY === 0; if (dal) { S.copy(novy); this.byl = { x: s.x, y: s.y }; } Q.copy(cam.position).addScaledVector(f, POL2 * .72); r.set(s.z, 0, -s.x).normalize(); u.crossVectors(s, r);
    const srovnej = (c, p) => { const t = 2 * p / N, a = Math.round(c.dot(r) / t) * t - c.dot(r), b = Math.round(c.dot(u) / t) * t - c.dot(u); c.addScaledVector(r, a).addScaledVector(u, b); }; if (dal) srovnej(S, POL); srovnej(Q, POL2); const o = this.o ??= new THREE.Vector3(); o.subVectors(Q, S);
    const dej = (k, c, d) => { k.position.copy(c).addScaledVector(s, d); k.up.copy(u); k.lookAt(k.position.x - s.x, k.position.y - s.y, k.position.z - s.z); k.updateMatrixWorld(); k.updateProjectionMatrix(); }; dej(this.kam, S, 450); dej(this.kam2, Q, 450 - o.dot(s)); const m = SB.m.value.copy(this.kam.matrixWorldInverse).elements; m[3] = o.dot(r); m[7] = o.dot(u); m[11] = POL2; SB.q.value.y = fr * 2.399;
    const R = this.R, p = R.getRenderTarget(), c = R.getClearColor(this.cc ??= new THREE.Color()), ca = R.getClearAlpha(), ac = R.autoClear, t = SB.rt; R.setClearColor(0xffffff, 1); this.scena.background = null; const pole = (y) => { t.viewport.set(0, y, N, N); t.scissor.set(0, y, N, N); t.scissorTest = true; };
    if (dal) { R.autoClear = true; pole(0); R.setRenderTarget(t); R.render(this.scena, this.kam); R.autoClear = false; pole(N); } else { R.autoClear = false; pole(N); R.setRenderTarget(t); this.guma ??= this.vytvorGumu(); R.render(this.guma, this.kam2); } pole(N); R.setRenderTarget(t); for (const x of this.tesne) { x.plno = x.g.instanceCount; x.g.instanceCount = x.tes; x.me.visible = x.tes > 0; } R.render(this.scena, this.kam2); for (const x of this.tesne) { x.g.instanceCount = x.plno; x.me.visible = x.plno > 0; } R.setRenderTarget(p); R.setClearColor(c, ca); R.autoClear = ac;
  }
}
