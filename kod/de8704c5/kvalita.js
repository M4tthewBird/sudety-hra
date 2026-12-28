/** Kvalita: jeste pred nahranim zmeri, jak silna je grafika, a podle toho (nebo podle volby v nabidce) urci, kolik se toho kresli.
 *  Ubira se to, co na dalku neni poznat: stromy za obzorem ridnou, stiny se obnovuji mene casto. Ostrost obrazu jde dolu az jako posledni. */
import { uniform } from 'three/tsl';
import * as THREE from 'three/webgpu';
const KLIC = 'cerna-hora.kvalita', dotaz = new URLSearchParams(location.search), telefon = matchMedia('(pointer: coarse)').matches;
export const UROVNE = [{ jm: 'Nízká', pop: 'slabší notebook' }, { jm: 'Střední', pop: 'běžný počítač' }, { jm: 'Vysoká', pop: 'herní počítač' }];
/** les: plny model do (m), lehky do, odkud stromy ridnou a jak rychle; teren: jemnost dlazdic; mraky: nejvys kroku, delka kroku, kazdy kolikaty snimek; stin: dalsi mapa kazdy kolikaty snimek a jemnost okraju; min: nejnizsi ostrost */
const P = [
  { les: [17, 58, 380, .80], teren: 1.75, mraky: [60, 1.9, 2], stin: [6, .6], ao: false, hrudky: 0, lide: .55, dohled: .6, dpr: 1, min: .56 },
  { les: [30, 105, 850, .75], teren: 2.2, mraky: [96, 1.35, 1], stin: [3, .6], ao: true, hrudky: 2200, lide: .8, dohled: .85, dpr: 1.5, min: .62 },
  { les: [45, 150, 1900, .70], teren: 2.7, mraky: [150, 1, 1], stin: [2, 1], ao: true, hrudky: 5200, lide: 1, dohled: 1, dpr: 2, min: .7 }];
let ulozene = null; try { ulozene = JSON.parse(localStorage.getItem(KLIC)); } catch { /* soukrome okno */ }
/** Zarizeni pro kresleni: vic textur v jednom shaderu, nez je zaklad, kdyz to karta umi. */
const A = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' }).catch(() => null), lim = (k, v) => (A?.limits[k] ? Math.min(v, A.limits[k]) : undefined);
export const zarizeni = A ? await A.requestDevice({ requiredFeatures: [...A.features].filter((f) => !/experimental/.test(f)), requiredLimits: { maxSampledTexturesPerShaderStage: lim('maxSampledTexturesPerShaderStage', 32), maxBufferSize: lim('maxBufferSize', 2 ** 30), maxStorageBufferBindingSize: lim('maxStorageBufferBindingSize', 2 ** 28) } }).catch(() => A.requestDevice({ requiredFeatures: [...A.features].filter((f) => !/experimental/.test(f)) })).catch(() => null) : null;
/** Hruby vykon (RTX 5070 vychazi kolem 6, slaby notebook pod 0,7): kratky vypocet, ktery trva stejne dlouho na kazdem obrazu. */
async function zmer(Z) {
  try {
    const m = Z.createShaderModule({ code: '@group(0) @binding(0) var<storage, read_write> o: array<vec4f, 64>; @compute @workgroup_size(64) fn main(@builtin(global_invocation_id) g: vec3u, @builtin(local_invocation_index) l: u32) { var a = vec4f(f32(g.x), f32(g.y), 1.3, .7) * 1e-4; var b = a.wzyx + .5; for (var i = 0; i < 1024; i++) { a = fma(a, b, vec4f(.31, .27, .19, .11)); b = fma(b, a, vec4f(.13, .17, .23, .29)); a = fract(a); b = fract(b); } if (a.x + b.y > 1e6) { o[l] = a + b; } }' });
    const p = await Z.createComputePipelineAsync({ layout: 'auto', compute: { module: m, entryPoint: 'main' } }), b = Z.createBuffer({ size: 1024, usage: GPUBufferUsage.STORAGE }), s = Z.createBindGroup({ layout: p.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: b } }] }), beh = async (n) => { const e = Z.createCommandEncoder(), c = e.beginComputePass(); c.setPipeline(p); c.setBindGroup(0, s); c.dispatchWorkgroups(64, n); c.end(); const t = performance.now(); Z.queue.submit([e.finish()]); await Z.queue.onSubmittedWorkDone(); return performance.now() - t; };
    await beh(8); let n = 16, t = await beh(n); while (t < 9 && n < 4096) { n *= t < 2 ? 4 : 2; t = await beh(n); } /* prvni behy jen probudi kartu */ t = Math.min(t, await beh(n)); b.destroy(); return 64 * n * 64 * 1024 * 24 / (t / 1000) / 1e12;
  } catch { return 0; } }
