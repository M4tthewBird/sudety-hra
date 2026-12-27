/** Vysky ze souboru: spolecne pro hru i pro vlakno na pozadi (bez three.js). */
/** 16 bitu ulozenych jako rozdil proti sousedovi vlevo (prvni sloupec proti radku nad), nejdriv dolni a pak horni bajty. */
export const rozbal16 = (b, n) => { const N = n * n, o = new Uint16Array(N); for (let i = 0; i < N; i++) o[i] = b[i] | (b[N + i] << 8); for (let y = 0; y < n; y++) { let v = y ? o[(y - 1) * n] : 0; for (let x = 0, i = y * n; x < n; x++, i++) v = o[i] = (v + o[i]) & 65535; } return o; };
export const doVysek = (u, [a, b]) => { const f = new Float32Array(u.length), k = (b - a) / 65535; for (let i = 0; i < u.length; i++) f[i] = a + u[i] * k; return f; };
/** Normaly z vysek: r = nx, g = nz (0-1), b = zakriveni (hrebeny svetlejsi, zlabky tmavsi). */
export const normaly = (h, n, l) => { const o = new Uint8Array(n * n * 4), e = l / n * 2; for (let y = 0; y < n; y++) { const u = Math.max(0, y - 1) * n, d = Math.min(n - 1, y + 1) * n, r = y * n; for (let x = 0; x < n; x++) { const a = h[r + Math.max(0, x - 1)], b = h[r + Math.min(n - 1, x + 1)], c = h[u + x], f = h[d + x], gx = (b - a) / e, gz = (f - c) / e, q = 127.5 / Math.sqrt(gx * gx + gz * gz + 1), i = (r + x) * 4; o[i] = 127.5 - gx * q; o[i + 1] = 127.5 - gz * q; o[i + 2] = Math.max(0, Math.min(255, 127.5 + (h[r + x] * 4 - a - b - c - f) / e * 160)); o[i + 3] = 255; } }
  return o; };
/** Stazeni a rozbaleni gzipu. */
export const rozbalUrl = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); };
/** Cely okruh terenu: vysky, normaly, les, zimni snimek, vesnice; h3 a z3 jen kdyz se posouva i daleky okruh. */
export async function nactiOkruh({ B, B3, h2, h3, c2, c3, lehky }) {
  const obr = async (u) => createImageBitmap(await (await fetch(u)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), vys = async (u, r, l, c) => { const f = doVysek(rozbal16(new Uint8Array(await rozbalUrl(u)), 2048), r), n = normaly(f, 2048, l); for (let i = 3; i < n.length; i += 4) n[i] = 0; f[0] = c[0]; f[1] = c[1]; return [f, n]; };
  const [[H2, N2], l2, z2, ves, tri, z3] = await Promise.all([vys(B + 'teren2.d16.gz', h2, 15360, c2), rozbalUrl(B + 'les2.u8.gz').then((b) => new Uint8Array(b)), obr(B + (lehky ? 'zima2m.webp' : 'zima2.webp')), rozbalUrl(B + 'vesnice.bin.gz'), h3 ? vys(B3 + 'teren3.d16.gz', h3, 40960, c3) : null, h3 ? obr(B3 + (lehky ? 'zima3m.webp' : 'zima3.webp')) : null]); return { H2, N2, l2, z2, ves, H3: tri?.[0], N3: tri?.[1], z3 }; }
