// Parada do Passe: servidor falso, nenhum pagamento é criado de verdade.
// Uso (da raiz, depois do build): node testes/ferramentas/passe.cjs . <pasta das imagens>
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const R = path.resolve(process.argv[2] || '.'), O = process.argv[3] || '.', J = R + '/app/jogar', G = require(R + '/jogo/game.js');
const KEY = fs.readFileSync(R + '/jogo/ui.js', 'utf8').match(/\bKEY = '([^']+)'/)[1];
const SES = 'prancheta.sessao';
const res = [], er = []; const ok = (n, c, x) => res.push((c ? 'ok     ' : 'FALHOU ') + n + (c ? '' : ' ' + JSON.stringify(x)));
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const TK = 'x.' + b64({ email: 'jogador@teste.test', sub: 'u1', exp: 4e9 }) + '.y';
// carreira no ponto de parada (ou uma data antes, com antes = 1)
function carreira(clube, { antiga, passe, antes = 0, semente = 5 } = {}) {
  const s = G.newCareer(semente, clube, 'Técnico', 'tatico'); if (antiga) delete s.passeRegra;
  const alvo = G.passeInfo(s).data + 1 - antes;
  while (s.round < alvo) { G.simWeek(s); if (G.sponsorPending(s)) G.signSponsor(s, 0); }
  s.meusJogos = Math.max(1, s.meusJogos || 0); s.jogadoEm = '2026-12-29T00:00:00Z'; if (passe) G.ativarPasse(s, 'passe'); return s;
}
(async () => {
  const b = await chromium.launch();
  async function abre(s, { plano = false, off = false, w = 390, cs = 'light', logado = true } = {}) {
    const c = await b.newContext({ viewport: { width: w, height: 844 }, colorScheme: cs, serviceWorkers: 'block' }), p = await c.newPage(); const log = [];
    const srv = { plano, off }; p.on('pageerror', e => er.push(e.message));
    await c.route('**/*', async r => {
      const q = r.request(), u = new URL(q.url());
      if (u.host === 'teste.localhost') { const f = J + (u.pathname === '/' ? '/index.html' : u.pathname); return fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: '' }); }
      if (!u.host.includes('supabase')) return r.fulfill({ status: 204, body: '' });
      const H = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      if (q.method() === 'OPTIONS') return r.fulfill({ status: 200, headers: H });
      log.push(q.method() + ' ' + u.pathname); if (srv.off) return r.abort();
      const d = u.pathname.endsWith('/profiles') ? [{ passe: srv.plano }] : u.pathname.endsWith('/saves') && q.method() === 'GET' ? [] : {};
      return r.fulfill({ status: 200, headers: H, contentType: 'application/json', body: JSON.stringify(d) });
    });
    await p.addInitScript(([k, v, sk, sv]) => { if (!localStorage.getItem('z')) { localStorage.setItem(k, v); if (sv) localStorage.setItem(sk, sv); localStorage.setItem('z', '1'); } },
      [KEY, JSON.stringify({ S: s, settings: {} }), SES, logado ? JSON.stringify({ access_token: TK, refresh_token: 'r', expira_em: Date.now() + 36e5, user: { id: 'u1', email: 'jogador@teste.test' } }) : null]);
    await p.goto('http://teste.localhost/'); await p.waitForTimeout(900);
    const vis = async s => (await p.locator(s).count()) > 0 && await p.locator(s).first().isVisible();
    return { p, c, log, srv, vis, txt: () => p.evaluate(() => document.body.innerText), S: () => p.evaluate(k => JSON.parse(localStorage.getItem(k)).S, KEY),
      toca: async a => { await p.locator(`[data-act="${a}"]`).first().click(); await p.waitForTimeout(600); } };
  }
  const sheet = '[data-act="comprarPasse"]';

  // cada clube tem jogo antes da parada, e o estadual acabou em todos eles
  { const s = G.newCareer(5, 'CRU', 'T', 'tatico'); let ult = 0; for (let i = 0; i < G.WEEKS; i++) { if (G.weekFixtures(s, i).some(f => f.comp === 'EST')) ult = i; G.simWeek(s); if (G.sponsorPending(s)) G.signSponsor(s, 0); } ok('estadual acaba antes da parada', ult <= G.PASSE_DATA, [ult, G.PASSE_DATA]); }

  // sem passe: nenhum botão faz o tempo andar
  for (const [clube, a] of [['CRU', 'play'], ['CRU', 'rapido'], ['FLA', 'play']]) {
    const t = await abre(carreira(clube)); const r0 = (await t.S()).round;
    ok(`${clube} ${a}: cartão do passe na Central`, /Você chegou ao fim do estadual/.test(await t.txt()));
    if (!await t.vis(`[data-act="${a}"]`)) { ok(`${clube}: botão ${a} existe`, false); await t.c.close(); continue; }
    await t.toca(a); ok(`${clube} ${a}: abre o passe e não avança`, await t.vis(sheet) && (await t.S()).round === r0 && /Sua carreira está salva/.test(await t.txt()));
    await t.toca('closeSheet'); ok(`${clube} ${a}: dá para fechar e ver o clube`, !await t.vis(sheet)); await t.toca(a); ok(`${clube} ${a}: pede de novo`, await t.vis(sheet)); await t.c.close();
  }
  // clube sem jogo na data da parada: avançar data e avançar até o próximo jogo
  { let s = null; for (const c of ['XVP', 'POR', 'GAL', 'BET', 'MAD', 'CRU', 'BAH', 'AME', 'PAY', 'SCC']) for (let k = 1; k < 5 && !s; k++) { let x; try { x = carreira(c, { semente: k }); } catch (e) { continue; } if (!G.userFixture(x)) s = x; }
    if (s) { const t = await abre(s), r0 = s.round; await t.toca('skipWeek'); ok('avançar data não passa', await t.vis(sheet) && (await t.S()).round === r0); await t.c.close(); } else res.push('nota   todos os clubes testados jogam na data da parada; skipWeek coberto pela data anterior'); }

  // chega na parada durante o jogo: a tela abre sozinha uma vez
  { let s = null; for (const c of ['CRU', 'BAH', 'AME', 'PAY', 'FLA', 'REM']) for (let k = 1; k < 6 && !s; k++) { const x = carreira(c, { antes: 1, semente: k }); if (!G.userFixture(x) && !(x.life && x.life.event)) s = x; }
    const t = await abre(s); ok('uma data antes ainda é grátis', /Grátis até o fim do estadual/.test(await t.txt())); await t.toca('skipWeek'); await t.p.waitForTimeout(400);
    ok('ao chegar na parada a tela abre sozinha', await t.vis(sheet)); await t.p.screenshot({ path: O + '/abre_sozinha.png' });
    await t.p.reload(); await t.p.waitForTimeout(900); ok('não reabre sozinha a cada visita', !await t.vis(sheet)); await t.c.close(); }

  // com passe
  { const t = await abre(carreira('CRU', { passe: true }), { plano: true }); ok('com passe não há cartão', !/Passe de Técnico/i.test(await t.txt())); await t.toca('play'); ok('com passe a partida abre', !await t.vis(sheet) && !await t.vis('[data-act="verPasse"]')); await t.c.close(); }
  // conta paga, carreira nova sem a marca: o servidor resolve e não cobra de novo
  { const t = await abre(carreira('CRU'), { plano: false }); t.srv.plano = true; await t.toca('play'); await t.p.waitForTimeout(600); ok('conta que já tem passe não vê cobrança', !await t.vis(sheet) && !!((await t.S()).passe || {}).ativo); await t.toca('play'); ok('e segue jogando', !await t.vis(sheet)); await t.c.close(); }
  // conta sem passe com passe forjado no aparelho
  { const t = await abre(carreira('CRU', { passe: true }), { plano: false }); await t.toca('play'); ok('passe só no aparelho não vale', await t.vis(sheet)); await t.c.close(); }
  // sem internet
  { const t = await abre(carreira('CRU', { passe: true }), { off: true }); await t.toca('play'); ok('pagou e está sem internet: joga', !await t.vis(sheet)); await t.c.close(); }
  { const t = await abre(carreira('CRU'), { off: true }); await t.toca('play'); await t.p.waitForTimeout(600); ok('sem internet avisa que não deu para conferir', /Sem conexão agora/.test(await t.txt())); await t.c.close(); }
  // carreira antiga
  { const s = carreira('CRU'); delete s.passeRegra; const t = await abre(s); ok('carreira antiga segue grátis após o estadual', /Grátis até o fim do primeiro turno/.test(await t.txt())); await t.toca('play'); ok('carreira antiga joga', !await t.vis(sheet)); await t.c.close(); }
  { const t = await abre(carreira('CRU', { antiga: true })); await t.toca('play'); ok('carreira antiga para no fim do primeiro turno', await t.vis(sheet) && /fim do primeiro turno/.test(await t.txt())); await t.c.close(); }
  // sem conta: a porta da conta vem primeiro
  { const t = await abre(carreira('CRU'), { logado: false }); await t.toca('play'); ok('sem conta pede a conta antes do passe', await t.vis('#conta-email')); await t.c.close(); }
  // larguras
  for (const cs of ['light', 'dark']) for (const w of [320, 390, 820, 1440]) { const t = await abre(carreira('CRU'), { w, cs }); const L = () => t.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth); const a = await L(); if (w === 390) await t.p.screenshot({ path: `${O}/central_${cs}.png` }); await t.toca('play'); ok(`largura ${cs} ${w}`, a && await L() && await t.vis(sheet)); await t.p.screenshot({ path: `${O}/passe_${cs}_${w}.png` }); await t.c.close(); }
  console.log(res.join('\n')); console.log(res.filter(r => r[0] === 'F').length, 'falhas em', res.length, '| erros JS:', er); await b.close(); process.exit(res.some(r => r[0] === 'F') || er.length ? 1 : 0);
})().catch(e => { console.log(res.join('\n')); console.log(e); process.exit(1); });
