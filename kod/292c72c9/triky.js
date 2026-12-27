/** Triky ve vzduchu: otocky, salta, corky a grabby. Tady je, jak se telo toci, kolik to vynese a jak se to jmenuje. Kreslene vzory cte vzory.js.
 *  Uhly v radianech: spin + doleva, salto + dopredu (backflip je zaporny), kork = o kolik je telo vyklonene z osy. */
const PI = Math.PI, cl = (a, b, c) => Math.max(b, Math.min(c, a)), hl = (t) => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); }, ex = (a, b, dt, r) => a + (b - a) * (1 - Math.exp(-dt * r));
/** Nejrychlejsi otaceni (rad/s): kolem svisle osy a pres hlavu. */
export const WS = 14.2, WF = 8.4;
export const GRABY = [
  { kl: '', ruka: 1, jm: ['Safety', 'Indy', 'Safety'] }, { kl: 'l', ruka: 0, jm: ['Mute', 'Melon', 'Mute'] }, { kl: 'r', ruka: 1, jm: ['Mute', 'Stalefish', 'Mute'] }, { kl: 'd', ruka: 1, jm: ['Tail', 'Tail', 'Tail'] }, { kl: 'u', ruka: 0, jm: ['Nose', 'Nose', 'Nose'] }];
/** Kolik casu trik potrebuje (s). */
export const potreba = (p) => Math.max(Math.abs(p.sp ?? 0) / (p.ko ? WS * .86 : WS * .82), Math.abs(p.fl ?? 0) / (p.sp ? WF * .92 : WF), .22);
/** Jmeno triku. o: sp stupne otocky, fl pocet salt (- vzad), ko pocet corku, grab jmeno, sw odraz pozpatku */
export function jmeno(o) {
  const n = ['', '', 'Double ', 'Triple ', 'Quad '], sp = Math.abs(o.sp), f = Math.abs(o.fl); let j = ''; if (o.ko) j = `${n[Math.min(4, o.ko)]}${o.ko > 1 ? 'cork' : 'Cork'} ${sp}`; else if (f) { const z = o.fl < 0 ? ['Backflip', 'Rodeo'] : ['Frontflip', 'Misty']; j = sp ? `${z[1]} ${sp + 360 * f}` : z[0]; if (f > 1) j = n[Math.min(4, f)] + j.toLowerCase(); } else if (sp) j = `${sp}`;
  if (o.grab) j = j ? `${j} ${o.grab}` : `${o.grab} grab`; if (o.sw && j) j = 'Switch ' + (/^\d/.test(j) ? j : j[0].toLowerCase() + j.slice(1)); return j; }
/** Zaklad bodu za trik. */
export function hodnota(o) { const sp = Math.abs(o.sp) / 180, f = Math.abs(o.fl); let b = sp ? 120 * sp ** 1.75 : 0; if (o.ko) b = b * 1.55 + 500 * o.ko ** 1.7; if (f) b += 900 * f ** 1.65 * (o.fl > 0 ? 1.12 : 1) + (sp ? 350 : 0); if (o.grab) b += 160 + 620 * Math.min(1.6, o.grabT ?? 0) + b * .15; if (o.sw) b *= 1.2; return Math.round(b / 10) * 10; }
/** Rizeni otaceni jezdce h (stav jizdy). Trik je bud nakresleny (cele otoceni se naplanuje), nebo se toci, dokud hrac drzi sipky, a po pusteni se dotoci.
 *  Kdyz uz do dopadu nezbyva cas na dalsi otacku, dotoci se sam: hrac voli trik podle velikosti skoku, ne podle setin. */
