// Compara jeitos de usar o auxiliar em temporadas inteiras, porque cansaço e suspensão passam de um jogo para o outro.
// Serve para medir AMANHA.preco (analise.js). Uso (da raiz): node testes/ferramentas/posturas-temporada.cjs CLUBE SEMENTES
//   ex.: node testes/ferramentas/posturas-temporada.cjs CRU 1,2,3      PRECOS=0.06,0.12 testa outros preços
// Imprime uma linha por temporada: ppj = pontos por jogo do técnico. Uma temporada só não diz nada: use pelo menos 40.
const path=require('path').join(__dirname,'../../jogo')+'/';
globalThis.REAL_ROSTERS=require(path+'rosters.js').REAL; try{const f=require(path+'foreign.js');if(f&&f.FOREIGN)globalThis.FOREIGN=f.FOREIGN;}catch(e){}
const E=require(path+'engine.js'),G=require(path+'game.js'),A=require(path+'analise.js');
const [,,c,seedsS]=process.argv;
const velha=(s)=>{const fx=G.userFixture(s);const d=G.strength(s,s.coach.club)-G.strength(s,fx.opp)+(fx.neutral?0:fx.isHome?1.5:-1.5);return d>=1.5?'ofensiva':d<=-3?'retranca':d<=-1?'defensiva':'equilibrada';};
const KS=(process.env.KS||'0.08').split(',').map(Number);const pol={velha:{pre:velha},nova:{pre:s=>G.suggestMent(s)},novaJogo:{pre:s=>G.suggestMent(s),jogo:1},novaTrocas:{pre:s=>G.suggestMent(s),jogo:1,tr:1}};
(process.env.PRECOS||'').split(',').filter(Boolean).map(Number).forEach(K=>{pol['preco'+K]={K,pre:s=>G.suggestMent(s),jogo:1,tr:1};});const PADRAO=A.AMANHA.preco;
for(const seed of seedsS.split(',').map(Number)) for(const k in pol){
  A.AMANHA.preco=pol[k].K!=null?pol[k].K:PADRAO; const s=G.newCareer(seed,c,'R','tatico'); let guard=0,pts=0,n=0,f=0,ment={},reds=0,ntr=0,nrec=0;
  while(!s.seasonOver&&!s.fired&&guard++<90){ if(G.sponsorPending(s))G.signSponsor(s,0); if(!G.userFixture(s)){G.simWeek(s);continue;}
    s.lineup.ment=pol[k].pre(s); ment[s.lineup.ment]=(ment[s.lineup.ment]||0)+1; const m=G.prepareUserMatch(s),u=m.userSide; m.aoMinuto=null; const reg=m.reg; m.reg=null;
    f+=m.side[u].xi.filter(o=>o.p).reduce((a,o)=>a+o.p.cond,0)/11;
    while(!m.done){E.aiInGame(m,1-u);E.assistInGame(m,u);if(pol[k].jogo&&[46,60,75].includes(m.minute))m.side[u].ment=A.posturas(m).rec;if(pol[k].tr&&[46,60,70,78].includes(m.minute)){let q=0;for(;;){const t=A.trocas(m,m.side[u].ment,A.projeta(m,m.side[u].ment).valor)[0];if(!t||q++>2)break;const ok=t.tipo==='recompor'?E.recompor(m,u,t.sai,t.bi,t.vaga):E.substitute(m,u,t.sai,t.bi);if(!ok)break;ntr++;if(t.tipo==='recompor')nrec++;}}E.step(m);}
    const d=m.score[u]-m.score[1-u];pts+=d>0?3:d===0?1:0;n++;reds+=m.side[u].reds; m.reg=null; G.finishRound(s,m);}
  console.log(JSON.stringify({c,seed,k,n,ppj:+(pts/n).toFixed(3),folego:+(f/n).toFixed(1),reds,ntr,nrec,ment}));
}
