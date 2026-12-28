/** Spolecne promenne vsech materialu a kousky WGSL: vysky, stiny, svetlo ze sesti stran, opar. */
import * as THREE from 'three/webgpu';
import { uniform, wgsl, wgslFn, positionWorld, mrt, vec4 } from 'three/tsl';
import { LEHKE } from './kvalita.js';
/** Kvalita obrazu: taa = vyhlazovani v case a zastineni, jinak MSAA (slabsi stroje). */
const dotaz = new URLSearchParams(location.search);
/** lehky = telefon a tablet: mensi textury, kratsi dohled plnych modelu, mene stromu zblizka */
export const REZIM = { taa: dotaz.get('taa') !== '0', lehky: LEHKE };
/** Velikost jedne mapy ostrych stinu (bodu). */
export const STIN_N = REZIM.lehky ? 1024 : 2048;
export const U = {
  slunce: uniform(new THREE.Vector3(0, 1, 0)), barva: uniform(new THREE.Vector3(1, 1, 1)), kam: uniform(new THREE.Vector3()), cas: uniform(0), /** vitr pri zemi, kam fouka (x, z v m/s) */ vitr: uniform(new THREE.Vector2(1.6, -2.8)), /** poradi snimku pro casove rozptyleni */ sn: uniform(0), /** pohled ted a v minulem snimku (bez chveni) */ vp: uniform(new THREE.Matrix4()), pvp: uniform(new THREE.Matrix4()), pkam: uniform(new THREE.Vector3()),
  /** x hustota zakalu u zeme, y jeho vyska (m), z mlha v udoli, w jeji hladina (m n. m.) */ opar: uniform(new THREE.Vector4(1, 1200, 0, 640)),
  /** xy posun mraku, z pokryti 0-1, w zaklad mraku (m n. m.) */ mraky: uniform(new THREE.Vector4(0, 0, .45, 2020)),
  /** primé svetlo ve vysce: spodek a vrch kupovitych mraku, beranky, rasy (u nizkeho slunce sviti jinak nez dole) */ mrS: uniform(new THREE.Vector3(1, 1, 1)), mrV: uniform(new THREE.Vector3(1, 1, 1)), vy1: uniform(new THREE.Vector3(1, 1, 1)), vy2: uniform(new THREE.Vector3(1, 1, 1)),
  /** zivot mraku: kazdy roste a rozpada se ve svem taktu (kosinus a sinus dvou period) */ mrZ: uniform(new THREE.Vector4(1, 0, 1, 0)), /** xy o kolik se vrch mraku naklani po vetru */ mrT: uniform(new THREE.Vector4(.12, -.22, 0, 0)), /** x sila mesicniho svetla (pro mesic a hvezdy), y 1 = na obloze je slunce, z beranky 0-1, w rasy 0-1 */ nebe: uniform(new THREE.Vector4(1, 1, .3, .5)),
  /** 0 jasno, 1 zatazeno (kolik ubyva slunce) */ zatazeno: uniform(0), /** sediva obloha bez tvaru 0-1 */ seda: uniform(0), /** celovky: 1 sviti jen navstevnikovi, 2 vsem */ lampy: uniform(0), /** 1 = noc: misto slunce mesic, na obloze hvezdy */ noc: uniform(0), /** koho kamera sleduje: vetve mezi nim a kamerou se rozplynou (w = polomer pruhledu, 0 vypnuto) */ hrac: uniform(new THREE.Vector4(0, 0, 0, 0)), /** padak ve vzduchu: stred kridla a polovina rozpeti (0 = zadny), osa kridla; vrha stin na mlhu a mraky */ kst: uniform(new THREE.Vector4(0, 0, 0, 0)), kos: uniform(new THREE.Vector3(1, 0, 0)),
  /** stredy okruhu terenu: xy stredni (15,36 km), zw daleky (40,96 km) */ okr: uniform(new THREE.Vector4(0, 0, 0, 0)), /** silnice: x snih 0-1, y mokro 0-1, z led 0-1, w vyska snehoveho valu */ cesta: uniform(new THREE.Vector4(.2, .15, .1, 1)),
  /** x 1 / expozice (svetlo, ktere ma na obrazovce porad stejny jas), y totez pro zare kolem svetel */ jas: uniform(new THREE.Vector2(1, 1)), /** scena se kresli mensi a z vice snimku se slozi ostra: textury se proto berou o tolik jemnejsi (1 = plna velikost) */ mip: uniform(1), /** barva koure od pneumatik */ kour: uniform(new THREE.Vector3(.80, .81, .83)),
  /** x opotrebeni sjezdovek 0-1, y namraza na stromech, z snih na stromech, w rozsviceno */ zima: uniform(new THREE.Vector4(.6, 1, .8, 0)),
};
/** Texture se svetlem ze sesti stran (+x -x +y -y +z -z), za nim az pet celovek: poloha + sila, smer + kosinus kuzele. */
export const kostkaTex = new THREE.DataTexture(new Float32Array(64), 16, 1, THREE.RGBAFormat, THREE.FloatType);
/** Celovky (nejvys pet): L = [{ x, y, z, w sila, dx, dy, dz, c kosinus kuzele }]. */
export const nastavCelovky = (L) => { const d = kostkaTex.image.data; for (let i = 0; i < 5; i++) { const l = L[i], o = (6 + i * 2) * 4; if (l) d.set([l.x, l.y, l.z, l.w, l.dx, l.dy, l.dz, l.c], o); else d[o + 3] = 0; } kostkaTex.needsUpdate = true; };
/** z = zatazeno 0-1: obloha je seda a svetlo mekke ze vsech stran. */
export const nastavSvetlo = (A, z = 0) => { U.slunce.value.copy(A.slunce); U.barva.value.copy(A.barva).multiplyScalar(1 - .82 * z); [U.mrS, U.mrV, U.vy1, U.vy2].forEach((u, i) => u.value.copy(A.vysky[i]).multiplyScalar(1 - .55 * z)); const l = (v) => v.x * .2126 + v.y * .7152 + v.z * .0722, h = l(A.kostka[2]) + (l(A.barva) * Math.max(0, A.slunce.y) / Math.PI) * .42; A.kostka.forEach((v, i) => { const g = h * [.72, .72, 1, .62, .72, .72][i]; kostkaTex.image.data.set([v.x + (g * .97 - v.x) * z, v.y + (g - v.y) * z, v.z + (g * 1.05 - v.z) * z, 1], i * 4); }); kostkaTex.needsUpdate = true; };
/** Stin mraku na zemi: ctverec 30,7 km, promitnuty podle slunce do vysky 900 m. */
export const STIN_MRAKU = new THREE.RenderTarget(768, 768, { type: THREE.UnsignedByteType, format: THREE.RedFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
/** Totez jako louka() ve WGSL. */
const h2f = new Float32Array(2), h2u = new Uint32Array(h2f.buffer), h21 = (x, y) => { h2f[0] = x + 0; h2f[1] = y + 0; const I = Math.imul, A = 1664525; let a = (I(h2u[0], A) + 1013904223) | 0, b = (I(h2u[1], A) + 1013904223) | 0; a = (a + I(b, A)) | 0; b = (b + I(a, A)) | 0; a ^= a >>> 16; b ^= b >>> 16; a = (a + I(b, A)) | 0; b = (b + I(a, A)) | 0; a ^= a >>> 16; return (a >>> 8) / 16777216; }, s2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (h21(i, j) * (1 - u) + h21(i + 1, j) * u) * (1 - v) + (h21(i, j + 1) * (1 - u) + h21(i + 1, j + 1) * u) * v; };
export const louka = (x, z) => { const X = x + 2629, Z = z - 1035; if (X * X + Z * Z > 3600) return 0; const a = Math.abs(-X * .9982 - Z * .06) - 40, b = Math.abs(-X * .06 + Z * .9982) - 16, e = Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0), t = Math.max(0, Math.min(1, (e + (s2(x * .21, z * .21) - .5) * 5 + 3) / 7)); return 1 - t * t * (3 - 2 * t); };
/** Neplatne cislo (NaN, nekonecno) nahradi hodnotou v. Pozna se podle bitu: karty Apple s neplatnymi cisly nepocitaji a obycejne porovnani tam nefunguje. */
export const zdrave = wgslFn('fn zdrave(c: vec4f, v: vec4f) -> vec4f { return select(c, v, any((bitcast<vec4u>(c) & vec4u(0x7f800000u)) == vec4u(0x7f800000u))); }');
export const L1 = 5120, L2 = 15360, L3 = 40960;
export const SPOL = wgsl(/* wgsl */`
const PI: f32 = 3.14159265;
fn hash21(p: vec2f) -> f32 { var v = bitcast<vec2u>(p + vec2f(0.)); v = v * 1664525u + 1013904223u; v.x += v.y * 1664525u; v.y += v.x * 1664525u; v = v ^ (v >> vec2u(16u)); v.x += v.y * 1664525u; v.y += v.x * 1664525u; v = v ^ (v >> vec2u(16u)); return f32(v.x >> 8u) / 16777216.; }
fn hash22(p: vec2f) -> vec2f { let n = hash21(p); return vec2f(n, hash21(p + n + 17.13)); }
fn sum2(p: vec2f) -> f32 { let i = floor(p); let f = fract(p); let u = f * f * (3. - 2. * f); return mix(mix(hash21(i), hash21(i + vec2f(1., 0.)), u.x), mix(hash21(i + vec2f(0., 1.)), hash21(i + vec2f(1., 1.)), u.x), u.y); }
fn fbm2(p0: vec2f, n: i32) -> f32 { var p = p0; var a = .5; var s = 0.; for (var i = 0; i < n; i++) { s += a * sum2(p); p = mat2x2f(1.6, 1.2, -1.2, 1.6) * p + 7.7; a *= .5; } return s; }
fn bil(t: texture_2d<f32>, q: vec2f) -> f32 { let n = vec2i(textureDimensions(t)); let p = q * vec2f(n) - .5; let i = vec2i(floor(p)); let f = fract(p); let m = n - 1; let z = vec2i(0);
  let a = textureLoad(t, clamp(i, z, m), 0).r; let b = textureLoad(t, clamp(i + vec2i(1, 0), z, m), 0).r; let c = textureLoad(t, clamp(i + vec2i(0, 1), z, m), 0).r; let d = textureLoad(t, clamp(i + vec2i(1, 1), z, m), 0).r; return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
fn bsp(t: texture_2d<f32>, q: vec2f) -> f32 { let n = vec2i(textureDimensions(t)); let p = q * vec2f(n) - .5; let i = vec2i(floor(p)); let f = fract(p); let g = 1. - f; let m = n - 1; let z = vec2i(0);
  let w0 = g * g * g / 6.; let w1 = (4. - 3. * f * f * (2. - f)) / 6.; let w2 = (4. - 3. * g * g * (2. - g)) / 6.; let w3 = f * f * f / 6.; let wx = vec4f(w0.x, w1.x, w2.x, w3.x); let wy = vec4f(w0.y, w1.y, w2.y, w3.y);
  var s = 0.; for (var y = 0; y < 4; y++) { for (var x = 0; x < 4; x++) { s += wx[x] * wy[y] * textureLoad(t, clamp(i + vec2i(x - 1, y - 1), z, m), 0).r; } } return s; }
/** Gloria: barevne krouzky na mraku a mlze kolem mista naproti slunci, kam pada stin toho, kdo se diva. r = jak daleko mrak je. */
fn gloria(d: vec3f, s: vec3f, r: f32) -> vec3f { let c = -dot(d, s); if (c < .93) { return vec3f(1.); } let x = acos(min(c, 1.)) * 57.2958 / vec3f(4.3, 3.6, 2.95); let a = (x - 1.) / .23; let b = (x - 2.) / .24; let e = (x - 3.) / .26; let g = .34 * exp(-x * x * 2.2) + .40 * exp(-a * a) + .17 * exp(-b * b) + .07 * exp(-e * e); return 1. + g * smoothstep(20., 110., r) * smoothstep(.02, .10, s.y); }
/** Stin padaku v mlze: k = stred kridla a pul rozpeti, o = osa kridla. S dalkou se rozmaze jako kazdy stin od slunce. */
fn stinKridla(p: vec3f, s: vec3f, k: vec4f, o: vec3f) -> f32 { if (k.w <= 0.) { return 1.; } let r = k.xyz - p; let l = dot(r, s); if (l <= 0.) { return 1.; } let q = r - s * l; let ox = o - s * dot(o, s); let u = clamp(dot(q, ox) / max(dot(ox, ox), .04), -k.w, k.w); let m = length(q - ox * u); let b = .35 + l * .0050; return 1. - (1. - smoothstep(.55, .9 + b * 2., m)) * 1.1 / (1.1 + b * .55); }
/** Za okrajem nejvetsi mapy krajina pokracuje zrcadlove. */
fn zrc(q: vec2f) -> vec2f { return 1. - abs(1. - (q - 2. * floor(q * .5))); }
fn stredV(t: texture_2d<f32>) -> vec2f { return vec2f(textureLoad(t, vec2i(0, 0), 0).r, textureLoad(t, vec2i(1, 0), 0).r); }
fn stredS(t: texture_2d<f32>) -> vec2f { return textureLoad(t, vec2i(0, 0), 0).rg; }
fn kraj(p: vec2f, l: f32, w: f32) -> f32 { return smoothstep(l * .5 - w, l * .5 - w * .15, max(abs(p.x), abs(p.y))); }
fn vyska(p: vec2f, t1: texture_2d<f32>, t2: texture_2d<f32>, t3: texture_2d<f32>, jemne: bool) -> f32 {
  let a = kraj(p, 5120., 60.); var h = 0.;
  if (a < 1.) { let q = p / 5120. + .5; if (jemne) { h = bsp(t1, q); } else { h = bil(t1, q); } }
  if (a > 0.) { let o2 = p - stredV(t2); let b = kraj(o2, 15360., 300.); var g = 0.; if (b < 1.) { let q = o2 / 15360. + .5; if (jemne) { g = bsp(t2, q); } else { g = bil(t2, q); } } if (b > 0.) { g = mix(g, bil(t3, zrc((p - stredV(t3)) / 40960. + .5)), b); } h = mix(h, g, a); }
  return h; }
/** Uslapana pristavaci louka: lezi tesne za okrajem podrobne mapy, proto se pocita vzorcem (0-1). */
fn louka(p: vec2f) -> f32 { let q = p - vec2f(-2629., 1035.); if (dot(q, q) > 3600.) { return 0.; } let d = vec2f(abs(-q.x * .9982 - q.y * .0600) - 40., abs(q.x * -.0600 + q.y * .9982) - 16.); let e = length(max(d, vec2f(0.))) + min(max(d.x, d.y), 0.); return 1. - smoothstep(-3., 4., e + (sum2(p * .21) - .5) * 5.); }
/** Prasan mimo sjezdovku a cesty (m nad upravenym snehem). pr.b = vyska polstaru, ma = maska sjezdovek a cest. */
fn prasan(q: vec2f, ma: texture_2d<f32>, pr: texture_2d<f32>, so: sampler, sk: sampler) -> f32 { return prasanE(q, ma, pr, so, sk).x; }
/** Totez a k tomu, jestli je bod na sjezdovce nebo ceste (0-1). */
fn prasanE(q: vec2f, ma: texture_2d<f32>, pr: texture_2d<f32>, so: sampler, sk: sampler) -> vec2f { let a = kraj(q, 5120., 60.); var m = vec2f(0.); if (a < 1.) { m = textureSampleLevel(ma, sk, q / 5120. + .5, 0.).rg * (1. - a); } m.r = max(m.r, louka(q)); let h = textureSampleLevel(pr, so, q / 51.2, 0.).b; let h2 = textureSampleLevel(pr, so, q.yx / 23.7 + .37, 0.).b; let e = max(smoothstep(.40, .60, m.r + (h2 - .45) * .34), smoothstep(.16, .40, m.g + (h2 - .45) * .2)); return vec2f((1. - e) * (.26 + .92 * h + .20 * h2) + e * (1. - e) * .30 * h2, e); }
fn okoli6(n: vec3f, a: texture_2d<f32>) -> vec3f { let q = n * n; return q.x * textureLoad(a, vec2i(select(1, 0, n.x > 0.), 0), 0).rgb + q.y * textureLoad(a, vec2i(select(3, 2, n.y > 0.), 0), 0).rgb + q.z * textureLoad(a, vec2i(select(5, 4, n.z > 0.), 0), 0).rgb; }
/** Svetlo celovek v bode p s kolmici n (n = 0: ze vsech stran stejne, pro vlocky a mlhu). */
fn celovky(p: vec3f, n: vec3f, a: texture_2d<f32>) -> vec3f { var o = 0.; for (var i = 0; i < 5; i++) { let q = textureLoad(a, vec2i(6 + i * 2, 0), 0); if (q.w <= 0.) { break; } let v = p - q.xyz; let l = length(v); if (l > 240.) { continue; } let d = v / max(l, .01); let b = textureLoad(a, vec2i(7 + i * 2, 0), 0); if (b.w > 1.5) { /* svetlomet auta: siroky pruh s ostrou horni hranou, dalkova (3) sviti uzce a daleko */ let ho = normalize(b.xz); let az = d.x * ho.y - d.z * ho.x; if (dot(d.xz, ho) < 0.) { continue; } let el = d.y - b.y; var k = (exp(-az * az * 7.) * .42 + exp(-az * az * 46.) * .72) * smoothstep(.034, -.010, el) * exp(-el * el * 16.) + .022; if (b.w > 2.5) { k += 1.9 * exp(-az * az * 60. - el * el * 130.); } let m = select(.30 + .70 * max(dot(n, -d), 0.), 1., dot(n, n) < .01); o += q.w * k * m / (1. + l * l * .0021) * smoothstep(240., 130., l); continue; } if (l > 95.) { continue; } let c = dot(d, b.xyz); let k = smoothstep(b.w, mix(b.w, 1., .7), c) * .62 + pow(smoothstep(.90, 1., c), 2.) * .75; let m = select(.22 + .78 * max(dot(n, -d), 0.), 1., dot(n, n) < .01); o += q.w * k * m / (1. + l * l * .012) * smoothstep(95., 45., l); } return vec3f(1., .93, .80) * o; }
fn oblohaUV(d: vec3f, s: vec3f) -> vec2f { let el = asin(clamp(d.y, -1., 1.)); let a = normalize(d.xz + vec2f(1e-5, 0.)); let b = normalize(s.xz + vec2f(1e-5, 0.)); return vec2f(acos(clamp(dot(a, b), -1., 1.)) / PI, .5 + .5 * sign(el) * sqrt(abs(el) / (PI * .5))); }
/** Kolik slunce projde: vyska stinu nad terenem (r) a vzdalenost prekazky (g) spocitana predem. y = vyska bodu nad morem, h = teren pod nim. */
fn stinSlunce(p: vec3f, h: f32, s1: texture_2d<f32>, s2: texture_2d<f32>, s3: texture_2d<f32>, sm: sampler) -> f32 {
  let a = kraj(p.xz, 5120., 60.); var v = vec2f(0.);
  if (a < 1.) { v = textureSampleLevel(s1, sm, p.xz / 5120. + .5, 0.).rg; } if (a > 0.) { let o2 = p.xz - stredS(s2); let b = kraj(o2, 15360., 300.); var w = textureSampleLevel(s2, sm, o2 / 15360. + .5, 0.).rg; if (b > 0.) { w = mix(w, textureSampleLevel(s3, sm, zrc((p.xz - stredS(s3)) / 40960. + .5), 0.).rg, b); } v = mix(v, w, a); }
  let r = .5 + v.g * .006; return smoothstep(-r, r, p.y - h - v.r); }
/** Stin na danem miste: do 16 a 85 m z map stinu a jen terenu, dal z vysek vseho. nb = mapy nad sebou, nm = pohled slunce (4. radek: posun a polomer blizsi mapy), nq viz SB.q. */
fn stinVse(p: vec3f, n: vec3f, h: f32, s: vec3f, s1: texture_2d<f32>, s2: texture_2d<f32>, s3: texture_2d<f32>, sm: sampler, nb: texture_2d<f32>, nm: mat4x4f, nq: vec4f) -> f32 {
  let far_ = stinSlunce(p, h, s1, s2, s3, sm); if (nq.w < .5) { return far_; } let q0 = (nm * vec4f(p, 1.)).xy; let of2 = vec2f(nm[0].w, nm[1].w); let R2 = nm[2].w; let sm_ = nq.y; let te = max(abs(q0.x - of2.x), abs(q0.y - of2.y)) < R2 - .5 - 2.5 * sm_; let tx = select(nq.x, R2 / ${STIN_N / 2}., te);
  let q = (nm * vec4f(p + n * tx * select(1.4, 1.9, te), 1.)).xyz; let m = max(abs(q.x), abs(q.y)); if (m > nq.z - 1.) { return far_; } let v = textureSampleLevel(s1, sm, p.xz / 5120. + .5, 0.).ba; let r0 = .5 + v.g * .006; let ter = smoothstep(-r0, r0, p.y - h - v.r);
  let z = -q.z - select(.05, .018, te); let k = select(q.xy, q.xy - of2, te); let c = vec2f(k.x, -k.y) / tx + vec2f(${STIN_N / 2}., select(${STIN_N / 2}., ${STIN_N * 1.5}., te)); let hl = select(9., 30., te) * ${(STIN_N / 2048).toFixed(1)}; let n1 = select(5, 8, nq.w > .9); let n2 = select(6, 12, nq.w > .9); var blk = 0.; var bn = 0.; for (var i = 0; i < n1; i++) { let a = f32(i) * 2.399963 + sm_ * 6.2832; let r = sqrt((f32(i) + .5) / f32(n1)) * hl; let d = textureLoad(nb, vec2i(c + vec2f(cos(a), sin(a)) * r), 0).r; if (d < z && d > 10.) { blk += z - d; bn += 1.; } } if (bn < .5) { return mix(ter, far_, smoothstep(nq.z * .82, nq.z - 1.5, m)); }
  let w = clamp((blk / bn) * .0100 / tx, select(.9, 1.2, te), select(8., 28., te) * ${(STIN_N / 2048).toFixed(1)}); var l = 0.; for (var i = 0; i < n2; i++) { let a = f32(i) * 2.399963 + sm_ * 6.2832 + 1.7; let r = sqrt((f32(i) + .5) / f32(n2)) * w; let d = textureLoad(nb, vec2i(c + vec2f(cos(a), sin(a)) * r), 0).r; l += select(1., 0., d < z && d > 10.); }
  return mix(l / f32(n2) * ter, far_, smoothstep(nq.z * .82, nq.z - 1.5, m)); }
fn stinMraku(p: vec3f, s: vec3f, ms: texture_2d<f32>, sm: sampler) -> f32 { return textureSampleLevel(ms, sm, zrc((p.xz + s.xz * ((900. - p.y) / max(s.y, .10))) / 30720. + .5), 0.).r; }
/** Vzdusna perspektiva: rozptyl po draze k bodu, barva z textury oblohy tesne nad obzorem. */
fn opar(c: vec3f, p: vec3f, cam: vec3f, s: vec3f, o: vec4f, sky: texture_2d<f32>, sm: sampler) -> vec3f {
  let v = p - cam; let l = length(v); let d = v / max(l, .001); let dy = v.y; let kR = dy / 8000.; let kM = dy / o.y;
  let eR = exp(-cam.y / 8000.) * select((1. - exp(-kR)) / kR, 1., abs(kR) < 1e-3); let eM = exp(-(cam.y - 500.) / o.y) * select((1. - exp(-kM)) / kM, 1., abs(kM) < 1e-3);
  var tau = l * (vec3f(5.8e-6, 13.6e-6, 33.1e-6) * eR + vec3f(1.5e-5, 1.6e-5, 1.7e-5) * o.x * eM) + 2.6 * smoothstep(13500., 21500., l); 
  var m = 0.; if (o.z > 0.) { let a = clamp((o.w - cam.y) / 90., -8., 3.); let b = clamp((o.w - p.y) / 90., -8., 3.); m = l * .0011 * o.z * select((exp(a) - exp(b)) / (a - b), exp(a), abs(a - b) < .02); }
  let uv = oblohaUV(normalize(vec3f(d.x, max(d.y, .0) + .035, d.z)), s); let zt = clamp((o.x - 2.) / 6., 0., 1.); var L = textureSampleLevel(sky, sm, uv, 0.).rgb; L = mix(L, vec3f(dot(L, vec3f(.21, .72, .07))) * vec3f(.74, .77, .82), zt * .92); let T = exp(-tau - m); return c * T + L * (1. - T); }
fn ggx(n: vec3f, v: vec3f, l: vec3f, r: f32, f0: f32) -> f32 { let h = normalize(v + l); let a = r * r; let nh = max(dot(n, h), 0.); let nl = max(dot(n, l), 0.); let nv = max(dot(n, v), .02); let d = nh * nh * (a * a - 1.) + 1.; let D = a * a / (PI * d * d); let k = (r + 1.) * (r + 1.) / 8.; let G = 1. / ((nl * (1. - k) + k) * (nv * (1. - k) + k) * 4.); let F = f0 + (1. - f0) * pow(1. - max(dot(v, h), 0.), 5.); return D * G * F * nl; }
`);
/** Pruhledny material: do mapy pohybu nic nezapise, zustane pohyb toho, co je za nim. */
export const bezPohybu = (m) => { if (REZIM.taa) m.mrtNode = mrt({ velocity: vec4(0, 0, 0, 0) }); return m; };
/** Pohyb bodu na obrazovce od minuleho snimku (svet stoji, hybe se kamera). minule = kde bod byl. z = o kolik se vec sama vzdalila, aby se stary obraz nezahodil u veci, ktere jedou s kamerou. */
const pohyb = wgslFn('fn pohybBodu(a: vec3f, b: vec3f, m: mat4x4f, n: mat4x4f) -> vec4f { let p = m * vec4f(a, 1.); let q = n * vec4f(b, 1.); let e = b - a; return vec4f(p.xy / p.w - q.xy / q.w, -(m[0].w * e.x + m[1].w * e.y + m[2].w * e.z), 1.); }'), pohybT = wgslFn('fn pohybTelesa(l: vec3f, m: vec3f, A: mat4x4f, B: mat4x4f, C: mat4x4f) -> vec4f { let p = A * vec4f(l, 1.); let q = B * vec4f(m, 1.); let r = C * vec4f(m, 1.); return vec4f(p.xy / p.w - q.xy / q.w, p.w - r.w, 1.); }');
export const rychlost = (minule = positionWorld) => pohyb({ a: positionWorld, b: minule, m: U.vp, n: U.pvp });
/** Totez pro tuhe teleso s matici matrixWorld a minulou v userData.mp; nasobi se na procesoru, takze to sedi i 18 km od stredu sveta. l = bod v osach telesa, m = kde v nich byl minule (kdyz se hybe i v nich). */
const nas = (k, f) => uniform(new THREE.Matrix4()).onObjectUpdate(({ object: o }) => (o.userData[k] ??= new THREE.Matrix4()).multiplyMatrices(...f(o)));
export const rychlostTelesa = (l, m = l) => pohybT({ l, m, A: nas('mA', (o) => [U.vp.value, o.matrixWorld]), B: nas('mB', (o) => [U.pvp.value, o.userData.mp]), C: nas('mC', (o) => [U.vp.value, o.userData.mp]) });
