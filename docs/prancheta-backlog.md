# Prancheta FC: o que já foi feito e o que falta

Lista viva. Atualizada em 21/12/2026, no fim do dia.
Os números são fixos: dá para dizer "faz o 41" que se sabe qual é.
Itens 48 a 101 estão em `auditoria-temporada-completa.md`, com o estado de cada um.

---

## Feito em dezembro e no ar

| # | O que |
|---|---|
| 12 | Pagamento em produção: Mercado Pago Checkout Pro, R$ 59, pagamento único. `PASSE_TRAVA = true`. Estadual e 1º turno grátis |
| 26, 46, 101 | Supabase pausou duas vezes por inatividade (plano gratuito). Restaurado em 21/12 e com ping diário pela Vercel (`/api/ping`, 09:17 UTC). [Não verificado] se o ping basta para não pausar; a alternativa é o plano Pro |
| 38 | Jogar antes de criar conta: conta pedida só depois do 1º jogo |
| 39 | Auditoria mobile em 390 px, claro e escuro |
| 40 | Indicação sem benefício, nos picos de emoção |
| 96, 97, 99 | Cupom de parceiro validado na tabela `cupons`, campo acima do botão de compra, atribuição gravada em `checkouts` antes do Mercado Pago |
| 98 | Link de parceiro `?ref=CODIGO` preenche o cupom sozinho |
| 100 | Passe local desligado quando o servidor diz que a conta não tem passe |
| 48 a 94 | Auditoria inteira (bugs, textos, layout, fluxo, motor). Ver o doc da auditoria |

### Conferências (números, não opinião)

- 21/12: cadastro em 2,4 s, login, save e checkout até a tela do Mercado Pago (R$ 59, Pix, cartão, boleto) conferidos no site publicado, sem concluir pagamento.
- 21/12: Série A entre 2,47 e 2,51 gols por jogo no Node; mandante vence 44 a 45%.
- 21/12: robô de temporada inteira com 0 erro de JavaScript; telas em 390, 820 e 1440 px sem estouro de largura.
- Banco em 21/12: 7 contas (2 reais, 5 de teste, uma delas criada no teste de hoje), nenhuma conta real nova entre 8/12 e 21/12, período em que o projeto ficou pausado. Zero pagamentos.

---

## Feito em 21/12 (tarde)

- **102** Textos de "semana" trocados por data, fim de semana ou rodada (resultados, presets, loja, CT, ídolo, coletiva). Sobra só "uma vez por semana" no aviso do Safari, que é tempo real.
- **103** Curva de XP rápida no começo e lenta depois: `LEVELS = [0, 100, 300, 600, 1000, 1600, 2600, 4200, 6500, 9500, 13500]`. Os níveis que liberam cada coisa ficam em `NIVEL` no `game.js` (análise 2, peneira 3, paciência 4, conversa 6, olheiro 8, elite 10). O nível nunca cai. Medido nas 6 carreiras do `test_career.js`: fim do 1º ano entre o nível 5 e o 8.
- **Demissão:** propostas só de clubes com pelo menos `QUEDA_DEMISSAO` (4) pontos a menos de força, completando com a série de baixo. A tela de demitido explica a regra.
- **Ficha do jogador:** Comparar, Fazer capitão e Pôr à venda na mesma linha. Só a venda rápida (75% do valor) fica recolhida.

## Falta

| # | O que | Tamanho | Nota |
|---|---|---|---|
| 95 / 15 | Provar o webhook com um pagamento real | 15 min | Único elo nunca provado. Pedro adiou ("agora não") |
| 41 | Marcador de funil anônimo (abriu, configurou, jogou o 1º, cadastrou, pagou) | meio dia | O site não mede nada hoje |
| 14 | Painel do parceiro (inscrição, aprovação, quanto tem a receber) | 1 dia | Hoje o repasse sai de `select * from repasses;` |
| 43 | Edge do login: quem joga deslogado uma carreira nova e depois loga pode sobrescrever a da nuvem | 1 h | Afeta só quem já é usuário |
| 44 | Limpar contas de teste `prancheta.qa.*` | 1 min | Pede confirmação |
| 1.1 | Buracos de economia do Brasileirinho: sem limite de vendas por temporada e sem trava de revenda | meio dia | `licoes-do-brasileirinho.md` |
| 1.2 | Placares extremos (até 14 gols somados em 18/11), não medidos depois da recalibração | 1 h | |
| 10 | Mural de ideias com voto | 1 dia | Moderação desde o dia 1 |
| 17 | Botão "pedir para um adulto pagar" | meio dia | |
| 27 | Decidir os 50 escudos brasileiros (`/comparar`) | 1 h do Pedro | |
| 28 | 28 clubes sul-americanos sem escudo | | Continuam na sigla |

