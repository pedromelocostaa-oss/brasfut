// O que as páginas de parceiros têm em comum. Usa a mesma conta do jogo (nuvem.js, copiado pelo build).
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reais = c => (c < 0 ? '−' : '') + 'R$ ' + (Math.abs(c || 0) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const FUSO = { timeZone: 'America/Sao_Paulo' };
  const data = d => new Date(/^\d{4}-\d{2}-\d{2}$/.test(d) ? d + 'T12:00:00-03:00' : d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', ...FUSO });
  const mes = m => new Date(m + '-15T12:00:00-03:00').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', ...FUSO });
  const pl = (n, um, varios) => `${(n || 0).toLocaleString('pt-BR')} ${n === 1 ? um : varios}`;
  const PIX = { cpf: 'CPF', cnpj: 'CNPJ', email: 'E-mail', telefone: 'Telefone', aleatoria: 'Chave aleatória' };
  const opcoesPix = v => Object.keys(PIX).map(k => `<option value="${k}" ${k === v ? 'selected' : ''}>${PIX[k]}</option>`).join('');
  const REDES = { instagram: ['Instagram', 'https://www.instagram.com/'], tiktok: ['TikTok', 'https://www.tiktok.com/@'], youtube: ['YouTube', 'https://www.youtube.com/@'] };
  const ERROS = {
    nao_logado: 'Sua conta saiu. Entre de novo para continuar.', nome: 'Preencha nome e sobrenome.', rede: 'Coloque pelo menos uma rede social.',
    pix: 'Essa chave Pix não combina com o tipo escolhido. Confira os números ou as letras.', cupom: 'O cupom precisa ter de 3 a 20 letras ou números, sem espaço e sem acento.',
    cupom_em_uso: 'Esse cupom já é de outra pessoa. Escolha outro.', aceite: 'Marque que leu as regras e que tem 18 anos ou mais.', ja_parceiro: 'Você já é parceiro. Abra o seu painel.',
    sem_acesso: 'Essa conta não tem acesso a esta página.', saldo: 'O valor é maior do que o saldo liberado. Atualize a página e confira.', acao_invalida: 'Isso já foi feito. Atualize a página.',
    nao_encontrado: 'Não achei esse parceiro. Atualize a página.', rede_fora: 'Sem conexão agora. Tente de novo.', falhou: 'Não deu certo agora. Tente de novo daqui a pouco.'
  };
  const erro = c => ERROS[c] || ERROS.falhou;
  async function copiar(texto, botao) {
    let ok = true; try { await navigator.clipboard.writeText(texto); } catch (e) { ok = false; }
    if (!botao) return ok; const antes = botao.dataset.t || (botao.dataset.t = botao.textContent);
    botao.textContent = ok ? 'Copiado' : 'Não copiou'; clearTimeout(botao._t); botao._t = setTimeout(() => { botao.textContent = antes; }, 1800); return ok;
  }
  const linhaCopiar = t => `<div class="copiar"><span>${esc(t)}</span><button type="button" class="bt" data-copiar="${esc(t)}">Copiar</button></div>`;
  document.addEventListener('click', e => { const b = e.target.closest('[data-copiar]'); if (b) copiar(b.dataset.copiar, b); });
  // Tela de entrar, igual no painel e na gestão.
  function telaEntrar(alvo, titulo, texto, depois) {
    alvo.innerHTML = `<h1>${esc(titulo)}</h1><p class="lead">${esc(texto)}</p>
      <form class="cartao" novalidate><label class="campo"><span>E-mail</span><input type="email" name="email" autocomplete="email" inputmode="email"></label>
      <label class="campo"><span>Senha</span><input type="password" name="senha" autocomplete="current-password"></label>
      <p class="erro" role="alert" hidden></p><button class="bt ouro cheio">Entrar</button>
      <p class="mini">É a mesma conta do jogo. Esqueceu a senha? <a href="/suporte.html">Fale com o suporte</a>.</p></form>`;
    const f = alvo.querySelector('form'), er = f.querySelector('.erro'), bt = f.querySelector('button');
    f.addEventListener('submit', async e => {
      e.preventDefault(); bt.disabled = true; er.hidden = true; const r = await Nuvem.entrar(f.email.value, f.senha.value); bt.disabled = false;
      if (r.erro) { er.textContent = r.erro; er.hidden = false; return; } depois();
    });
  }
  function topo(sair) {
    const q = document.getElementById('quem'); const u = Nuvem.usuario(); if (!q) return;
    q.innerHTML = u && Nuvem.estaLogado() ? `<span>${esc(u.email)}</span><button type="button" class="bt claro">Sair</button>` : '';
    const b = q.querySelector('button'); if (b) b.addEventListener('click', async () => { await Nuvem.sair(); sair(); });
  }
  window.P = { esc, reais, data, mes, pl, PIX, opcoesPix, REDES, erro, copiar, linhaCopiar, telaEntrar, topo, SITE: 'https://prancheta-fc-one.vercel.app' };
})();
