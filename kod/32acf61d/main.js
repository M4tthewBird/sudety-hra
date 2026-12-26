import * as THREE from 'three/webgpu';
import { pass, mrt, output, wgslFn, float, uniform, screenUV, vec4, sampler, texture } from 'three/tsl';
import { traa } from 'three/addons/tsl/display/TRAANode.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { Atmosfera } from './atmosfera.js';
import { mlha, MLHA } from './mlha.js';
import { U, nastavSvetlo, nastavCelovky, rychlost, REZIM } from './spolecne.js';
import { nactiSvet } from './svet.js';
import { Stiny } from './stiny.js';
import { Teren } from './teren.js';
import { Obloha, smerSlunce } from './obloha.js';
import { Les } from './les.js';
import { Mraky, KUPY, mrakyPred } from './mraky.js';
import { nactiModely, Veci } from './veci.js';
import { Lanovky } from './lanovky.js';
import { Lyzari } from './lyzari.js';
import { StinBlizko, SB } from './stinblizko.js';
import { Mesto } from './mesto.js';
import { Doplnky } from './doplnky.js';
import { Stanice } from './stanice.js';
import { Ploty } from './ploty.js';
import { Prvky } from './prvky.js';
import { prekazky } from './prekazky.js';
import { Ruce } from './ruce.js';
import { Hrudky } from './hrudky.js';
import { Kour } from './kour.js';
import { Pocasi } from './pocasi.js';
import { Stopy } from './stopy.js';
import { Ovladani } from './ovladani.js';
import { pilot } from './tempo.js';
import { Viditelnost } from './viditelnost.js';
import { Vzduch } from './vzduch.js';
import { Kridla } from './kridlo.js';
import { Tuhe } from './tuhe.js';
import { Letiste, rampaNad } from './letiste.js';
import { Letci } from './letci.js';
import { Vesnice } from './vesnice.js';
const Q = new URLSearchParams(location.search), $ = (s) => document.querySelector(s), cislo = (k, v) => (Q.has(k) ? +Q.get(k) : v);
const platno = $('#obraz'), stav = (t, p) => { $('#start .co').textContent = t; if (p != null) $('#start .pruh i').style.width = p * 100 + '%'; };
const H = (window.H = { hotovo: false, fps: 0 });
if (!navigator.gpu || !(await navigator.gpu.requestAdapter())) { stav('Tahle scéna potřebuje prohlížeč s WebGPU: Chrome, Edge, nebo Safari 26.', 0); throw new Error('bez WebGPU'); }
const R = new THREE.WebGPURenderer({ canvas: platno, antialias: false, reversedDepthBuffer: true, powerPreference: 'high-performance' });
await R.init(); 
/** Ostrost: nejvys tolik bodu, kolik ma smysl, a z toho podil E.scale, ktery hlida tempo.js podle toho, jak to zarizeni stiha. */
const LEH = REZIM.lehky, strop = () => Math.min(devicePixelRatio, cislo('dpr', LEH ? 3 : 2), Math.sqrt((LEH ? 2.8e6 : 8.4e6) / (innerWidth * innerHeight))), E = (H.E = { refresh: 16.7, div: 1, scale: LEH ? .6 : 1, min: LEH ? .42 : .5, max: LEH ? .8 : 1, auto: !Q.has('dpr'), frame: 0, gpu: 0 }); let podil = E.scale; R.setPixelRatio(strop() * podil); R.setSize(innerWidth, innerHeight); R.toneMapping = THREE.NoToneMapping; H.R = R;
const scena = new THREE.Scene(), kam = new THREE.PerspectiveCamera(cislo('fov', 50), innerWidth / innerHeight, .08, 60000); H.kam = kam; H.scena = scena; H.THREE = THREE; H.U = U;
let strih = 2;
/** Prubeh nacitani po bajtech: kazdy stahovany soubor se pocita, jak prichazi. */
{ const V = await fetch('assets/velikosti.json', { cache: 'no-cache' }).then((r) => r.json()).catch(() => null), f0 = window.fetch.bind(window); if (V) { const jine = REZIM.lehky ? /zima[23]\.webp/ : /zima[23]m\.webp/, celkem = Object.entries(V).reduce((a, [k, v]) => a + (jine.test(k) ? 0 : v[0]), 0); let mam = 0, kdy = 0; window.fetch = async (u, o) => { const z = V[String(u).split('assets/')[1]], r = await f0(z ? u + '?v=' + z[1] : u, o); if (!z || !r.ok || !r.body) return r; return new Response(r.body.pipeThrough(new TransformStream({ transform(c, q) { mam += c.byteLength; q.enqueue(c); const t = performance.now(); if (t - kdy > 120 && !H.hotovo) { kdy = t; stav(`Nahrávám ${Math.round(mam / 1e6)} z ${Math.round(celkem / 1e6)} MB`, .86 * Math.min(1, mam / celkem)); } } })), { status: r.status, headers: r.headers }); }; } }
const S = (H.S = await nactiSvet());
const atm = new Atmosfera(), stiny = new Stiny(R, S), mraky = (H.mraky = await Mraky.vytvor(R, atm)), obloha = new Obloha(atm, mraky); scena.add(obloha.mesh); stav('Skládám sníh', .88);
const teren = (H.teren = await Teren.vytvor(S, stiny, atm.textura)); scena.add(teren.mesh);
stav('Sázím les', .92); const les = (H.les = await Les.vytvor(R, S, stiny, atm.textura)); scena.add(les.skup);
const sb = (H.sb = new StinBlizko(R)); les.stinici.forEach((t) => { sb.scena.add(t.me); sb.tesne.push(t); }); les.sb = sb;
const veci = (H.veci = new Veci(await nactiModely(), stiny, atm.textura, sb)), lan = (H.lan = new Lanovky(S, veci, atm)); scena.add(lan.skup);
const lide = (H.lide = await Lyzari.vytvor(S, veci, lan)); scena.add(lide.skup);
const mesto = (H.mesto = new Mesto(S, veci)), pocasi = (H.pocasi = new Pocasi()), stopy = (H.stopy = new Stopy(R)); pocasi.naZmenu = (z) => { U.zatazeno.value = z; nastavSvetlo(atm, z); }; const dop = (H.dop = new Doplnky(S, veci, lide)), stan = (H.stan = new Stanice(S, veci, lide, S.auta, await (await fetch('assets/cedule.json')).json())); const ruce = (H.ruce = await Ruce.vytvor(S, veci)); const hrudky = (H.hrudky = new Hrudky(S, veci)); const ploty = (H.ploty = new Ploty(S, veci, lide, lan, dop)), prvky = (H.prvky = new Prvky(S, veci, lide, ploty)); { const n0 = S.navic; S.navic = (x, z, ref) => Math.max(n0(x, z, ref), rampaNad(S, x, z)); } const letiste = (H.letiste = new Letiste(S, veci, lide, ploty)); ploty.hotovo(); prekazky({ S, ploty, lan, dop, prvky }); lide.usporadej(ploty); const vesnice = (H.vesnice = await Vesnice.vytvor(S, veci)); scena.add(ploty.skup, prvky.skup, letiste.skup, vesnice.skup, new Kour(mesto.kominy).mesh, stan.skup, hrudky.mesh, ruce.skup, mesto.mesh, dop.skup, pocasi.mesh, stopy.prasan);
const vzduch = (H.vzduch = new Vzduch(S, S.les)), kridla = (H.kridla = new Kridla(veci)), sedacky = (H.sedacky = new Tuhe(veci, 'sedackaP', 14)); kridla.vyskaPod = S.vyska; scena.add(kridla.skup, sedacky.me); { const n0 = S.navic; S.zemKridla = (x, z) => { const n = n0(x, z, 99); return [S.vyskaB(x, z) + n + (n > .02 ? 0 : S.sneh(x, z)[0]), 0]; }; }
const expo = (H.expo = uniform(1)), bila = uniform(new THREE.Vector3(1, 1, 1));
/** Cas: den v roce a hodina. Prepocita oblohu, svetlo i stiny. */
const cas = (H.cas = (hod, den = 46) => { H.hod = hod; H.den = den; let s = smerSlunce(den, hod); const noc = s.y < -.068; if (noc) { const a = (hod - 20.5) * .26 + .35; s = new THREE.Vector3(-Math.sin(a) * .80, .60, Math.cos(a) * .80).normalize(); } U.noc.value = noc ? 1 : 0; lide.noc = noc; atm.spocti(s); nastavSvetlo(atm, U.zatazeno.value); stiny.spocti(); H.noc = noc ? 1 : Math.max(0, Math.min(1, (.09 - s.y) / .10)); U.zima.value.x = .10 + .10 * Math.max(0, Math.min(1, (hod - 9) / 7)); bila.value.copy(atm.bila); expo.value = .585 / Math.max(.02, atm.jas) ** .88 * cislo('ev', 1); if (noc) { expo.value *= .20; bila.value.x *= .74; bila.value.y *= .90; bila.value.z *= 1.18; } H.ex0 = expo.value; H.atm = atm; });
/** Celovky: navstevnik podle prepinace, v noci i nejblizsi jezdci kolem. */
const svetla = () => { const L = [], w = 1.35 / expo.value * (.06 + .94 * H.noc), c = ovl.svetlo?.(); if (c) L.push({ ...c, w, c: .72 }); if (H.noc > .9) for (const p of lide.lampy ?? []) if (L.length < 5) L.push({ ...p, w: w * .8, c: .74 }); U.lampy.value = (H.noc > .9 ? 2 : 0) + (c ? .5 : 0); nastavCelovky(L); };
/** Oko si zvyka: v hustem lese se obraz pomalu zesvetli. */
let zvyk = 1; const expozice = (dt) => { const p = kam.position, i = Math.max(0, Math.min(2047, ((p.x + 2560) / 2.5) | 0)), j = Math.max(0, Math.min(2047, ((p.z + 2560) / 2.5) | 0)), nad = p.y - S.vyska(p.x, p.z), v = Math.max(Math.abs(p.x), Math.abs(p.z)) < 2550 ? S.mpix[(j * 2048 + i) * 4 + 2] / 255 * Math.max(0, 1 - nad / 14) : 0, c = (1 + .85 * v) * (1 + .55 * (ovl.rezim === 'padak' ? ovl.letani.L.mrak ?? 0 : 0)); zvyk = strih > 0 ? c : zvyk + (c - zvyk) * (1 - Math.exp(-dt * .9)); expo.value = H.ex0 * (1 + .55 * U.zatazeno.value) * zvyk; U.zima.value.w = H.noc * (.42 + .20 * U.noc.value) / expo.value; };
cas(cislo('hod', 9.6), cislo('den', 46));
// obraz: scena v HDR s vyhlazenim, zare, filmove barvy
const ton = wgslFn(/* wgsl */`
fn filmTon(t: texture_2d<f32>, sm: sampler, b: vec4f, e: f32, uv: vec2f, wb: vec3f, ry: texture_2d<f32>, mb: f32) -> vec4f {
  let r = 1. / vec2f(textureDimensions(t)); let c0 = textureSampleLevel(t, sm, uv, 0.).rgb; var ve = textureLoad(ry, vec2i(uv * vec2f(textureDimensions(ry))), 0).xy * vec2f(.5, -.5) * mb; let vl = length(ve); ve *= min(1., .028 / max(vl, 1e-6)); let k = e * wb; let n1 = textureSampleLevel(t, sm, uv + vec2f(0., -r.y), 0.).rgb; let n2 = textureSampleLevel(t, sm, uv + vec2f(-r.x, 0.), 0.).rgb; let n3 = textureSampleLevel(t, sm, uv + vec2f(r.x, 0.), 0.).rgb; let n4 = textureSampleLevel(t, sm, uv + vec2f(0., r.y), 0.).rgb;
  let L = vec3f(.2126, .7152, .0722); let l0 = log2(dot(c0, L) + .004); let la = (log2(dot(n1, L) + .004) + log2(dot(n2, L) + .004) + log2(dot(n3, L) + .004) + log2(dot(n4, L) + .004)) * .25; var c = c0 * exp2(clamp((l0 - la) * .85, -.35, .35)); if (vl > r.x * 1.2) { var s = c; var w = 1.; let ji = fract(52.9829189 * fract(dot(uv / r, vec2f(.06711056, .00583715)))); for (var i = 0; i < 9; i++) { let o = ((f32(i) + ji) / 9. - .5) * ve; let q = clamp(uv + o, vec2f(.001), vec2f(.999)); let vs = length(textureLoad(ry, vec2i(q * vec2f(textureDimensions(ry))), 0).xy * vec2f(.5, -.5) * mb); let g = clamp(vs / vl, 0., 1.); s += min(textureSampleLevel(t, sm, q, 0.).rgb, vec3f(60.)) * g; w += g; } c = s / w; } c = (c + b.rgb) * k; let v = uv - .5; c *= 1. - dot(v, v) * .42;
  c *= .80; let y0 = dot(c, L); let y1 = (y0 * (2.51 * y0 + .03)) / (y0 * (2.43 * y0 + .59) + .14); let ka = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); var kb = c * y1 / max(y0, 1e-5); let mx = max(kb.r, max(kb.g, kb.b)); if (mx > .98) { kb = mix(vec3f(y1), kb, (.98 - min(y1, .97)) / (mx - min(y1, .97))); } c = mix(ka, kb, .62); let zl = max(0., c.g - max(c.r, c.b)); let ty = max(0., min(c.g, c.b) - c.r); c.g -= zl * .62 + ty * .13; let l = dot(c, L); c = mix(vec3f(l), c, 1.05); c = clamp(c, vec3f(0.), vec3f(1.)); c = mix(c, c * c * (3. - 2. * c), .34); return vec4f(select(1.055 * pow(c, vec3f(1. / 2.4)) - .055, c * 12.92, c < vec3f(.0031308)), 1.); }`);
