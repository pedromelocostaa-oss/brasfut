# Prancheta FC (repo brasfut)

Jogo de técnico de futebol brasileiro, no ar em https://prancheta-fc-one.vercel.app. Público de 15 a 30 anos. Leia `PLANO.md` e `docs/` antes de começar qualquer coisa.

## Estrutura

```
jogo/        código do jogo
  engine.js    motor de partida, atributos, bola parada, posturas (sem DOM)
  comps.js     calendário, tabelas, mata-mata (sem DOM)
  analise.js   por que o resultado saiu assim e conselhos do auxiliar (sem DOM, sem sorteio)
  game.js      regras de carreira, economia, mercado, estrutura, patrocínio (sem DOM)
  ui.js        interface (único arquivo com DOM)
  nuvem.js     conta, save na nuvem, pagamento e cupom (Supabase)
  site.html    fonte da landing
  styles.css   estilos
  rosters.js   elencos reais, gerado por dados/v4/gen_v4.py
  clubs.js     clubes das Séries A a D, gerado por dados/v4/gen_v4.py
  foreign.js   clubes da Libertadores e Sul-Americana, gerado por dados/v5/gen_v5.py
  build.py     junta tudo e gera app/index.html (landing) e app/jogar/index.html (o jogo)

app/         o que a Vercel publica (páginas estáticas, /jogar, /api/ping, vercel.json)
supabase/    funções (criar-pagamento, mp-webhook) e migrações
dados/       pipeline de dados (Transfermarkt, SofaScore, Wikipédia)
testes/      testes de motor e carreira; testes/ferramentas/ tem simulador, calibrador e tour de telas
docs/        auditoria, backlog e lições do Brasileirinho (cópia dos docs do projeto no Claude)
```

## Como rodar

```bash
cd jogo && python3 build.py && node -e "require('./game.js')" && cd ..   # build e confere que carrega
node testes/ferramentas/sim.cjs CRU 1 7                         # uma temporada no Node (rodar da raiz)
node testes/test_career.js                                      # 6 carreiras de uma temporada (rodar da raiz)
```

Os quatro arquivos de regra (`engine.js`, `comps.js`, `analise.js`, `game.js`) rodam no Node sem navegador. Use isso para simular temporadas antes de mexer na tela. Detalhes em `testes/ferramentas/LEIA.md`.

## Publicação

- `git push` na `main` publica sozinho na Vercel (prancheta-fc-one.vercel.app). Não existe ambiente de teste: todo push vai para jogadores reais.
- Supabase: projeto `prancheta-fc`, id `jyncmnjhcfznznggcxef`, região sa-east-1, plano gratuito. Um cron da Vercel chama `/api/ping` todo dia às 09:17 UTC para o projeto não pausar; `select * from sistema;` mostra a hora do último ping. Se o site disser "Sem conexão" no cadastro, confira primeiro se o projeto está pausado.
- Funções do Supabase: publicar sempre a partir de `supabase/functions/`. Os segredos (`MP_ACCESS_TOKEN`) ficam só no painel do Supabase; o Pedro coloca, ninguém digita token em chat ou em código.

## Estado do produto (21/12/2026)

