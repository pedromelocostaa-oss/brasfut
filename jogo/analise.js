/* Prancheta FC: análise da partida (puro, sem DOM). Explica o resultado e dá os conselhos do auxiliar.
   Nada aqui sorteia nem muda a partida: tudo sai das mesmas fórmulas do motor (Engine.rates e Engine.sectors).

   1. EXPLICAR: a cada minuto refaz a conta do motor sem um fator (expulsão, cansaço, improviso, postura, mando)
      e soma a diferença. O total é quanto aquele fator valeu, em gols de saldo. O que sobra entre a qualidade das
      chances e os gols que saíram é pontaria e goleiro: sorte do dia, não defeito do time.
   2. ACONSELHAR: projeta os minutos que faltam para cada postura ou troca e escolhe a que rende mais pontos
      (ou mais chance de classificar, no mata-mata). */
(function (root) {
  'use strict';
  const E = typeof module !== 'undefined' && module.exports ? require('./engine.js') : root.Engine;

  // Quanto a chance média vira de gol acima da conta seca de rates(): atributo do finalizador e tipo de chute.
  // Medido com testes/ferramentas/analise.cjs (xG real dividido pelo previsto).
  const CONV = 1.09;
  const BOLA_PARADA = E.P.penRate * 0.77 + E.P.fkRate * 0.07; // gols de pênalti e falta por jogo, por time

  // ---------- peças ----------
  const comExpulsos = xi => xi.map(o => o.p ? o : { ...o, p: o.exp || null }).filter(o => o.p);
  const emCampo = xi => xi.filter(o => o.p);
  function setores(s, extra = {}, xi = emCampo(s.xi)) { return E.sectors(xi, { persona: s.persona, morale: (s.morale ?? 50) + (s.capBonus || 0), ...extra }); }
  // gols por minuto de bola rolando de cada lado, no estado dado
  function ritmo(f, minuto) {
    const r = E.rates(f, minuto); const k = (1 + 0.25 * (minuto > 75)) / 90 / 1.0625 * CONV;
    return [r.lh * r.xh * k, r.la * r.xa * k];
  }
  // o mesmo, somando pênalti e falta: é o que decide o placar na projeção
  function ritmoTotal(f, minuto) {
    const g = ritmo(f, minuto);
    return g.map((v, i) => { const s = f.side[i], o = f.side[1 - i];
      return v + BOLA_PARADA / 90 * Math.pow(Math.max(0.5, s.sec.att / Math.max(1, o.sec.def)), 1.5) * (minuto > 65 ? 1.1 : 1) * Math.pow(0.85, s.reds) * (f.neutral ? 1 : i === 0 ? 1.1 : 0.9); });
  }
  const falso = (m, l0, l1, extra) => ({ side: [l0, l1], score: m.score, neutral: m.neutral, ...extra });

  // ---------- 1. explicar o resultado ----------
  const SETORES = ['mid', 'att', 'def', 'gk'];
  // liga o registro na partida do usuário; chamar antes do primeiro minuto
  function registra(m) {
    const reg = m.reg = { prev: [0, 0], fat: { expulsao: 0, folego: 0, improviso: 0, postura: 0, posturaRival: 0, mando: 0, moral: 0, elenco: 0 }, setor: { mid: 0, att: 0, def: 0, gk: 0 }, impro: {}, min: {} };
    let cache = null, chave = '';
    m.aoMinuto = (mm, minuto) => {
      const us = mm.userSide, os = 1 - us; const S = mm.side;
      const saldo = f => { const g = ritmo(f, minuto); return g[us] - g[os]; };
      const troca = (a, b, extra) => us === 0 ? falso(mm, a, b, extra) : falso(mm, b, a, extra);
      const eu = S[us], ele = S[os];
      const real = ritmo(mm, minuto); reg.prev[0] += real[us]; reg.prev[1] += real[os]; const d0 = real[us] - real[os];
      // setores do "e se": só mudam quando muda quem joga, ou de 5 em 5 minutos, como no motor
      const ch = S.map(s => s.xi.map(o => o.p ? o.p.id : 0).join()).join('|') + ':' + Math.floor(minuto / 5);
      if (ch !== chave) {
        chave = ch; const xi = [comExpulsos(eu.xi), comExpulsos(ele.xi)];
        const limpo = { cheio: true, encaixe: true, morale: 50 };
        cache = { exp: [setores(eu, {}, xi[0]), setores(ele, {}, xi[1])], cheio: [setores(eu, { cheio: true }), setores(ele, { cheio: true })],
          enc: setores(eu, { encaixe: true }), moral: setores(eu, { morale: 50 }), limpo: [setores(eu, limpo, xi[0]), setores(ele, limpo, xi[1])],
          tortos: emCampo(eu.xi).filter(o => E.fitFactor(o.slot, o.p.pos) < 1) };
      }
      const F = reg.fat; const c = cache;
      if (eu.reds || ele.reds) F.expulsao += d0 - saldo(troca({ ...eu, reds: 0, sec: c.exp[0] }, { ...ele, reds: 0, sec: c.exp[1] }));
      F.folego += d0 - saldo(troca({ ...eu, sec: c.cheio[0] }, { ...ele, sec: c.cheio[1] }));
      if (c.tortos.length) { F.improviso += d0 - saldo(troca({ ...eu, sec: c.enc }, ele)); c.tortos.forEach(o => { reg.impro[o.p.id] = { n: o.p.n, pos: o.p.pos, slot: o.slot, min: ((reg.impro[o.p.id] || {}).min || 0) + 1 }; }); }
      F.moral += d0 - saldo(troca({ ...eu, sec: c.moral }, ele));
      if (eu.ment !== 'equilibrada') F.postura += d0 - saldo(troca({ ...eu, ment: 'equilibrada' }, ele));
      if (ele.ment !== 'equilibrada') F.posturaRival += d0 - saldo(troca(eu, { ...ele, ment: 'equilibrada' }));
      if (!mm.neutral) F.mando += d0 - saldo(falso(mm, S[0], S[1], { neutral: true }));
      reg.min[eu.ment] = (reg.min[eu.ment] || 0) + 1;
      // elenco: os dois times descansados, na posição, em campo neutro e equilibrados. Só a qualidade conta.
      const puro = (a, b) => { const base = { ment: 'equilibrada', persona: null, reds: 0, alt: 1, ana: 1, crowd: null }; return saldo(falso({ score: [0, 0] }, ...(us === 0 ? [{ ...base, sec: a }, { ...base, sec: b }] : [{ ...base, sec: b }, { ...base, sec: a }]), { neutral: true })); };
      const [A, B] = c.limpo; const dp = puro(A, B); F.elenco += dp;
      SETORES.forEach(k => { const md = (A[k] + B[k]) / 2; reg.setor[k] += dp - puro({ ...A, [k]: md }, { ...B, [k]: md }); });
    };
    return m;
  }

  // Chance de cada resultado com as finalizações que houve, sem sorteio: soma exata das combinações.
  function chanceComEssasChances(meus, deles) {
    const dist = qs => { let d = [1]; qs.forEach(q => { q = Math.max(0, Math.min(0.97, q)); const n = new Array(d.length + 1).fill(0); d.forEach((p, i) => { n[i] += p * (1 - q); n[i + 1] += p * q; }); d = n; }); return d; };
    const a = dist(meus), b = dist(deles); let v = 0, e = 0;
    a.forEach((p, i) => b.forEach((q, j) => { if (i > j) v += p * q; else if (i === j) e += p * q; }));
    return { v, e, d: Math.max(0, 1 - v - e) };
  }

  const n1 = v => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',');
  const EXT = n => ['zero', 'um', 'dois', 'três', 'quatro'][n] || n;
  const pl = (n, a, b) => n === 1 ? a : b;
  const gols = v => `${n1(v)} ${Math.round(v * 10) / 10 < 2 ? 'gol' : 'gols'}`;
  const SETOR_NOME = { mid: 'meio-campo', att: 'ataque', def: 'defesa', gk: 'goleiro' };
  const LIMIAR = 0.12; // abaixo disso (em gols de saldo) o fator não explica nada e não aparece

  // Devolve { titulo, frase, motivos: [{ t, x, bom }], dica }. Só texto puro: a tela escapa e desenha.
  function explica(m, nomes, conselho) {
    const reg = m.reg; if (!reg || !m.done) return null;
    const us = m.userSide, os = 1 - us, eu = m.side[us], ele = m.side[os]; const gf = m.score[us], ga = m.score[os];
    const rival = nomes[os]; const F = reg.fat;
    // pênalti sai da conta de pontaria: tem motivo próprio
    const pen = [us, os].map(si => { const g = m.events.filter(e => e.t === 'goal' && e.type === 'pen' && e.side === si); const p = m.events.filter(e => e.t === 'penmiss' && e.side === si); return { g: g.length, perd: p, xg: g.reduce((a, e) => a + e.xg, 0) + p.length * 0.77 }; });
    const semPen = i => pen[i].g || pen[i].perd.length ? ', sem contar pênalti' : ''; const xf = Math.max(0, eu.xg - pen[0].xg), xa = Math.max(0, ele.xg - pen[1].xg);
    const gkDe = s => { const o = s.xi.find(o => o.slot === 'GK' && o.p); return o ? o.p.n : 'o goleiro'; };
    const defRival = eu.onTarget - gf, defMeu = ele.onTarget - ga;
    const M = []; const add = (k, v, t, x) => M.push({ k, v, t, x });

    // pontaria: gols contra a qualidade das chances (sem pênalti)
    const pf = (gf - pen[0].g) - xf;
    if (pf < 0) add('pontaria', pf, defRival >= 3 ? `${gkDe(ele)} parou o seu ataque` : 'Faltou pontaria', `${eu.shots} ${pl(eu.shots, 'finalização', 'finalizações')} que valiam ${gols(xf)} e ${gf - pen[0].g ? `só ${gf - pen[0].g} ${pl(gf - pen[0].g, 'entrou', 'entraram')}` : 'nenhuma entrou'}${defRival >= 1 ? `. ${gkDe(ele)} fez ${defRival} ${pl(defRival, 'defesa', 'defesas')}` : ''}.`);
    else add('pontaria', pf, 'Seu ataque foi certeiro', `As chances valiam ${gols(xf)} e você fez ${gf - pen[0].g}${semPen(0)}. É um aproveitamento acima do normal: não conte com ele todo jogo.`);
    const pr = xa - (ga - pen[1].g);
    if (pr < 0) add('pontariaRival', pr, `${rival} aproveitou quase tudo`, `Eles criaram ${gols(xa)} em chances e fizeram ${ga - pen[1].g}${semPen(1)}. Num dia comum, sairia menos.`);
    else add('pontariaRival', pr, defMeu >= 3 ? `${gkDe(eu)} segurou o jogo` : `${rival} desperdiçou`, `Eles criaram ${gols(xa)} em chances e ${ga - pen[1].g ? `fizeram só ${ga - pen[1].g}` : 'não marcaram'}${defMeu >= 1 ? `. ${gkDe(eu)} fez ${defMeu} ${pl(defMeu, 'defesa', 'defesas')}` : ''}.`);
    // volume: chances que apareceram contra as que costumam aparecer nesse jogo
    const vol = (xf - reg.prev[0]) - (xa - reg.prev[1]);
    // o título fala do lado que mais fugiu do normal: o que você criou ou o que eles criaram
    const meuV = xf - reg.prev[0], delV = xa - reg.prev[1]; const foiMeu = Math.abs(meuV) >= Math.abs(delV);
    add('volume', vol, foiMeu ? (meuV < 0 ? 'Seu time criou menos que o normal' : 'Seu time criou mais que o normal') : (delV < 0 ? `${rival} criou menos que o normal` : `${rival} criou mais que o normal`),
      foiMeu ? `Num jogo como esse, você costuma criar ${gols(reg.prev[0])} em chances. Hoje foi ${n1(xf)}.` : `Num jogo como esse, eles costumam criar ${gols(reg.prev[1])} em chances. Hoje foi ${n1(xa)}.`);
    // pênaltis
    if (pen[0].perd.length) add('penalti', -0.77 * pen[0].perd.length, 'Pênalti perdido', `${pen[0].perd[0].pn} perdeu a cobrança aos ${pen[0].perd[0].min}'. Em média, três de cada quatro entram.`);
    if (pen[0].g) add('penaltiPro', pen[0].g, 'Pênalti a favor', `${pl(pen[0].g, 'Um gol saiu', `${pen[0].g} gols saíram`)} da marca do pênalti.`);
    if (pen[1].g) add('penaltiContra', -pen[1].g, 'Pênalti contra', `${rival} fez ${pl(pen[1].g, 'um gol', `${pen[1].g} gols`)} de pênalti.`);
    if (pen[1].perd.length) add('penaltiRival', 0.77 * pen[1].perd.length, 'Eles perderam um pênalti', `${pen[1].perd[0].pn} desperdiçou aos ${pen[1].perd[0].min}'.`);
    // expulsão
    if (eu.reds || ele.reds) {
      const e = m.events.filter(e => e.t === 'red'); const q = e.filter(x => x.side === (F.expulsao < 0 ? us : os));
      if (q.length) add('expulsao', F.expulsao, F.expulsao < 0 ? `Você teve ${EXT(q.length)} ${pl(q.length, 'expulso', 'expulsos')}` : `Eles tiveram ${EXT(q.length)} ${pl(q.length, 'expulso', 'expulsos')}`, `${q.map(x => `${x.pn} aos ${x.min}'`).join(' e ')}. Isso mudou o saldo esperado em ${gols(Math.abs(F.expulsao))}.`);
    }
    // cansaço
    const media = s => { const p = s.xi.filter(o => o.p && o.slot !== 'GK').map(o => o.p.condLive); return Math.round(p.reduce((a, b) => a + b, 0) / Math.max(1, p.length)); };
    const fe = media(eu), fr = media(ele);
    add('folego', F.folego, F.folego < 0 ? 'Seu time cansou mais' : 'Seu time chegou mais inteiro', `Fôlego médio no fim: ${fe}% o seu, ${fr}% o deles.`);
    // improvisados
    const imp = Object.values(reg.impro).filter(p => p.min >= 20).sort((a, b) => E.fitFactor(a.slot, a.pos) - E.fitFactor(b.slot, b.pos) || b.min - a.min);
    if (imp.length) add('improviso', F.improviso, imp.length === 1 ? `${imp[0].n} jogou improvisado` : `${imp.length} jogadores improvisados`, imp.slice(0, 2).map(p => `${p.n} é ${E.POS_NAME[p.pos].toLowerCase()} e jogou de ${E.POS_NAME[p.slot].toLowerCase()}`).join('; ') + '. Fora da posição, a nota cai.');
    // posturas
    const usei = Object.entries(reg.min).filter(([k]) => k !== 'equilibrada').sort((a, b) => b[1] - a[1])[0];
    if (usei) add('postura', F.postura, F.postura < 0 ? `A ${E.MENT[usei[0]].label.toLowerCase()} não encaixou` : `A ${E.MENT[usei[0]].label.toLowerCase()} ajudou`, `Você passou ${usei[1]} minutos nela. Contra a equilibrada, ${F.postura < 0 ? 'custou' : 'rendeu'} ${gols(Math.abs(F.postura))} de saldo esperado.`);
    add('posturaRival', F.posturaRival, F.posturaRival < 0 ? 'A postura deles atrapalhou' : 'A postura deles ajudou você', `${rival} terminou o jogo na ${E.MENT[ele.ment].label.toLowerCase()}.`);
    // mando, moral, elenco
    const casa = us === 0; add('mando', F.mando, casa ? 'Força de jogar em casa' : 'Peso de jogar fora', casa ? 'A torcida e o campo fizeram seu time criar mais.' : `${rival} cria mais em casa, e o visitante cria menos.${ele.alt > 1 ? ' A altitude também pesou.' : ''}`);
    add('moral', F.moral, F.moral < 0 ? 'Elenco de moral baixa' : 'Elenco embalado', F.moral < 0 ? 'Com a moral em baixa, todo mundo rende um pouco menos.' : 'Com a moral em alta, todo mundo rende um pouco mais.');
    const st = SETORES.map(k => [k, reg.setor[k]]).sort((a, b) => F.elenco < 0 ? a[1] - b[1] : b[1] - a[1])[0];
    add('elenco', F.elenco, F.elenco < 0 ? 'O elenco deles é melhor' : 'Seu elenco é melhor', `A maior diferença ${F.elenco < 0 ? 'contra você' : 'a seu favor'} foi ${st[0] === 'def' ? 'na' : 'no'} ${SETOR_NOME[st[0]]}${st[0] === 'mid' ? `, com ${Math.round((us === 0 ? m.possAcc : m.minute - m.possAcc) / m.minute * 100)}% de posse para você` : ''}.`);

    // Para que lado explicar: vitória pede o que ajudou, derrota o que atrapalhou. No empate depende de quem era melhor.
    const esperado = reg.prev[0] - reg.prev[1], jogado = eu.xg - ele.xg; const favor = Math.abs(jogado) >= 0.3 ? jogado : esperado;
    const lado = gf > ga ? 1 : gf < ga ? -1 : favor >= 0.25 ? -1 : favor <= -0.25 ? 1 : 0;
    const peso = x => lado ? x.v * lado : Math.abs(x.v);
    const motivos = M.filter(x => peso(x) >= (x.k === 'postura' ? 0.2 : LIMIAR)).sort((a, b) => peso(b) - peso(a)).slice(0, 3).map(x => ({ k: x.k, t: x.t, x: x.x, bom: x.v > 0 }));
    if (!motivos.length) motivos.push({ k: 'parelho', t: 'Jogo decidido no detalhe', x: 'Nenhum fator pesou muito para um lado: elenco, fôlego, postura e chances ficaram perto do equilíbrio.', bom: gf >= ga });

    const pb = chanceComEssasChances(eu.chutes, ele.chutes); const dez = Math.round(pb.v * 10);
    const justo = gf > ga ? pb.v : gf < ga ? pb.d : pb.e;
    const titulo = gf > ga ? (pb.v >= 0.5 ? 'Vitória merecida' : 'Vitória acima do que o jogo mostrou')
      : gf < ga ? (pb.d >= 0.5 ? 'Derrota justa' : pb.v > pb.d ? 'Você merecia mais' : 'Derrota no detalhe')
      : pb.v - pb.d >= 0.2 ? 'Você merecia mais' : pb.d - pb.v >= 0.2 ? 'Ponto ganho' : 'Empate justo';
    const frase = dez === 0 ? 'Com as chances que os dois times tiveram, você quase nunca venceria este jogo.' : dez === 10 ? 'Com as chances que os dois times tiveram, você venceria este jogo quase sempre.' : `Com as chances que os dois times tiveram, você venceria ${dez} de cada 10 partidas.`;
    return { titulo, frase, motivos, dica: dica(), pb: { v: +pb.v.toFixed(3), e: +pb.e.toFixed(3), d: +pb.d.toFixed(3) }, fat: Object.fromEntries(Object.entries(F).map(([k, v]) => [k, +v.toFixed(3)])) };

    // Uma dica só, e só do que o técnico controla.
    function dica() {
      if (gf <= ga && pb.v >= 0.5) return 'Não mude tudo por causa do placar: o time criou o bastante para vencer.';
      const ctrl = [
        imp.length && ['improviso', F.improviso, `Escale ${imp[0].n} de ${E.POS_NAME[imp[0].pos].toLowerCase()} ou troque a formação.`],
        ['folego', F.folego, 'Rode o elenco antes do próximo jogo ou use mais trocas no segundo tempo.'],
        usei && ['postura', F.postura, `Contra um rival assim, veja a sugestão do auxiliar antes de usar a ${E.MENT[usei[0]].label.toLowerCase()}.`],
      ].filter(x => x && x[1] <= (gf > ga ? -0.25 : -0.15)).sort((a, b) => a[1] - b[1])[0];
      if (ctrl) return ctrl[2];
      if (conselho && conselho.tipo !== 'fica' && !eu.playedIds.has(conselho.pid)) return conselho.txt;
      if (F.elenco <= -0.25) return `Procure reforço para ${{ mid: 'o meio-campo', att: 'o ataque', def: 'a defesa', gk: 'o gol' }[st[0]]}: é onde a diferença foi maior.`;
      return '';
    }
  }

  // ---------- 2. projetar o que falta do jogo ----------
  const MI = Object.fromEntries(E.MENT_KEYS.map((k, i) => [k, i])); const LIM = 6; // saldo de -6 a +6
  // A IA muda de postura aos 60' e aos 75' (Engine.aiInGame). A projeção conta com isso.
  function iaMuda(ment, saldoDela, reds, minuto) {
    if (saldoDela < 0) return reds ? 'equilibrada' : saldoDela <= -2 && minuto >= 75 ? 'equilibrada' : 'pressao';
    if (saldoDela === 1 && minuto >= 75) return 'retranca';
    if (saldoDela === 1) return 'defensiva';
    return ment;
  }
  // Distribuição do saldo final do usuário se ele ficar na postura `ment`, com o time `xi`.
  function projeta(m, ment, op = {}) {
    const us = m.userSide, os = 1 - us, eu = m.side[us], ele = m.side[os];
    const xiE = emCampo(op.xi || eu.xi), xiR = emCampo(ele.xi); const reds = eu.reds + (op.reds || 0);
    const N = 2 * LIM + 1; let P = new Float64Array(N * 5); P[(Math.max(-LIM, Math.min(LIM, m.score[us] - m.score[os])) + LIM) * 5 + MI[ele.ment]] = 1;
    for (let t = m.minute; t < 90;) {
      const fim = Math.min(90, (Math.floor(t / 5) + 1) * 5), dt = fim - t, meio = t - m.minute + dt / 2;
      if (t === 60 || t === 75) { const Q = new Float64Array(N * 5); P.forEach((p, i) => { if (p) { const d = Math.floor(i / 5); Q[d * 5 + MI[iaMuda(E.MENT_KEYS[i % 5], LIM - d, ele.reds, t)]] += p; } }); P = Q; }
      const secE = setores(eu, { gasta: meio * 0.24 * E.MENT[ment].cond * (eu.fit || 1), cheio: op.cheio }, xiE);
      const secR = setores(ele, { gasta: meio * 0.24 * E.MENT[ele.ment].cond * (ele.fit || 1), cheio: op.cheio }, xiR);
      const a = { ...eu, ment, reds, sec: secE }, b = { ...ele, sec: secR };
      const g = new Array(N * 5);
      for (let i = 0; i < N * 5; i++) if (P[i] > 1e-7) {
        const d = Math.floor(i / 5) - LIM; const f = { side: us === 0 ? [a, { ...b, ment: E.MENT_KEYS[i % 5] }] : [{ ...b, ment: E.MENT_KEYS[i % 5] }, a], score: us === 0 ? [d, 0] : [0, d], neutral: m.neutral };
        const r = ritmoTotal(f, t + 1); g[i] = [r[us], r[os]];
      }
      for (let k = 0; k < dt; k++) {
        const Q = new Float64Array(N * 5);
        for (let i = 0; i < N * 5; i++) { const p = P[i]; if (p <= 1e-9) continue;
          if (!g[i]) { const d = Math.floor(i / 5) - LIM; const f = { side: us === 0 ? [a, { ...b, ment: E.MENT_KEYS[i % 5] }] : [{ ...b, ment: E.MENT_KEYS[i % 5] }, a], score: us === 0 ? [d, 0] : [0, d], neutral: m.neutral }; const r = ritmoTotal(f, t + 1); g[i] = [r[us], r[os]]; }
          const [x, y] = g[i]; const up = i + 5 < N * 5 ? i + 5 : i, dn = i - 5 >= 0 ? i - 5 : i;
          Q[up] += p * x * (1 - y); Q[dn] += p * y * (1 - x); Q[i] += p * (1 - x * (1 - y) - y * (1 - x)); }
        P = Q;
      }
      t = fim;
    }
    const D = new Array(N).fill(0); P.forEach((p, i) => { D[Math.floor(i / 5)] += p; });
    return nota(D, m.mata);
  }
  // mata = { ida: bool, saldo: saldo do jogo de ida } nos jogos de mata-mata; nulo nos pontos corridos
  function nota(D, mata) {
    let v = 0, e = 0, d = 0, passa = 0;
    D.forEach((p, i) => { const s = i - LIM; if (s > 0) v += p; else if (s === 0) e += p; else d += p;
      // na ida, o que vale é o saldo levado para a volta; o jogo de volta pode mudar tudo, então a curva é suave
      if (mata) { const x = s + (mata.saldo || 0); passa += p * (mata.ida ? 1 / (1 + Math.exp(-1.05 * x)) : x > 0 ? 1 : x === 0 ? 0.5 : 0); } });
    return { v, e, d, passa: mata ? passa : null, valor: mata ? passa * 3 : 3 * v + e };
  }

  // As cinco posturas, com a escolhida. Diferença pequena não faz o auxiliar mandar trocar.
  const EMPATE_TECNICO = 0.03;
  // O preço de amanhã, em pontos: postura que corre mais gasta fôlego do próximo jogo, e a que dá mais cartão tira
  // jogador suspenso. Olhando só a partida, a pressão total ganharia quase sempre; na temporada, não.
  // AMANHA.preco foi medido em temporadas inteiras (testes/ferramentas/posturas-temporada.cjs).
  const AMANHA = { preco: 0.12 };
  function custoAmanha(ment, minutos) { const M = E.MENT[ment]; return AMANHA.preco * minutos / 90 * ((M.cond - 1) / 0.3 + (M.cards - 1) / 0.45) / 2; }
  function posturas(m, op = {}) {
    const atual = m.side[m.userSide].ment; const r = {}; E.MENT_KEYS.forEach(k => { r[k] = projeta(m, k, op); r[k].hoje = r[k].valor; r[k].valor -= custoAmanha(k, 90 - m.minute); });
    let rec = E.MENT_KEYS.reduce((a, b) => r[b].valor > r[a].valor ? b : a);
    const perto = E.MENT_KEYS.filter(k => r[rec].valor - r[k].valor < EMPATE_TECNICO);
    // empate técnico: fica na postura atual; senão, na que gasta menos o time
    if (perto.includes(atual)) rec = atual; else rec = perto.reduce((a, b) => E.MENT[b].cond < E.MENT[a].cond && MI[b] >= 2 === MI[a] >= 2 ? b : a, rec);
    return { rec, r };
  }

  const pct = v => Math.round(v * 100);
  function linhaChance(x, mata) {
    if (mata && !mata.ida) return x.passa >= 0.97 ? 'classificação quase certa' : x.passa <= 0.03 ? 'classificação muito difícil' : `${pct(x.passa)}% de chance de classificar`;
    if (x.v >= 0.97) return 'vitória quase certa'; if (x.d >= 0.97) return 'derrota quase certa';
    const v = pct(x.v), d = pct(x.d); return `${v}% de vencer, ${100 - v - d}% de empatar, ${d}% de perder`;
  }
  const mediaFolego = s => { const p = s.xi.filter(o => o.p && o.slot !== 'GK').map(o => o.p.condLive ?? o.p.cond); return p.length ? p.reduce((a, b) => a + b, 0) / p.length : 100; };

  // Conselho completo durante o jogo: postura, o porquê e as trocas.
  function conselhoJogo(m, nomes) {
    const us = m.userSide, os = 1 - us, eu = m.side[us], ele = m.side[os]; const dif = m.score[us] - m.score[os];
    const P = posturas(m); const rec = P.rec; const rival = nomes[os];
    // o que está pesando agora, do mais forte para o mais fraco
    const pesa = [];
    if (ele.reds > eu.reds) pesa.push(`${rival} está com ${EXT(ele.reds - eu.reds)} a menos`);
    if (eu.reds > ele.reds) pesa.push(`você está com ${EXT(eu.reds - ele.reds)} a menos`);
    const falta = 90 - m.minute;
    const agr = m.mata && !m.mata.ida ? dif + (m.mata.saldo || 0) : dif; const oQue = m.mata && !m.mata.ida && m.mata.saldo != null ? ' no placar somado' : '';
    if (m.minute > 0) pesa.push(agr > 0 ? `você vence${oQue} e faltam ${falta} minutos` : agr < 0 ? `você perde${oQue} e faltam ${falta} minutos` : `o jogo está empatado${oQue} e faltam ${falta} minutos`);
    const fE = Math.round(mediaFolego(eu)), fR = Math.round(mediaFolego(ele));
    let cansaco = '';
    if (fE < 75) { const desc = posturas(m, { cheio: true }).rec; if (desc !== rec) cansaco = ` O cansaço pesou: com o time inteiro, seria a ${E.MENT[desc].label.toLowerCase()}.`; }
    // a melhor de hoje nem sempre é a indicada: dizer o que ela custa amanhã
    const top = E.MENT_KEYS.reduce((a, b) => P.r[b].hoje > P.r[a].hoje ? b : a); let amanha = '';
    const usa = m.mata && !m.mata.ida ? 'passa' : 'v'; const ganho = pct(P.r[top][usa]) - pct(P.r[rec][usa]); const oque = usa === 'v' ? 'de vencer' : 'de classificar';
    if (top !== rec && E.MENT[top].cond > E.MENT[rec].cond && ganho >= 2) amanha = ` A ${E.MENT[top].label.toLowerCase()} daria ${pct(P.r[top][usa])}% ${oque}, mas cansa o time e dá mais cartão, e isso pesa no próximo jogo.`;
    // perdido de vez: dizer que o conselho virou poupar o time, senão parece que o auxiliar errou
    const semSaida = usa === 'passa' ? P.r[top].passa <= 0.03 : P.r[top].d >= 0.97;
    if (semSaida && MI[rec] < 3) { amanha = ' O jogo está quase perdido em qualquer postura. Aqui o auxiliar prefere poupar o time para o próximo.'; cansaco = ''; }
    if (m.minute >= 45 && fE <= fR - 6) pesa.push(`seu time está mais cansado (${fE}% de fôlego contra ${fR}%)`);
    else if (m.minute >= 45 && fE >= fR + 6) pesa.push(`seu time está mais inteiro (${fE}% de fôlego contra ${fR}%)`);
    if (ele.ment !== 'equilibrada' && pesa.length < 3) pesa.push(`${rival} está na ${E.MENT[ele.ment].label.toLowerCase()}`);
    // uma frase curta por fator, na ordem do peso
    const sit = pesa.slice(0, 3).map(t => t.charAt(0).toUpperCase() + t.slice(1) + '.').join(' ');
    return { rec, sit, extra: (cansaco || amanha).trim(), chances: Object.fromEntries(E.MENT_KEYS.map(k => [k, linhaChance(P.r[k], m.mata)])), bruto: P.r, trocas: trocas(m, rec, P.r[rec].hoje) };
  }

  // Trocas que valem a pena agora, no máximo duas. Cada uma vem com o motivo e com o que muda.
  function trocas(m, ment, base) {
    const us = m.userSide, eu = m.side[us]; if (eu.subs >= 5 || m.minute < 1 || m.done) return [];
    const ctx = { persona: eu.persona, morale: (eu.morale ?? 50) + (eu.capBonus || 0) }; const rende = (p, slot) => E.effRating(p, slot, ctx);
    const banco = eu.bench.map((p, bi) => ({ p, bi })).filter(x => x.p && !x.p._off && !x.p._red); const out = [];
    const com = f => { const xi = eu.xi.map(o => ({ ...o })); f(xi); return projeta(m, ment, { xi }).valor - base; };
    // expulsão: vaga aberta num setor. Vale tirar alguém de outro setor para fechar o buraco?
    eu.xi.forEach((v, vi) => {
      if (v.p || !v.exp || !v.exp._red) return; let best = null;
      banco.filter(x => E.GROUP[x.p.pos] === E.GROUP[v.slot]).slice(0, 4).forEach(x => eu.xi.forEach((o, oi) => {
        if (!o.p || o.slot === 'GK' || E.GROUP[o.slot] === E.GROUP[v.slot]) return;
        const g = com(xi => { xi[vi].p = x.p; xi[oi].p = null; }); if (!best || g > best.g) best = { tipo: 'recompor', g, sai: oi, bi: x.bi, vaga: vi, saiN: o.p.n, entraN: x.p.n };
      }));
      if (best && best.g >= 0.02) out.push({ ...best, txt: `${v.exp.n} foi expulso e deixou um buraco ${E.GROUP[v.slot] === 'D' ? 'na defesa' : E.GROUP[v.slot] === 'M' ? 'no meio' : 'no ataque'}. ${best.entraN} entra de ${E.POS_NAME[v.slot].toLowerCase()} e fecha o setor.` });
    });
    // risco do amarelado: custo de ficar com um a menos daqui para a frente
    let custoRed = null; const chanceRed = (o) => { const w = x => E.W[x.slot][0] + 0.4 * E.W[x.slot][1] + 0.2; const tot = emCampo(eu.xi).filter(x => x.slot !== 'GK').reduce((a, x) => a + w(x), 0); return Math.min(0.5, 2.1 / 90 * E.MENT[ment].cards * (eu.persona === 'disciplinador' ? 0.75 : 1) * w(o) / tot * (90 - m.minute)); };
    const cand = [];
    eu.xi.forEach((o, i) => {
      if (!o.p || out.some(t => t.sai === i)) return; const r0 = rende(o.p, o.slot);
      const ops = banco.map(x => ({ ...x, r: rende(x.p, o.slot) })).sort((a, b) => b.r - a.r).slice(0, 2);
      ops.forEach(x => {
        // esgotado sai mesmo com o jogo decidido: não muda o placar de hoje, mas descansa para o próximo
        const esgot = o.slot !== 'GK' && o.p.condLive < 55 && x.r >= r0 - 1;
        const hurt = !!o.p._hurt, amar = (o.p._yc || 0) === 1; if (!hurt && !esgot && x.r < r0 + (amar ? -1.5 : 2)) return;
        let g = com(xi => { xi[i].p = x.p; });
        if (amar) { if (custoRed == null) custoRed = Math.max(0, base - projeta(m, ment, { reds: 1, xi: eu.xi.map((y, k) => k === i ? { ...y, p: null } : y) }).valor); g += chanceRed(o) * custoRed; }
        if (esgot) g = Math.max(g, 0.015);
        if (hurt || g >= 0.015) cand.push({ tipo: 'troca', g: hurt ? 9 : g, sai: i, bi: x.bi, saiN: o.p.n, entraN: x.p.n, hurt, amar, r0, r: x.r, f0: Math.round(o.p.condLive), f1: Math.round(x.p.condLive ?? x.p.cond), torto: E.fitFactor(o.slot, x.p.pos) < 1 });
      });
    });
    cand.sort((a, b) => b.g - a.g).forEach(c => {
      if (out.length >= 2 || eu.subs + out.length >= 5 || out.some(t => t.sai === c.sai || t.bi === c.bi)) return;
      const nums = `rende ${Math.round(c.r0)} agora; ${c.entraN} renderia ${Math.round(c.r)}`;
      out.push({ ...c, txt: c.hurt ? `${c.saiN} está lesionado. ${c.entraN} é a melhor opção do banco${c.torto ? ', mesmo improvisado' : ''}.` : c.amar && c.r < c.r0 + 2 ? `${c.saiN} tem amarelo e corre risco de expulsão. ${c.entraN} mantém o nível.` : `${c.saiN} está com ${c.f0}% de fôlego${c.r >= c.r0 + 0.5 ? ` e ${nums}` : `. ${c.entraN} mantém o nível e ele descansa para o próximo jogo`}${c.amar ? '. Ele também tem amarelo' : ''}.` });
    });
    return out;
  }

  // ---------- 3. antes do jogo: quem está sobrando no banco ----------
  // saldo esperado por jogo, equilibrado, com os setores dados
  function saldoJogo(secE, secR, casa, neutro) {
    const b = { ment: 'equilibrada', persona: null, reds: 0, alt: 1, ana: 1, crowd: null }; const a = { ...b, sec: secE }, r = { ...b, sec: secR };
    const g = ritmoTotal({ side: casa ? [a, r] : [r, a], score: [0, 0], neutral: neutro }, 30); return (casa ? g[0] - g[1] : g[1] - g[0]) * 90;
  }
  // op: { elenco, formacao, livre, slots, secRival, ctx }. secRival é o rival médio da divisão, em campo neutro:
  // o conselho é sobre o elenco, então não pode mudar a cada adversário.
  // Devolve null quando não há o que dizer.
  function conselhoBanco(op) {
    const disp = op.elenco.filter(p => p.inj <= 0 && p.sus <= 0); const porId = Object.fromEntries(op.elenco.map(p => [p.id, p])); const ctx = op.ctx || {};
    const time = lu => E.lineupFrom(null, porId, lu).filter(o => o.p); const secR = op.secRival;
    const vale = lu => saldoJogo(E.sectors(time(lu), ctx), secR, true, true);
    const tit = op.slots.map(id => porId[id]).filter(Boolean); if (tit.length < 11) return null;
    const meio = tit.map(p => p.ovr).sort((a, b) => a - b)[5]; // nota do sexto melhor: o destaque precisa ser melhor que meio time
    const astro = disp.filter(p => !op.slots.includes(p.id) && p.pos !== 'GK' && p.cond >= 75 && p.ovr > meio).sort((a, b) => b.ovr - a.ovr)[0]; if (!astro) return null;
    const forma = op.livre ? 'sua formação' : `o ${op.formacao}`; const naForma = op.livre ? 'na sua formação' : `no ${op.formacao}`;
    const ideal = E.autoLineup(op.elenco, op.formacao, op.livre); const base = { pid: astro.id, n: astro.n, nota: astro.ovr };
    const quem = `${astro.n} (${astro.ovr}) está no banco`;
    if (ideal.slots.includes(astro.id)) {
      // cabe na formação atual: é só escalar
      const atual = E.lineupFrom(null, porId, { formation: op.formacao, livre: op.livre, slots: op.slots }); let best = null;
      atual.forEach((o, i) => { if (!o.p || o.slot === 'GK') return; const g = E.effRating(astro, o.slot, ctx) - E.effRating(o.p, o.slot, ctx); if (!best || g > best.g) best = { g, i, o }; });
      if (!best || best.g < 3) return null;
      return { ...base, tipo: 'entra', i: best.i, sai: best.o.p.n, txt: `${quem} e tem vaga ${naForma}: no lugar de ${best.o.p.n}, rende ${Math.round(E.effRating(astro, best.o.slot, ctx))} contra ${Math.round(E.effRating(best.o.p, best.o.slot, ctx))}.` };
    }
    // não cabe: a formação não tem a posição dele. Alguma outra rende mais?
    const v0 = vale(ideal); const pos = E.POS_NAME[astro.pos].toLowerCase();
    const ops = Object.keys(E.FORMATIONS).filter(f => op.livre || f !== op.formacao).map(f => { const lu = E.autoLineup(op.elenco, f); return { f, tem: lu.slots.includes(astro.id), g: vale(lu) - v0 }; }).filter(x => x.tem).sort((a, b) => b.g - a.g);
    const temPos = (op.livre ? E.slotsOfCoords(op.livre) : E.FORMATIONS[op.formacao].slots.map(s => s[0])).includes(astro.pos);
    const motivo = temPos ? `${quem} porque ${naForma} há gente melhor na posição dele` : `${quem} porque ${forma} não tem ${pos}`;
    if (ops[0] && ops[0].g >= 0.05) return { ...base, tipo: 'formacao', formacao: ops[0].f, ganho: ops[0].g, txt: `${motivo}. No ${ops[0].f} ele joga e o saldo esperado do time sobe ${gols(ops[0].g * 10)} a cada 10 jogos.` };
    if (temPos) return null;
    // por que não improvisar: a vaga em que ele mais renderia e quem está nela
    let vaga = null; time(ideal).forEach(o => { if (o.slot === 'GK') return; const r = E.effRating(astro, o.slot, { cheio: true }), q = E.effRating(o.p, o.slot, { cheio: true }); if (!vaga || r - q > vaga.r - vaga.q) vaga = { r, q, o }; });
    const improviso = vaga ? ` Improvisado de ${E.POS_NAME[vaga.o.slot].toLowerCase()}, renderia ${Math.round(vaga.r)}, e ${vaga.o.p.n} rende ${Math.round(vaga.q)} ali.` : '';
    return { ...base, tipo: 'fica', formacao: ops[0] ? ops[0].f : null, ganho: ops[0] ? ops[0].g : null, txt: `${motivo}.${improviso} Testei as outras formações e nenhuma deixa o time claramente melhor: pode manter.` };
  }

  const api = { registra, explica, chanceComEssasChances, projeta, posturas, conselhoJogo, trocas, conselhoBanco, linhaChance, saldoJogo, CONV, AMANHA };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Analise = api;
})(typeof window !== 'undefined' ? window : globalThis);
