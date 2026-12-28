/** Kniha triku, uroven jezdce a ukoly: co uz kdo dopadl a za kolik, kolik ma bodu dohromady, jakou bundu si vydelal a co zkusit priste. Uklada se v prohlizeci. */
const KLIC = 'cerna-hora.triky', cl = (a, b, c) => Math.max(b, Math.min(c, a)), NAS = ['', '', 'Double ', 'Triple ', 'Quad '], velke = (s) => s[0].toUpperCase() + s.slice(1);
/** Skupiny knihy: jmeno, jak se to dela na klavesach a na telefonu, triky. Jmena jsou stejna, jaka hra hlasi po dopadu. */
export const SKUPINY = [
  { jm: 'Otočky', jak: 'Ve vzduchu drž ← nebo →.', tel: 'Kolečko prstem je celá otočka.', T: ['180', '360', '540', '720', '900', '1080', '1260', '1440'] },
  { jm: 'Salta', jak: '↓ je backflip, ↑ frontflip.', tel: 'Tah rovně dolů nebo nahoru.', T: ['Backflip', 'Frontflip', 'Double backflip', 'Double frontflip', 'Triple backflip'] },
  { jm: 'Mimo osu', jak: '↓ a do strany je cork, ↑ a do strany misty.', tel: 'Tah šikmo dolů, šikmo nahoru nebo blesk.', T: ['Cork 360', 'Cork 540', 'Cork 720', 'Cork 900', 'Misty 540', 'Misty 720', 'Double cork 1080', 'Double cork 1260', 'Triple cork 1440'] },
  { jm: 'Graby', jak: 'Mezerník ve vzduchu, šipka vybere který. Před dopadem pusť.', tel: 'Nech prst ležet: vlevo, vpravo, dole nebo nahoře.', T: ['Safety', 'Mute', 'Indy', 'Melon', 'Stalefish', 'Tail', 'Nose'] },
  { jm: 'Zábradlí a jízda pozpátku', jak: 'Najeď na bednu, do stran se otočíš.', tel: 'Najeď na bednu, do stran se otočíš.', T: ['50-50', 'Slide', 'Boardslide', 'Switch'] }];
export const TRIKU = SKUPINY.reduce((a, s) => a + s.T.length, 0);
const VSE = SKUPINY.flatMap((s) => s.T);
/** Urovne: kolik bodu celkem, jmeno, bunda, ktera se odemkne. */
export const UROVNE = [[0, 'Začátečník', 'Oranžová'], [3e4, 'Pluhař', 'Petrolejová'], [12e4, 'Carver', 'Rudá'], [3e5, 'Skokan', 'Žlutá'], [7e5, 'Parkař', 'Modrá'], [15e5, 'Freestyler', 'Fialová'], [3e6, 'Akrobat', 'Bílá'], [6e6, 'Král vzduchu', 'Černá'], [12e6, 'Legenda Černé hory', 'Zlatá']];
/** Barvy bund (linearni slozky, stejne jako v lyzari.js). */
export const BUNDY = { Oranžová: [.72, .22, .018], Petrolejová: [.01, .20, .22], Rudá: [.50, .035, .025], Žlutá: [.70, .47, .02], Modrá: [.02, .12, .48], Fialová: [.22, .05, .34], Bílá: [.62, .63, .64], Černá: [.030, .031, .035], Zlatá: [.60, .36, .06] };
/** Ukoly: jeden bezi porad. f(S, o) = jak daleko je (0-1); S = body (styl.js), o = posledni dopad, nebo nic. */
const UKOLY = [
  ['Dopadni otočku 360', (S, o) => (o?.sp >= 360 && !o.fl ? 1 : 0)], ['Skoč dál než 15 metrů', (S, o) => (o?.delka ?? 0) / 15], ['Podrž mezerník a pusť ho přesně na hraně', (S) => S.poc.odraz, 'Podrž Skok a pusť ho přesně na hraně'], ['Dopadni backflip', (S, o) => (o?.fl < 0 ? 1 : 0)],
  ['Drž grab půl vteřiny', (S, o) => (o?.grab ? o.grabT / .5 : 0)], ['Dopadni dokonale', (S) => S.poc.dokonale], ['Dostaň násobič na ×4', (S) => (S.M - 1) / 3], ['Dopadni otočku 540', (S, o) => (o?.sp >= 540 ? 1 : 0)],
  ['Skoč dál než 25 metrů', (S, o) => (o?.delka ?? 0) / 25], ['Dopadni cork', (S, o) => (o?.ko ? 1 : 0)], ['Dva dokonalé dopady po sobě', (S) => S.poc.radou / 2], ['Přidej k saltu grab', (S, o) => (o?.fl && o.grab ? 1 : 0)],
  ['Nasbírej 20 000 v jednom řetězu', (S) => S.P * S.M / 20000], ['Vydrž ve vzduchu dvě vteřiny', (S, o) => (o?.t ?? 0) / 2], ['Dopadni 720 s grabem', (S, o) => (o?.sp >= 720 && o.grab ? 1 : 0)], ['Sjeď zábradlí a hned přidej trik', (S) => S.poc.poRailu],
  ['Dopadni dvojité salto', (S, o) => (Math.abs(o?.fl ?? 0) > 1 ? 1 : 0)], ['Dostaň násobič na ×8', (S) => (S.M - 1) / 7], ['Skoč dál než 40 metrů', (S, o) => (o?.delka ?? 0) / 40], ['Dopadni double cork', (S, o) => (o?.ko > 1 ? 1 : 0)],
  ['Tři dokonalé dopady po sobě', (S) => S.poc.radou / 3], ['Dopadni otočku 1080', (S, o) => (o?.sp >= 1080 ? 1 : 0)], ['Nasbírej 100 000 v jednom řetězu', (S) => S.P * S.M / 1e5]];
