/** Body na lyzich a snowboardu: triky, zabradli, carving, tesne prujezdy a sprcha snehem se skladaji do retezu. Kazda nova vec zvedne nasobic, retez se pripise po chvili cisté jizdy
 *  a pri padu propadne. Stejny ukazatel jako u smyku auta. */
const KLIC = 'cerna-hora.styl', cl = (a, b, c) => Math.max(b, Math.min(c, a)), cislo = (n) => Math.round(n).toLocaleString('cs-CZ'), DOBA = 3.4;
export class Styl {
  constructor() { this.nej = {}; try { this.nej = JSON.parse(localStorage.getItem(KLIC) ?? '{}'); } catch { /* soukrome okno */ } this.ud = []; this.novaJizda(); }
  uloz() { try { localStorage.setItem(KLIC, JSON.stringify(this.nej)); } catch { /* soukrome okno */ } }
  novaJizda() { this.celkem = 0; this.konecR(); }
  konecR() { this.P = 0; this.M = 1; this.T = 0; this.co = ''; this.cot = 0; this.druhy = new Map(); this.n = 0; this.kr = 0; this.krS = 0; }
  /** Nova vec do retezu. druh = podle ceho se pozna opakovani; opakovana vynese min. */
  pridej(jm, b, druh = jm) { const n = this.druhy.get(druh) ?? 0; b = Math.round(b * .62 ** n / 10) * 10; this.druhy.set(druh, n + 1); this.P += b; if (n < 2 && this.n++ > 0) this.M = Math.min(10, this.M + 1); this.T = DOBA; this.co = jm; this.cot = 2.2; return b; }
  /** Pad: rozdelany retez je pryc. */
  ztrata() { const z = Math.round(this.P * this.M); if (this.P > 0) this.ud.push(['ztrata', z]); this.konecR(); return z; }
  /** Kolik by trik vynesl; pamatuje si nejlepsi. */
  trik(o) { const k = o.cist > 1 ? 1.2 : .6, b = this.pridej(o.jm + (o.cist > 1 ? '' : ', na doraz'), (o.body + Math.max(0, (o.t ?? 0) - .7) * 260) * k, o.jm.replace(/^Switch /, '')); if (b > (this.nej.trik?.b ?? 0)) { this.nej.trik = { b, jm: o.jm }; this.uloz(); } return b; }
  /** klid = jezdec jede po snehu; carv 0-1 jak cisty a ostry oblouk zrovna jede */
  krok(dt, { klid, carv = 0, v = 0 }) {
    this.cot -= dt; if (carv > .02) { this.kr += dt; this.P += dt * 85 * carv * Math.min(1.6, v / 14); if (this.P > 40) this.T = Math.max(this.T, 1.5); const st = [[1.1, 'Carving', 150], [2.4, 'Čistý oblouk', 300], [4, 'Bok na sněhu', 600]][this.krS]; if (st && this.kr > st[0]) { this.pridej(st[1], st[2], 'carv' + this.krS); this.krS++; } this.krP = .8; } else if ((this.krP = (this.krP ?? 0) - dt) < 0) { this.kr = 0; this.krS = Math.max(0, this.krS - (this.krS && this.n < 1 ? 1 : 0)); }
    if (this.P <= 0 || !klid) return; this.T -= dt; if (this.T > 0) return; const z = Math.round(this.P * this.M / 10) * 10; if (z < 50) return this.konecR(); this.celkem += z; const rek = z > (this.nej.retez ?? 0); if (rek) this.nej.retez = z; if (this.celkem > (this.nej.jizda ?? 0)) this.nej.jizda = this.celkem; this.uloz(); this.ud.push([rek ? 'rekord' : 'zisk', z]); this.konecR(); }
}
/** Cislo, nasobic, posledni kousek a cara, za jak dlouho se retez pripise. */
export class StylHud {
  constructor(ui) { const h = ui.querySelector('.hud'), d = document.createElement('div'); d.className = 'ahud shud'; d.innerHTML = '<div class="smyk" aria-hidden="true"><b></b><i></i><small></small><u></u></div>'; h.append(d); this.o = d; this.sm = d.firstChild; this.p = {}; this.dob = 0; d.hidden = true; }
  text(k, s, t) { if (this.p[k] === t) return; this.p[k] = t; this.sm.querySelector(s).textContent = t; }
  konec(t, zle) { const z = this.sm; this.p = {}; z.querySelector('b').textContent = t; z.querySelector('i').textContent = ''; z.querySelector('small').textContent = zle ? 'řetěz ztracen' : ''; z.style.setProperty('--t', 0); z.classList.add('hotovo'); z.classList.toggle('zle', !!zle); this.dob = 1.7; }
  krok(dt, S) { if (this.dob > 0) { this.dob -= dt; if (this.dob <= 0 || S.P > 60) { this.dob = 0; this.sm.classList.remove('hotovo', 'zle'); } } const z = this.sm, je = S.P > 60 || this.dob > 0; z.classList.toggle('je', je); if (!je || S.P <= 60) return; this.text('b', 'b', cislo(S.P)); this.text('i', 'i', S.M > 1 ? '×' + S.M : ''); this.text('s', 'small', S.cot > 0 ? S.co : ''); const t = cl(S.T / DOBA, 0, 1).toFixed(2); if (t !== this.p.t) { this.p.t = t; z.style.setProperty('--t', t); } }
}
export { cislo };
