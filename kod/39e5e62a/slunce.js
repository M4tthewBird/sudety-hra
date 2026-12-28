/** Kde je slunce nad Cernou horou (50,64 N, 15,76 E): den v roce a hodina mistniho casu (SEC). */
import { Vector3 } from 'three/webgpu';
export function smerSlunce(den, hod, out = new Vector3()) { const r = Math.PI / 180, la = 50.64 * r, de = -23.44 * r * Math.cos(2 * Math.PI * (den + 10) / 365), B = 2 * Math.PI * (den - 81) / 364, eq = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B), H = (15 * (hod - 12) + (15.76 - 15) + eq / 4) * r;
  const e = Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(H), sever = Math.cos(la) * Math.sin(de) - Math.sin(la) * Math.cos(de) * Math.cos(H), vychod = -Math.cos(de) * Math.sin(H); return out.set(vychod, e, -sever).normalize(); }
