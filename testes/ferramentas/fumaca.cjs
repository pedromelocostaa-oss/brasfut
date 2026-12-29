// Teste de fumaça no site PUBLICADO: onboarding, 1ª partida e chegada na porta de conta.
// Não cria conta, não paga nada. Falha (código 1) se não chegar na porta ou se houver erro de JavaScript.
// Uso (da raiz): node testes/ferramentas/fumaca.cjs     (URL=... para outro endereço, CLUBE=FLA para outro clube)
const { chromium, devices } = require('playwright');
const URL = (process.env.URL || 'https://prancheta-fc-one.vercel.app/jogar/') + '?v=' + Date.now();
const CLUBE = process.env.CLUBE || 'CRU';
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ ...devices['iPhone 13'] });
  const p = await c.newPage();
  const erros = [];
  p.on('pageerror', e => erros.push(e.message));
  const vis = async s => (await p.locator(s).count()) > 0 && await p.locator(s).first().isVisible().catch(() => false);
  // Uma folha pode abrir entre achar o botão e clicar nele: clique com prazo curto e tenta de novo no próximo passo.
  const click = async s => { await p.locator(s).first().click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(400); };
  await p.goto(URL, { waitUntil: 'networkidle' });
  await click(`[data-act="onbClub"][data-id="${CLUBE}"]`);
  await click('[data-act="onbPick"]');
  await click('[data-act="onbStart"]');
  const ordem = ['momentGo', 'closeSheet', 'signSponsor', 'spConf', 'skip', 'finishMatch', 'postDone', 'play', 'skipTo', 'skipWeek'];
  let porta = false, n = 0;
  while (n++ < 60) {
    if (await vis('input[type=email]')) { porta = true; break; }
    let a = null;
    for (const s of ordem) if (await vis(`[data-act="${s}"]`)) { a = s; break; }
    if (!a) { await p.waitForTimeout(300); continue; }
    await click(`[data-act="${a}"]`);
  }
  console.log(`porta de conta: ${porta ? 'sim' : 'NÃO'} (passo ${n}) | erros de JavaScript: ${erros.length}`);
  erros.slice(0, 5).forEach(e => console.log('  ' + e));
  await b.close();
  process.exit(porta && !erros.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
