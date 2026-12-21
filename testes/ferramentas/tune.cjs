// Calibra as posturas: aplica parametros em E.MENT e mede os dois cenarios (forte em casa, fraco fora).
const path = require('path').join(__dirname, '../../jogo') + '/';
globalThis.REAL_ROSTERS = require(path + 'rosters.js').REAL;
const G = require(path + 'game.js'), E = require(path + 'engine.js');
const ov = process.env.MENT ? JSON.parse(process.env.MENT) : {};
Object.entries(ov).forEach(([k, v]) => Object.assign(E.MENT[k], v));
const N = +(process.env.N || 400);
function nova(seed, clube) { const s = G.newCareer(seed, clube, 'T', 'motivador'); G.abreSponsor(s); if (G.sponsorPending(s)) G.signSponsor(s, 0); return s; }
function ate(s, pred) { for (let g = 0; g < 70; g++) { const fx = G.userFixture(s); if (fx && pred(fx)) return fx; G.simWeek(s); if (G.sponsorPending(s)) G.signSponsor(s, 0); } return null; }
function joga(s, ment) {
  let v = 0, e = 0, d = 0, gf = 0, ga = 0;
  for (let i = 0; i < N; i++) {
    const st = JSON.parse(JSON.stringify(s)); const m = G.prepareUserMatch(st); const u = m.userSide;
    m.side[u].ment = ment; m.rng = E.makeRng(1000003 * i + 7); E.playFull(m);
    gf += m.score[u]; ga += m.score[1 - u]; if (m.score[u] > m.score[1 - u]) v++; else if (m.score[u] < m.score[1 - u]) d++; else e++;
  }
  return { v: v / N, e: e / N, d: d / N, gf: gf / N, ga: ga / N, pts: (3 * v + e) / N };
}
const A = nova(42, 'CRU'); ate(A, f => f.isHome && A.clubs[f.opp].div === 'A' && G.strength(A, f.opp) < G.strength(A, 'CRU') - 2);
const B = nova(7, 'GRE'); ate(B, f => !f.isHome && !f.neutral && B.clubs[f.opp].div === 'A' && G.strength(B, f.opp) > G.strength(B, 'GRE') + 3);
const fa = G.userFixture(A), fb = G.userFixture(B);
console.log(`A casa forte ${G.strength(A, 'CRU').toFixed(1)} x ${G.strength(A, fa.opp).toFixed(1)} | B fora fraco ${G.strength(B, 'GRE').toFixed(1)} x ${G.strength(B, fb.opp).toFixed(1)} | N ${N}`);
const f = r => `V${(r.v * 100).toFixed(0)} E${(r.e * 100).toFixed(0)} D${(r.d * 100).toFixed(0)} ${r.gf.toFixed(2)}x${r.ga.toFixed(2)} pts ${r.pts.toFixed(2)}`;
for (const k of E.MENT_KEYS) console.log(k.padEnd(12), 'A', f(joga(A, k)).padEnd(40), 'B', f(joga(B, k)));
