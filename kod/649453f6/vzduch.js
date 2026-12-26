/** Vzduch, ve kterem se leta: vitr slabne u zeme a sili s vyskou, na navetrnem svahu stoupa, v zavetri klesa a vari se, nad slunnymi stranemi a pod kupovitymi mraky
 *  jsou stoupave proudy. Cista matematika bez grafiky, takze se da zkouset i mimo prohlizec. Osy: +x vychod, +z jih, y = m n. m. */
const PI = Math.PI, cl = (a, b, c) => Math.max(b, Math.min(c, a)), ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
/** v = vitr na startovisti (m/s), smer = odkud fouka (stupne, 0 sever), term = sila termiky 0-1, strop = kam az nosi (m n. m.), tur = turbulence, mraky = nosi i pod mraky, let = co to znamena pro letani */
export const PODMINKY = {
  jasno: { v: 2.3, smer: 214, term: .72, strop: 1800, tur: .8, mraky: 0, kratce: 'slabá termika', let: 'Slabší termika bez mraků, dá se kroužit do 1 800 m.' },
  polojasno: { v: 3.2, smer: 210, term: 1, strop: 1970, tur: 1, mraky: 1, kratce: 'termika pod mraky', let: 'Termika. Stoupá nad slunnými stráněmi a pod mraky.' },
  zatazeno: { v: 6.6, smer: 206, term: 0, strop: 2300, tur: .8, mraky: 0, kratce: 'fouká do svahu', let: 'Svahové létání. Před kopcem to nosí, za kopcem padá.' },
  inverze: { v: 1.1, smer: 205, term: 0, strop: 2300, tur: .15, mraky: 0, kratce: 'moře mraků', let: 'Klidný slet nad mořem mraků, přistání v mlze.' },
  mlha: { v: 1.3, smer: 225, term: 0, strop: 2300, tur: .2, mraky: 0, kratce: 'není vidět na krok', let: 'V mlze se nelétá, není vidět na zem ani na ostatní.' },
  snezi: { v: 2.4, smer: 235, term: 0, strop: 2300, tur: .45, mraky: 0, kratce: 'tichý sníh', let: 'Sníh kazí výhled. Jen slet dolů.' },
  vanice: { v: 10.4, smer: 294, term: 0, strop: 2300, tur: 2.2, mraky: 0, kratce: 'vichřice od Sněžky', let: 'Dnes se nelétá. Fouká od severozápadu přes kopec.' } };