const zastin = wgslFn(/* wgsl */`
fn zastineni(c: vec4f, a: vec4f, d: f32, e: f32, n: f32, f: f32) -> vec4f { let z = n * f / max(1e-6, n + d * (f - n)); let l = dot(c.rgb, vec3f(.2126, .7152, .0722)) * e; let k = mix(a.r, 1., clamp(l * 1.1 - .1, 0., .8)); return vec4f(c.rgb * mix(vec3f(1.), mix(vec3f(k), vec3f(k * .92 + .08, k * .96 + .04, k), .5), (1. - smoothstep(120., 420., z)) * select(1., 0., d <= 0.)), c.a); }`);
const obraz = new THREE.RenderPipeline(R), sp0 = pass(scena, kam, { samples: REZIM.taa ? 0 : 4 }); let sp = sp0;
if (REZIM.taa) { const vy = mrt({ output, velocity: rychlost() }); vy.setBlendMode('velocity', new THREE.BlendMode(THREE.MaterialBlending)); /* pruhledne veci (vlocky, prasan, sklo) nechaji v mape pohyb toho za nimi */ sp0.setMRT(vy); const hl = sp0.getTextureNode('depth'); let a = vec4(1); if (!LEH) { a = H.ao = ao(hl, null, kam); a.resolutionScale = .5; a.radius.value = 1.6; a.thickness.value = 2; a.scale.value = 1.25; a.distanceExponent.value = 1.4; a.useTemporalFiltering = true; } H.taa = sp = traa(mlha(mrakyPred(zastin({ c: sp0.getTextureNode('output'), a, d: hl.r, e: expo, n: float(kam.near), f: float(kam.far) }), hl.r, mraky, MLHA), hl.r, mraky.tvar, atm.textura), hl, sp0.getTextureNode('velocity'), kam); }
const spT = sp.getTextureNode ? sp.getTextureNode('output') : sp; const bl = bloom(sp, .10, .55, 14); obraz.outputColorTransform = false; const rozmaz = uniform(0), ry = REZIM.taa ? sp0.getTextureNode('velocity') : texture(new THREE.DataTexture(new Float32Array(4), 1, 1, THREE.RGBAFormat, THREE.FloatType)); H.obraz = obraz; H.ry = ry; obraz.outputNode = ton({ t: spT, sm: sampler(spT), b: bl, e: expo, uv: screenUV, wb: bila, ry, mb: rozmaz });
// kamera z adresy: ?kam=x,y,z,kam x,y,z (y = metry nad terenem, kdyz zacina +)
const misto = (H.misto = (a) => { const [x, y, z, tx, ty, tz] = a; kam.position.set(x, y < 400 ? S.vyska(x, z) + y : y, z); mraky.strih(); strih = 2; kam.lookAt(tx, ty < 400 ? S.vyska(tx, tz) + ty : ty, tz); kam.updateMatrixWorld(); H.ovl?.zKamery(); });
misto(Q.has('kam') ? Q.get('kam').split(',').map(Number) : [-300, 60, 300, 500, 10, 1300]);
addEventListener('resize', () => { kam.aspect = innerWidth / innerHeight; kam.updateProjectionMatrix(); R.setPixelRatio(strop() * podil); R.setSize(innerWidth, innerHeight); });
const ovl = (H.ovl = new Ovladani({ kam, S, les, stopy, ploty, prvky, ruce, lan, lide, veci, scena, cas, pocasi, mraky, strih: () => { mraky.strih(); strih = 2; }, H, test: Q.has('kam') || Q.has('test') }));
const letci = (H.letci = new Letci({ S, V: vzduch, lide, kridla, sedacky, veci, letani: ovl.letani, H })); scena.add(letci.skup); ovl.letani.uvolni = () => letci.uvolniRampu(); ovl.letani.ostatni = () => (letci.zive ?? []).filter((L) => Math.hypot(L.p[0] - ovl.letani.L.p[0], L.p[2] - ovl.letani.L.p[2]) < 520).map((L) => [L.p[0], L.p[2], L.p[1], L.v[1]]);
/** Tempo a ostrost hlida tempo.js. Nova velikost obrazu se nasadi az pri vetsim rozdilu, at se obraz porad neprestavuje. */
const tempo = pilot(E, LEH), mer = new THREE.GPUTimer(R); let otocka = 0, zmena = 0, meri = false; const ostrost = (t) => { H.rozliseni = +podil.toFixed(2); const r = E.scale / podil; if (r > .93 && r < 1.07 && !(E.scale >= E.max && podil < E.max) || t - zmena < (r < .8 ? 250 : 900)) return; podil = E.scale; zmena = t; R.setPixelRatio(strop() * podil); R.setSize(innerWidth, innerHeight); mraky.strih(); strih = 2; };
{ const c = []; const f = (t) => { c.push(t); if (c.length < 40) return requestAnimationFrame(f); const d = c.slice(1).map((v, k) => v - c[k]).sort((a, b) => a - b); E.refresh = Math.min(34, Math.max(4, d[d.length >> 2])); if (!LEH && E.refresh < 10) E.min = .8; /* rychly displej: radsi 72 ostrych snimku nez 144 rozmazanych */ tempo.pace(); }; requestAnimationFrame(f); }
/** Co se nahralo na grafickou kartu, v pameti stranky uz nemusi byt. */
const uvolni = () => { for (const x of [S.nor, S.trat, S.les1, teren.pov, teren.sto]) if (x?.image?.data) x.image.data = null; S.domyMaska = null; };
const vid = (H.vid = new Viditelnost(S)); for (const k of les.kusy) vid.pridej(k.x, k.z, k.s / 2, k.vrch, (v) => (k.m.visible = v)); for (const k of veci.kusy) if (k.box) vid.pridej((k.box.min.x + k.box.max.x) / 2, (k.box.min.z + k.box.max.z) / 2, Math.max(k.box.max.x - k.box.min.x, k.box.max.z - k.box.min.z) / 2, k.box.max.y, (v) => (k.pryc = !v));
/** Vsechno, co se muze kdy ukazat, se pro grafickou kartu prelozi uz pri nacitani, at se pri prepnuti rezimu obraz nezasekne. */
stav('Chystám obraz', .95); { const t = performance.now(), sk = []; scena.traverse((o) => { if (!o.visible) { sk.push(o); o.visible = true; } if (o.isMesh && o.frustumCulled) { sk.push({ set visible(v) { o.frustumCulled = true; } }); o.frustumCulled = false; } }); await sp0.compileAsync(R); for (const o of sk) o.visible = false; H.preklad = Math.round(performance.now() - t); }
let t0 = performance.now(), n = 0, tf = t0; const kroky = (H.kroky = []);
R.setAnimationLoop((t) => { if (H.rucne ? !H.dalsi : ++otocka % E.div) return; H.dalsi = false; /* H.rucne = delka snimku pri nataceni videa po snimcich; E.div = kazdy kolikaty snimek displeje se kresli */ const ms = t - t0; const dt = (H.rucne ?? Math.min(.1, (t - t0) / 1000)) * (H.zpomal ?? 1); t0 = t; H.snimku = (H.snimku ?? 0) + 1; U.cas.value += dt; if (H.stop) return; vzduch.krok(dt, atm.slunce.y, U.zatazeno.value * .9 + U.noc.value); U.mraky.value.x -= dt * vzduch.V[0] * 1.5; U.mraky.value.y -= dt * vzduch.V[1] * 1.5; U.vitr.value.lerp({ x: vzduch.vx, y: vzduch.vz }, Math.min(1, dt)); letiste.krok(vzduch); vesnice.krok(kam, R.domElement.height); if (H.snimku % 40 === 0) { const q = ovl.rezim === 'padak' ? ovl.letani.L.p : [kam.position.x, 0, kam.position.z]; vzduch.podMraky(KUPY, U.mraky.value, q[0], q[2]); } sedacky.zacni(); for (const k of kroky) k(dt); ovl.krok(dt); kam.updateMatrixWorld(); letci.krok(dt, kam); kridla.krok(kam, R.domElement.height, S.zemKridla, MLHA.v.value.w > .02 || kam.position.y > U.mraky.value.w - 60); sedacky.hotovo(); expozice(dt); U.pkam.value.copy(U.kam.value); U.kam.value.copy(kam.position); U.pvp.value.copy(U.vp.value); U.vp.value.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse); MLHA.ip.value.copy(U.vp.value).invert(); kam.getWorldDirection(MLHA.vp.value); R.getDrawingBufferSize(MLHA.res.value); MLHA.near.value = kam.near; svetla(); U.sn.value = (U.sn.value + 1) % 64; if (strih > 0) { strih--; U.pvp.value.copy(U.vp.value); U.pkam.value.copy(kam.position); } vid.krok(kam, strih > 0); obloha.krok(kam); teren.krok(kam); les.sx = sb.stred.x || kam.position.x; les.sz = sb.stred.z || kam.position.z; les.krok(kam); lan.krok(dt, kam, R.domElement.height); veci.krok(kam); lide.krok(dt, kam); if (ovl.ja) lide.stopy.push(...ovl.stopa()); stopy.krok(lide.stopy, dt, S); pocasi.krok(dt); ploty.vitr(pocasi.vitr.value.x, pocasi.vitr.value.y); const mz = !meri && E.frame % 6 === 0; if (mz) { meri = true; mer.begin(); } sb.krok(kam, atm.slunce, U.sn.value, strih > 0); mraky.krok(kam); rozmaz.value = strih > 0 ? 0 : (ovl.rezim === 'lyze' ? .48 : .30) / 60 * (H.zpomal ?? 1) / Math.max(dt, .002); obraz.render(); if (mz) mer.end().then((v) => { meri = false; if (v?.delta) E.gpu = E.gpu ? E.gpu * .7 + v.delta * .3 : v.delta; }, () => {}); E.frame++; if (!H.rucne && !document.hidden && H.hotovo) { tempo.tick(ms, t); ostrost(t); } if (++n >= 30) { H.fps = n / ((t - tf) / 1000); tf = t; n = 0; } if (!H.hotovo && ++H.sn === 4) (R.backend.device?.queue.onSubmittedWorkDone() ?? Promise.resolve()).then(() => { H.hotovo = true; uvolni(); $('#start').classList.add('pryc'); }); });
H.sn = 0; stav('', 1);
