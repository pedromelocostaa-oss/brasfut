// Compara as cinco posturas na mesma partida, com e sem expulsão, a partir dos 48' e dos 70' com 0 a 0.
// Uso (da raiz): node testes/ferramentas/posturas-expulsao.cjs   (leva alguns minutos)
const path=require('path').join(__dirname,'../../jogo')+'/';globalThis.REAL_ROSTERS=require(path+'rosters.js').REAL;
const G=require(path+'game.js'),E=require(path+'engine.js');const N=800;
function nova(seed,c){const s=G.newCareer(seed,c,'T','tatico');G.abreSponsor(s);if(G.sponsorPending(s))G.signSponsor(s,0);return s}
function cen(c,lo,hi,home){const s=nova(5,c);for(let g=0;g<120;g++){const f=G.userFixture(s);if(f&&!f.neutral&&f.isHome===home){const d=G.strength(s,c)-G.strength(s,f.opp);if(d>=lo&&d<=hi)return[s,d]}G.simWeek(s);if(G.sponsorPending(s))G.signSponsor(s,0)}return null}
const cs=[['forte fora +9','CRU',7,12,false],['parelho casa','CRU',-1.2,1.2,true],['parelho fora','CRU',-1.2,1.2,false],['fraco casa','MIR',-9,-4,true],['fraco fora','MIR',-9,-4,false]];
for(const [n,c,lo,hi,h] of cs){const r=cen(c,lo,hi,h);if(!r){console.log(n,'sem jogo');continue}const[s,d]=r;
 for(const red of [null,'rival','eu']) for(const min of [48,70]){let out=[];const base=G.prepareUserMatch(s);const rr=base.rng;delete base.rng;delete base.aoMinuto;delete base.reg;
  for(const k of E.MENT_KEYS){let p=0;for(let i=0;i<N;i++){const m=structuredClone(base);const u=m.userSide;m.side[u].ment='equilibrada';m.rng=E.makeRng(1000003*i+7);
   while(m.minute<min)E.step(m);m.score=[0,0];m.side.forEach(x=>x.reds=0);
   if(red){const x=m.side[red==='eu'?u:1-u];x.reds=1;const o=x.xi.find(o=>o.p&&o.slot==='CM')||x.xi.find(o=>o.p&&o.slot!=='GK');o.p=null;E.recalc&&E.recalc(m,x)}
   m.side[u].ment=k;while(!m.done){E.aiInGame(m,1-u);E.step(m)}
   const a=m.score[u],b=m.score[1-u];p+=a>b?3:a===b?1:0}out.push(k.slice(0,5)+' '+(p/N).toFixed(2))}
  console.log(n,d.toFixed(1),'| verm:',red||'-','| min',min,'|',out.join('  '))}}
