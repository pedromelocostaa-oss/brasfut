# Ferramentas de teste

Rodam a partir da raiz do repositório. Nenhuma toca no banco de produção nem em pagamento.

## sim.cjs: temporadas inteiras no Node

O time do usuário joga no automático (escalação padrão).

```bash
node testes/ferramentas/sim.cjs CRU 2 7          # clube, temporadas, semente
SMART=1 node testes/ferramentas/sim.cjs CRU 1 31 # escolhe a postura pela força do rival
```

Mostra posição, pontos, confiança, caixa, nível, copas e artilheiro por temporada, e no fim gols por jogo da Série A e vitórias do mandante. Referência em 21/12/2026: Série A entre 2,47 e 2,51 gols por jogo (real 2025: cerca de 2,5), mandante vence 44 a 45% e empata 24 a 25%. Em 29/12/2026, com as posturas novas: 2,65 na primeira temporada.

Uma temporada sozinha varia muito. Para decidir balanceamento, rode 8 sementes ou mais.

## tune.cjs: peso das posturas

Joga a mesma partida N vezes em dois cenários (forte em casa, fraco fora) e mostra pontos por jogo de cada postura. Aceita parâmetros de teste sem mexer no código:

```bash
N=400 node testes/ferramentas/tune.cjs
N=400 MENT='{"retranca":{"expose":0.6}}' node testes/ferramentas/tune.cjs
```

Calibração atual (29/12/2026): forte em casa, pressão 1,88, equilibrada 1,87 e retranca 1,76; fraco fora, defensiva 1,00, retranca 0,97 e pressão 0,85.

## copia_teste.sh: a cópia local sem travas

`tour.cjs` e `temporada.cjs` jogam sem conta e sem passe. Para isso precisam de uma cópia do build com as duas travas desligadas, servida em http://localhost:8790. O script faz o build, copia para `/tmp/prancheta-teste`, desliga as travas só na cópia e sobe o servidor. Nunca publicar essa cópia.

```bash
bash testes/ferramentas/copia_teste.sh
```

Uma vez por máquina, para os scripts de navegador:

```bash
npm i --no-save playwright && npx playwright install chromium
```

## tour.cjs: telas em 390, 820 e 1440, claro e escuro

```bash
node testes/ferramentas/tour.cjs
```

Grava os prints em `saida-tour/` e lista estouro de largura e erro de JavaScript em `erros.txt`.

## temporada.cjs: uma temporada inteira no navegador

Jogador passivo: assina o primeiro patrocínio, pula as partidas, não mexe em nada. Passa por todas as abas em cinco momentos do ano. Leva de 4 a 8 minutos.

```bash
CLUBE=CRU OUT=/tmp/saida-temporada node testes/ferramentas/temporada.cjs
```

Grava prints, o texto de cada tela (`texts.jsonl`), o log e `resumo.json` (jogos, telas vistas, avisos, erros de JavaScript).

## fumaca.cjs: o site publicado até a porta de conta

Passo 4 do "Antes de publicar". Abre o site no ar como iPhone, escolhe o clube, joga a 1ª partida e confere que a tela de criar conta aparece sem erro de JavaScript. Não cria conta e não paga nada. Termina com código 1 se falhar.

```bash
node testes/ferramentas/fumaca.cjs
```

Depois de um push, espere a Vercel publicar (uns 15 a 60 s) antes de rodar.

## O que não está aqui de propósito

O teste de pagamento ponta a ponta (cria conta de teste em produção e abre o Mercado Pago) ficou fora do repositório: mexe no banco de produção e o Pedro pediu para não mexer em pagamento agora. Se precisar, peça ao Pedro antes.

## analise.cjs e posturas-temporada.cjs: o auxiliar e a explicação

```bash
FRASES=10 node testes/ferramentas/analise.cjs 40 500              # previsto x real, acerto do auxiliar e frases de exemplo
node testes/ferramentas/posturas-temporada.cjs CRU 1,2,3          # pontos por jogo em temporadas inteiras, regra antiga x nova
```

Rode os dois sempre que mexer em `rates`, `MENT` ou `P` no `engine.js`: o conselho usa as mesmas fórmulas, mas `CONV` e `AMANHA.preco` (`analise.js`) foram medidos com a calibração de hoje. A linha "chances reais / previstas" deve ficar entre 0,95 e 1,05.

## telas-auxiliar.cjs e posturas-expulsao.cjs

`telas-auxiliar.cjs` força uma expulsão na cópia de teste e confere em cinco tamanhos o aviso do banco, o conselho, as trocas e o cartão do pós-jogo. `posturas-expulsao.cjs` compara as cinco posturas na mesma partida, com e sem expulsão.

## Parada do Passe

`node testes/ferramentas/passe.cjs . <pasta das imagens>` (da raiz, depois do build): servidor falso, com e sem passe, carreira antiga, sem internet e larguras. Não cria pagamento de verdade.

## Área de parceiros

`node testes/ferramentas/banco-parceiros.cjs` testa as regras do banco (comissão, 7 dias, repasse, permissões) num banco de mentira; `node testes/ferramentas/parceiros.cjs <pasta das imagens>` faz o caminho inteiro nas telas. Precisam de `@electric-sql/pglite` e `playwright` no NODE_PATH. Nada vai para o Supabase.
