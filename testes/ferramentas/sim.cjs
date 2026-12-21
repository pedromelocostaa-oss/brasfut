// Temporadas no Node com o usuario no automatico (simWeek joga com a escalacao padrao).
// Uso: node sim.cjs CLUBE TEMPORADAS SEED [MENT]
const path = require('path').join(__dirname, '../../jogo') + '/';
globalThis.REAL_ROSTERS = require(path + 'rosters.js').REAL;
try { const f = require(path + 'foreign.js'); if (f && f.FOREIGN) globalThis.FOREIGN = f.FOREIGN; } catch (e) {}
const E = require(path + 'engine.js'), G = require(path + 'game.js');
const [clube = 'CRU', nTemp = '3', seed = '7', ment = ''] = process.argv.slice(2);
const st = G.newCareer(+seed, clube, 'Robo', 'motivador');
if (ment && st.lineup) st.lineup.ment = ment;
const out = [];
let gols = 0, jogos = 0, casaV = 0, casaE = 0, casaJ = 0, golsA = 0, jogosA = 0; const art = [];
for (let t = 0; t < +nTemp && !st.fired; t++) {
  let guard = 0;
  while (!st.seasonOver && !st.fired && guard++ < 400) {
    if (G.sponsorPending(st)) G.signSponsor(st, 0);
    if (process.env.SMART) { const fx = G.userFixture(st); if (fx) { const d = G.strength(st, clube) - G.strength(st, fx.opp) + (fx.isHome ? 1.5 : -1.5); st.lineup.ment = d >= 1.5 ? 'ofensiva' : d <= -2 ? 'retranca' : 'equilibrada'; } }
    const r = G.simWeek(st);
    (st.results || []).forEach(g => { if (typeof g.gh !== 'number') return; gols += g.gh + g.ga; jogos++; if (g.comp === 'A') { golsA += g.gh + g.ga; jogosA++; } if (!/LIB|SUL|CDB|cup/i.test(g.comp || '')) { casaJ++; if (g.gh > g.ga) casaV++; else if (g.gh === g.ga) casaE++; } });
  }
  const h = st.history[st.history.length - 1] || {};
  out.push({ ano: st.year, pos: h.pos, meta: h.target && h.target.pos, pts: h.points, conf: Math.round(st.board.conf), caixa: G.fmt(st.clubs[clube].cash), nivel: st.coach.level, demitido: st.fired, cdb: h.cup, cont: h.cont ? JSON.stringify(h.cont) : '', est: h.est && h.est.won, artilheiro: (h.scorers || [])[0] ? `${h.scorers[0].n} ${h.scorers[0].g}` : '' });
  if (st.fired) break;
  G.nextSeason(st);
}
console.log(clube, 'seed', seed, ment || '');
out.forEach(o => console.log(JSON.stringify(o)));
console.log(`Serie A gols/jogo ${(golsA / jogosA).toFixed(2)} (${jogosA}) | todos ${(gols / jogos).toFixed(2)} | mandante V ${(casaV / casaJ * 100).toFixed(0)}% E ${(casaE / casaJ * 100).toFixed(0)}% (${casaJ} jogos de liga)`);
