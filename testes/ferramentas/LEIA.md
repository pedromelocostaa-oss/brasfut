# Ferramentas de teste

Rodam a partir da raiz do repositório. Nenhuma toca no banco de produção nem em pagamento.

## sim.cjs: temporadas inteiras no Node

O time do usuário joga no automático (escalação padrão).

```bash
node testes/ferramentas/sim.cjs CRU 2 7          # clube, temporadas, semente
SMART=1 node testes/ferramentas/sim.cjs CRU 1 31 # escolhe a postura pela força do rival
```

Mostra posição, pontos, confiança, caixa, nível, copas e artilheiro por temporada, e no fim gols por jogo da Série A e vitórias do mandante. Referência em 21/12/2026: Série A entre 2,47 e 2,51 gols por jogo (real 2025: cerca de 2,5), mandante vence 44 a 45% e empata 24 a 25%.

Uma temporada sozinha varia muito. Para decidir balanceamento, rode 8 sementes ou mais.

## tune.cjs: peso das posturas

Joga a mesma partida N vezes em dois cenários (forte em casa, fraco fora) e mostra pontos por jogo de cada postura. Aceita parâmetros de teste sem mexer no código:

```bash
N=400 node testes/ferramentas/tune.cjs
N=400 MENT='{"retranca":{"expose":0.6}}' node testes/ferramentas/tune.cjs
```

Calibração atual (21/12/2026): forte em casa, pressão 2,06 e retranca 1,86; fraco fora, retranca 1,04 e equilibrada 0,87.

## tour.cjs: telas em 390, 820 e 1440, claro e escuro

Precisa de uma cópia local do build com as travas de conta e passe desligadas, servida em http://localhost:8790. Nunca publicar essa cópia.

```bash
cd jogo && python3 build.py && cd ..
mkdir -p /tmp/teste && cp app/jogar/* /tmp/teste/
# na cópia: troque "const PASSE_TRAVA = true" por false e faça configurada() devolver false
(cd /tmp/teste && python3 -m http.server 8790 &)
npm i -D playwright && npx playwright install chromium
node testes/ferramentas/tour.cjs
```

Grava os prints em `saida-tour/` e lista estouro de largura e erro de JavaScript em `erros.txt`.
