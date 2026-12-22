// Testa em tela o aviso do banco, o auxiliar numa expulsão forçada e o cartão "Por que esse resultado",
// em 390 claro e escuro, 320, 820 e 1440 px. Precisa da cópia de teste no ar (copia_teste.sh) e do Playwright.
// Uso (da raiz): node testes/ferramentas/telas-auxiliar.cjs   (OUT=pasta das capturas; padrão saida-tour)
const { chromium } = require('playwright');
const fs=require('fs');const OUT=process.env.OUT||'saida-tour';fs.mkdirSync(OUT,{recursive:true});
// a cópia de teste ganha uma porta de acesso ao estado do jogo, só na página aberta por este robô
const ALVO='const E = window.Engine, G = window.Game, AN = window.Analise;';
const PORTA='window.__t={get U(){return U},get S(){return S},E,G,AN};';
(async()=>{const b=await chromium.launch();const er=[];
const LIS=process.env.SO?Array(9).fill([390,844,'light']):[[390,844,'light'],[390,844,'dark'],[320,640,'light'],[820,1180,'light'],[1440,900,'dark']];for(const [w,h,sc] of LIS){
 const c=await b.newContext({viewport:{width:w,height:h},colorScheme:sc,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>er.push(w+sc+e.message));p.on('console',m=>{if(m.type()==='error'&&/prancheta/.test(m.text()))er.push(m.text())});
 const cl=async s=>{const l=p.locator(s).first();if(await l.count()&&await l.isVisible()){await l.click();await p.waitForTimeout(350);return true}return false};
 const over=()=>p.evaluate(()=>document.documentElement.scrollWidth>innerWidth);const sh=(n,f)=>p.screenshot({path:`${OUT}/v_${w}${sc}_${n}.png`,fullPage:!!f});
 await p.route('**/index.html',async r=>{const x=await r.fetch();const t=await x.text();if(!t.includes(ALVO))throw new Error('linha de entrada do ui.js mudou');await r.fulfill({response:x,body:t.replace(ALVO,ALVO+PORTA)})});
 await p.goto('http://localhost:8790/index.html');await p.waitForTimeout(700);
 for(let i=0;i<14;i++){let ok=false;for(const q of ['onbStart','onbPick','signSponsor','spConf'])if(await cl(`[data-act="${q}"]`)){ok=true;break}
  if(!ok&&await cl('[data-act="onbClub"][data-id="CRU"]'))ok=true;if(!ok){if(await p.locator('[data-act="play"]').count())break;await p.waitForTimeout(300)}}
 const o={w,sc};await cl('[data-act="go"][data-v="elenco"]');o.banco=await p.locator('#aviso-banco').innerText().catch(()=>null);
 if(o.banco)await p.locator('#aviso-banco').scrollIntoViewIfNeeded();await sh('elenco');o.ov1=await over();
 await cl('[data-act="formation"][data-v="5-3-2"]');o.b2=(await p.locator('#aviso-banco').innerText().catch(()=>null));await sh('elenco532');
 await cl('[data-act="go"][data-v="central"]');await p.waitForTimeout(200);await sh('central');o.ov2=await over();
 await cl('[data-act="go"][data-v="elenco"]');await cl('#aviso-banco [data-act="formation"]');o.forma=await p.evaluate(()=>__t.S.lineup.formation);
 await cl('[data-act="bancoVisto"]');o.sumiu=!(await p.locator('#aviso-banco').count());
 await cl('[data-act="formation"][data-v="4-3-3"]');await cl('[data-act="go"][data-v="central"]');
 await cl('[data-act="play"]');await p.waitForTimeout(300);
 // expulsão de verdade no fluxo: o passo devolve o evento e o jogo tem de parar sozinho
 await p.evaluate(()=>{const t=__t,m=t.U.match,E=t.E,u=m.userSide;t.U.ms.running=false;clearTimeout(t.U.ms.timer);while(m.minute<57)E.step(m);
  const s=m.side[u];const orig=E.step;E.step=mm=>{const ev=orig(mm);const o=s.xi.find(x=>x.p&&x.slot==='CB');if(o&&!s._f){s._f=1;o.p._red=true;o.exp=o.p;o.p=null;s.reds++;E.recalc(mm,s);const e={t:'red',side:u,min:mm.minute,p:o.exp.id,pn:o.exp.n};mm.events.push(e);ev.push(e);}return ev};
  s.xi.filter(x=>x.p&&x.slot!=='GK').slice(4,7).forEach((x,i)=>x.p.condLive=48+i*5);E.recalc(m,s);t.U.ms.running=true;t.U.ms.speed=4;});
 await p.evaluate(()=>{const a=document.createElement('button');a.dataset.act='skipNext';a.id='zz';document.body.appendChild(a);a.click();a.remove()});
 await p.waitForTimeout(1200);o.tag=await p.locator('.mo-topo .tag').first().innerText().catch(()=>null);o.aux=await p.locator('.aux-box').innerText().catch(()=>null);
 o.trocas=await p.locator('.aux-troca').allInnerTexts();await sh('red');await p.locator('.aux-troca').first().scrollIntoViewIfNeeded().catch(()=>0);await sh('red1');o.ov3=await over();
 const n0=await p.evaluate(()=>__t.U.match.side[__t.U.match.userSide].subs);await cl('[data-act="subAux"]');o.subs=[n0,await p.evaluate(()=>__t.U.match.side[__t.U.match.userSide].subs)];
 await cl('[data-act="momentMent"][data-v="pressao"]');o.outra=await p.locator('.aux-box .muted').innerText().catch(()=>null);await sh('red2');
 await cl('[data-act="momentGo"]');
 for(let i=0;i<8;i++){if(await cl('[data-act="finishMatch"]'))break;await cl('[data-act="momentGo"]');await cl('[data-act="skip"]');}
 await p.waitForTimeout(400);o.fat=await p.evaluate(()=>[__t.S.lastMatch.analise.fat,__t.S.lastMatch.events.filter(e=>e.t==='red').map(e=>[e.side,e.min]),__t.S.lastMatch.score]);o.pq=await p.locator('.porque').innerText().catch(()=>null);o.ov4=await over();await p.waitForTimeout(9000);await sh('post',w!==390);
 if(w===390&&sc==='light')console.log(JSON.stringify(o,null,1));else console.log(JSON.stringify(o.fat),o.aux,w,sc,o.ov1,o.ov2,o.ov3,o.ov4,o.tag,o.subs,o.forma,o.sumiu,!!o.pq,o.trocas.length);
 if(process.env.SO){const t=await p.evaluate(()=>__t.S.lastMatch.analise.titulo);if(t==='Você merecia mais'){await p.mouse.move(5,400);await p.waitForTimeout(500);await sh('final');await c.close();break}}await c.close()}
console.log('erros',er);await b.close()})()
