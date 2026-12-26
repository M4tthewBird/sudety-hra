/** Uspechy: co uz hrac dokazal. Uklada se v prohlizeci. Podminky se zkouseji dvakrat za vterinu z toho, co prave dela. */
import { PRISTANI, STARTOVISTE } from './rozum.js';
const KLIC = 'cerna-hora.uspechy', $ = (s, o = document) => o.querySelector(s);
/** id, kde plati, jmeno, co udelat; cil = kolik je potreba (ukazuje se postup) */
export const SEZNAM = [
  { id: 'let1', kde: 'Padák', jm: 'První let', pop: 'Vydrž minutu ve vzduchu' },
  { id: 'termika', kde: 'Padák', jm: 'Ve výtahu', pop: 'Nastoupej 300 m v jednom letu', cil: 300, jed: 'm' },
  { id: 'zakladna', kde: 'Padák', jm: 'Hlavou v mraku', pop: 'Dostaň se až k základně mraků' },
  { id: 'nadmraky', kde: 'Padák', jm: 'Nad mraky', pop: 'Proleť mrakem a vyleť nad něj' },
  { id: 'inverze', kde: 'Padák', jm: 'Moře mraků', pop: 'Leť minutu nad inverzí', cil: 60, jed: 's' },
  { id: 'dva', kde: 'Padák', jm: 'Dva tisíce', pop: 'Vystoupej nad 2 000 m n. m.', cil: 2000, jed: 'm' },
  { id: 'snezka', kde: 'Padák', jm: 'Nad Sněžkou', pop: 'Přeleť vrchol Sněžky' },
  { id: 'vrcholy', kde: 'Padák', jm: 'Sběratel vrcholů', pop: 'Přeleť deset různých vrcholů', cil: 10, jed: '' },
  { id: 'pet', kde: 'Padák', jm: 'Přelet', pop: 'Doleť 5 km od místa startu', cil: 5, jed: 'km' },
  { id: 'hodina', kde: 'Padák', jm: 'Letová hodina', pop: 'Nalétej dohromady hodinu', cil: 60, jed: 'min' },
  { id: 'stred', kde: 'Padák', jm: 'Na střed', pop: 'Dosedni do metru od středu terče' },
  { id: 'navrat', kde: 'Padák', jm: 'Zpátky nahoře', pop: 'Přistaň tam, odkud jsi vzlétl z Černé hory' },
  { id: 'kane', kde: 'Padák', jm: 'S káňaty', pop: 'Drž se deset vteřin u kroužícího káněte', cil: 10, jed: 's' },
  { id: 'spirala', kde: 'Padák', jm: 'Centrifuga', pop: 'Udrž tři vteřiny přetížení přes 3 G', cil: 3, jed: 's' },
  { id: 'noc', kde: 'Padák', jm: 'Noční let', pop: 'Leť minutu ve tmě' },
  { id: 'lyze', kde: 'Padák', jm: 'Z lyží do vzduchu', pop: 'Vzlétni na lyžích' },
  { id: 'odhoz', kde: 'Padák', jm: 'Bez lyží', pop: 'Odhoď lyže za letu a přistaň po svých' },
  { id: 'zaloha', kde: 'Padák', jm: 'Záchrana', pop: 'Přistaň na záložním padáku' },
  { id: 'stovka', kde: 'Lyže', jm: 'Stovka', pop: 'Jeď na lyžích 100 km/h', cil: 100, jed: 'km/h' },
  { id: 'otocka', kde: 'Lyže', jm: 'Dvakrát dokola', pop: 'Otoč se ve skoku o 720°' },
  { id: 'cisto', kde: 'Lyže', jm: 'Čistá jízda', pop: 'Dojeď závod bez minuté branky' },
];
export class Uspechy {
  constructor(o) { Object.assign(this, o); this.D = {}; try { this.D = JSON.parse(localStorage.getItem(KLIC) ?? '{}'); } catch { /* soukrome okno */ } this.t = 0; this.P = {}; this.fr = []; this.hned = SEZNAM.length; }
  uloz() { try { localStorage.setItem(KLIC, JSON.stringify(this.D)); } catch { /* soukrome okno */ } }
  ma(id) { return !!this.D[id]?.k; }
  get pocet() { return SEZNAM.filter((u) => this.ma(u.id)).length; }
  /** Splneno: jednou provzdy, a rekne se to. */
  splnil(id) { if (this.ma(id)) return; this.D[id] = { ...this.D[id], k: Date.now() }; this.uloz(); const u = SEZNAM.find((x) => x.id === id); if (u) this.fr.push(u); this.naZmenu?.(); }
  /** Prubezny postup: v = kolik uz ma (pamatuje se nejvic). */
  postup(id, v) { const u = SEZNAM.find((x) => x.id === id), d = (this.D[id] ??= {}); if (d.k) return; if (v > (d.v ?? 0)) d.v = v; if (v >= u.cil) this.splnil(id); }
  krok(dt, rez, T, h) {
    if (this.fr.length && !(this.ukaz > 0)) { const u = this.fr.shift(), o = $('.uspech', this.ui); $('b', o).textContent = u.jm; $('span', o).textContent = u.pop; o.classList.remove('je'); void o.offsetWidth; o.classList.add('je'); this.ukaz = 5; this.zvuk?.pip?.(880, .25); setTimeout(() => this.zvuk?.pip?.(1320, .5), 160); } if (this.ukaz > 0 && (this.ukaz -= dt) <= 0) $('.uspech', this.ui).classList.remove('je');
    if ((this.t += dt) < .5) return; const d = this.t; this.t = 0; if (rez === 'padak') this.let_(d, T); if (rez === 'lyze' && h) this.postup('stovka', Math.round(h.v * 3.6)); }
  // ---- padak
  let_(d, T) {
    const L = T.L, p = L.p, V = T.V, P = this.P; if (L.na || T.pad || T.strom) { P.min = P.inv = P.G = P.kane = 0; P.min = undefined; return; } const vzduch = L.letel; if (vzduch > 60 && !T.zal) this.splnil('let1'); if (vzduch < 3) P.min = p[1]; P.min = Math.min(P.min ?? p[1], p[1]); this.postup('termika', Math.round(p[1] - P.min)); if (V.P.mraky && p[1] > V.P.strop - 40) this.splnil('zakladna'); if (T.nadMr) this.splnil('nadmraky'); this.postup('dva', Math.round(p[1]));
    if (V.druh === 'inverze' && p[1] > 1120 && L.ag > 50) { P.inv = (P.inv ?? 0) + d; this.postup('inverze', Math.round(P.inv)); } if (L.od) this.postup('pet', Math.round(Math.hypot(p[0] - L.od[0], p[2] - L.od[1]) / 100) / 10); if (T.H.noc >= 1 && vzduch > 60) this.splnil('noc');
    const D = (this.D.hodina ??= {}); D.s = (D.s ?? 0) + d; this.postup('hodina', Math.floor(D.s / 60)); if ((this.tu = (this.tu ?? 0) + d) > 10) { this.tu = 0; this.uloz(); }
    P.G = L.G > 3 ? (P.G ?? 0) + d : 0; if (P.G) this.postup('spirala', Math.round(P.G * 10) / 10); for (const q of T.S.m.vr) { const l = Math.hypot(q.p[0] - p[0], q.p[1] - p[2]); if (l > 260 || p[1] < +q.v) continue; const jm = q.n.split(' / ').pop(), C = (this.D.vrcholy ??= {}); C.L ??= []; if (/Sněžka/.test(q.n)) this.splnil('snezka'); if (l < 200 && !C.L.includes(jm)) { C.L.push(jm); this.postup('vrcholy', C.L.length); if (!C.k) T.rekni(jm, `${C.L.length}. přeletěný vrchol`, 2.6); this.uloz(); } }
    const K = T.H.letci?.pA?.array; let bl = 1e9; if (K && T.H.letci.pt?.visible) for (let i = 0; i < K.length; i += 4) bl = Math.min(bl, Math.hypot(K[i] - p[0], K[i + 1] - p[1], K[i + 2] - p[2])); P.kane = bl < 55 ? (P.kane ?? 0) + d : Math.max(0, (P.kane ?? 0) - d * .5); if (P.kane) this.postup('kane', Math.floor(P.kane)); }
  /** Udalosti: vzlet a dosednuti. o = { d od stredu terce, s delka letu, odhoz, zal, lyze } */
  vzlet(o) { if (o.lyze) this.splnil('lyze'); }
  dosed(o) { if (o.s < 5 && !o.zal) return; if (o.zal) return this.splnil('zaloha'); if (o.d < 1) this.splnil('stred'); if (o.odhoz) this.splnil('odhoz'); if (o.s > 90 && Math.hypot(o.x - STARTOVISTE.x, o.z - STARTOVISTE.z) < 40) this.splnil('navrat'); void PRISTANI; }
  /** Seznam do panelu. */
  html() { let kde = ''; return SEZNAM.map((u) => { const d = this.D[u.id] ?? {}, h = u.kde !== kde ? `<h2>${(kde = u.kde)}</h2>` : '', st = d.k ? '' : u.cil && d.v ? `<small>${String(d.v).replace('.', ',')} z ${u.cil}${u.jed ? '\u00a0' + u.jed : ''}</small>` : ''; return `${h}<div class="usp${d.k ? ' ma' : ''}"><i></i><b>${u.jm}</b>${st}<span>${u.pop}</span></div>`; }).join(''); }
}