- **Fluxo:** joga a 1ª partida sem conta; depois do 1º jogo pede cadastro (`precisaConta`/`portaConta` no `ui.js`). O estadual é grátis; quando ele acaba, o jogo para e pede o Passe de Técnico, R$ 59, pagamento único pelo Mercado Pago (decisão do Pedro em 29/12/2026; `PASSE_DATA` e `PASSE_TRAVA` no `game.js`, `pedePasse` no `ui.js`). Carreira sem `passeRegra` é anterior à mudança e segue grátis até o fim do 1º turno.
- **Pagamento:** funções `criar-pagamento` e `mp-webhook`; tabelas `profiles` (passe), `pagamentos`, `checkouts` (gravado antes de ir ao Mercado Pago). O webhook nunca recebeu um pagamento real: o caminho "pagou, passe liberado" ainda não foi provado em produção. Não mexer em pagamento sem o Pedro pedir. Testes nunca concluem pagamento no checkout.
- **Parceiros (30% de comissão):** cupom validado na tabela `cupons` (RPC `validar_cupom`); link `?ref=CODIGO` preenche o cupom. Cadastrar: `insert into cupons (codigo, parceiro, contato) values ('JOAOFC', 'João', '@joao');`. Repasse: `select * from repasses;`. O cupom `TESTECRIADOR` existe desativado, só para teste.
- **Área de parceiros (feita em 29/12/2026, ainda não publicada):** `app/parceiros.html` (explicação e formulário), `app/parceiro/` (painel do parceiro, com ideias de vídeo em `conteudo.js`) e `app/gestao/` (aprovar pedido e registrar repasse). Usa a mesma conta do jogo; `parceiro/nuvem.js` e `parceiro/clubes.js` saem do build. Regras no banco: `supabase/migrations/20261230_001_area_de_parceiros.sql`, que precisa ser aplicada **antes** do push. Quem é gestor fica na tabela `gestores`, pela conta e nunca pelo e-mail, porque o cadastro não confirma e-mail. O Pix é feito fora: a tela só registra. Testes: `banco-parceiros.cjs` e `parceiros.cjs`.
- **Patrocínio:** as propostas chegam depois do primeiro jogo (`abreSponsor`), nunca antes. Decisão definitiva até o fim do contrato, sem botão de "recomendado". A tela mostra toda a informação (por mês, duração, luvas, bônus, garantido, média por temporada, vale até) e pede confirmação. Paga 12 parcelas por temporada, dezembro incluído. As marcas são reais, por nome e com a cor aproximada (`MARCA_COR` no `ui.js`): decisão do Pedro, não trocar por inventadas. As logos das 36 foram enviadas pelo Pedro, que confirmou em 29/12/2026 ter a liberação das empresas. Ficam em `app/jogar/patrocinadores/<id>.png` (ou .svg, .webp) e o build acha sozinho; apagar o arquivo e refazer o build volta a marca para nome e cor. Logo nova só com arquivo e liberação confirmados pelo Pedro.
- **Motor:** posturas recalibradas em 29/12 (atacar sempre rende o mesmo que nunca mexer; o ganho vem de escolher pela partida). Série A em cerca de 2,65 gols por jogo; o Pedro decidiu não reduzir por enquanto. Antes de mexer em `MENT` ou `P` no `engine.js`, rode `testes/ferramentas/tune.cjs` e `sim.cjs` com várias sementes.
- **Carreira:** curva de nível em `LEVELS` e desbloqueios em `NIVEL` (`game.js`); o nível nunca cai. Demitido só recebe proposta de clube com pelo menos `QUEDA_DEMISSAO` (4) a menos de força ou da série de baixo.
- **Publicado em 29/12/2026, com o sim do Pedro:** cartão "Por que esse resultado", auxiliar novo, posturas recalibradas, privacidade e termos novos. Detalhes no fim de `docs/prancheta-backlog.md`.
- **Pesquisa e ideias:** `docs/benchmark-e-ideias.md` (concorrentes, licenças e lista de melhorias com o estado de cada uma).
- **Pendências e histórico:** `docs/auditoria-temporada-completa.md` (itens 48 a 101, com o que foi feito) e `docs/prancheta-backlog.md`.

## Como trabalhar com o Pedro

- Explique em português simples, sem jargão, dizendo o que muda para quem joga.
- Direto e cético: corrija quando ele estiver errado, não valide por educação. Sem travessão longo.
- Mostre a tela antes de publicar e peça o sim. Um sim vale só para aquela publicação.
- Trabalhe num ramo próprio e envie o ramo para o GitHub antes de encerrar, para nada ficar só na máquina.

## Convenções

- **Português do Brasil** em tudo: comentário, texto de tela, nome de variável nova quando fizer sentido.
- **Sem travessão longo** em texto de tela.
- **Nenhum número sem frase.** Todo controle vem com uma linha dizendo o que a escolha custa.
- **Toda decisão mexe em pelo menos duas moedas:** dinheiro, tempo e humor da torcida.
- **Avise quando a compra não vale.** Se a obra não traz retorno hoje, o jogo diz isso antes de o jogador gastar.
- Preços do clube saem de uma constante por clube, não de número solto.
- **Data real, dinheiro mensal.** O calendário tem dia e mês de verdade: rodada de liga e de estadual no domingo, copas no meio de semana. Folha, cota de TV, patrocínio e manutenção caem na última data de cada mês. Em dezembro o clube paga duas folhas (o mês e o décimo terceiro). Nenhuma tela fala em "semana X de Y": fala a data. Salário é sempre "por mês".
- **Ignorar tem preço**, mas só o que apareceu na tela: "Avançar até o próximo jogo" para quando chega evento ou proposta nova.
- Rótulos inferidos ou não conferidos levam [Inferência] ou [Não verificado] nos docs e nas respostas ao Pedro.

## Antes de publicar

1. `python3 build.py`
2. Simular pelo menos uma temporada completa no Node e conferir gols por jogo, vitórias do mandante e caixa dos clubes.
3. Testar as telas em 390px, 820px e 1440px, no claro e no escuro (`bash testes/ferramentas/copia_teste.sh` e depois `node testes/ferramentas/tour.cjs`).
4. Depois do push, abrir o site publicado e jogar até a porta de conta sem erro de JavaScript (`node testes/ferramentas/fumaca.cjs`).

## Não fazer

- Jogo de azar de qualquer tipo.
- Reproduzir escudo, logo de marca ou foto sem confirmação de direito.
- Marcar como verificado o que não foi verificado.
- Publicar a cópia de teste com as travas de conta e passe desligadas.
