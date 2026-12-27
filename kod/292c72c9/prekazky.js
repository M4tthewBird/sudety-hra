/** Pevne prekazky: domy, boudy, stanice, sloupy, lampy, auta a oblouky. Jsou to usecky ve stejne mape jako ploty; jezdec se o ne zastavi, v rychlosti spadne. */
export function prekazky({ S, ploty, lan, dop, prvky }) {
  const kv = (x, z, yaw, a, b) => ploty.kvadr(x, z, yaw, a, b); for (const d of S.m.domy) ploty.zed(d.q); for (const [x, z, a] of S.auta.auta) kv(x, z, a, .92, 2.15); for (const [x, z] of S.auta.lampy) kv(x, z, 0, .13, .13);
  for (const l of lan.L) for (const q of l.b.slice(1, -1)) kv(q.x, q.y, 0, l.typ === 't-bar' || l.typ === 'platter' ? .24 : .46, l.typ === 't-bar' || l.typ === 'platter' ? .24 : .46); for (const [x, z] of dop.dela ?? []) kv(x, z, .6, .32, .32); for (const [x, z] of dop.rolby ?? []) kv(x, z, 0, 2.6, 2.6);
  for (const m of S.mista) {
    const na = (u, v) => [m.x + u * m.dx - v * m.dz, m.z + u * m.dz + v * m.dx], yaw = Math.atan2(m.dx, m.dz), k = (u, v, a, b) => kv(...na(u, v), yaw, a, b), P = m.plac;
    if (m.typ === 'stK') { const w = 7.75, h = 4.75; ploty.zed([na(18.7, -h), na(18.7, -w), na(-6.3, -w), na(-6.3, w), na(18.7, w), na(18.7, h)], false); k(-.3, 0, .65, .8); } else if (m.typ === 'stS') { k(-1.74, 0, .62, .75); k(5.3, 0, .62, .6); } else if (m.typ === 'stV') { k(0, 0, .8, .8); k(3.4, 2, .12, .12); k(3.4, -2, .12, .12); } else k(0, 0, .6, .6);
    if (m.bouda) kv(m.bouda[0], m.bouda[1], m.bouda[2], 1.72, 1.32); if (!P) continue; if (P.sklad) kv(P.sklad.x, P.sklad.z, P.sklad.yaw, 3.22, 2.32); if (P.mapa) kv(P.mapa.x, P.mapa.z, P.mapa.yaw, 1.9, .10); if (P.skutr) kv(P.skutr.x, P.skutr.z, P.skutr.yaw, .5, 2.4);
  }
  for (const [x, z, yaw, a, b] of prvky.pevne) kv(x, z, yaw, a, b);
}