export const vykon = zarizeni ? await zmer(zarizeni) : 0;
const odhad = telefon ? (vykon > .9 ? 1 : 0) : !vykon ? 1 : vykon < .75 ? 0 : vykon < 2 ? 1 : 2, zadano = dotaz.has('kvalita') ? +dotaz.get('kvalita') : dotaz.get('lehky') === '1' ? 0 : dotaz.get('lehky') === '0' ? 2 : null;
const ROZ = 'cerna-hora.rozmaz'; let roz0 = null; try { roz0 = localStorage.getItem(ROZ); } catch { /* soukrome okno */ }
/** Rozmazani pohybu: 0 vypnute, 1 male, 2 filmove. */
export const rozmazani = (v) => { KV.rozmaz = v; try { localStorage.setItem(ROZ, v); } catch { /* soukrome okno */ } };
export const KV = { rozmaz: roz0 === null ? 1 : Math.max(0, Math.min(2, +roz0 || 0)), u: zadano ?? ulozene?.u ?? Math.min(odhad, ulozene?.nej ?? 9), auto: zadano === null && !(ulozene?.u >= 0), odhad, vykon, naZmenu: [], ...P[0] };
/** Vzdalenosti stromu pro shadery: x plny model, y lehky model, z odkud stromy ridnou, w jak rychle. */
export const LOD = uniform(new THREE.Vector4());
/** 1 = z otisku stromu se bere jen jeden pohled. */
export const JEDEN = uniform(0);
/** x nejvic kroku v mracich, y delka kroku, z delka kroku v mlze, w kroku v mlze. */
export const KROKY = uniform(new THREE.Vector4());
/** Podil stromu, ktery se v dane vzdalenosti jeste kresli (stejne jako hustota() ve WGSL). */
export const hustota = (d) => Math.max(.03, Math.min(1, (LOD.value.z / Math.max(d, 1)) ** LOD.value.w));
export function nastavUroven(u) { u = Math.max(0, Math.min(P.length - 1, u)); Object.assign(KV, P[u], { u }); KV.zare = u ? .5 : .25; if (telefon) { /* zare a mraky stoji na telefonu hodne a rozdil na malem displeji videt neni; usetreny cas jde do ostrosti */ KV.zare = .25; KV.mraky = [KV.mraky[0], KV.mraky[1], 2]; KV.dpr = 3; KV.min = .46; KV.les = u ? [26, 84, 600, .8] : [20, 62, 380, .85]; KV.hrudky = Math.min(KV.hrudky, 1500); } LOD.value.set(...KV.les); JEDEN.value = u ? 0 : 1; KROKY.value.set(KV.mraky[0], KV.mraky[1], [1.7, 1.3, 1][u], [40, 56, 72][u]); for (const f of KV.naZmenu) f(KV); }
/** Volba v nabidce: 0-2, nebo -1 = automaticky. */
export function zvol(u) { KV.auto = u < 0; try { localStorage.setItem(KLIC, JSON.stringify(u < 0 ? {} : { u })); } catch { /* soukrome okno */ } nastavUroven(u < 0 ? odhad : u); }
/** Hlidac tempa ubral sam: priste zacit rovnou niz. */
export function naucSe() { if (!KV.auto || zadano !== null) return; try { localStorage.setItem(KLIC, JSON.stringify({ nej: KV.u })); } catch { /* soukrome okno */ } }
nastavUroven(KV.u);
/** Pri nahravani: mensi textury pro telefon a nejnizsi uroven. */
export const LEHKE = dotaz.has('lehky') ? dotaz.get('lehky') !== '0' : telefon || KV.u === 0;
