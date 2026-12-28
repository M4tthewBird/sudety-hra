/** Uspechy: co uz hrac dokazal. Uklada se v prohlizeci. Podminky se zkouseji dvakrat za vterinu z toho, co prave dela. */
import { ZONY } from './drift.js';
import { AUTA } from './auta_data.js';
import { PRISTANI, STARTOVISTE } from './rozum.js';
const KLIC = 'cerna-hora.uspechy', $ = (s, o = document) => o.querySelector(s);
/** id, kde plati, jmeno, co udelat; cil = kolik je potreba (ukazuje se postup) */
const POCET_AUT = Object.keys(AUTA).length;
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
  { id: 'ptak', kde: 'Padák', jm: 'Spolucestující', pop: 'Nech na křídle dvacet vteřin sedět krkavce', cil: 20, jed: 's' },
  { id: 'pruvodce', kde: 'Padák', jm: 'Za krkavcem', pop: 'Nech se krkavcem dovést do stoupáku' },
  { id: 'spirala', kde: 'Padák', jm: 'Centrifuga', pop: 'Udrž tři vteřiny přetížení přes 3 G', cil: 3, jed: 's' },
  { id: 'noc', kde: 'Padák', jm: 'Noční let', pop: 'Leť minutu ve tmě' },
  { id: 'lyze', kde: 'Padák', jm: 'Z lyží do vzduchu', pop: 'Vzlétni na lyžích' },
  { id: 'odhoz', kde: 'Padák', jm: 'Bez lyží', pop: 'Odhoď lyže za letu a přistaň po svých' },
  { id: 'zaloha', kde: 'Padák', jm: 'Záchrana', pop: 'Přistaň na záložním padáku' },
  { id: 'obed', kde: 'Padák', jm: 'Na oběd', pop: 'Přileť na padáku k boudě a přistaň u ní' },
  { id: 'kruhy', kde: 'Padák', jm: 'Pod lany', pop: 'Dolétni závod pod lany bez minutého kruhu' },
  { id: 'kruhyz', kde: 'Padák', jm: 'Zlato pod lany', pop: 'Zaleť závod pod lany do 1:02' },
  { id: 'sud', kde: 'Padák', jm: 'Dokola', pop: 'Udělej s rychlým křídlem sud' },
  { id: 'letK', kde: 'Padák', jm: 'Letecká akrobacie', pop: 'Slož na rychlém křídle kombo za 10 000 bodů' },
  { id: 'odriz', kde: 'Padák', jm: 'Nůžky', pop: 'Odřízni křídlo a přistaň na záložáku' },
  { id: 'nalane', kde: 'Padák', jm: 'Prádlo na šňůře', pop: 'Zachyť se křídlem o lano lanovky' },
  { id: 'jadro', kde: 'Padák', jm: 'Ve středu', pop: 'Kruž deset vteřin ve stoupání přes 3 m/s', cil: 10, jed: 's' },
  { id: 'autoP', kde: 'Auto', jm: 'Bokem', pop: 'Slož kombo smyků za 10 000 bodů' },
  { id: 'autoH', kde: 'Auto', jm: 'Tři hvězdy', pop: 'Získej v driftové zóně tři hvězdy' },
  { id: 'autoZ', kde: 'Auto', jm: 'Všechny vracečky', pop: 'Projeď všech sedm driftových zón', cil: 7, jed: '' },
  { id: 'autoR', kde: 'Auto', jm: 'Na čas', pop: 'Dojeď rychlostní zkoušku' },
  { id: 'autoC', kde: 'Auto', jm: 'Bez škrábnutí', pop: 'Dojeď rychlostní zkoušku bez trestu a s celým autem' },
  { id: 'autoV', kde: 'Auto', jm: 'Stopadesátka', pop: 'Jeď autem 150 km/h', cil: 150, jed: 'km/h' },
  { id: 'autoG', kde: 'Auto', jm: 'Celá garáž', pop: 'Svez se v každém autě aspoň kilometr', cil: POCET_AUT, jed: '' },
  { id: 'autoS', kde: 'Auto', jm: 'Všechny silnice', pop: 'Vyjeď ze všech osmi míst', cil: 8, jed: '' },
  { id: 'autoD', kde: 'Auto', jm: 'Dřevorubec', pop: 'Poraž autem deset stromů', cil: 10, jed: '' },
  { id: 'autoT', kde: 'Auto', jm: 'Na odpis', pop: 'Znič auto úplně' },
  { id: 'razitko', kde: 'Skútr', jm: 'První razítko', pop: 'Dojeď na skútru k boudě' },
  { id: 'deset', kde: 'Skútr', jm: 'Sběratel razítek', pop: 'Získej razítka z deseti bud', cil: 10, jed: '' },
  { id: 'vsechny', kde: 'Skútr', jm: 'Všechny boudy', pop: 'Získej všech 33 razítek', cil: 33, jed: '' },
  { id: 'strecha', kde: 'Skútr', jm: 'Střecha republiky', pop: 'Vyjeď na skútru na Sněžku' },
  { id: 'hreben', kde: 'Skútr', jm: 'Přes hřebeny', pop: 'Dojeď v kuse od Sněžky k Labské boudě, nebo naopak' },
  { id: 'skokS', kde: 'Skútr', jm: 'Pasy ve vzduchu', pop: 'Leť na skútru vteřinu a půl' },
  { id: 'stoS', kde: 'Skútr', jm: 'Stovkou po sněhu', pop: 'Jeď na skútru 100 km/h', cil: 100, jed: 'km/h' },
  { id: 'dalka', kde: 'Skútr', jm: 'Padesát kilometrů', pop: 'Najezdi na skútru 50 km', cil: 50, jed: 'km' },
  { id: 'sane1', kde: 'Sáňky', jm: 'Rolničky', pop: 'Dojeď na sáňkách Zvonkovou cestu až dolů' },
  { id: 'saneV', kde: 'Sáňky', jm: 'První dole', pop: 'Vyhraj závod na sáňkách' },
  { id: 'saneZ', kde: 'Sáňky', jm: 'Zlaté rohačky', pop: 'Získej na Zvonkové cestě zlatou medaili' },
  { id: 'saneC', kde: 'Sáňky', jm: 'V sedle', pop: 'Dojeď závod v ostré jízdě bez pádu' },
  { id: 'saneN', kde: 'Sáňky', jm: 'Noční sáňkování', pop: 'Dojeď dolů ve tmě' },
  { id: 'saneO', kde: 'Sáňky', jm: 'Ohnivá jízda', pop: 'Projeď všechny hořící kruhy bez minutého' },
  { id: 'saneS', kde: 'Sáňky', jm: 'Sedmdesátka', pop: 'Jeď na sáňkách 70 km/h', cil: 70, jed: 'km/h' },
  { id: 'kolo1', kde: 'Kolo', jm: 'Až dolů', pop: 'Dojeď na kole z vrcholu k dolní stanici' },
  { id: 'koloD', kde: 'Kolo', jm: 'Z davu ven', pop: 'Dojeď závod na kole do desátého místa' },
  { id: 'koloV', kde: 'Kolo', jm: 'Král lavin', pop: 'Vyhraj hromadný závod na kole' },
  { id: 'koloZ', kde: 'Kolo', jm: 'Zlatý sjezd', pop: 'Získej na kole zlatou medaili' },
  { id: 'koloC', kde: 'Kolo', jm: 'Na dvou kolech', pop: 'Dojeď závod na kole v ostré jízdě bez pádu' },
  { id: 'koloS', kde: 'Kolo', jm: 'Devadesátka', pop: 'Jeď na kole 90 km/h', cil: 90, jed: 'km/h' },
  { id: 'koloL', kde: 'Kolo', jm: 'Patnáct metrů', pop: 'Skoč na kole 15 metrů daleko' },
  { id: 'stovka', kde: 'Lyže', jm: 'Stovka', pop: 'Jeď na lyžích 100 km/h', cil: 100, jed: 'km/h' },
  { id: 'otocka', kde: 'Lyže', jm: 'Dvakrát dokola', pop: 'Otoč se ve skoku o 720°' },
  { id: 'backflip', kde: 'Lyže', jm: 'Vzhůru nohama', pop: 'Dopadni backflip' },
  { id: 'dsalto', kde: 'Lyže', jm: 'Dvakrát přes hlavu', pop: 'Dopadni dvojité salto' },
  { id: 'cork', kde: 'Lyže', jm: 'Mimo osu', pop: 'Dopadni cork' },
  { id: 'dcork', kde: 'Lyže', jm: 'Double cork', pop: 'Dopadni dvojitý cork' },
  { id: 'tisic', kde: 'Lyže', jm: 'Tisícovka', pop: 'Otoč se ve skoku o 1080°' },
  { id: 'grab', kde: 'Lyže', jm: 'Drž to', pop: 'Drž grab aspoň půl vteřiny' },
  { id: 'dokonale', kde: 'Lyže', jm: 'Dokonalý dopad', pop: 'Dotoč trik s rezervou a dopadni měkce' },
  { id: 'triradou', kde: 'Lyže', jm: 'Tři v řadě', pop: 'Dopadni v jednom kombu třikrát po sobě dokonale' },
  { id: 'ctyricet', kde: 'Lyže', jm: 'Čtyřicet metrů', pop: 'Skoč 40 metrů daleko' },
  { id: 'kov', kde: 'Lyže', jm: 'První kov', pop: 'Získej na sjezdovce medaili za body' },
  { id: 'zlatoPark', kde: 'Lyže', jm: 'Král snowparku', pop: 'Získej ve snowparku zlato' },
  { id: 'zlato', kde: 'Lyže', jm: 'Zlatá stopa', pop: 'Získej zlato na některé sjezdovce' },
  { id: 'kniha', kde: 'Lyže', jm: 'Kniha triků', pop: 'Dopadni dvacet různých triků', cil: 20, jed: '' },
  { id: 'zabradli', kde: 'Lyže', jm: 'Po zábradlí', pop: 'Přejeď zábradlí nebo bednu' },
  { id: 'retez', kde: 'Lyže', jm: 'Kombo', pop: 'Slož kombo za 10 000 bodů' },
  { id: 'sprcha', kde: 'Lyže', jm: 'Sprcha', pop: 'Shoď někoho sněhem, když brzdíš bokem' },
  { id: 'kuzelky', kde: 'Lyže', jm: 'Kuželky', pop: 'Shoď naráz pět lidí' },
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
    if ((this.t += dt) < .5) return; const d = this.t; this.t = 0; if (rez === 'padak') this.let_(d, T); if (rez === 'lyze' && h) this.postup('stovka', Math.round(h.v * 3.6)); if (rez === 'skutr' && this.sk?.jede && !this.sk.ceka) this.skutr_(d); const A = this.auto?.(); if (rez === 'auto' && A?.jede && !A.ceka && !A.vyst && A.vuz) this.auto_(d, A); }
  /** Konec zavodu pod lany. */
  kruhy(K) { if (!K.minute) this.splnil('kruhy'); if (K.kov === 0) this.splnil('kruhyz'); }
  /** Zavody dolu z kopce (sanky, kolo): prubeh a cil. Z = sjezdhra.js */
  sjezd(Z, dt) { if ((this.ts = (this.ts ?? 0) + dt) < .5) return; this.ts = 0; if (Z.stav === 'zavod' && !Z.pad) this.postup(Z.D.id === 'sane' ? 'saneS' : 'koloS', Math.round((Z.s.V0 ?? 0) * 3.6)); }
  skokKolo(k) { if (k.d >= 15) this.splnil('koloL'); }
  sjezdCil(Z) { if (Z.D.id === 'kolo') { this.splnil('kolo1'); if (Z.misto_ && Z.misto_ <= 10) this.splnil('koloD'); if (Z.misto_ === 1) this.splnil('koloV'); if (Z.kov === 0) this.splnil('koloZ'); if (Z.s.ostra && !Z.padu) this.splnil('koloC'); return; } if (Z.ted === 'ohniva' && !Z.minute) this.splnil('saneO'); if (Z.ted === 'zvonkova') { this.splnil('sane1'); if (Z.kov === 0) this.splnil('saneZ'); } if (Z.misto_ === 1) this.splnil('saneV'); if (Z.s.ostra && !Z.padu) this.splnil('saneC'); if (Z.H.noc > .85) this.splnil('saneN'); }
  // ---- auto
  auto_(d, A) {
    const v = A.V0 ?? 0, N = A.drift.nej, R = A.rally, m = v * d, uj = (id, k, cil) => { const D = (this.D[id] ??= {}), L = (D.L ??= {}); if (!k) return; L[k] = Math.round(((L[k] ?? 0) + m) * 10) / 10; this.postup(id, Object.values(L).filter((x) => x >= cil).length); }; if (!A.tot && v > 2) { this.postup('autoV', Math.round(v * 3.6)); uj('autoG', A.id, 1000); uj('autoS', A.kde?.id, 500); }
    if ((N.retez ?? 0) >= 10000) this.splnil('autoP'); this.postup('autoZ', ZONY.filter((z) => N[z.id] > 0).length); if (ZONY.some((z) => N[z.id] >= z.hv[2])) this.splnil('autoH'); if (R.faze === 'cil' && R.bezi !== false && R.vys) { this.splnil('autoR'); if (!R.trest && A.poskozeni < .03) this.splnil('autoC'); } if (A.tot) this.splnil('autoT');
    const n = A.porazil ?? 0; if (n > (this.P.st ?? 0)) { const D = (this.D.autoD ??= {}); D.n = (D.n ?? 0) + n - (this.P.st ?? 0); this.postup('autoD', D.n); this.uloz(); } this.P.st = n; if ((this.tu = (this.tu ?? 0) + d) > 10) { this.tu = 0; this.uloz(); } }
  // ---- skutr
  skutr_(d) { const s = this.sk.s, v = (s.V0 ?? 0) * 3.6, P = this.P; if (this.sk.pad) return; this.postup('stoS', Math.round(v)); const D = (this.D.dalka ??= {}); D.m = (D.m ?? 0) + (s.V0 ?? 0) * d; this.postup('dalka', Math.floor(D.m / 1000)); if ((this.tu = (this.tu ?? 0) + d) > 10) { this.tu = 0; this.uloz(); } if ((s.vzduch ?? 0) > 1.5) this.splnil('skokS'); void P; }
  /** Nove razitko z boudy: n = kolik jich uz je. */
  razitka(n, z, b, kde) { if (kde === 'skutr') this.splnil('razitko'); this.postup('deset', n); this.postup('vsechny', n); }
  /** Prijezd k boude (i kdyz razitko uz mam): cesta v kuse od jedne ke druhe. */
  prijezd(b, od) { if (b.id === 'snezka') this.splnil('strecha'); if ((b.id === 'labska' && od?.has('snezka')) || (b.id === 'snezka' && od?.has('labska'))) this.splnil('hreben'); }
  // ---- padak
  let_(d, T) {
    const L = T.L, p = L.p, V = T.V, P = this.P; if (L.na || T.pad || T.strom) { P.min = P.inv = P.G = P.kane = 0; P.min = undefined; return; } const vzduch = L.letel; if (vzduch > 60 && !T.zal) this.splnil('let1'); if (vzduch < 3) P.min = p[1]; P.min = Math.min(P.min ?? p[1], p[1]); this.postup('termika', Math.round(p[1] - P.min)); P.jad = T.vario > 3 && (T.kruzi ?? 0) > .1 ? (P.jad ?? 0) + d : 0; this.postup('jadro', Math.floor(P.jad)); if (V.P.mraky && p[1] > V.P.strop - 40) this.splnil('zakladna'); if (T.nadMr) this.splnil('nadmraky'); this.postup('dva', Math.round(p[1]));
    if (V.druh === 'inverze' && p[1] > 1120 && L.ag > 50) { P.inv = (P.inv ?? 0) + d; this.postup('inverze', Math.round(P.inv)); } if (L.od) this.postup('pet', Math.round(Math.hypot(p[0] - L.od[0], p[2] - L.od[1]) / 100) / 10); if (T.H.noc >= 1 && vzduch > 60) this.splnil('noc');
    const D = (this.D.hodina ??= {}); D.s = (D.s ?? 0) + d; this.postup('hodina', Math.floor(D.s / 60)); if ((this.tu = (this.tu ?? 0) + d) > 10) { this.tu = 0; this.uloz(); }
    P.G = L.G > 3 ? (P.G ?? 0) + d : 0; if (P.G) this.postup('spirala', Math.round(P.G * 10) / 10); for (const q of T.S.m.vr) { const l = Math.hypot(q.p[0] - p[0], q.p[1] - p[2]); if (l > 260 || p[1] < +q.v || (T.kde?.vys && L.od && Math.hypot(q.p[0] - L.od[0], q.p[1] - L.od[1]) < 2500)) continue; /* kdo zacne primo nad vrcholem, ten ho nepreletel */ const jm = q.n.split(' / ').pop(), C = (this.D.vrcholy ??= {}); C.L ??= []; if (/Sněžka/.test(q.n)) this.splnil('snezka'); if (l < 200 && !C.L.includes(jm)) { C.L.push(jm); this.postup('vrcholy', C.L.length); if (!C.k) T.rekni(jm, `${C.L.length}. přeletěný vrchol`, 2.6); this.uloz(); } }
    const bl = T.ptaci?.kNejblizsimu(p) ?? 1e9; P.kane = bl < 55 ? (P.kane ?? 0) + d : Math.max(0, (P.kane ?? 0) - d * .5); if (P.kane) this.postup('kane', Math.floor(P.kane)); }
  /** Udalosti: vzlet a dosednuti. o = { d od stredu terce, s delka letu, odhoz, zal, lyze } */
  vzlet(o) { this.rez = false; if (o.lyze) this.splnil('lyze'); }
  odstrizeno() { this.rez = true; }
  lano() { this.splnil('nalane'); }
  sud() { this.splnil('sud'); }
  ptak(s) { this.postup('ptak', Math.floor(s)); }
  pruvodce() { this.splnil('pruvodce'); }
  letKombo(z) { if (z >= 10000) this.splnil('letK'); }
  dosed(o) { if (o.s < 5 && !o.zal) return; if (o.zal) { if (this.rez) this.splnil('odriz'); this.rez = false; return this.splnil('zaloha'); } if (o.d < 1) this.splnil('stred'); if (o.odhoz) this.splnil('odhoz'); if (o.s > 60) this.naBoudu?.(o.x, o.z); if (o.s > 90 && Math.hypot(o.x - STARTOVISTE.x, o.z - STARTOVISTE.z) < 40) this.splnil('navrat'); void PRISTANI; }
  /** Seznam do panelu. */
  html() { let kde = ''; return SEZNAM.map((u) => { const d = this.D[u.id] ?? {}, h = u.kde !== kde ? `<h2>${(kde = u.kde)}</h2>` : '', st = d.k ? '' : u.cil && d.v ? `<small>${String(d.v).replace('.', ',')} z ${u.cil}${u.jed ? '\u00a0' + u.jed : ''}</small>` : ''; return `${h}<div class="usp${d.k ? ' ma' : ''}"><i></i><b>${u.jm}</b>${st}<span>${u.pop}</span></div>`; }).join(''); }
}
