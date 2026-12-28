/** Vlakno na pozadi: prepocita svetlo dne, kdyz cas plyne. Prijde [smer ke slunci, smer k mesici]. */
import { Vzdusi } from './vzdusi.js';
const V = new Vzdusi(); onmessage = (e) => { const D = V.den(...e.data); postMessage(D, [D.P.buffer]); };
