# O que aprender com o Brasileirinho FC

Leitura das 28 páginas de novidades e correções deles (páginas 30 a 3), cerca de
850 itens de carreira de técnico. Jogo online, liga de amigos e carreira de
jogador foram descartados, como combinado.

Tudo aqui é observação do changelog público deles. Onde eu medi o nosso código,
está escrito que medi.

---

## PARTE 1: erros que eles pagaram para descobrir

Cada um destes é um bug que eles publicaram, o usuário reclamou, e eles
consertaram depois. Dá para evitar antes.

### 1.1 Buracos de economia (o mais caro)

Foi o que mais voltou no changelog deles.

- **Arbitragem de compra e venda**: dava para comprar um jogador e, na mesma
  temporada, aceitar proposta maior de outro clube, repetindo para encher o
  caixa. Eles travaram a revenda.
- **Jogador que chega de graça**: só pode ser vendido depois da virada do ano, e
  nas duas temporadas seguintes a venda não passa de um teto.
- **Limite de vendas por temporada**: começaram com 3, foram para 5, depois 7.
- **"Estava fácil demais ganhar dinheiro"**: eles dizem no changelog que muita
  gente avisou. Tiveram que refazer a economia inteira, cortando valores de
  venda, bônus de patrocínio e preços de cota.
- **Custos que faltavam**: encargos de 15% sobre a folha, custeio do clube, e
  imposto de renda sobre o salário do técnico. Entraram depois.

**No nosso código, conferido em 18/11**: não existe limite de vendas por temporada,
nem trava de revenda de quem acabou de chegar. Os dois buracos estão abertos.

### 1.2 Goleadas absurdas

Eles tiveram placares passando de 10 e 15 gols e corrigiram com uma regra
simples: quem já vence por 4 ou mais tira o pé, e cada gol a mais fica mais
difícil.

**Medido no nosso motor em 18/11**, 2.255 jogos de uma temporada: 2,79 gols por jogo,
mas o maior placar somado foi **14** e a maior diferença **10**. 68 jogos com 7 ou
mais gols. Temos o mesmo problema, em escala menor. (Em 21/12 o motor foi
recalibrado para cerca de 2,5 gols por jogo; os placares extremos não foram medidos de novo.)

### 1.3 Virada de temporada e calendário

Categoria inteira de bugs no changelog deles:

- temporada que não virava porque uma competição ficava sem os jogos do
  mata-mata, e o calendário seguia passando por anos
- carreira longa travava o Avançar depois de muitas temporadas
- obra com data no fim de dezembro só ficava pronta em 2 de janeiro
- contrato novo que terminava logo depois de assinado
- clube que ficava com menos de 11 jogadores era deixado de fora das competições
- jogo no último dia do mês impedia o mês de fechar (salário não saía)
- primeira rodada do Brasileirão caindo no dia seguinte à final do estadual
- mata-mata de estadual caindo na véspera ou no dia de outro jogo

### 1.4 Narração mentindo sobre o jogo

- a linha "Escanteio" só existia antes de gol de escanteio, então na lista de
  lances **todo escanteio virava gol**
- narração continuava citando o goleiro que já tinha saído
- gol de quem continuava perdendo era narrado como se aumentasse a vantagem
- comentário dizia que o resultado era bom para quem estava perdendo
- narração dizia que o líder do campeonato "quer subir"

### 1.5 Entrevista que ignora o que aconteceu

- depois de clássico sem vitória, as respostas vinham como se tivesse vencido
- depois de goleada sem sofrer gol, uma resposta falava em gol sofrido no fim
- depois de 6 a 0, o repórter perguntava qual detalhe fez a diferença
- pergunta sobre reforço com a janela fechada

### 1.6 Resposta fora do campo de visão

- resposta da negociação aparecia no topo da página, fora da vista de quem
  estava no meio da lista
- resposta da diretoria ao pedido não aparecia na tela do pedido
- botões do relatório da base abriam a confirmação no topo da aba
- botão desabilitado sem dizer por quê (eles passaram a escrever o motivo)

### 1.7 Perder trabalho sem aviso

- sair do Elenco com escalação não salva, sem confirmação
- salvar escalação durante a simulação do dia terminava em erro
- escalação parava de salvar depois de vender ou emprestar um batedor ou o
  capitão

