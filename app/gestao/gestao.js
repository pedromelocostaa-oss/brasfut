// Gestão: pedidos de parceria, vendas e repasses. O Pix é feito fora daqui; esta tela só registra.
(function () {
  'use strict';
  const { esc, reais, data, pl, PIX, REDES } = P, tela = document.getElementById('tela');
  let L = [], aba = 'pedidos', aberto = null, aviso = '';
  const nome = p => `${p.nome} ${p.sobrenome}`;
  const redes = p => Object.keys(REDES).filter(k => p[k]).map(k => `<a class="bt" target="_blank" rel="noopener noreferrer" href="${REDES[k][1]}${encodeURIComponent(p[k])}">${REDES[k][0]}: ${esc(p[k])}</a>`).join('');
  const boasVindas = p => `Oi, ${p.nome}! Seu pedido de parceria com o Prancheta FC foi aceito.\nSeu cupom é ${p.cupom} e o seu link é ${P.SITE}/jogar/?ref=${p.cupom}\nNo painel tem ideias de vídeo, legendas e os seus ganhos: ${P.SITE}/parceiro/\nEntre com o mesmo e-mail e senha do pedido.`;

  async function abrir() {
    P.topo(abrir);
    if (!Nuvem.estaLogado()) return P.telaEntrar(tela, 'Gestão de parceiros', 'Entre com a conta que cuida das parcerias.', abrir);
    const r = await Nuvem.rpc('gestao_parceiros', {}, true);
    if (!r || r.erro) {
      if (r && r.erro === 'nao_logado') { P.topo(abrir); return P.telaEntrar(tela, 'Gestão de parceiros', 'Sua conta saiu. Entre de novo.', abrir); }
      tela.innerHTML = `<h1>${r && r.erro === 'sem_acesso' ? 'Sem acesso' : 'Não abriu'}</h1><p class="lead">${esc(P.erro(r && r.erro))}</p><button class="bt" id="de-novo">Tentar de novo</button>`; document.getElementById('de-novo').onclick = abrir; return;
    }
    L = r.parceiros; desenha();
  }

  function desenha() {
    const pend = L.filter(p => p.status === 'pendente'), ativos = L.filter(p => p.n), rec = L.filter(p => p.status === 'recusado');
    const soma = k => ativos.reduce((a, p) => a + p.n[k], 0);
    const abas = { pedidos: `Pedidos (${pend.length})`, parceiros: `Parceiros (${ativos.length})`, recusados: `Recusados (${rec.length})` };
    tela.innerHTML = `<h1 style="font-size:clamp(30px,6vw,42px)">Gestão de parceiros</h1>${aviso ? `<div class="recado" role="status">${esc(aviso)}</div>` : ''}
      <div class="grade tres"><div class="cartao"><span class="rot">Pedidos para responder</span><b class="num">${pend.length}</b><span class="mini">${pend.length ? 'O mais antigo é de ' + data(pend[pend.length - 1].criado_em) : 'Nenhum esperando'}</span></div>
      <div class="cartao"><span class="rot">Para pagar até o dia 10</span><b class="num">${reais(soma('fechado'))}</b><span class="mini">${pl(ativos.filter(p => p.n.fechado > 0).length, 'parceiro', 'parceiros')} com mês fechado</span></div>
      <div class="cartao"><span class="rot">Vendas com cupom no mês</span><b class="num">${soma('vendas_mes')}</b><span class="mini">${reais(soma('comissao_mes'))} em comissão</span></div></div>
      <div class="abas" role="tablist">${Object.keys(abas).map(k => `<button role="tab" data-aba="${k}" aria-selected="${k === aba}">${abas[k]}</button>`).join('')}</div>
      <section>${aba === 'pedidos' ? (pend.map(pedido).join('') || '<div class="cartao"><p style="margin:0">Nenhum pedido esperando. Quando alguém preencher o formulário, aparece aqui.</p></div>')
        : aba === 'parceiros' ? ([...ativos].sort((a, b) => b.n.fechado - a.n.fechado || b.n.vendas - a.n.vendas).map(parceiro).join('') || '<div class="cartao"><p style="margin:0">Nenhum parceiro aprovado ainda.</p></div>')
        : (rec.map(p => `<div class="cartao"><h3>${esc(nome(p))}</h3><p class="mini">Recusado em ${data(p.decidido_em)}${p.recado ? `. Motivo: ${esc(p.recado)}` : ''}</p></div>`).join('') || '<div class="cartao"><p style="margin:0">Ninguém foi recusado.</p></div>')}</section>`;
    aviso = '';
  }

  function pedido(p) {
    const r = aberto === 'r' + p.id;
    return `<article class="cartao" data-id="${p.id}"><div class="linha entre"><h3 style="margin:0">${esc(nome(p))}</h3><span class="mini">${data(p.criado_em)}</span></div><p class="mini">${esc(p.email)} (e-mail não confirmado)</p>
      <div class="linha">${redes(p)}</div>${p.ideia ? `<p>"${esc(p.ideia)}"</p>` : ''}
      <label class="campo"><span>Cupom</span><input type="text" name="cupom" value="${esc(p.cupom_pedido)}" maxlength="20" autocapitalize="characters" autocomplete="off"><small>Foi o que a pessoa pediu. Você pode trocar antes de aprovar.</small></label>
      ${r ? '<label class="campo"><span>Motivo (a pessoa vai ler)</span><textarea name="motivo" maxlength="300" placeholder="Ex.: o perfil está fechado e não consegui ver os vídeos"></textarea></label>' : ''}
      <p class="erro" role="alert" hidden></p><div class="linha">${r ? '<button class="bt perigo" data-faz="recusar">Recusar mesmo</button><button class="bt" data-faz="fechar">Voltar</button>' : '<button class="bt ouro" data-faz="aprovar">Aprovar</button><button class="bt" data-faz="abrir-recusa">Recusar</button>'}</div></article>`;
  }

  function parceiro(p) {
    const n = p.n, pagar = aberto === 'p' + p.id, valor = n.fechado > 0 ? n.fechado : Math.max(n.saldo, 0);
    return `<article class="cartao" data-id="${p.id}"><div class="linha entre"><h3 style="margin:0">${esc(nome(p))}</h3><span class="selo ${p.status === 'pausado' ? 'neutro' : ''}">${esc(p.cupom)}${p.status === 'pausado' ? ' · pausado' : ''}</span></div>
      <table><tr><td>Para pagar até o dia 10</td><td class="v"><b>${reais(n.fechado)}</b></td></tr><tr><td>Liberado até hoje e não pago</td><td class="v">${reais(n.saldo)}</td></tr><tr><td>Esperando os 7 dias</td><td class="v">${reais(n.em_espera)}</td></tr><tr><td>Já pago</td><td class="v">${reais(n.pago)}</td></tr>
      <tr><td>Abriram, foram pagar, compraram</td><td class="v">${n.visitas} · ${n.abriram} · ${n.vendas}</td></tr></table>
      ${p.pix_trocado ? `<div class="recado"><b>Trocou o Pix em ${data(p.pix_em)}.</b> Antes de pagar, confirme com a pessoa pela rede social dela.</div>` : ''}
      ${p.sem_conta ? '<div class="recado">A conta dessa pessoa foi apagada. O histórico ficou.</div>' : ''}
      <span class="rot">Pix (${esc(PIX[p.pix_tipo] || 'sem chave')})</span>${p.pix_chave ? P.linhaCopiar(p.pix_chave) : ''}
      ${pagar ? `<div class="recado"><b>Já fez o Pix de ${reais(valor)} no seu banco?</b> Esta tela não manda dinheiro. Ela só registra, e a pessoa passa a ver como pago.</div><label class="campo"><span>Anotação (opcional, a pessoa vê)</span><input type="text" name="nota" maxlength="200" placeholder="Ex.: Pix de 8 de janeiro"></label>` : ''}
      <p class="erro" role="alert" hidden></p><div class="linha">${pagar ? `<button class="bt ouro" data-faz="pagar" data-valor="${valor}">Já paguei, registrar</button><button class="bt" data-faz="fechar">Voltar</button>`
        : `${valor > 0 ? '<button class="bt ouro" data-faz="abrir-pagar">Marcar como pago</button>' : ''}<button class="bt" data-copiar="${esc(boasVindas(p))}">Copiar mensagem de boas-vindas</button><button class="bt" data-faz="${p.status === 'pausado' ? 'reativar' : 'pausar'}">${p.status === 'pausado' ? 'Reativar' : 'Pausar cupom'}</button>`}</div><div class="linha" style="margin-top:10px">${redes(p)}</div></article>`;
  }

  tela.addEventListener('click', async e => {
    const a = e.target.closest('[data-aba]'); if (a) { aba = a.dataset.aba; aberto = null; return desenha(); }
    const b = e.target.closest('[data-faz]'); if (!b) return;
    const c = b.closest('[data-id]'), id = +c.dataset.id, faz = b.dataset.faz, p = L.find(x => x.id === id), v = n => { const i = c.querySelector(`[name=${n}]`); return i ? i.value : null; };
    if (faz === 'fechar') { aberto = null; return desenha(); } if (faz === 'abrir-recusa') { aberto = 'r' + id; return desenha(); } if (faz === 'abrir-pagar') { aberto = 'p' + id; return desenha(); }
    c.querySelectorAll('button').forEach(x => { x.disabled = true; });
    const r = faz === 'pagar' ? await Nuvem.rpc('gestao_pagar', { pid: id, centavos: +b.dataset.valor, texto: v('nota') }, true) : await Nuvem.rpc('gestao_decidir', { pid: id, acao: faz, cod: v('cupom'), texto: v('motivo') }, true);
    if (!r || r.erro) { const er = c.querySelector('.erro'); er.textContent = P.erro(r && r.erro); er.hidden = false; c.querySelectorAll('button').forEach(x => { x.disabled = false; }); return; }
    aberto = null; aviso = { aprovar: `${nome(p)} agora é parceiro. Copie a mensagem de boas-vindas e mande pela rede social: o sistema não avisa sozinho.`, recusar: `Pedido de ${nome(p)} recusado. A chave Pix foi apagada.`, pagar: `Pagamento de ${reais(+b.dataset.valor)} para ${nome(p)} registrado.`, pausar: `O cupom de ${nome(p)} parou de valer.`, reativar: `O cupom de ${nome(p)} voltou a valer.` }[faz];
    if (faz === 'aprovar') aba = 'parceiros'; await abrir(); window.scrollTo(0, 0);
  });
  abrir();
})();
