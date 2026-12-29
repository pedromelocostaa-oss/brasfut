// Área de parceiros do começo ao fim: páginas de verdade, regras de verdade, banco de mentira. Nada vai para o Supabase.
// Uso (da raiz, depois do build): node testes/ferramentas/parceiros.cjs <pasta das imagens>
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { banco } = require('./banco-parceiros.cjs');
const APP = path.resolve(__dirname, '../../app'), O = process.argv[2] || '.', res = [], er = [];
const ok = (n, c, x) => res.push((c ? 'ok     ' : 'FALHOU ') + n + (c ? '' : ' ' + JSON.stringify(x)));
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url'), TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
(async () => {
  const B = await banco(), contas = {}, b = await chromium.launch(); let fora = false;
  const nova = async (email, senha) => { contas[email] = { id: await B.conta(email), senha }; };
  await nova('chefe@teste.test', 'chefe123'); await B.db.query('insert into gestores (user_id) values ($1)', [contas['chefe@teste.test'].id]);
  async function ctx(w = 390, cs = 'light') {
    const c = await b.newContext({ viewport: { width: w, height: 844 }, colorScheme: cs, serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] });
    await c.route('**/*', async r => {
      const q = r.request(), u = new URL(q.url());
      if (u.host === 'localhost:9') { let f = APP + u.pathname; if (f.endsWith('/')) f += 'index.html'; return fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: TIPO[path.extname(f)] || 'application/octet-stream' }) : r.fulfill({ status: 404, body: '' }); }
      if (!u.host.includes('supabase')) return /fonts\.g/.test(u.host) ? r.continue() : r.abort();
      const H = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, J = (s, d) => r.fulfill({ status: s, headers: H, contentType: 'application/json', body: JSON.stringify(d) });
      if (q.method() === 'OPTIONS') return r.fulfill({ status: 200, headers: H }); if (fora) return r.abort();
      const d = q.postData() ? JSON.parse(q.postData()) : {}, tk = (q.headers().authorization || '').split('.')[1], uid = tk ? JSON.parse(Buffer.from(tk, 'base64url')).sub : null;
      if (u.pathname.endsWith('/cadastrar')) { if (contas[d.email]) return J(409, { erro: 'email_em_uso' }); if ((d.senha || '').length < 6) return J(400, { erro: 'senha_curta' }); await nova(d.email, d.senha); return J(200, { ok: true }); }
      if (u.pathname.endsWith('/token')) { const k = contas[d.email]; return k && k.senha === d.password ? J(200, { access_token: 'x.' + b64({ sub: k.id }) + '.y', refresh_token: 'r', expires_in: 3600, user: { id: k.id, email: d.email } }) : J(400, { error_code: 'invalid_credentials' }); }
      const m = u.pathname.match(/\/rpc\/(\w+)$/); if (m) { try { if (m[1] === 'validar_cupom') return J(200, await B.como(uid, 'select * from validar_cupom($1)', [d.c])); const x = await B.rpc(uid, m[1], d); return x === '' || x == null ? r.fulfill({ status: 204, headers: H }) : J(200, x); } catch (e) { return J(403, { message: e.message }); } }
      return J(200, []);
    });
    const p = await c.newPage(); p.on('pageerror', e => er.push(e.message)); p.on('console', x => { if (x.type() === 'error' && !/40\d|ERR_FAILED/.test(x.text())) er.push(x.text()); });
    const go = async u => { await p.goto('http://localhost:9' + u); await p.waitForTimeout(700); };
    return { c, p, go, txt: () => p.evaluate(() => document.body.innerText), foto: n => p.screenshot({ path: `${O}/${n}.png`, fullPage: true }), toca: async s => { await p.locator(s).first().click(); await p.waitForTimeout(450); } };
  }
  const ficha = async (t, o = {}) => { const d = { nome: 'João', sobrenome: 'Silva', instagram: 'https://instagram.com/joaofc', tiktok: '@joao.fc', cupom: 'joão fc', pix_chave: 'joao@teste.test', email: 'joao@teste.test', senha: 'joao123', ...o }; await t.p.selectOption('[name=pix_tipo]', 'email'); for (const k in d) if (await t.p.locator(`[name=${k}]`).isVisible()) await t.p.fill(`[name=${k}]`, d[k]); };

  const j = await ctx(); await j.go('/parceiros.html'); await j.foto('publica_390'); await j.toca('#ficha button');
  ok('formulário vazio avisa o que falta', /Preencha nome/.test(await j.txt())); await ficha(j); await j.toca('#ficha button'); ok('sem aceite não envia', /Marque que leu/.test(await j.txt()));
  await j.p.check('[name=aceite]'); await j.p.fill('[name=pix_chave]', 'nada'); await j.toca('#ficha button'); await j.p.waitForTimeout(500); ok('Pix errado avisa e a conta criada fica aberta', /não combina com o tipo/.test(await j.txt()) && !await j.p.locator('[name=senha]').isVisible());
  await j.p.fill('[name=pix_chave]', 'joao@teste.test'); await j.toca('#ficha button'); await j.p.waitForTimeout(900); ok('pedido enviado abre o painel em análise', /Pedido recebido, João/i.test(await j.txt()) && /JOAOFC/.test(await j.txt()), (await j.txt()).slice(0, 300)); await j.foto('analise_390');
  const a = await ctx(); await a.go('/parceiros.html'); await a.p.fill('[name=cupom]', 'JOAOFC'); await a.p.locator('[name=nome]').focus(); await a.p.waitForTimeout(400); ok('cupom em uso avisa na hora', /já tem dono/.test(await a.txt()));
  await ficha(a, { nome: '<img src=x onerror=alert(1)>', sobrenome: 'Ana', instagram: 'javascript:alert(1)', tiktok: '', cupom: 'ANAFC', email: 'ana@teste.test', senha: 'ana1234', ideia: '"><script>alert(2)</script>' }); await a.p.check('[name=aceite]'); await a.toca('#ficha button'); await a.p.waitForTimeout(900);
  const s = await ctx(); await s.go('/gestao/'); await s.p.fill('[name=email]', 'joao@teste.test'); await s.p.fill('[name=senha]', 'errada'); await s.toca('form button'); ok('senha errada avisa', /senha errados/.test(await s.txt())); await s.p.fill('[name=senha]', 'joao123'); await s.toca('form button'); ok('parceiro não entra na gestão', /Sem acesso/i.test(await s.txt()));
  const g = await ctx(); await g.go('/gestao/'); await g.p.fill('[name=email]', 'chefe@teste.test'); await g.p.fill('[name=senha]', 'chefe123'); await g.toca('form button'); await g.p.waitForTimeout(500);
  ok('gestor vê os dois pedidos', /Pedidos \(2\)/.test(await g.txt())); ok('texto malicioso vira texto', await g.p.evaluate(() => !document.querySelector('#tela img, #tela script') && [...document.querySelectorAll('#tela a')].every(x => x.href.startsWith('https://')))); await g.foto('gestao_pedidos_390');
  const card = n => `article:has-text("${n}")`; await g.toca(`${card('Ana')} [data-faz=abrir-recusa]`); await g.p.fill('[name=motivo]', 'Perfil fechado.'); await g.toca('[data-faz=recusar]'); await g.toca(`${card('João')} [data-faz=aprovar]`); await g.p.waitForTimeout(600); ok('aprovar avisa e muda de aba', /agora é parceiro/.test(await g.txt()) && /Parceiros \(1\)/.test(await g.txt()));
  await a.go('/parceiro/'); ok('recusado lê o motivo', /Perfil fechado/.test(await a.txt()));
  await j.go('/parceiro/'); ok('aprovado abre o painel', /Olá, João/i.test(await j.txt()) && /Ninguém comprou/i.test(await j.txt())); await j.foto('painel_vazio_390');

  // o link funciona no jogo, junto com o clube, e conta uma visita por aparelho
  const v = await ctx(); await v.go('/jogar/?clube=CRU&ref=JOAOFC'); await v.p.waitForTimeout(600); ok('link com clube guarda o cupom e abre no clube', await v.p.evaluate(() => localStorage.getItem('prancheta.ref')) === 'JOAOFC' && await v.p.locator('[data-act="onbStart"]').count() > 0 && /Cruzeiro/i.test(await v.txt())); await v.go('/jogar/'); await v.go('/?ref=JOAOFC'); await v.go('/jogar/');
  ok('conta uma visita só', (await B.db.query("select n from visitas_cupom")).rows[0].n === 1);
  await B.db.query("update visitas_cupom set n = 412"); for (let i = 0; i < 9; i++) await B.db.query("insert into checkouts (pref_id, cupom, valor) values ($1,'JOAOFC',5900)", ['k' + i]);
  for (const d of [70, 68, 41, 40, 39]) await B.venda('JOAOFC', { dias: d }); await B.venda('JOAOFC', { dias: 50, status: 'approved', id: 'dev' }); await B.venda('JOAOFC', { id: 'dev', status: 'refunded' }); await B.venda('JOAOFC'); await B.venda('JOAOFC');
  await g.go('/gestao/'); await g.toca('[data-aba=parceiros]'); ok('gestão mostra o valor a pagar', /R\$ 88,50/.test(await g.txt()), (await g.txt()).slice(0, 700)); await g.toca('[data-faz=abrir-pagar]'); ok('pergunta antes de registrar', /não manda dinheiro/.test(await g.txt())); await g.foto('gestao_pagar_390');
  await j.go('/parceiro/'); ok('parceiro vê o próximo pagamento', /R\$ 88,50/.test(await j.txt()) && /R\$ 35,40/.test(await j.txt()) && /412/.test(await j.txt())); await j.foto('painel_390');
  await g.p.fill('[name=nota]', 'Pix de teste'); await g.toca('[data-faz=pagar]'); await g.p.waitForTimeout(500); ok('pagamento registrado', /registrado/.test(await g.txt()) && !await g.p.locator('[data-faz=abrir-pagar]').count());
  await j.go('/parceiro/'); ok('parceiro vê o que já recebeu', /Pix de teste/.test(await j.txt()) && /1 pagamento até hoje/.test(await j.txt()));
  await j.p.selectOption('#pix [name=tipo]', 'cpf'); await j.p.fill('#pix [name=chave]', '123.456.789-09'); await j.toca('#pix button'); await g.go('/gestao/'); await g.toca('[data-aba=parceiros]'); ok('gestão avisa Pix trocado', /Trocou o Pix/.test(await g.txt()));
  await j.toca('#aba-link'); await j.p.selectOption('#clube', 'CRU'); await j.p.waitForTimeout(200); ok('link por clube', /\?clube=CRU&ref=JOAOFC/.test(await j.txt())); await j.toca('[data-copiar]'); ok('copiar funciona', (await j.p.evaluate(() => navigator.clipboard.readText())).endsWith('/jogar/?ref=JOAOFC')); await j.foto('link_390');
  for (const k of ['videos', 'jogo', 'regras']) { await j.toca('#aba-' + k); ok(`aba ${k} sem marca de troca sobrando`, !/\{CUPOM\}|\{LINK\}|undefined|null/.test(await j.p.evaluate(() => document.getElementById('painel').innerHTML))); await j.foto(k + '_390'); }
  fora = true; await j.go('/parceiro/'); ok('sem internet explica', /Sem conexão agora/.test(await j.txt())); fora = false;
  // larguras, cores e contraste
  const estado = async t => JSON.parse(await t.p.evaluate(() => localStorage.getItem('prancheta.sessao')) || 'null'), sj = await estado(j), sg = await estado(g);
  const CONTRASTE = () => { const L = c => { const v = c.match(/[\d.]+/g).map(Number); const f = x => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; return [.2126 * f(v[0]) + .7152 * f(v[1]) + .0722 * f(v[2]), v[3] === undefined ? 1 : v[3]]; }; const ruim = []; for (const e of document.querySelectorAll('body *')) { if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) || !e.offsetParent || /SCRIPT|STYLE|OPTION/.test(e.tagName) || e.disabled) continue; let q = e, bg = null; while (q && !bg) { const k = getComputedStyle(q).backgroundColor; if (L(k)[1] === 1) bg = k; q = q.parentElement; } const x = L(getComputedStyle(e).color)[0], y = L(bg || 'rgb(255,255,255)')[0]; if ((Math.max(x, y) + .05) / (Math.min(x, y) + .05) < (parseFloat(getComputedStyle(e).fontSize) >= 24 ? 3 : 4.5)) ruim.push(e.textContent.trim().slice(0, 30)); } return [...new Set(ruim)].slice(0, 5); };
  for (const cs of ['light', 'dark']) for (const w of [320, 390, 820, 1440]) for (const [n, u, ses, cl] of [['publica', '/parceiros.html'], ['ganhos', '/parceiro/', sj], ['link', '/parceiro/', sj, '#aba-link'], ['videos', '/parceiro/', sj, '#aba-videos'], ['jogo', '/parceiro/', sj, '#aba-jogo'], ['regras', '/parceiro/', sj, '#aba-regras'], ['gestao', '/gestao/', sg, '[data-aba=parceiros]']]) {
    const t = await ctx(w, cs); if (ses) await t.c.addInitScript(x => localStorage.setItem('prancheta.sessao', x), JSON.stringify(ses)); await t.go(u); if (cl) await t.toca(cl);
    const larg = await t.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), ct = await t.p.evaluate(CONTRASTE); ok(`${n} ${cs} ${w}`, larg && !ct.length, { larg, ct }); if (w === 1440 || (w === 390 && cs === 'dark')) await t.foto(`${n}_${cs}_${w}`); await t.c.close();
  }
  console.log(res.filter(r => r[0] === 'F').join('\n') || 'nenhuma falha'); console.log(res.length, 'checagens | erros JS:', [...new Set(er)]); await b.close(); process.exit(res.some(r => r[0] === 'F') || er.length ? 1 : 0);
})().catch(e => { console.log(res.join('\n')); console.log(e); process.exit(1); });
