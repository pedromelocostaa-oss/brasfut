// Joga uma temporada inteira como um jogador passivo faria (assina o patrocínio, pula as partidas, não mexe em nada).
// Roda contra a cópia de teste local (copia_teste.sh). Grava prints, texto de cada tela e resumo.json em OUT.
// Uso (da raiz): CLUBE=CRU node testes/ferramentas/temporada.cjs
const { chromium, devices } = require('playwright');
const fs = require('fs');
const DIR = process.env.OUT || 'saida-temporada';
fs.rmSync(DIR, { recursive: true, force: true }); fs.mkdirSync(DIR + '/shots', { recursive: true });
const T0 = Date.now();
const log = (...a) => { const s = `[${((Date.now()-T0)/1000).toFixed(0)}s] ` + a.join(' '); console.log(s); fs.appendFileSync(DIR + '/events.log', s + '\n'); };
const texts = fs.createWriteStream(DIR + '/texts.jsonl');
const CLUBE = process.env.CLUBE || 'CRU';
let shotN = 0;
const vistos = new Set(); const toasts = new Set(); const erros = []; const consoleErr = [];

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await ctx.newPage();
  page.on('pageerror', e => { erros.push(e.message); log('PAGEERROR', e.message); });
  page.on('console', m => { if (m.type() === 'error') consoleErr.push(m.text()); });
  const vis = async sel => { try { const l = page.locator(sel); return (await l.count()) > 0 && await l.first().isVisible(); } catch (e) { return false; } };
  const txt = async () => { try { return (await page.locator('body').innerText()).replace(/\n{3,}/g, '\n\n'); } catch (e) { return ''; } };
  const sheetType = async () => page.evaluate(() => { const s = document.getElementById('sheet'); return s ? (s.dataset.type || 'sheet') : null; }).catch(() => null);
  const view = async () => page.evaluate(() => { const b = document.querySelector('[data-act="go"][aria-pressed="true"]'); return (document.getElementById('sheet') ? 'sheet:' : '') + (b ? b.dataset.v : document.querySelector('.result') ? 'post' : document.querySelector('[data-act="finishMatch"],[data-act="skip"]') ? 'match' : document.querySelector('.club-grid') ? 'onb1' : document.querySelector('#coach-name') ? 'onb2' : 'outro'); }).catch(() => '?');
  async function shot(label, desktop) {
    const n = String(++shotN).padStart(3, '0');
    if (desktop) { await page.setViewportSize({ width: 1440, height: 900 }); await page.waitForTimeout(250); }
    await page.screenshot({ path: `${DIR}/shots/${n}-${label}${desktop ? '-desk' : ''}.png`, fullPage: !!desktop }).catch(() => {});
    if (desktop) { await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(250); }
    return n;
  }
  async function registra(label, opts = {}) {
    const key = opts.key || label;
    const primeira = !vistos.has(key); if (primeira) vistos.add(key);
    if (primeira || opts.sempre) {
      const n = await shot(label, false);
      if (opts.desk) await shot(label, true);
      texts.write(JSON.stringify({ n, label, jogos, semana: semanaN, texto: await txt() }) + '\n');
      log('registrado', label, `(${n})`);
    }
  }
  async function pegaToasts() { const t = await page.evaluate(() => Array.from(document.querySelectorAll('.toast,[class*="toast"]')).map(e => e.innerText.trim()).filter(Boolean)).catch(() => []); t.forEach(x => { if (!toasts.has(x)) { toasts.add(x); log('toast:', x.replace(/\n/g, ' | ')); } }); }

  let jogos = 0, semanaN = 0, stuck = 0, lastTxt = '';

  // ---------- onboarding ----------
  await page.goto(process.env.URL || 'http://localhost:8790/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  await registra('onb1-clubes', { desk: true });
  const card = page.locator(`[data-act="onbClub"][data-id="${CLUBE}"]`);
  if (await card.count()) { await card.first().scrollIntoViewIfNeeded(); await card.first().click(); } else { await page.locator('[data-act="onbClub"]').first().click(); }
  await page.waitForTimeout(500); await registra('onb1-preview-clube');
  await page.locator('[data-act="onbPick"]').first().click(); await page.waitForTimeout(600);
  await registra('onb2-config', { desk: true });
  await page.fill('#coach-name', 'Pedro Teste');
  if (await vis('[data-act="editAvatar"]')) { await page.locator('[data-act="editAvatar"]').first().click(); await page.waitForTimeout(500); await registra('sheet-avatar'); if (await vis('[data-act="closeSheet"]')) await page.locator('[data-act="closeSheet"]').first().click(); await page.waitForTimeout(300); }
  await page.locator('[data-act="onbStart"]').click(); await page.waitForTimeout(900);
  await registra('central-primeira-vez', { desk: true });

  async function tour(tag) {
    log('--- tour', tag, 'jogos=' + jogos);
    const abas = [['elenco', 'elenco'], ['tabela', 'tabela'], ['mercado', 'mercado'], ['clube', 'clube']];
    for (const [v, nome] of abas) {
      await page.locator(`[data-act="go"][data-v="${v}"]`).first().click().catch(() => {}); await page.waitForTimeout(600);
      await registra(`${nome}-${tag}`, { sempre: true, desk: tag === 'inicio' || tag === 'meio' });
      if (v === 'clube') {
        for (const sub of ['gestao', 'carreira', 'ajustes']) { await page.locator(`[data-act="cbTab"][data-v="${sub}"]`).first().click().catch(() => {}); await page.waitForTimeout(500); await registra(`clube-${sub}-${tag}`, { sempre: true, desk: tag === 'inicio' }); }
        await page.locator('[data-act="cbTab"][data-v="estrutura"]').first().click().catch(() => {});
      }
      if (v === 'elenco') {
        // sub-abas do elenco, se houver
        const subs = await page.evaluate(() => Array.from(document.querySelectorAll('[role="tab"][data-act]')).map(b => b.dataset.act + ':' + b.dataset.v)).catch(() => []);
        log('   abas elenco:', subs.join(','));
        const seg = await page.locator('[role="tab"][data-act]').all();
        for (let i = 1; i < Math.min(seg.length, 4); i++) { await seg[i].click().catch(() => {}); await page.waitForTimeout(500); await registra(`elenco-sub${i}-${tag}`, { sempre: true }); }
        // ficha de um jogador
        const pl = page.locator('[data-act="player"],[data-act="openPlayer"],[data-act="ficha"]');
        if (await pl.count()) { await pl.first().click(); await page.waitForTimeout(500); await registra(`ficha-jogador-${tag}`, { sempre: tag === 'inicio' }); if (await vis('[data-act="closeSheet"]')) await page.locator('[data-act="closeSheet"]').first().click(); await page.waitForTimeout(300); }
      }
      if (v === 'mercado') {
        const seg = await page.locator('[role="tab"][data-act]').all();
        for (let i = 1; i < Math.min(seg.length, 4); i++) { await seg[i].click().catch(() => {}); await page.waitForTimeout(500); await registra(`mercado-sub${i}-${tag}`, { sempre: true }); }
      }
    }
    await page.locator('[data-act="go"][data-v="central"]').first().click().catch(() => {}); await page.waitForTimeout(500);
  }
  await tour('inicio');

  // ---------- temporada ----------
  const tours = { 1: 'apos1jogo', 8: 'estadual', 22: 'meio', 40: 'reta' };
  let fim = false, iter = 0;
  while (!fim && iter < 9000 && (Date.now() - T0) < 55 * 60 * 1000) {
    iter++;
    await pegaToasts();
    const st = await sheetType();
    if (st) {
      await registra('sheet-' + st);
      // dismiss: momento do jogo > fechar > botao primario > qualquer botao
      if (await vis('[data-act="momentGo"]')) await page.locator('[data-act="momentGo"]').first().click();
      else if (await vis('#sheet [data-act="closeSheet"]')) await page.locator('#sheet [data-act="closeSheet"]').first().click();
      else { const b = page.locator('#sheet .btn.primary, #sheet button'); if (await b.count()) { log('   sheet', st, 'botao:', (await b.first().innerText()).trim()); await b.first().click(); } else { log('   sheet sem botao', st); await page.keyboard.press('Escape'); } }
      await page.waitForTimeout(250); continue;
    }
    if (await vis('[data-act="skip"]')) { await page.locator('[data-act="skip"]').first().click(); await page.waitForTimeout(300); continue; }
    if (await vis('[data-act="finishMatch"]')) { await registra('match-fim-' + (jogos < 2 ? 'cedo' : 'tarde'), { key: 'match-fim-' + (jogos < 2 ? 'cedo' : 'tarde') }); await page.locator('[data-act="finishMatch"]').first().click(); await page.waitForTimeout(500); continue; }
    if (await vis('[data-act="postDone"]')) { jogos++; await registra('pos-jogo-' + (jogos <= 2 ? jogos : jogos % 10 === 0 ? jogos : 'x'), { key: 'pos-' + (jogos <= 2 ? jogos : jogos % 10 === 0 ? jogos : 'x'), desk: jogos === 1 }); log('jogo', jogos, 'terminou'); await page.locator('[data-act="postDone"]').first().click(); await page.waitForTimeout(500);
      if (tours[jogos]) await tour(tours[jogos]);
      continue; }
    if (await vis('[data-act="indicarNao"]')) { await page.locator('[data-act="indicarNao"]').first().click(); await page.waitForTimeout(200); continue; }
    if (await vis('[data-act="spConf"]') && !(await vis('[data-act="signSponsor"]'))) { await registra('central-patrocinio-escolha'); await page.locator('[data-act="spConf"]').first().click(); await page.waitForTimeout(400); await registra('central-patrocinio-confirmar'); continue; }
    if (await vis('[data-act="signSponsor"]')) { await registra('central-patrocinio'); await page.locator('[data-act="signSponsor"]').first().click(); await page.waitForTimeout(500); continue; }
    if (await vis('[data-act="nextSeason"]')) { fim = true; await registra('fim-temporada', { desk: true }); await page.locator('[data-act="nextSeason"]').first().click(); await page.waitForTimeout(1500); await registra('nova-temporada', { desk: true }); let g = 0; while (await sheetType() && g++ < 6) { await registra('sheet-novatemp-' + await sheetType()); if (await vis('#sheet [data-act="closeSheet"]')) await page.locator('#sheet [data-act="closeSheet"]').first().click(); else await page.locator('#sheet button').first().click().catch(() => {}); await page.waitForTimeout(300); } await tour('novatemp'); break; }
    if (await vis('[data-act="play"]')) { await registra('central-dia-de-jogo-' + (jogos === 0 ? 1 : 'x'), { key: 'cdj-' + (jogos === 0 ? 1 : 'x') }); await page.locator('[data-act="play"]').first().click(); await page.waitForTimeout(900); await registra('match-inicio', { desk: true }); continue; }
    if (await vis('[data-act="skipTo"]')) { semanaN++; await page.locator('[data-act="skipTo"]').first().click(); await page.waitForTimeout(700); if (semanaN % 6 === 0) await registra('central-semana-' + semanaN, { sempre: true }); continue; }
    if (await vis('[data-act="skipWeek"]')) { semanaN++; await page.locator('[data-act="skipWeek"]').first().click(); await page.waitForTimeout(500); continue; }
    // nada reconhecido
    const t = await txt(); if (t === lastTxt) stuck++; else stuck = 0; lastTxt = t;
    if (stuck > 12) { log('TRAVOU em', await view()); await registra('TRAVOU-' + iter, { sempre: true }); log(t.slice(0, 600)); break; }
    await page.waitForTimeout(400);
  }
  log('FIM: jogos=' + jogos, 'semanas=' + semanaN, 'iteracoes=' + iter, 'temporadaEncerrada=' + fim);
  log('toasts distintos:', toasts.size, '| pageerrors:', erros.length, '| console errors:', consoleErr.length);
  fs.writeFileSync(DIR + '/resumo.json', JSON.stringify({ jogos, semanaN, iter, fim, toasts: [...toasts], erros, consoleErr: [...new Set(consoleErr)].slice(0, 40), telas: [...vistos] }, null, 2));
  texts.end(); await browser.close();
})().catch(e => { log('ERRO FATAL', e.stack || e.message); process.exit(1); });
