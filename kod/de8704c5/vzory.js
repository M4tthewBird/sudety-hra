/** Kreslene vzory: z tahu prstem (nebo mysi) pozna trik. Rovne dolu backflip, nahoru frontflip, do stran pul otocky, kolecko cela otocka (dve kolecka dve),
 *  sikmo dolu cork, sikmo nahoru misty, dolu-nahoru-dolu dvojite salto, blesk Z dvojity cork. */
const PI = Math.PI, D = PI / 180;
/** Tah prevzorkovany na n stejne vzdalenych bodu. */
function rovnomerne(B, n = 72) { let L = 0; const c = [0]; for (let i = 1; i < B.length; i++) c.push((L += Math.hypot(B[i][0] - B[i - 1][0], B[i][1] - B[i - 1][1]))); const o = []; for (let i = 0, k = 1; i < n; i++) { const d = L * i / (n - 1); while (k < B.length - 1 && c[k] < d) k++; const t = (d - c[k - 1]) / (c[k] - c[k - 1] || 1); o.push([B[k - 1][0] + (B[k][0] - B[k - 1][0]) * t, B[k - 1][1] + (B[k][1] - B[k - 1][1]) * t]); } return [o, L]; }
const zab = (a) => a - Math.round(a / (2 * PI)) * 2 * PI;
/** B = [[x, y], ...] v bodech obrazovky. Vraci { co, sp, fl, ko } (radiany, sp + vlevo), nebo null. rozm = velikost plosky. */
export function rozpoznej(B, rozm = 260) {
  if (B.length < 3) return null; const [P, L] = rovnomerne(B), n = P.length; if (L < rozm * .16) return null; const k = 3, sm = []; for (let i = 0; i < n - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 2)]; sm.push(Math.atan2(b[1] - a[1], b[0] - a[0])); }
  // rohy: misto, kde se tah prudce obrati, na rozdil od kolecka, ktere se staci plynule
  const rohy = []; for (let i = k; i < n - 1 - k; i++) { const z = Math.abs(zab(sm[i + k] - sm[i - k])); if (z > 100 * D && (!rohy.length || i - rohy.at(-1).i > 6)) rohy.push({ i, z }); else if (rohy.length && i - rohy.at(-1).i <= 6 && z > rohy.at(-1).z) rohy[rohy.length - 1] = { i, z }; }
  let W = 0; for (let i = 1; i < sm.length; i++) W += zab(sm[i] - sm[i - 1]); const px = P.map((p) => p[0]), py = P.map((p) => p[1]), bw = Math.max(...px) - Math.min(...px), bh = Math.max(...py) - Math.min(...py), dx = P.at(-1)[0] - P[0][0], dy = P.at(-1)[1] - P[0][1], rov = Math.hypot(dx, dy) / L;
  const usek = (i, j) => { const x = P[j][0] - P[i][0], y = P[j][1] - P[i][1]; return { x, y, l: Math.hypot(x, y), u: Math.atan2(y, x) }; }, tocka = (st, vlevo) => ({ sp: st * D * (vlevo ? 1 : -1), fl: 0, ko: 0 });
  const kul = rohy.length === 0 || (Math.abs(W) > 300 * D && rohy.length < Math.abs(W) / (200 * D));
  if (kul && Math.abs(W) > 125 * D) { // oblouky a kolecka: na obrazovce po smeru hodin = otocka doprava
    const vlevo = W < 0, a = Math.abs(W) / D; let i0 = 0; while (i0 < n * .7 && Math.abs(zab(sm[Math.min(i0 + 1, sm.length - 1)] - sm[0])) < 38 * D) i0++; const u0 = usek(0, i0), zbyt = a, sikmo = u0.l > L * .24 && u0.l > .55 * Math.min(bw, bh) && Math.abs(Math.abs(Math.sin(u0.u)) - .7071) < .30 && u0.y > 0 && a > 230;
    if (sikmo) return { co: 'corkK', sp: (540 + 360 * Math.max(0, Math.round((zbyt - 330) / 360))) * D * (vlevo ? 1 : -1), fl: 0, ko: zbyt > 600 ? 2 : 1 }; return { co: 'kolo', ...tocka(a < 235 ? 180 : a < 440 ? 360 : a < 610 ? 540 : a < 800 ? 720 : a < 980 ? 900 : a < 1160 ? 1080 : Math.min(1800, Math.round(a / 360) * 360), vlevo) }; }
  if (rohy.length === 0 || rov > .86) { // rovne tahy
    const u = Math.atan2(dy, dx) / D, svisle = Math.abs(Math.abs(u) - 90), vodor = Math.min(Math.abs(u), 180 - Math.abs(u)); if (svisle < 24) return { co: dy > 0 ? 'dolu' : 'nahoru', sp: 0, fl: (dy > 0 ? -1 : 1) * 2 * PI, ko: 0 }; if (vodor < 24) return { co: dx > 0 ? 'vpravo' : 'vlevo', ...tocka(180, dx < 0) }; const vl = dx < 0; if (dy > 0) return { co: 'sikmo', sp: 540 * D * (vl ? 1 : -1), fl: 0, ko: 1 }; return { co: 'misty', sp: 180 * D * (vl ? 1 : -1), fl: 2 * PI, ko: 0 }; }
  // lomene cary
  const I = [0, ...rohy.map((r) => r.i), n - 1], U = []; for (let i = 1; i < I.length; i++) { const u = usek(I[i - 1], I[i]); if (u.l > L * .10) U.push(u); } if (!U.length) return null; const sv = U.reduce((a, u) => a + Math.abs(u.y), 0), vo = U.reduce((a, u) => a + Math.abs(u.x), 0), p = U[0], prvniVodor = Math.abs(p.x) > Math.abs(p.y) * 1.2;
  if (sv > vo * 1.5) { const s = Math.sign(p.y), kol = U.filter((u) => Math.sign(u.y) === s).length; return { co: 'svisle', sp: 0, fl: (s > 0 ? -1 : 1) * 2 * PI * Math.min(3, kol), ko: 0 }; }
  if (U.length >= 3 && (prvniVodor || sv > vo * .35)) { const vl = p.x < 0; return { co: 'blesk', sp: (U.length >= 5 ? 1440 : 1080) * D * (vl ? 1 : -1), fl: 0, ko: U.length >= 5 ? 3 : 2 }; }
  const vl = p.x < 0, kol = U.filter((u) => Math.sign(u.x) === Math.sign(p.x)).length; return { co: 'vodorovne', ...tocka(360 * Math.min(3, kol), vl) }; }