### 1.8 Dado da vida real vazando para dentro da carreira

- divisão do clube aparecia a da vida real, não a da carreira
- estrelas e força do time usavam o elenco real, e não mudavam quando você
  contratava ou vendia

### 1.9 Suspensão e cartão

- expulso ficava fora do próximo jogo **da mesma competição**, mas o Elenco
  tratava como fora de tudo
- na disputa de pênaltis batiam os titulares do começo do jogo, inclusive quem
  já tinha saído ou sido expulso

**No nosso código**: o terceiro amarelo por competição já está feito.

### 1.10 Base evoluindo rápido demais

- joia de 15 anos virava titular em um ano
- na virada do ano apareciam muitos garotos de 17 a 19 já com nota de titular
- renovação: quem evoluiu pedia de 2 a 4 vezes o salário; passaram a limitar em
  50% de aumento

### 1.11 Expulsão sem efeito no jogo

Time com um a menos continuava igual de forte. Eles corrigiram duas vezes: a
segunda cita que o time com 10 vencia 28% dos jogos, longe do real.

**No nosso código**: já corrigido, expulsão pesa.

### 1.12 Demissão injusta

Eles tiveram que criar regra: a diretoria só demite com motivo de campanha, o
humor baixo volta aos poucos, e convite que vence sem resposta não tira humor.

**No nosso código**: já existe o sistema de três passos (aviso, ultimato, rua).
Atenção: desde 21/12 evento ignorado tem consequência; a sondagem de outro clube
ignorada tira 2 de confiança.

---

## PARTE 2: onde a gente já está melhor

- **Data real.** O calendário do Prancheta tem dia e mês de verdade, e nenhuma
  tela fala em "semana X de Y". Boa parte dos bugs de virada de temporada deles
  vem de calendário abstrato.
- **Nenhum número sem frase.** Eles gastaram várias versões adicionando isso depois.
- **Toda decisão mexe em duas moedas.** Dinheiro, tempo e humor da torcida juntos
  desde o início.
- **Séries A a D com elenco real desde o primeiro dia.**
- **Terceiro amarelo por competição, peso da expulsão, posse pela postura, peso
  do mando**: já estão no nosso motor.
- **xG na partida**: já temos.

---

## PARTE 3: o que eles têm e vale copiar

Em ordem de retorno pelo esforço.

1. **Mural de ideias com votação**. Cada ideia mostra a etapa: Em votação,
   Planejada, Em desenvolvimento, No ar.
2. **Avatar via Avataaars/DiceBear**, livre para uso comercial.
3. **Página "Você sabia?"**: lista funções que já existem no jogo com o caminho
   exato para cada uma, e uma dica por dia na Central.
4. **Motivo do botão desabilitado**, escrito ao lado do botão.
5. **Filtro de mercado por posição, nota mínima e máxima, idade**, com contagem
   de quantos você já tem na posição.
6. **Favoritos no mercado com preço-alvo e aviso** quando o valor passa do seu
   limite.
7. **Notas de 3,0 a 10,0 por jogador em cada partida**, com média da temporada e
   barrinhas dos últimos 5 jogos.
8. **Caldeirão**: estádio cheio e torcida feliz dão empurrão no ataque em casa.
9. **Olheiro**: relatório que revela o que o mercado não mostra.
10. **Duas escalações salvas** (Titular e Reserva) com formação, onze, banco e
    batedores.

---

## PARTE 4: a linha que eles cruzaram e que o Prancheta não deve cruzar

No "Clube Social" deles existe roleta, caça-níquel, vinte-e-um e corrida de
galgos com aposta, com o patrimônio do técnico. Jogo de azar simulado. O
CLAUDE.md do Prancheta proíbe: nada de jogo de azar de qualquer tipo.

---

## PARTE 5: o modelo de negócio deles, para comparação

- O jogo é gratuito. Quem quiser apoia com um valor por mês, por Pix ou cartão.
- Sem apoio: até 2 carreiras e até a 10ª temporada. Com apoio: sem limite,
  carreira não é apagada por ficar parada, selo de apoiador, e ligas de fora.
- O motivo técnico que eles publicaram: cada temporada jogada guarda perto de
  6.700 escalações e 27 mil lances no servidor.

O Prancheta é o oposto: paga uma vez, R$ 59, e roda no aparelho.
