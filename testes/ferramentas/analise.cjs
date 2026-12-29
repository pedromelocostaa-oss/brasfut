// Confere a análise contra o próprio motor. Uso (da raiz): node testes/ferramentas/analise.cjs [JOGOS] [AMOSTRAS]
//  1. previsto x real: gols de bola rolando por jogo (deve dar perto de 1,00)
//  2. auxiliar: em situações sorteadas de partidas de verdade, joga o resto AMOSTRAS vezes em cada postura
//     e mede quantos pontos o conselho perde contra a melhor postura possível (arrependimento)
//  3. explicação: gera as frases de uma temporada e conta quais motivos aparecem
const path = require('path').join(__dirname, '../../jogo') + '/';
globalThis.REAL_ROSTERS = require(path + 'rosters.js').REAL;
try { const f = require(path + 'foreign.js'); if (f && f.FOREIGN) globalThis.FOREIGN = f.FOREIGN; } catch (e) {}
const E = require(path + 'engine.js'), G = require(path + 'game.js'), A = require(path + 'analise.js');
const NJ = +(process.argv[2] || 40), NA = +(process.argv[3] || 600);
const clubes = ['CRU', 'FLA', 'MIR', 'REM', 'AME', 'PAY'];
const nova = (seed, c) => { const s = G.newCareer(seed, c, 'Robo', 'tatico'); if (G.sponsorPending(s)) G.signSponsor(s, 0); return s; };
const seguePartida = (m, u) => { while (!m.done) { E.aiInGame(m, 1 - u); E.assistInGame(m, u); E.step(m); } };

let prev = 0, real = 0, n = 0; const motivos = {}, titulos = {}; const exemplos = []; const sit = [];
clubes.forEach((c, ci) => { const s = nova(11 + ci, c); let guard = 0;
  while (!s.seasonOver && !s.fired && guard++ < 90) {
    if (G.sponsorPending(s)) G.signSponsor(s, 0);
    if (!G.userFixture(s)) { G.simWeek(s); continue; }
    s.lineup.ment = G.suggestMent(s);
    const m = G.prepareUserMatch(s); const u = m.userSide; const alvo = [30, 45, 58, 70, 80][n % 5];
    while (!m.done) { E.aiInGame(m, 1 - u); if (m.minute === alvo) { const { aoMinuto, rng, ...resto } = m; sit.push(structuredClone(resto)); } E.assistInGame(m, u); E.step(m); }
    const pen = m.events.filter(e => (e.t === 'goal' && e.type === 'pen') || e.t === 'penmiss'); prev += m.reg.prev[0] + m.reg.prev[1];
    real += m.side[0].xg + m.side[1].xg - pen.reduce((a, e) => a + (e.xg || 0.77), 0); n++;
    G.finishRound(s, m); const a = s.lastMatch.analise; a.motivos.forEach(x => { const k = x.k + (x.bom ? '+' : '-'); motivos[k] = (motivos[k] || 0) + 1; }); titulos[a.titulo] = (titulos[a.titulo] || 0) + 1;
    exemplos.push({ c, placar: s.lastMatch.score.join('x') + (u ? ' (fora)' : ' (casa)'), a });
  } });
console.log(`1. chances reais / previstas: ${(real / prev).toFixed(3)} em ${n} jogos (multiplica CONV)`);

let perda = 0, perdaEq = 0, pior = 0, erroV = 0, k = 0; const usados = {}; const passo = Math.max(1, Math.floor(sit.length / NJ));
for (let i = 0; i < sit.length && k < NJ; i += passo) {
  const m0 = sit[i]; if (m0.mata) continue; const u = m0.userSide; const P = A.posturas(m0); const pts = {}, vit = {};
  E.MENT_KEYS.forEach(ment => { let p = 0, v = 0; for (let j = 0; j < NA; j++) { const m = structuredClone(m0); m.rng = E.makeRng(7919 * j + i); m.side[u].ment = ment; m.side[u].assist = false; seguePartida(m, u); const d = m.score[u] - m.score[1 - u]; p += d > 0 ? 3 : d === 0 ? 1 : 0; v += d > 0; } pts[ment] = p / NA; vit[ment] = v / NA; });
  const best = Math.max(...Object.values(pts)); const g = best - pts[P.rec]; perda += g; perdaEq += best - pts.equilibrada; pior = Math.max(pior, g); erroV += Math.abs(P.r[P.rec].v - vit[P.rec]); usados[P.rec] = (usados[P.rec] || 0) + 1; k++;
}
console.log(`2. auxiliar em ${k} situações: perde ${(perda / k).toFixed(3)} ponto por jogo contra a melhor postura; sempre equilibrada perderia ${(perdaEq / k).toFixed(3)}; pior caso ${pior.toFixed(2)}`);
console.log(`   erro médio da chance de vitória: ${(erroV / k * 100).toFixed(1)} pontos percentuais; posturas indicadas ${JSON.stringify(usados)}`);
console.log('   (a perda inclui o que o auxiliar abre mão hoje para poupar o time para o próximo jogo)');
console.log('3. motivos', JSON.stringify(motivos)); console.log('   títulos', JSON.stringify(titulos));
if (process.env.FRASES) exemplos.filter((_, i) => i % Math.ceil(exemplos.length / +process.env.FRASES) === 0).forEach(e => { console.log(`\n[${e.c}] ${e.placar} · ${e.a.titulo}. ${e.a.frase}`); e.a.motivos.forEach(x => console.log(`  ${x.bom ? '+' : '-'} ${x.t}: ${x.x}`)); if (e.a.dica) console.log('  > ' + e.a.dica); });