/** Vektor vetru [x, z] pro dane pocasi: kam fouka. */
export const vektor = (d, k = 1) => { const p = PODMINKY[d], a = p.smer * PI / 180; return [-Math.sin(a) * p.v * k, Math.cos(a) * p.v * k]; };
const hs = (i, j, k) => { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1; };
/** Hladky nahodny sum -1..1 */
export const sum3 = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), a = f(x - i), b = f(y - j), c = f(z - k), r = (q, w) => { const u = hs(i, q, w); return u + (hs(i + 1, q, w) - u) * a; }, s = (w) => { const u = r(j, w); return u + (r(j + 1, w) - u) * b; }, u = s(k); return u + (s(k + 1) - u) * c; };
export class Vzduch {
  /** S: vyska(x, z) a vyska lesa les(x, z) v metrech */
  constructor(S, les) { this.S = S; this.les = les ?? (() => 0); this.t = 0; /** kam uz vitr odnesl viry */ this.ax = 0; this.az = 0; this.druh = 'polojasno'; this.P = { ...PODMINKY.polojasno }; this.V = vektor('polojasno'); this.slunce = 1; this.mraky = []; this.termiky = this.hledejTermiky(); this.o = { x: 0, y: 0, z: 0, term: 0, mrak: 0, svah: 0, vir: 0, zem: 0 }; this.razy(); }
  nastav(druh, hned) { this.druh = druh; if (hned) { this.P = { ...PODMINKY[druh] }; this.V = vektor(druh); } }
  /** Kde se odtrhava tepla: jizni strane a hrebinky, nad lesem vic nez nad snehem. Porad na stejnych mistech, jako doma znama „domaci“ termika. */
  hledejTermiky() {
    const h = this.S.vyska, K = [], e = 110, r = ((a) => () => ((a = (a * 16807) % 2147483647) - 1) / 2147483646)(2718), s = [0, .50, .866]; for (let z = -3600; z < 4300; z += 170) for (let x = -5600; x < 3000; x += 170) { const y = h(x, z), gx = (h(x + e, z) - h(x - e, z)) / (2 * e), gz = (h(x, z + e) - h(x, z - e)) / (2 * e), l = Math.hypot(gx, 1, gz), sl = Math.max(0, (s[1] - gz * s[2]) / l), hr = y - (h(x + 260, z) + h(x - 260, z) + h(x, z + 260) + h(x, z - 260)) / 4, L = this.les(x, z); K.push({ x, z, y, q: sl * 1.5 + cl(hr / 40, -.5, .7) + Math.min(.3, L / 60) + r() * .30 }); }
    K.sort((a, b) => b.q - a.q); const T = [{ x: -1790, z: -420, y: h(-1790, -420), q: 1.75, doma: true }]; for (const k of K) { if (T.length > 27) break; if (T.every((t) => Math.hypot(t.x - k.x, t.z - k.z) > 820)) T.push(k); }
    return T.map((t) => { const q = cl((t.q - .9) / .9, .2, 1), n = t.doma ? .22 : r(); return { ...t, R: 74 + 36 * r() + (t.doma ? 14 : 0), w: t.doma ? 3.3 : 1.7 + 2.1 * r(), per: t.doma ? 380 : 420 + 420 * r(), faze: n }; }); }
  /** Vitr v narazech: sila i smer se pomalu meni. */
  razy() { const t = this.t, k = 1 + .17 * sum3(t / 11, 3.1, 0) + .10 * sum3(t / 3.7, 9.4, 0) * Math.min(1.6, this.P.tur), a = .20 * sum3(t / 24, 17.2, 0) * Math.min(1.4, .5 + this.P.tur * .5), c = Math.cos(a), s = Math.sin(a), [x, z] = this.V; this.vx = (x * c - z * s) * k; this.vz = (x * s + z * c) * k; }
  /** slunce = vyska slunce nad obzorem (sinus), stin = kolik ho ubyva oblacnosti */
  krok(dt, slunce = .5, stin = 0) { this.t += dt; const k = 1 - Math.exp(-dt * .35), c = PODMINKY[this.druh], v = vektor(this.druh); for (const j of ['v', 'term', 'strop', 'tur', 'mraky']) this.P[j] += (c[j] - this.P[j]) * k; this.V[0] += (v[0] - this.V[0]) * k; this.V[1] += (v[1] - this.V[1]) * k; this.slunce = cl((slunce - .10) / .34, 0, 1) * (1 - stin); this.razy(); this.ax += this.vx * dt; this.az += this.vz * dt; }
  /** Kupovite mraky kolem hrace: pod kazdym dost velkym stoupa vzduch. K = kupy z mraky.js, m = posun a pokryti oblohy (U.mraky), zaklad mraku y. */
  podMraky(K, m, x, z, L = 28000) { this.mraky.length = 0; if (this.P.mraky < .1) return; for (const k of K) { const s = Math.max(0, Math.min(1, 1 - 1.35 * k.p - 1.02 + 1.35 * m.z)); if (s < .16) continue; let dx = k.x - m.x - x, dz = k.z - m.y - z; dx -= Math.round(dx / L) * L; dz -= Math.round(dz / L) * L; if (dx * dx + dz * dz > 5200 ** 2) continue; const r = Math.min(k.rx, k.rz); this.mraky.push({ x: x + dx, z: z + dz, y: m.w, h: 980 * k.h * .92, rx: k.rx * (.55 + .45 * s), rz: k.rz * (.55 + .45 * s), c: k.c, s: k.s, R: 92 + Math.min(80, r * .10), w: 2.3 + 2.6 * Math.min(1, s * 1.5) * Math.min(1, .5 + r / 900) }); } }
  /** Jak moc fouka ve vysce ag nad zemi (nad lesem se pocita od korun) a y nad morem, proti startovisti. */
  profil(ag, y) { return (.42 + .58 * (1 - Math.exp(-Math.max(0, ag) / 11))) * (1 + cl(y - 1240, -640, 1300) * .00042); }
  /** Zivost stoupaveho proudu: nabehne, nosi, dosloužil a za chvili znovu. */
  zivot(T) { const f = (this.t / T.per + T.faze) % 1; return ss(0, .10, f) * (1 - ss(.66, .80, f)); }
  /** Stred stoupaku T ve vysce y: vitr ho naklani. */
  stred(T, y) { const H = Math.max(0, y - T.y), k = Math.min(.95, .30 * Math.hypot(...this.V)) * H, l = Math.hypot(...this.V) || 1, q = 26 * sum3(y / 190, T.faze * 77, this.t / 60); return [T.x + this.V[0] / l * k + q, T.z + this.V[1] / l * k + 26 * sum3(y / 190, T.faze * 77 + 31, this.t / 60)]; }
  /** Stoupani od jednoho stoupaku ve vzdalenosti d od stredu: jadro nese, okolo je klesani. */
  static jadro(d, R) { const u = d / R; return u > 3.2 ? 0 : Math.exp(-u * u * 1.15) * 1.12 - .24 * Math.exp(-((u - 1.75) ** 2) * 4.2); }
  /** Pohyb vzduchu v bode. Vysledek je porad tentyz objekt. drobne = i s viry (pro kridlo), jinak jen hlavni proudeni. */
  v(x, y, z, drobne = true, o = this.o) {
    const S = this.S, zem = S.vyska(x, z), L = this.les(x, z), ag = y - zem, agL = ag - L * .8, P = this.P, pr = this.profil(agL, y), vx = this.vx * pr, vz = this.vz * pr, V = Math.hypot(this.vx, this.vz) || 1e-6, ux = this.vx / V, uz = this.vz / V;
    // proudeni kopiruje svah: cim vys nad nim, tim slabsi, a zdviha se uz pred kopcem
    const d = Math.min(420, ag * .62), e = 34 + ag * .34, X = x + ux * d, Z = z + uz * d, sk = (S.vyska(X + ux * e, Z + uz * e) - S.vyska(X - ux * e, Z - uz * e)) / (2 * e), D = Math.exp(-Math.max(0, ag) / 215), zv = Math.max(0, -sk) * D, svah = V * 1.12 * (sk > 0 ? sk * .92 : sk * .80) * D * Math.min(1, .35 + ag / 14);
    let term = 0, okr = 0, mrak = 0; const si = P.term * this.slunce; if (si > .02 && ag > 0) {
      for (const T of this.termiky) { if (Math.abs(T.x - x) > 1500 || Math.abs(T.z - z) > 1500) continue; const zi = this.zivot(T); if (zi < .02) continue; const [cx, cz] = this.stred(T, y), H = Math.max(0, y - T.y), R = T.R * (1 + H / 2600), q = Math.hypot(x - cx, z - cz); if (q > R * 3.2) continue; const j = Vzduch.jadro(q, R), s = T.w * si * zi * Math.min(1, .25 + (ag / 260) ** .6) * (1 - ss(P.strop - 170, P.strop, y)) * (1 + .22 * sum3(y / 95 - this.t * .018, T.faze * 91, 0)); term += j * s; okr = Math.max(okr, s * Math.exp(-((q / R - .95) ** 2) * 5)); }
      if (P.mraky > .1) for (const M of this.mraky) { const pod = Math.max(0, M.y - y), cx = M.x - ux * pod * .22, cz = M.z - uz * pod * .22, q = Math.hypot(x - cx, z - cz); if (y > M.y - 25) { const dx = x - M.x, dz = z - M.z, a = (dx * M.c + dz * M.s) / M.rx, b = (-dx * M.s + dz * M.c) / M.rz, e = 1 - a * a - b * b; if (e > 0) mrak = Math.max(mrak, ss(0, .22, e) * ss(M.y - 25, M.y + 30, y) * (1 - ss(.75, 1.05, (y - M.y) / (M.h * Math.sqrt(e))))); } if (q > M.R * 3.2) continue; /* pod zakladnou mrak saje, uvnitr nese az k vrcholu */ const s = M.w * si * P.mraky * ss(40, 330, ag) * (1 + .85 * ss(M.y - 230, M.y + 40, y)) * (1 - ss(M.y + M.h * .62, M.y + M.h * .85, y)); term += Vzduch.jadro(q, M.R) * s; okr = Math.max(okr, s * Math.exp(-((q / M.R - .95) ** 2) * 5)); } }
    let wx = vx, wy = svah + cl(term, -1.3, 5.5), wz = vz; const sil = P.tur * (.035 + .085 * V * pr * Math.exp(-Math.max(0, agL) / 130) * (1 + 3.2 * Math.min(1, zv * 2.4)) + .30 * okr + .55 * mrak); if (drobne) { const a = (x - this.ax) / 46, b = y / 40, c = (z - this.az) / 46, T = this.t / 9; wx += sil * (1.25 * sum3(a, b + T, c) + .75 * sum3(a * 2.9 + 7, b * 2.9, c * 2.9)); wy += sil * (1.25 * sum3(a + 31, b, c + T) + .85 * sum3(a * 2.9 + 53, b * 2.9, c * 2.9)); wz += sil * (1.25 * sum3(a, b + 71, c - T) + .75 * sum3(a * 2.9, b * 2.9 + 23, c * 2.9)); }
    if (ag < 6) wy *= cl(ag / 6, 0, 1); o.x = wx; o.y = wy; o.z = wz; o.term = term; o.mrak = mrak; o.svah = svah; o.vir = sil; o.zem = zem; return o; }
}
