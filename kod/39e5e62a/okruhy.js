/** Posuvne okruhy terenu: podrobna mapa Cerne hory zustava, stredni (a kdyz je treba, i daleky) okruh se vymeni podle toho, kde hrac je.
 *  Data pripravi vlakno na pozadi, vymena na graficke karte je pak otazka jednoho snimku. */
import { U, REZIM } from './spolecne.js';
export const vlakno = () => new Worker(new URL('./cesty_prace.js', import.meta.url), { type: 'module' });
/** Prepsani casti textury primo na karte (three by nahraval celou). */
export function nahraj(R, tex, data, w, h, bpp, vrstva = 0, uroven = 0) { const b = R.backend; if (!b.get(tex).texture) R.initTexture(tex); b.device.queue.writeTexture({ texture: b.get(tex).texture, mipLevel: uroven, origin: [0, 0, vrstva] }, data, { bytesPerRow: w * bpp, rowsPerImage: h }, [w, h, 1]); }
const SV = 'assets/svet/', OK = 'assets/okruhy/';
export class Okruhy {
  constructor(R, S, stiny) { Object.assign(this, { R, S, stiny }); this.jm = 'cerna'; this.jm3 = 'cerna'; this.M = { cerna: { c2: [0, 0], c3: [0, 0], h2: S.m.h2, h3: S.m.h3 } }; this.ceka = null; /** co se ma stat po vymene: f(data, udaje, hned = najednou, obraz stejne nic neukazuje) */ this.naZmenu = []; /** a az stoji domy noveho okruhu */ this.naVes = []; this.hot = fetch(OK + 'okruhy.json').then((r) => r.json()).then((m) => Object.assign(this.M, m)).catch(() => 0); }
  /** Jak daleko je bod od kraje okruhu (m); zaporne = venku. */
  rezerva(jm, x, z) { const c = this.M[jm]?.c2; return c ? 7380 - Math.max(Math.abs(x - c[0]), Math.abs(z - c[1])) : -1e9; }
  /** Ktery okruh je pro misto nejlepsi. Zustava ten, co je, dokud nema kraj bliz nez 2,2 km. */
  vyber(x, z) { if (Math.max(Math.abs(x), Math.abs(z)) < 4200) return 'cerna'; if (this.rezerva(this.jm, x, z) > 2200) return this.jm; let b = this.jm, m = this.rezerva(this.jm, x, z) + 700; for (const k in this.M) { const r = this.rezerva(k, x, z); if (r > m) { m = r; b = k; } } return b; }
  nacti(jm) { if (this.ceka?.jm === jm) return this.ceka.p; const M = this.M[jm], j3 = M.j3 ?? (M.c3 && jm !== 'cerna' ? jm : 'cerna'), p = new Promise((ok, ne) => { const v = (this.v ??= vlakno()); v.onmessage = (e) => (e.data.chyba ? ne(new Error(e.data.chyba)) : ok(e.data)); const abs = (u) => new URL(u, document.baseURI).href; v.postMessage({ co: 'okruh', B: abs(jm === 'cerna' ? SV : `${OK}${jm}/`), B3: abs(j3 === 'cerna' ? SV : `${OK}${j3}/`), c2: M.c2, h2: M.h2, ...(j3 !== this.jm3 ? { c3: this.M[j3].c3, h3: this.M[j3].h3 } : {}), lehky: REZIM.lehky }); }).then((d) => ({ ...d, jm, j3 })); this.ceka = { jm, p }; return p; }
  /** Vymena: vysky, normaly, snimek, les a stiny. */
  nasad(d, hned = true) {
    const { R, S } = this, M = this.M[d.jm]; this.jm = d.jm; S.H2.set(d.H2); S.c2 = [...M.c2]; nahraj(R, S.h2, d.H2, 2048, 2048, 4); nahraj(R, S.nor, d.N2, 2048, 2048, 4, 1); S.l2 = d.l2; nahraj(R, S.les2, d.s2, 2048, 2048, 1); this.obraz(S.zima2, d.z2);
    if (d.H3) { this.jm3 = d.j3; S.H3.set(d.H3); S.c3 = [...this.M[d.j3].c3]; nahraj(R, S.h3, d.H3, 2048, 2048, 4); nahraj(R, S.nor, d.N3, 2048, 2048, 4, 2); this.obraz(S.zima3, d.z3); } R.backend.generateMipmaps(S.nor); S.naVysky(); U.okr.value.set(...S.c2, ...S.c3); if (hned) this.stiny.spocti(1); else this.stiny.postupne(1); this.ceka = null; for (const f of this.naZmenu) f(d, M, hned); }
  obraz(t, b) { t.image?.close?.(); t.image = b; t.needsUpdate = true; }
  /** Kazdy snimek: kdyz je hrac jinde, pripravi a vymeni okruh. hned = pockat (pri zacatku na novem miste). */
  async presun(x, z) { await this.hot; const jm = this.vyber(x, z); if (jm !== this.jm) this.nasad(await this.nacti(jm)); return this.jm; }
  krok(x, z) { if (this.bezi) return; const jm = this.vyber(x, z); if (jm === this.jm) return; this.bezi = true; this.nacti(jm).then((d) => { if (this.jm !== jm) this.nasad(d, false); }).catch((e) => { console.warn('okruh', jm, e); this.zakaz = jm; this.ceka = null; }).finally(() => { this.bezi = false; }); }
}