export class Kniha {
  constructor() { this.D = { T: {}, sum: 0, ukol: 0 }; try { Object.assign(this.D, JSON.parse(localStorage.getItem(KLIC) ?? '{}')); } catch { /* soukrome okno */ } this.ukolD = 0; }
  uloz() { try { localStorage.setItem(KLIC, JSON.stringify(this.D)); } catch { /* soukrome okno */ } }
  get pocet() { return VSE.filter((t) => this.D.T[t]).length; }
  get uroven() { let u = 0; while (u + 1 < UROVNE.length && this.D.sum >= UROVNE[u + 1][0]) u++; return u; }
  /** Bundy, ktere uz jsou odemcene, a ta, kterou ma jezdec na sobe. */
  get bundy() { return UROVNE.slice(0, this.uroven + 1).map((u) => u[2]); }
  get bunda() { return this.bundy.includes(this.D.bunda) ? this.D.bunda : UROVNE[0][2]; }
  oblec(jm) { if (this.bundy.includes(jm)) { this.D.bunda = jm; this.uloz(); } }
  /** Zaznamy knihy, do kterych trik patri: 1620 se pocita jako 1440, cork 1080 jako cork 900. */
  jmena(o) {
    const sp = Math.abs(o.sp ?? 0), f = Math.abs(o.fl ?? 0), L = [], rada = (zac, x) => { const V = VSE.filter((t) => t.startsWith(zac) && /^\d+$/.test(t.slice(zac.length))).map((t) => +t.slice(zac.length)).filter((n) => n <= x); if (V.length) L.push(zac + Math.max(...V)); };
    if (o.ko) { const n = Math.min(3, o.ko); rada(velke(`${NAS[n]}cork `), sp); if (n > 1 && !L.length) rada('Cork ', sp); } else if (f && sp) rada(o.fl < 0 ? 'Cork ' : 'Misty ', sp + 360 * f); else if (f) { const t = velke(`${NAS[Math.min(4, f)]}${o.fl < 0 ? 'backflip' : 'frontflip'}`); L.push(VSE.includes(t) ? t : velke(`${o.fl < 0 && f > 2 ? 'Triple back' : `Double ${o.fl < 0 ? 'back' : 'front'}`}flip`)); } else if (sp) rada('', sp);
    if (o.grab) L.push(o.grab); if (o.rail) L.push(o.rail); if (o.sw && (sp || f)) L.push('Switch'); return L.filter((t) => VSE.includes(t)); }
  /** Dopadnuty trik: b = kolik vynesl, d = dokonale. Vrati, co je v knize nove. */
  zapis(o, b, d) { const N = []; for (const t of this.jmena(o)) { const z = (this.D.T[t] ??= { n: 0, b: 0 }); if (!z.n) N.push(t); z.n++; if (b > z.b) z.b = b; if (d) z.d = 1; } this.uloz(); return N; }
  /** Body za jizdu se scitaji porad dal. Vrati novou uroven, kdyz na ni jezdec prave dosahl. */
  pripis(z) { const u = this.uroven; this.D.sum += z; this.uloz(); return this.uroven > u ? UROVNE[this.uroven] : null; }
  get ukolJm() { const U = UKOLY[this.D.ukol % UKOLY.length]; return (this.dotyk && U[2]) || U[0]; }
  /** Prubeh ukolu; vrati odmenu, kdyz je prave splneny. */
  ukol(S, o) { const U = UKOLY[this.D.ukol % UKOLY.length]; this.ukolD = cl(U[1](S, o), 0, 1); if (this.ukolD < 1) return 0; const z = 1500 + 400 * Math.min(20, this.D.ukol); this.ukolD = 0; this.D.ukol++; this.uloz(); return z; }
  /** Kniha do panelu. */
  html(dotyk) { const c = (n) => Math.round(n).toLocaleString('cs-CZ'), u = this.uroven, d = UROVNE[u + 1]; return `<p class="pozn urj"><b>${UROVNE[u][1]}</b>, úroveň ${u + 1}. ${d ? `Do další chybí ${c(d[0] - this.D.sum)} bodů, čeká na ni ${d[2].toLowerCase()} bunda.` : 'Výš už to nejde.'} Zlatá tečka je trik, který jsi dopadl dokonale.</p>` + SKUPINY.map((s) => `<h2>${s.jm}</h2><p class="pozn">${dotyk ? s.tel : s.jak}</p>${s.T.map((t) => { const z = this.D.T[t]; return `<div class="usp${z ? ' ma' : ''}${z?.d ? ' zl' : ''}"><i></i><b>${/^\d/.test(t) && t !== '50-50' ? t + '°' : t}</b><small>${z ? c(z.b) : ''}</small></div>`; }).join('')}`).join(''); }
}