## Promessas que o produto não cumpre

| # | O que |
|---|---|
| 19 | A página de privacidade diz que o jogo não coleta nada. Agora tem conta, pagamento e cupom |

## Decisões do Pedro, fora do código

| # | O que |
|---|---|
| 21 | Quando e como paga o parceiro; venda estornada depois de comissionada |
| 22 | Contador: pessoa física ou PJ, nota fiscal |
| 23 | Suporte: qual caixa alguém olha, respostas prontas |
| 24 | Domínio próprio (o Mercado Pago está cadastrado com o endereço da Vercel) |
| 25 | Apple: vídeo no aparelho, campo Notes, resposta no Resolution Center |
| 47 | Instagram @prencheta.fc (typo) |
| 85 | Patrocinadores são marcas reais por nome, sem logo. Decidido: ficam |

## Já resolvido e registrado

- Preço R$ 59, pagamento único. Comissão de parceiro 30%.
- Caminho: jogar primeiro, conta depois do 1º jogo, passe depois do 1º turno.
- Patrocínio: escolha definitiva até o fim do contrato, sem "recomendado", com toda a informação na tela.
- Foto de jogador não é viável na nossa escala (5.898 jogadores).
- Os 156 escudos brasileiros originais seguem no jogo, risco assumido.

## Correções de 21/12/2026 (partida, janela e loja)

- **Expulsão na tela:** o campo tira o expulso, e a troca assume a bolinha de quem saiu (`syncPitch`). O auxiliar considera homem a mais ou a menos e a diferença de elenco (`recommend`). Conferido no motor com 800 jogos por cenário: com um a mais e empate, atacar rendeu mais pontos que a equilibrada nos cinco cenários medidos.
- **Barras dos números do jogo:** a parte do usuário tem a mesma cor do número dele, em casa e fora.
- **Placar no celular:** escudo e sigla dos dois times.
- **Janela:** a data de fechar e abrir sai do calendário (`windowInfo().data`). Antes somava fins de semana à data atual e errava por causa do meio de semana.
- **Loja:** manutenção sai da margem da loja, não da folha, e o custo das obras caiu. Retorno do nível 2 entre 7 e 13 meses nos 156 clubes. A estimativa da tela conta só fins de semana, que é quando a loja vende.

## Explicação do resultado e auxiliar novo (22/12/2026)

Tudo sai de `jogo/analise.js`, com as fórmulas do motor e sem sorteio. Medições de `testes/ferramentas/analise.cjs` e `posturas-temporada.cjs`.

- **Por que esse resultado (pós-jogo):** até três motivos, na ordem do peso. A cada minuto a análise refaz a conta sem um fator (expulsão, cansaço, improviso, postura, mando, moral, elenco) e guarda a diferença de saldo. Chances x gols vira "pontaria" ou "goleiro". A frase "venceria X de cada 10" é conta exata sobre as finalizações que aconteceram. Fator abaixo de 0,12 gol não aparece. Carreira salva antes desta versão mostra o cartão a partir do próximo jogo.
- **Auxiliar na partida (`conselhoJogo`):** projeta os minutos que faltam em cada postura, com placar, expulsões, fôlego, postura do rival e, no mata-mata, o placar somado. Erro médio da chance de vitória: 1,3 ponto percentual em 40 situações, contra 500 simulações cada.
- **O preço de amanhã (`AMANHA.preco`):** olhando só a partida, a pressão total ganharia quase sempre. Na temporada ela cansa e suspende, e o ganho some. O conselho desconta isso.
- **Resultado do conselho em temporadas inteiras:** 48 temporadas por jeito de jogar (6 clubes, 8 sementes que não entraram na calibração). Regra antiga 1,45 ponto por jogo; nova 1,54 antes do jogo e 1,58 seguindo também durante a partida. Margem de erro da diferença: cerca de 0,03.
- **Trocas sugeridas:** cansaço, lesão, risco do amarelado e recompor o setor depois de expulsão. Não somaram ponto mensurável, mas os vermelhos caíram de 0,30 para 0,23 por jogo.
- **A partida para em toda expulsão**, dos dois lados, até os 87'.
- **Destaque no banco (`conselhoBanco`):** compara as outras formações contra o rival médio da divisão. Só manda trocar com ganho de 0,05 gol por jogo ou mais; senão explica por que manter.
- **Achado de balanceamento, sem mexer:** no motor atual a equilibrada e a defensiva quase nunca são a melhor escolha. O auxiliar indica ofensiva em cerca de 80% dos jogos e retranca em quase todo o resto. **Resolvido em 29/12/2026** com a segunda recalibração das posturas (ver `docs/auditoria-temporada-completa.md`).
