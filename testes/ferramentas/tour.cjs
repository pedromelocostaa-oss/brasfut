// Telas-chave em 390, 820 e 1440, claro e escuro, depois de 3 jogos. Mede estouro horizontal.
const { chromium, devices } = require('playwright'); const fs = require('fs');
const OUT = process.env.OUT || require('path').join(process.cwd(), 'saida-tour'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const browser = await chromium.launch(); const erros = [];
  for (const scheme of ['light', 'dark']) {
    const ctx = await browser.newContext({ ...devices['iPhone 13'], colorScheme: scheme }); const page = await ctx.newPage();
    page.on('pageerror', e => erros.push(scheme + ' ' + e.message));
    const vis = async s => (await page.locator(s).count()) > 0 && await page.locator(s).first().isVisible().catch(() => false);
    const click = async s => { await page.locator(s).first().click(); await page.waitForTimeout(350); };
    await page.goto((process.env.URL || 'http://localhost:8790/index.html') + '?v=' + Date.now(), { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
    await click('[data-act="onbClub"][data-id="CRU"]').catch(() => click('[data-act="onbClub"]')); await click('[data-act="onbPick"]'); await click('[data-act="onbStart"]');
    let jogos = 0, n = 0, shotHT = false;
    while (jogos < 3 && n++ < 300) {
      if (await vis('#sheet [data-act="momentGo"]')) { if (!shotHT) { shotHT = true; for (const w of [390, 820, 1440]) { await page.setViewportSize({ width: w, height: w === 390 ? 844 : w === 820 ? 1180 : 900 }); await page.waitForTimeout(250); await page.screenshot({ path: `${OUT}/${scheme}-${w}-intervalo.png` }); } await page.setViewportSize({ width: 390, height: 844 }); } await click('#sheet [data-act="momentGo"]'); continue; }
      if (await vis('[data-act="spConf"]') && !(await vis('[data-act="signSponsor"]'))) { await click('[data-act="spConf"]'); continue; }
      if (await vis('[data-act="signSponsor"]')) { await click('[data-act="signSponsor"]'); continue; }
      if (await vis('#sheet [data-act="closeSheet"]')) { await click('#sheet [data-act="closeSheet"]'); continue; }
      if (await vis('[data-act="skip"]')) { if (jogos === 0 && !(await page.evaluate(() => !!document.querySelector('.ev.pre')).catch(() => false)) === false) {} await click('[data-act="skip"]'); continue; }
      if (await vis('[data-act="finishMatch"]')) { await click('[data-act="finishMatch"]'); continue; }
      if (await vis('[data-act="postDone"]')) { jogos++; if (jogos === 3) break; await click('[data-act="postDone"]'); continue; }
      if (await vis('[data-act="indicarNao"]')) { await click('[data-act="indicarNao"]'); continue; }
      if (await vis('[data-act="play"]')) { await click('[data-act="play"]'); continue; }
      if (await vis('[data-act="skipTo"]')) { await click('[data-act="skipTo"]'); continue; }
      if (await vis('[data-act="skipWeek"]')) { await click('[data-act="skipWeek"]'); continue; }
      await page.waitForTimeout(200);
    }
    const telas = [['pos-jogo', null], ['central', '[data-act="go"][data-v="central"]'], ['elenco', '[data-act="go"][data-v="elenco"]'], ['tabela', '[data-act="go"][data-v="tabela"]'], ['mercado', '[data-act="go"][data-v="mercado"]'], ['clube', '[data-act="go"][data-v="clube"]']];
    for (const [nome, sel] of telas) {
      if (sel) { await page.locator(sel).first().click().catch(() => {}); await page.waitForTimeout(500); }
      for (const w of [390, 820, 1440]) {
        await page.setViewportSize({ width: w, height: w === 390 ? 844 : w === 820 ? 1180 : 900 }); await page.waitForTimeout(250);
        const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        if (ov > 1) erros.push(`${scheme} ${w} ${nome}: estouro ${ov}px`);
        await page.screenshot({ path: `${OUT}/${scheme}-${w}-${nome}.png` });
      }
      await page.setViewportSize({ width: 390, height: 844 });
    }
    // estrutura e financas no clube, ficha de jogador
    for (const sub of ['estrutura', 'gestao']) { await page.locator(`[data-act="cbTab"][data-v="${sub}"]`).first().click().catch(() => {}); await page.waitForTimeout(400); await page.screenshot({ path: `${OUT}/${scheme}-390-clube-${sub}.png`, fullPage: true }); }
    await page.locator('[data-act="go"][data-v="elenco"]').first().click(); await page.waitForTimeout(400);
    const pl = page.locator('[data-act="player"],[data-act="openPlayer"],[data-act="ficha"]'); if (await pl.count()) { await pl.first().click(); await page.waitForTimeout(500); await page.screenshot({ path: `${OUT}/${scheme}-390-ficha.png`, fullPage: true }); }
    await ctx.close();
  }
  fs.writeFileSync(OUT + '/erros.txt', erros.join('\n')); console.log('erros:', erros.length, erros.slice(0, 8).join(' | '));
  await browser.close();
})().catch(e => { console.error('FALHA', e); process.exit(1); });
