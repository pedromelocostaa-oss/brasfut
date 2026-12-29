// Painel do parceiro: ganhos, link, ideias de vídeo e o que saber do jogo.
(function () {
  'use strict';
  const { esc, reais, data, mes, pl, PIX } = P, C = window.CONTEUDO, tela = document.getElementById('tela');
  let M = null, aba = 'ganhos';
  const ABAS = { ganhos: 'Meus ganhos', link: 'Meu link', videos: 'Ideias de vídeo', jogo: 'Sobre o jogo', regras: 'Regras' };
  const link = clube => `${P.SITE}/jogar/?${clube ? `clube=${clube}&` : ''}ref=${M.cupom}`;
  const troca = t => t.replace(/\{CUPOM\}/g, M.cupom).replace(/\{LINK\}/g, link());

  async function abrir() {
    P.topo(abrir);
    if (!Nuvem.estaLogado()) return P.telaEntrar(tela, 'Painel do parceiro', 'Entre com o e-mail e a senha que você usou no pedido.', abrir);
    M = await Nuvem.rpc('parceiro_meu', {}, true);
    if (!M || M.erro === 'nao_logado') { P.topo(abrir); return P.telaEntrar(tela, 'Painel do parceiro', 'Sua conta saiu. Entre de novo.', abrir); }
    if (M.erro) { tela.innerHTML = `<h1>Não abriu</h1><p class="lead">${esc(P.erro(M.erro))}</p><button class="bt ouro" id="de-novo">Tentar de novo</button>`; document.getElementById('de-novo').onclick = abrir; return; }
    if (!M.status) { tela.innerHTML = `<h1>Você ainda não é parceiro</h1><p class="lead">Essa conta não tem pedido de parceria. Leia como funciona e peça para entrar.</p><a class="bt ouro" href="/parceiros.html#entrar">Quero ser parceiro</a>${M.gestor ? ' <a class="bt" href="/gestao/">Abrir a gestão</a>' : ''}`; return; }
    if (M.status === 'pendente') { tela.innerHTML = `<span class="selo">Em análise</span><h1 style="margin-top:12px">Pedido recebido, ${esc(M.nome)}</h1><p class="lead">A gente vai olhar o seu perfil. A resposta aparece aqui: volte com o mesmo e-mail e senha.</p>
      <div class="cartao"><p style="margin:0">Você pediu o cupom <b>${esc(M.cupom_pedido)}</b> em ${data(M.criado_em)}. Ele só começa a valer depois que o pedido for aceito.</p></div><p><a class="bt ouro" href="/jogar/">Jogar enquanto espera</a></p><p class="mini">Quem conhece o jogo grava melhor. Escolha o seu clube e jogue o estadual, que é grátis.</p>`; return; }
    if (M.status === 'recusado') { tela.innerHTML = `<h1>Desta vez não deu</h1><p class="lead">O seu pedido não foi aceito agora.</p>${M.recado ? `<div class="cartao"><b>Motivo</b><p style="margin:4px 0 0">${esc(M.recado)}</p></div>` : ''}<p>Você pode mudar o que for preciso e pedir de novo. A sua chave Pix já foi apagada.</p><a class="bt ouro" href="/parceiros.html#entrar">Pedir de novo</a>`; return; }
    desenha();
  }

  function desenha(foco) {
    tela.innerHTML = `${M.status === 'pausado' ? '<div class="recado"><b>Sua parceria está pausada.</b> O cupom não vale em compras novas. O que já foi vendido continua sendo pago.</div>' : ''}
      <div class="linha entre" style="margin-bottom:14px"><h1 style="font-size:clamp(30px,6vw,42px);margin:0">Olá, ${esc(M.nome)}</h1><span class="selo">Cupom ${esc(M.cupom)}</span></div>
      <div class="abas" role="tablist">${Object.keys(ABAS).map(k => `<button role="tab" id="aba-${k}" data-aba="${k}" aria-selected="${k === aba}" aria-controls="painel" tabindex="${k === aba ? 0 : -1}">${ABAS[k]}</button>`).join('')}</div>
      <section id="painel" role="tabpanel" aria-labelledby="aba-${aba}">${{ ganhos, link: meuLink, videos, jogo, regras }[aba]()}</section>`;
    const b = document.getElementById('aba-' + aba); if (foco) b.focus(); const cx = b.parentElement; cx.scrollLeft = b.offsetLeft - cx.offsetLeft - 16;
    liga();
  }

  function ganhos() {
    const n = M.n, semVenda = !n.vendas && !n.devolvidas;
    return `<div class="destaque"><span>Próximo pagamento</span><b class="valor">${reais(n.proximo)}</b>
        <span>${n.fechado > 0 && new Date(n.proximo_dia + 'T23:59:59-03:00') < new Date() ? `Venceu em ${data(n.proximo_dia)}. Se ainda não caiu, <a href="/suporte.html">fale com a gente</a>.` : n.proximo > 0 ? `Cai no seu Pix até ${data(n.proximo_dia)}.${n.fechado > 0 ? '' : ' Pode aumentar até o fim do mês.'}` : n.saldo < 0 ? `Uma compra já paga foi devolvida. ${reais(-n.saldo)} serão descontados das próximas vendas.` : n.em_espera > 0 ? 'Você já tem venda, mas ela ainda está no prazo de 7 dias.' : 'Ainda não há valor liberado para pagar.'}</span></div>
      ${semVenda ? `<div class="cartao"><h3>Ninguém comprou com o seu cupom ainda</h3><p>O primeiro passo é um vídeo curto com o seu time. Já tem ideia pronta esperando você.</p><button class="bt ouro" data-aba="videos">Ver ideias de vídeo</button></div>` : ''}
      <div class="grade tres">
        <div class="cartao"><span class="rot">Vendas neste mês</span><b class="num">${n.vendas_mes}</b><span class="mini">${reais(n.comissao_mes)} em comissão</span></div>
        <div class="cartao"><span class="rot">Esperando 7 dias</span><b class="num">${reais(n.em_espera)}</b><span class="mini">É o prazo para o comprador se arrepender</span></div>
        <div class="cartao"><span class="rot">Já recebido</span><b class="num">${reais(n.pago)}</b><span class="mini">${pl(n.pagos.length, 'pagamento', 'pagamentos')} até hoje</span></div></div>
      <h2>Do link até a compra</h2><p class="mini">Mostra onde as pessoas param. Se muita gente joga e pouca compra, fale mais do que vem depois do estadual.</p>
      <table><tr><td>Abriram o jogo pelo seu link</td><td class="v">${n.visitas.toLocaleString('pt-BR')}</td></tr><tr><td>Chegaram à página de pagamento</td><td class="v">${n.abriram.toLocaleString('pt-BR')}</td></tr><tr><td>Compraram com o seu cupom</td><td class="v"><b>${n.vendas.toLocaleString('pt-BR')}</b></td></tr>${n.devolvidas ? `<tr><td>Pediram o dinheiro de volta</td><td class="v">${n.devolvidas}</td></tr>` : ''}</table>
      <p class="mini">O primeiro número é aproximado: conta aparelhos, não pessoas.</p>
      ${n.meses.length ? `<h2>Vendas por mês</h2><table><tr><th>Mês da compra</th><th class="v">Vendas</th><th class="v">Comissão</th></tr>${n.meses.map(m => `<tr><td>${esc(mes(m.mes))}</td><td class="v">${m.vendas}</td><td class="v"><b>${reais(m.comissao)}</b></td></tr>`).join('')}</table>` : ''}
      <h2>Pagamentos feitos</h2>${n.pagos.length ? `<table><tr><th>Data</th><th class="v">Valor</th></tr>${n.pagos.map(p => `<tr><td>${data(p.em)}${p.nota ? `<br><span class="mini">${esc(p.nota)}</span>` : ''}</td><td class="v"><b>${reais(p.valor)}</b></td></tr>`).join('')}</table>` : '<p class="mini">Nenhum pagamento ainda. Quando o Pix for feito, ele aparece aqui.</p>'}
      <h2>Seu Pix</h2><form class="cartao" id="pix" novalidate><div class="duas"><label class="campo"><span>Tipo de chave</span><select name="tipo">${P.opcoesPix(M.pix_tipo)}</select></label><label class="campo"><span>Chave</span><input type="text" name="chave" value="${esc(M.pix_chave)}" autocomplete="off" autocapitalize="none" maxlength="140"></label></div><p class="erro" role="alert" hidden></p><button class="bt">Salvar Pix</button></form>`;
  }

  function meuLink() {
    return `<h2 style="margin-top:0">Seu link</h2><p>Quem abre por ele já chega com o seu cupom preenchido. Coloque na bio e fixe nos comentários.</p>${P.linhaCopiar(link())}
      ${navigator.share ? '<button class="bt ouro" id="mandar">Compartilhar</button>' : ''}
      <h2>Seu cupom</h2><p>Para falar no vídeo. A pessoa digita na tela do passe, antes de pagar. O preço não muda.</p>${P.linhaCopiar(M.cupom)}
      <h2>Link direto para um clube</h2><p>Abre o jogo já no clube escolhido. Bom para página de torcida ou vídeo sobre um time.</p>
      <div class="cartao"><label class="campo" style="margin-top:0"><span>Clube</span><select id="clube"><option value="">Escolha o clube</option>${window.CLUBES.map(c => `<option value="${esc(c[0])}">${esc(c[1])} (Série ${esc(c[2])})</option>`).join('')}</select></label><div id="link-clube"></div></div>
      <h2>Legendas prontas</h2><p>Já vão com o seu link, o seu cupom e o aviso de publicidade.</p>${C.legendas.map(l => P.linhaCopiar(troca(l))).join('')}`;
  }

  function videos() {
    const lista = (t, texto, L) => `<h2>${t}</h2><p>${texto}</p>${L.map(x => P.linhaCopiar(troca(x))).join('')}`;
    return `<h2 style="margin-top:0">Ideias prontas para gravar</h2><p>Toque em uma ideia para ver o passo a passo. Mude o que quiser: com o seu jeito fica melhor.</p>
      ${C.ideias.map((i, k) => `<details ${k === 0 ? 'open' : ''}><summary>${esc(i.t)}<small>${esc(i.d)}</small></summary><div><b>Comece assim</b>${P.linhaCopiar(i.gancho)}<b>O que mostrar</b><ol>${i.passos.map(x => `<li>${esc(x)}</li>`).join('')}</ol><b>Termine assim</b>${P.linhaCopiar(troca(i.fim))}</div></details>`).join('')}
      <h2>Tipos de história para tentar</h2><div class="grade">${C.narrativas.map(([a, b]) => `<div class="cartao"><h3>${esc(a)}</h3><p style="margin:0">${esc(b)}</p></div>`).join('')}</div>
      ${lista('Frases para começar', 'Os primeiros três segundos decidem se a pessoa fica.', C.ganchos)}${lista('Frases para terminar', 'Peça uma coisa só por vídeo: jogar, comentar ou marcar alguém.', C.fechos)}
      <h2>Como gravar a tela</h2><ul><li>No iPhone: Central de Controle, botão de gravação de tela.</li><li>No Android: menu rápido, gravador de tela.</li><li>Ative o "Não perturbe" antes, para não aparecer mensagem sua no vídeo.</li><li>Grave a sua reação junto. Só a tela do jogo prende menos.</li></ul>`;
  }

  function jogo() {
    return `<h2 style="margin-top:0">O jogo em uma frase</h2>${P.linhaCopiar('Você é o técnico: escolhe um clube das Séries A a D, escala, decide no intervalo e responde para a diretoria.')}
      <h2>O que dá para mostrar</h2><div class="grade">${C.jogo.map(([a, b]) => `<div class="cartao"><h3>${esc(a)}</h3><p style="margin:0">${esc(b)}</p></div>`).join('')}</div>
      <h2>O que vão perguntar</h2><p>Respostas certas para os comentários.</p>${C.perguntas.map(([a, b]) => `<details><summary>${esc(a)}</summary><div>${P.linhaCopiar(b)}</div></details>`).join('')}`;
  }

  function regras() {
    return `<div class="grade"><div class="cartao"><h3>Faça</h3><ul>${C.sim.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div class="cartao"><h3>Não faça</h3><ul>${C.nao.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>
      <h2>Como você recebe</h2><ul><li>Você ganha ${M.pct || 30}% do valor de cada compra aprovada com o seu cupom.</li><li>A venda entra no saldo 7 dias depois da compra, que é o prazo de arrependimento.</li><li>O que entrou no saldo num mês é pago até o dia 10 do mês seguinte.</li><li>Compra devolvida não gera comissão.</li></ul><p><a href="/parceiros.html#regras">Ler todas as regras</a></p><p>Dúvida ou problema? <a href="/suporte.html">Fale com a gente</a>.</p>`;
  }

  function liga() {
    const f = document.getElementById('pix');
    if (f) f.addEventListener('submit', async e => {
      e.preventDefault(); const er = f.querySelector('.erro'), b = f.querySelector('button'); er.hidden = true; b.disabled = true;
      const r = await Nuvem.rpc('parceiro_pix', { tipo: f.tipo.value, chave: f.chave.value }, true); b.disabled = false;
      if (!r || r.erro) { er.textContent = P.erro(r && r.erro); er.hidden = false; return; } M.pix_tipo = f.tipo.value; M.pix_chave = f.chave.value.trim(); b.textContent = 'Pix salvo';
    });
    const s = document.getElementById('clube'); if (s) s.addEventListener('change', () => { document.getElementById('link-clube').innerHTML = s.value ? P.linhaCopiar(link(s.value)) : ''; });
    const m = document.getElementById('mandar'); if (m) m.addEventListener('click', () => navigator.share({ title: 'Prancheta FC', text: 'Vira técnico do seu time e joga o estadual de graça.', url: link() }).catch(() => {}));
  }
  tela.addEventListener('click', e => { const b = e.target.closest('[data-aba]'); if (b) { aba = b.dataset.aba; desenha(); window.scrollTo(0, 0); } });
  tela.addEventListener('keydown', e => { const b = e.target.closest('[role=tab]'); if (!b || !/Arrow(Left|Right)/.test(e.key)) return; const k = Object.keys(ABAS); aba = k[(k.indexOf(aba) + (e.key === 'ArrowRight' ? 1 : k.length - 1)) % k.length]; desenha(true); });
  abrir();
})();