export class Triky {
  zacni(h) { Object.assign(h, { tr: null, dal: null, wS: 0, wF: 0, kork: 0, korkS: 1, korkC: 0, korkP: 0, graT: 0, gra: 0, grab: -1, sw0: h.sw, zam: 0, tuc: .30, pri: 0 }); }
  /** Nakresleny vzor: { sp, fl, ko } v radianech (sp + vlevo). Kdyz uz neco bezi, prida se za to. */
  zadej(h, p, zbyva) { if (h.tr && !h.tr.man) { h.dal = p; return; } const T0 = potreba(p), T = zbyva > 0 ? cl(zbyva * .92, T0, T0 * 2.1) : T0 * 1.25; h.tr = { sp: p.sp ?? 0, fl: p.fl ?? 0, ko: p.ko ?? 0, T, t: 0, e: 0, s0: h.tocA, f0: h.salt }; h.korkS = Math.sign(p.sp || 1); }
  /** Jeden krok ve vzduchu. st -1..1 (vpravo +), sal -1 vzad / +1 vpred, gr = typ grabu nebo -1, zbyva = kolik vterin do dopadu */
  krok(h, dt, { st = 0, sal = 0, gr = -1 }, zbyva) {
    const celk = h.let + zbyva; let zs = Math.abs(st) > .12 ? -st : 0, zf = sal; if (celk < .74 && !h.salt) zf = 0; if (celk < .48 && !h.wS) zs = 0; const cork = zf < 0 && !!zs, rucne = !!(zs || zf);
    if (h.tr && h.tr.man && rucne && !h.zam) h.tr = null;
    if (h.tr) { const r = h.tr; r.t += dt; const u = cl(r.t / r.T, 0, 1), e = (r.e = r.man ? 1 - (1 - u) ** 1.7 : u * .55 + hl(u) * .45); h.tocA = r.s0 + r.sp * e; h.salt = r.f0 + r.fl * e; h.kork = r.man ? r.k0 * (1 - hl(u * 1.12)) : r.ko ? (r.ko > 1 ? 1.95 : 1.72) * Math.sin(PI * (u >= 1 ? 1 : (e * r.ko) % 1)) ** 2 : h.kork; h.wS = r.sp / r.T; h.wF = r.fl / r.T; if (u >= 1) { h.korkP += r.ko ?? 0; h.tr = null; h.kork = 0; h.wS = h.wF = 0; if (h.dal) { const d = h.dal; h.dal = null; this.zadej(h, d, zbyva); } } }
    else if (rucne && !h.zam) {
      const cele = Math.floor(Math.abs(h.salt) / (2 * PI) + .03), u = Math.abs(h.salt) - cele * 2 * PI, zb = Math.max(.10, zbyva - .13); let wf = 0;
      if (zf && !cork) { if (u < .6 && cele && zb < (2 * PI - u) / (WF * 1.08)) return this.dotoc(h, zbyva, 1); wf = zf * cl((2 * PI - u) / zb, WF * .84, WF * 1.24); } if (zs && zbyva < (cork || h.kork > .3 ? h.kork * .27 + .22 : .30) && Math.abs(h.wS) > 2) return this.dotoc(h, zbyva, 1); if (h.salt && !zf && u > .3 && zb < (2 * PI - u) / WF + .05) return this.dotoc(h, zbyva, 1);
      h.wS = ex(h.wS, zs * WS * (cork ? .84 : .80), dt, 9); h.wF = zf && !cork ? ex(h.wF, wf, dt, 11) : u > .3 ? Math.sign(h.salt) * Math.max(Math.abs(h.wF), WF * .8) : ex(h.wF, 0, dt, 9); h.tocA += h.wS * dt; h.salt += h.wF * dt; if (cork) { h.korkS = Math.sign(zs); h.korkC += Math.abs(h.wS) * dt; } if (h.korkC > 0) h.kork = ex(h.kork, cork ? 1.78 * Math.abs(Math.sin(h.korkC / 4)) ** .8 : 0, dt, cork ? 9 : 5); }
    else if (h.wS || h.wF || h.kork > .02 || Math.abs(h.salt % (2 * PI)) > .05) this.dotoc(h, zbyva);
    this.telo(h, dt, gr, zbyva); }
  /** Pri saltu a corku se telo skrci, pred dopadem se otevre; grab drzi, dokud ho drzi hrac. */
  telo(h, dt, gr, zbyva) {
    const toci = Math.min(1, Math.abs(h.wF) / WF + (h.kork > .1 ? .8 : 0) + Math.abs(h.wS) / WS * .45), otevri = zbyva < .34 ? hl((.34 - zbyva) / .30) : 0; h.pri = ex(h.pri ?? 0, otevri, dt, 16); h.tuc = ex(h.tuc, (.28 + .62 * toci) * (1 - h.pri), dt, 9);
    if (gr >= 0 && h.let > .10) { if (h.grab !== gr) { if (h.gra < .15) h.grab = gr; } h.gra = ex(h.gra, h.grab === gr ? 1 : 0, dt, 9); if (h.gra > .7) h.graT += dt; } else h.gra = ex(h.gra, 0, dt, 9); }
  /** Dotoceni do polohy, ve ktere se da dopadnout. zam = uz je pozde, sipky do dopadu nic nemeni */
  dotoc(h, zbyva, zam = 0) {
    h.zam = zam; const k = h.typ === 3 ? 2 * PI : PI, cas = cl(zbyva - .07, .12, .62), dal = h.tocA + h.wS * cas / 1.7, a = Math.sign(h.wS || h.tocA) || 1; let c = Math.round(dal / k) * k; if ((c - h.tocA) * a < -.6) c += a * k; const sp = c - h.tocA, fz = Math.sign(h.wF || h.salt) || 1, cele = Math.floor(Math.abs(h.salt) / (2 * PI) + .03), p = Math.abs(h.salt) - cele * 2 * PI, fl = fz * (cele + (p > 1.5 || (p > .8 && Math.abs(h.wF) > WF * .8) ? 1 : 0)) * 2 * PI - h.salt, T0 = Math.max(1.7 * Math.abs(sp) / Math.max(5, Math.abs(h.wS)), 1.7 * Math.abs(fl) / Math.max(5, Math.abs(h.wF)), h.kork * .34, .10), nej = Math.max(1.7 * Math.abs(sp) / (WS * 1.5), 1.7 * Math.abs(fl) / (WF * 1.7), h.kork * .2, .08), T = cl(Math.min(T0, Math.max(.08, zbyva - .05)), nej, 3); h.tr = { man: true, sp, fl, ko: 0, k0: h.kork, T, t: 0, e: 0, s0: h.tocA, f0: h.salt }; }
  /** Dopad: jak dobre to vyslo. nakl = jak moc je telo nakloneno proti snehu (rad). Vraci { cist 0-2 (0 pad, 1 na doraz, 2 ciste), ...trik } */
  dopad(h, nakl) {
    const k = h.typ === 3 ? 2 * PI : PI, m = Math.round(h.tocA / k), eS = Math.abs(h.tocA - m * k), fl = Math.round(h.salt / (2 * PI)), eF = Math.abs(h.salt - fl * 2 * PI), eN = Math.max(eF, h.kork * .8, nakl ?? 0), g = h.gra > .55, sp = Math.abs(m) * (h.typ === 3 ? 360 : 180), kor = h.korkC / PI * 180, ko = sp < 360 ? 0 : h.korkP + (h.tr?.ko ? Math.round(h.tr.ko * h.tr.e) : 0) + (kor > 200 ? (kor < 990 ? 1 : kor < 1530 ? 2 : 3) : 0);
    const cist = eN > 1.0 || eS > 1.05 || (g && h.v > 7 && h.letel > .5) ? 0 : eN > .5 || eS > .50 || h.gra > .25 || (h.tr && !h.tr.man && h.tr.e < .97) ? 1 : 2, o = { cist, sp, fl, ko, grab: h.graT > .16 && h.grab >= 0 ? GRABY[h.grab].jm[Math.min(2, h.typ)] : '', grabT: h.graT, sw: h.sw0, t: h.letel, typ: h.typ, levo: h.tocA > 0, wS: h.wS, wF: h.wF };
    h.trik = cist ? (sp || o.fl || o.grab ? 1 : 0) : -1; h.tocA -= m * k; if (m % 2 && k === PI) { h.sw = h.sw ? 0 : 1; h.swt = 0; } h.salt -= fl * 2 * PI; h.wS = h.wF = 0; h.tr = h.dal = null; o.jm = jmeno(o); o.body = hodnota(o); return o; }
}
