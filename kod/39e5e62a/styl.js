/** Body na lyzich a snowboardu: triky, zabradli, carving, tesne prujezdy a sprcha snehem se skladaji do retezu. Kazda nova vec zvedne nasobic, retez se pripise po chvili ciste jizdy
 *  a pri padu propadne. Dokonaly dopad zvedne nasobic o dva. Ukazatel je stejny jako u smyku auta: cislo, ktere zije, kruh s nasobicem a pod nim jmeno triku. */
import { Kniha } from './kniha.js';
const KLIC = 'cerna-hora.styl', cl = (a, b, c) => Math.max(b, Math.min(c, a)), cislo = (n) => Math.round(n).toLocaleString('cs-CZ'), DOBA = 4.2, desetiny = (n) => n.toFixed(1).replace('.', ',');
export const DOPADY = ['', 'Na doraz', 'Čistý dopad', 'Dokonalý dopad'];
export class Styl {
  constructor(klic = KLIC, kniha = new Kniha()) { this.klic = klic; this.nej = {}; try { this.nej = JSON.parse(localStorage.getItem(klic) ?? '{}'); } catch { /* soukrome okno */ } this.kniha = kniha; this.ud = []; this.novaJizda(); }
  uloz() { try { localStorage.setItem(this.klic, JSON.stringify(this.nej)); } catch { /* soukrome okno */ } }
  novaJizda() { this.celkem = 0; this.konecR(); this.jizda = { trik: null, delka: 0, triku: 0, dokonale: 0 }; }
  konecR() { this.P = 0; this.M = 1; this.T = 0; this.co = ''; this.cot = 0; this.druhy = new Map(); this.n = 0; this.kr = 0; this.krS = 0; this.poc = { odraz: 0, dokonale: 0, radou: 0, poRailu: 0 }; this.rail0 = false; }
  /** Nova vec do retezu. druh = podle ceho se pozna opakovani; opakovana vynese min. */
  pridej(jm, b, druh = jm) { const n = this.druhy.get(druh) ?? 0; b = Math.round(b * .62 ** n / 10) * 10; this.druhy.set(druh, n + 1); this.P += b; if (n < 2 && this.n++ > 0) this.nasob(1); this.T = DOBA; this.co = jm; this.cot = 2.6; return b; }
  nasob(k) { const M = Math.min(10, this.M + k); if (M > this.M) this.ud.push(['nasobic', (this.M = M)]); }
  /** Drobnost navic: vyskoci pod cislem, nasobic nezveda. */
  bonus(jm, b, zel) { this.P += b; this.T = Math.max(this.T, DOBA * .8); this.ud.push(['bonus', jm, b, zel]); }
  /** Pad: rozdelany retez je pryc. */
  ztrata() { const z = Math.round(this.P * this.M); if (this.P > 0) this.ud.push(['ztrata', z]); this.konecR(); this.det = null; return z; }
  /** Odraz ze snehu: kv 2 presne na hrane, 1 skoro. */
  odraz(o) { if (o.na && o.kdy) return void this.ud.push(['bonus', o.kdy < 0 ? 'Brzký odraz' : 'Pozdní odraz', 0]); if (o.kv < 2) return; this.poc.odraz = 1; this.bonus('Přesný odraz', 150); this.ukol(); }
  /** Dopadnuty trik nebo dlouhy skok. o = vysledek z triky.js a jizda.js; vraci, kolik vynesl. */
  trik(o) {
    const k = [0, .6, 1.2, 1.6][o.cist], let_ = Math.max(0, (o.t ?? 0) - .7) * 260 + Math.max(0, (o.vyska ?? 0) - 1) * 90 + Math.max(0, (o.delka ?? 0) - 12) * 14, jm = o.jm || (o.t > 1.8 ? 'Obří skok' : 'Skok'), dok = o.cist > 2, b = this.pridej(jm, ((o.body ?? 0) + let_) * k, jm.replace(/^Switch /, '')), J = this.jizda;
    if (dok) { this.nasob(1); this.poc.dokonale = 1; this.poc.radou++; J.dokonale++; } else this.poc.radou = 0; if (this.rail0 && o.jm) this.poc.poRailu = 1; this.rail0 = false; this.det = { k: o.cist, T: 3.2, t: [DOPADY[o.cist], `${desetiny(o.t)}\u00a0s`, `${Math.round(o.delka ?? 0)}\u00a0m${o.vyska > 2.4 ? `, ${desetiny(o.vyska)}\u00a0m vysoko` : ''}`].join(', ') };
    if (o.jm) { J.triku++; if (!J.trik || b > J.trik.b) J.trik = { b, jm: o.jm }; if (b > (this.nej.trik?.b ?? 0)) this.nej.trik = { b, jm: o.jm }; for (const t of this.kniha.zapis(o, b, dok)) this.bonus(`Nový trik: ${t}`, 500, true); }
    J.delka = Math.max(J.delka, o.delka ?? 0); const d = Math.round(o.delka ?? 0); if (d > (this.nej.delka ?? 0)) { if (d >= 18 && this.nej.delka) this.ud.push(['bonus', `Tvůj nejdelší skok, ${d}\u00a0m`, 0, true]); this.nej.delka = d; } if ((o.vyska ?? 0) > (this.nej.vyska ?? 0)) this.nej.vyska = +o.vyska.toFixed(1); if (o.t > (this.nej.cas ?? 0)) this.nej.cas = +o.t.toFixed(2); this.uloz(); this.ukol(o); return b; }
  /** Zabradli: jm druh skluzu, b body. */
  zabradli(jm, b, druh) { const r = this.pridej(jm, b, 'rail' + druh); this.rail0 = true; for (const t of this.kniha.zapis({ rail: druh }, r, false)) this.bonus(`Nový trik: ${t}`, 500, true); return r; }
  ukol(o) { const z = this.kniha.ukol(this, o); if (!z) return; this.P += z; this.T = Math.max(this.T, DOBA * .8); this.poc.odraz = this.poc.dokonale = this.poc.poRailu = 0; this.ud.push(['ukol', z]); }
  /** klid = jezdec jede po snehu; carv 0-1 jak cisty a ostry oblouk zrovna jede */
  krok(dt, { klid, carv = 0, v = 0 }) {
    this.cot -= dt; if (this.det && klid && (this.det.T -= dt) < 0) this.det = null; if (carv > .02) { this.kr += dt; this.P += dt * 85 * carv * Math.min(1.6, v / 14); if (this.P > 40) this.T = Math.max(this.T, 1.5); const st = [[1.1, 'Carving', 150], [2.4, 'Čistý oblouk', 300], [4, 'Bok na sněhu', 600]][this.krS]; if (st && this.kr > st[0]) { this.pridej(st[1], st[2], 'carv' + this.krS); this.krS++; } this.krP = .8; } else if ((this.krP = (this.krP ?? 0) - dt) < 0) { this.kr = 0; this.krS = Math.max(0, this.krS - (this.krS && this.n < 1 ? 1 : 0)); }
    if (this.P > 60 && (this.tu = (this.tu ?? 0) + dt) > .3) { this.tu = 0; this.ukol(); }
    if (this.P <= 0 || !klid) return; this.T -= dt; if (this.T <= 0) this.pripis(); }
  /** Retez se pripise: po chvili ciste jizdy, nebo v cili trati. */
  pripis() {
    const z = Math.round(this.P * this.M / 10) * 10; if (z < 50) return this.konecR(); this.celkem += z; const rek = z > (this.nej.retez ?? 0); if (rek) this.nej.retez = z; if (this.celkem > (this.nej.jizda ?? 0)) this.nej.jizda = this.celkem; this.uloz(); this.ud.push([rek ? 'rekord' : 'zisk', z]); const u = this.kniha.pripis(z); if (u) this.ud.push(['uroven', u]); this.konecR(); }
  /** Konec jizdy po trati: zapise nejlepsi soucet, vrati, jestli je to rekord. */
  konecTrati(jm) { const T = (this.nej.trate ??= {}), r = this.celkem > (T[jm] ?? 0); if (r) T[jm] = this.celkem; this.uloz(); return r; }
}
/** Ukazatel nahore uprostred. Ve vzduchu roste jmeno triku, po dopadu pod nim stoji, jak se povedl. Dole je cara nabiti odrazu. */
export class StylHud {
  constructor(ui, tr = '') { const h = ui.querySelector('.hud'), d = document.createElement('div'); d.className = 'ahud shud ' + tr; d.innerHTML = '<div class="dri sdri" aria-hidden="true"><div class="dc"><b></b><em><s></s><i></i></em></div><u></u><strong></strong><p class="det"></p><div class="dov"></div></div><div class="nab" aria-hidden="true"><b>Teď</b><i></i></div><p class="ukl"><small>Úkol</small><span></span><q></q></p>'; h.append(d); this.o = d; this.sm = d.querySelector('.dri'); this.nb = d.querySelector('.nab'); this.dov = d.querySelector('.dov'); this.uk = d.querySelector('.ukl'); this.kr = d.querySelector('em'); this.jm = d.querySelector('strong'); this.p = {}; this.dob = 0; d.hidden = true; }
  text(k, o, t) { if (this.p[k] === t) return; this.p[k] = t; o.textContent = t; }
  puls(k) { this.pu = Math.max(this.pu ?? 1, k); }
  nasobic() { this.kr.classList.remove('bum'); void this.kr.offsetWidth; this.kr.classList.add('bum'); this.puls(1.22); }
  /** Dopadl trik: jmeno poskoci, dokonaly dopad zezlatne. */
  dopadl(k) { const j = this.jm; j.classList.remove('bum'); void j.offsetWidth; j.classList.add('bum'); this.sm.dataset.k = k; this.puls(1.12 + .06 * k); }
  dovednost(jm, b, zel) { const e = document.createElement('span'); e.innerHTML = b ? `${jm}<b>+${cislo(b)}</b>` : jm; if (zel) e.className = 'zel'; this.dov.prepend(e); while (this.dov.children.length > 2) this.dov.lastChild.remove(); const t = zel ? 2800 : 1500; setTimeout(() => e.classList.add('pryc'), t); setTimeout(() => e.remove(), t + 450); }
  konec(t, zle) { const z = this.sm; this.p = {}; this.uk0 = 0; z.querySelector('.dc b').textContent = t; z.querySelector('i').textContent = ''; if (zle) { this.dov.textContent = ''; this.dovednost('Kombo ztraceno', 0); } z.style.setProperty('--t', 0); z.style.setProperty('--k', 1); this.kv = 1; z.classList.add('hotovo'); z.classList.toggle('zle', !!zle); this.dob = 1.8; }
  /** Nabiti odrazu n 0-1; ted = prave ted pustit. */
  nabiti(n, ted) { const o = this.nb, je = n > .02; if (je !== this.nj) o.classList.toggle('je', (this.nj = je)); if (!je) return; const v = n.toFixed(2); if (v !== this.nv) o.style.setProperty('--n', (this.nv = v)); if (!!ted !== !!this.nt) o.classList.toggle('ted', (this.nt = !!ted)); }
  /** Ukol, ktery prave bezi; splneny chvili zelene sviti. */
  ukol(dt, K) { if (this.ut > 0) { this.ut -= dt; return; } this.uk.classList.remove('hotovo'); this.text('u', this.uk.children[1], K.ukolJm); const v = K.ukolD.toFixed(2); if (v !== this.uv) this.uk.style.setProperty('--u', (this.uv = v)); }
  splneno(z) { this.uk.classList.add('hotovo'); this.uk.style.setProperty('--u', (this.uv = 1)); this.uk.children[1].textContent = `Splněno, +${cislo(z)}`; this.p.u = null; this.ut = 2.6; }
  /** ziv = jmeno triku, ktery se prave toci */
  krok(dt, S, ziv) {
    this.ukol(dt, S.kniha);
    if (this.dob > 0) { this.dob -= dt; if (this.dob <= 0 || S.P > 60) { this.dob = 0; this.sm.classList.remove('hotovo', 'zle'); } } const z = this.sm, body = S.P > 60 || this.dob > 0, jm = ziv || (S.cot > 0 ? S.co : '') || '', je = body || !!jm; z.classList.toggle('je', je); if (!je) { this.pu = 1; delete z.dataset.k; return; } z.classList.toggle('jenjm', !body); z.classList.toggle('zivy', !!ziv); this.text('j', this.jm, jm); this.text('d', z.querySelector('.det'), !ziv && S.det ? S.det.t : ''); if (ziv) delete z.dataset.k;
    this.pu = 1 + ((this.pu ?? 1) - 1) * Math.exp(-dt * 9); const kv = this.dob > 0 ? 1 : this.pu; if (Math.abs(kv - (this.kv ?? 0)) > .004) { this.kv = kv; z.style.setProperty('--k', kv.toFixed(3)); } if (S.P <= 60 || this.dob > 0) return; this.uk0 = (this.uk0 ?? 0) > S.P ? S.P : (this.uk0 ?? 0) + (S.P - (this.uk0 ?? 0)) * (1 - Math.exp(-dt * 11)); this.text('b', z.querySelector('.dc b'), cislo(this.uk0)); this.text('i', z.querySelector('i'), '×' + S.M); z.style.setProperty('--t', cl(S.T / DOBA, 0, 1).toFixed(3)); z.style.setProperty('--m', (S.M / 10).toFixed(2)); if (z.dataset.m !== String(S.M)) z.dataset.m = S.M; }
}
export { cislo };
