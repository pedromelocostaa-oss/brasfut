# Auditoria: uma temporada inteira jogada, do onboarding ao fim do Brasileirão

Feita em 21/12/2026, em duas partes. Os números continuam a numeração do backlog (que parou no 47): dá para dizer "faz o 66".

- **Parte 1 (manhã):** temporada inteira no celular, com prints e texto de cada tela. Itens 48 a 85.
- **Parte 2 (tarde):** web (desktop), tablet (iPad), e o jogo como jogo: experimentos no motor, desafio por clube, leitura de game design. Itens 86 a 94 e a ordem revisada no fim.

## Como foi feito

- Um robô jogou o jogo como um jogador faria, numa cópia local do build de produção com as duas travas (conta e passe) desligadas só para o teste. Nada disso foi para o ar.
- Clube: Cruzeiro. Técnico "Pedro Teste". O robô assinou o primeiro patrocinador, pulou cada partida com o botão "Pular", e nunca mexeu em escalação, tática, mercado, propostas ou pedidos dos jogadores. Ou seja: um jogador passivo.
- iPhone 13 (390 px) como base, desktop 1440 px nas telas-chave. 104 prints e o texto de cada tela em quatro momentos da temporada (início, após o 1º jogo, estadual, meio, reta final, fim e começo de 2027), mais todas as abas (Elenco, Tabela, Mercado, Clube com Estrutura, Finanças, Carreira e Ajustes) e a ficha de jogador.
- Resultado da partida técnica: 58 partidas do técnico, zero erro de JavaScript. Os únicos erros de console foram 404 de ícone e service worker no servidor local.
- Depois, mais temporadas passivas (Cruzeiro ×3, Flamengo, Brusque) para medir dificuldade, e experimentos de 300 partidas por linha no motor para medir o peso das decisões.

## Bugs (coisa errada, não opinião)

| # | O que | Evidência | Correção |
|---|---|---|---|
| 48 | **"Campanha na carreira" nunca acumula.** Depois do 1º jogo diz "Nenhum jogo ainda"; no fim da temporada mostra "0 V 1 E 0 D · 1 jogo" | `campanhaCard` lê `S.results`, que só guarda a última rodada | Acumular em `finishRound` quando `userMatch` existe: `st.campanha` (temporada) e `st.carreira` (total). E decidir o nome: hoje chama "carreira" e zera por temporada |
| 49 | **Escudo sobrepõe o nome do clube no cartão do técnico** (Central) para clubes sem escudo de imagem. Celular e desktop | `badge(me(), 'lg')` dentro de `.ct-crest`; o CSS só limita `svg` e `img` a 46 px, o badge de sigla fica no tamanho "lg" e invade "CRUZEIRO · Série A · MG" | Limitar `.ct-crest .badge` a 46 px, ou passar o tamanho pequeno. Afeta Cruzeiro e todos os clubes com sigla |
| 50 | **Estrutura (Clube) estoura a largura no celular.** "20% mais curtas → 30% mais cur" cortado; "R$ 1,5 mi/mês → R$ 2,3 mi/mês" quebra em duas linhas feias | Print da aba Estrutura a 390 px | Abaixo de 480 px, "atual → próximo" vai em duas linhas, ou só mostra o "próximo" com o "atual" menor |
| 51 | **Confete e toast atravessam telas.** O confete da assinatura do patrocinador e o toast "Contrato assinado com a TIM" continuam na tela da partida seguinte. Celular, desktop e iPad | Print do início da partida | Limpar confete e toasts ao trocar de view; confete com duração máxima de 2 a 3 s |
| 52 | **Tooltips das abas de baixo ficam abertos cobrindo conteúdo** depois de um toque | Em todos os prints de celular o balão da aba (ex.: "Escalação, formação, banco...") cobre a parte de baixo. [Não verificado] se acontece no iPhone real, o teste usa toque emulado | Se acontecer no aparelho: não abrir tooltip em toque, só em hover/foco de teclado |
| 53 | **Posição antes da 1ª rodada é alfabética.** A tabela ordena por sigla com 0 pontos e a diretoria diz "Hoje 8º na Série A" sem jogo | Tabela e cartão do técnico na primeira abertura e no começo de 2027 | Até a 1ª rodada: "—" na posição, ou ordem do ano anterior |
| 54 | Placar fixo da partida cobre o cabeçalho da página no início do jogo (nome do clube aparece cortado atrás) | Print do início da partida | Esconder o cabeçalho enquanto o placar fixo está ativo |
| 55 | **Ponto cego de teste.** Simulando no Node sem jogar a partida (`simWeek` com `lineup` nulo), o Cruzeiro fica em 20º nas 30 temporadas, 0 títulos | Não afeta quem joga, porque o avanço para na partida do usuário. Mas qualquer teste "passivo" no Node mede errado, e se um dia o jogo simular a partida do usuário sem escalação (férias, auto-avanço), o time vira o pior da liga | `newCareer` já nascer com a escalação dos melhores; `simWeek` montar a escalação padrão quando for simular o usuário |

## Copy

| # | O que | Onde | Sugestão |
|---|---|---|---|
| 56 | **"Semanas" onde a regra do projeto manda falar a data.** "Janela aberta · fecha em 11 semanas", "abre em 13 semanas", cursos "6 sem.", obras "10 sem.", toast "2 semanas simuladas". A própria Central já diz "fecha dom, 14 mar" | Mercado, Carreira, Estrutura, toasts | Padronizar em data: "fecha dom, 29 mar", "pronto em dom, 12 abr" |
| 57 | **Ponto decimal.** Notas "7.1", gols esperados "1.7", "10.0". Dinheiro já usa vírgula | Pós-jogo, partida, ficha | Vírgula em tudo. Se quiser manter a nota estilo SofaScore (7.1), que seja só a nota, e o resto com vírgula |
| 58 | "entrou R$ 15,1 mi de TV e **saíram −R$ 57,2 mi**" (sinal duplo) | Fim de temporada | "e saíram R$ 57,2 mi" |
| 59 | Data "Fim" nas notícias é críptica ("Fim" de quê?) | Notícias da Central no fim do ano | "Fim de 2026" ou "Férias" |
| 60 | "FIM / FIM Fim de jogo: 0 × 0" (rótulo repetido) | Narração no fim da partida | Tirar um dos "FIM" |
| 61 | No celular o botão "Até o fim" vira só "fim" (minúscula, azul, parece link). No desktop e no iPad está "Até o fim" | Barra da partida no celular | É truncamento por espaço: ícone, ou "Fim" em maiúscula com o mesmo estilo de "Pular" |
| 62 | Pill "Na hora" no Passe de Técnico não diz nada | Central | "Precisa do passe" ou "Libera com o passe" |
| 63 | "Loja (estimativa) **+R$ 0**" em verde | Finanças antes do 1º jogo | "R$ 0" neutro |
| 64 | Barra "100%" sem rótulo na ficha do jogador | Ficha | "Condição 100%" |
| 65 | "A torcida empurra: **+0,5%** nas suas chances" e "Isso dá **−0,2%** nas chances deles" soam irrelevantes | Cartão da partida (celular, desktop e iPad) | Ou o efeito pesa mais, ou a frase sem número |

## Layout e celular

| # | O que | Por que importa | Sugestão |
|---|---|---|---|
| 66 | **O jogo do dia fica abaixo da dobra na Central do celular.** Ordem hoje: cartão do técnico → Campanha → Temporada → só então a partida. **Só no celular**: no iPad (810 e 1080 px) e no desktop a partida já vem primeiro | É a tela mais vista do jogo e a ação principal está escondida justamente no aparelho de onde vem o tráfego | Celular: partida (ou próximo compromisso) primeiro, técnico depois, Campanha e Temporada por último |
| 67 | **Fim de temporada enterrado no celular.** "Temporada 2026 encerrada" é um cartão no meio da Central, abaixo do aviso de instalar, do técnico e das tiles. No desktop e no iPad fica acima da dobra | É o momento mais importante do ano (campeão, prêmio, artilheiros, "Mandar pro amigo"), e no celular a pessoa precisa rolar para descobrir | Tela própria de fim de temporada, em sequência: sua campanha, campeões, artilheiros, prêmio e XP, compartilhar, botão de nova temporada |
| 68 | Cabeçalho do Mercado alto demais (título, pill, 3 linhas, texto, botão, segmento) e a lista de jogadores começa fora da tela | A lista é o motivo da tela | Caixa e folha numa linha; "Pedir verba" vira link; segmento colado no topo |
| 69 | Chips de filtro rolam de lado sem nenhuma pista ("S", "VC", "75 a" cortados) | A pessoa não sabe que tem mais | Fade na borda direita, ou quebrar em duas linhas |
| 70 | Fonte mono com zero cortado (Ø) nas colunas J e SG da tabela, e o "0" da coluna P sem corte | Parece dois tipos de zero na mesma linha | Uma família só, ou zero sem corte |
| 71 | Segmento "Emprést." abreviado | Menor | Aceitar, ou "Empréstimos" se o segmento rolar |

## Fluxo e usabilidade

| # | O que | Por que importa | Sugestão |
|---|---|---|---|
| 72 | **A primeira decisão da carreira é o patrocinador**, antes de ver o time ou jogar: três contratos (R$ 354 mi em 3 anos com luvas, R$ 203 mi + bônus, R$ 119 mi em 1 ano) | Com o "jogar primeiro", isso é carga cognitiva no pior momento: a pessoa acabou de chegar e quer jogar. [Inferência] a maioria escolhe no chute | Marcar um "Recomendado" (o de contrato longo) e deixar trocar depois, ou pedir a escolha só depois do 1º jogo |
| 73 | **Ficha do próprio jogador só oferece vender** ("Pôr à venda" como botão principal, "Venda rápida" embaixo) | Para o seu melhor goleiro de 20 anos, o principal não deveria ser vender. Faltam renovar contrato, ver contrato, comparar, colocar como capitão | Ações primárias por contexto: "Renovar", "Comparar"; vender como secundário |
| 74 | **Ignorar tudo não custa nada.** "Kaio Jorge pede aumento: ficou sem resposta e nada mudou", propostas expiram em silêncio, leilões abertos, pedidos sem resposta a temporada inteira | O robô passivo não sofreu uma consequência sequer, e ainda foi campeão. Sem pressão não há motivo para gerir | Pedido ignorado cai a moral do jogador e pode virar pedido de saída; proposta ignorada em jogador anunciado tira ele da lista |
| 75 | Aviso "Guarde na tela de início" fica no topo da Central até alguém tocar "Já entendi". O robô nunca tocou e o aviso dominou todas as telas o ano inteiro | Já aparece só depois do 1º jogo (ajuste de 12/12), mas quem não fecha carrega para sempre | Esconder sozinho depois de 3 aberturas, ou descer para o fim da Central depois da 1ª vez |
| 76 | **A diretoria não sobe a régua.** Campeão da Libertadores com R$ 263 mi em caixa, e a meta de 2027 é a mesma "título e G-6", confiança 71% | Meta fixa esvazia a 2ª temporada | Meta e teto da folha reagem ao ano anterior: campeão continental vira "título ou Libertadores de novo" |

## Game design e balanceamento (com números)

| # | O que | Número | Sugestão |
|---|---|---|---|
| 77 | **Clube grande ganha sem fazer nada.** 4 temporadas passivas com o Cruzeiro (sem mexer em escalação, tática, mercado; pulando toda partida): Série A em 1º (80 pontos), 6º, 9º e 11º; **2 títulos continentais em 4** (uma Libertadores, uma Sul-Americana); Mineiro 3 de 4; Copa do Brasil: melhor foi semifinal | Liga oscila (ok). Copas da Conmebol estão fáceis: dois títulos em quatro anos sem gestão nenhuma não acontece | Revisar força dos clubes estrangeiros (`foreign.js`) e a IA de escalação dos adversários nas copas; ou nível de dificuldade escolhido no onboarding |
| 78 | **Caixa explode.** R$ 99,9 mi → R$ 263 mi em um ano. A Libertadores pagou R$ 210 mi | Item 34 do backlog, agora com dado. [Não verificado] o valor real; a ordem de grandeza da Conmebol para o campeão fica em torno de US$ 23 a 24 mi, bem abaixo | Reduzir prêmios continentais; e/ou teto de caixa com reinvestimento obrigatório |
| 79 | **Nível 1 → 9 "Lenda" em uma temporada.** As 6 regalias ("Você tem") todas liberadas antes do meio do ano | Item 36 confirmado. A progressão do técnico acaba no ano 1 | Curva de XP 3 a 4 vezes mais longa; regalias espalhadas por 3 temporadas |
| 80 | Evolução de jogador: Otávio 79 → 87 em uma temporada (+8, 20 anos) | [Inferência] rápido demais para um ano | Revisar a curva de jovens; +3 a +5 por ano no melhor caso |
| 81 | Artilheiro com 35 gols em 38 rodadas; média de 2,8 a 3,05 gols por jogo no motor | A Série A real fica em torno de 2,3 a 2,5 gols por jogo e artilheiro entre 20 e 25 [Não verificado com fonte agora] | Reduzir ~15% a conversão de finalização |
| 82 | Cursos livres custam R$ 5 a 6 mil com caixa de R$ 131 mi | Preço irrelevante, decisão vazia | Cursos custam tempo do técnico (bloqueiam outra coisa) ou valor que pesa |
| 83 | Bicho pago no 0 × 0 em casa (−R$ 649 mil na data) | Bicho é por vitória. Se empate pagar de propósito, dizer "bicho de empate" | Conferir `bicho()` para empate |
| 84 | Finanças diz "faltam R$ 13,4 mi no mês cheio. Segure os gastos" enquanto o clube enriquece com prêmios e bilheteria | Sinal contraditório que assusta à toa | Incluir previsão de bilheteria e prêmios na projeção do mês |

## Decisão sua (não é bug)

| # | O que |
|---|---|
| 85 | **Patrocinadores são marcas reais** (TIM, Bradesco, Magalu, Gatorade, Itaú, Petrobras, iFood e mais ~25), por nome, sem logo, com o aviso "sem vínculo real com o jogo". O backlog dizia que tinham virado marcas inventadas (item 8), mas o commit `9bb542e` "Marcas reais de volta" desfez isso de propósito. O backlog estava desatualizado, não o código. O risco de marca segue existindo e é decisão sua manter |

## O que está bom e não deve mudar

- Onboarding e seletor de clube: 2 colunas, escudo, força, cidade, tocável. CTA fixo no rodapé na configuração.
- Ficha do jogador: transparente sobre a fonte dos dados (SofaScore, Transfermarkt), estrelas "hoje 3½ · chega a 4½".
- Pós-jogo: objetivos com XP, craque, números do jogo, caixa da data com explicação.
- Finanças: a tela mais clara do jogo. "Saldo do mês" com frase.
- Propostas de venda: "107% do valor de mercado · ver motivos e pedir mais".
- Partida: placar fixo, campo com os 22, narração, "Ver resumo do jogo" fixo no rodapé.
- Folha do intervalo: régua de postura, substituições recolhidas, CTA fixo. (A interface está certa; o motor por trás não, ver 89.)
- Conteúdo do fim de temporada (só falta tela própria no celular).
- Layout de desktop (3 colunas) e de iPad (trilho lateral + coluna larga): sem estouro, sem quebra, partida no topo.
- Zero rolagem horizontal em qualquer tela e qualquer largura. Zero erro de JavaScript em 58 partidas.

---

# Parte 2 (21/12, tarde): web, tablet e o jogo como jogo

A primeira parte foi forte em celular e fraca em web. Esta fecha as três perspectivas e entra em jogabilidade, lógica e desafio, com experimentos no motor.

## Correções à parte 1

- **67 (fim de temporada enterrado) é problema de celular, não de web.** No desktop (1440 px) o cartão "Temporada encerrada" é a coluna central e fica acima da dobra. No iPad também aparece no topo. Só abaixo de ~700 px ele some para baixo.
- **66 (jogo do dia abaixo da dobra) é só celular.** No iPad em pé (810 px) e deitado (1080 px) a partida já é o primeiro cartão da Central. O problema está na ordem de empilhamento da coluna única do celular.
- **61 (botões "Pular" e "fim")**: no desktop e no iPad os rótulos são "Pular" e "Até o fim". No celular o segundo vira só "fim" por falta de espaço. É truncamento, não copy: resolver com ícone ou "Fim" em maiúscula.

## Web (desktop 1440 px): 18 prints revisados

Veredito: sólido. Três colunas na Central (técnico, partida/temporada, tabela e notícias), Elenco com campo à esquerda e banco, postura, bola parada, times salvos e lista completa à direita; Mercado com filtros em linha e lista de 40 com "Contratar". Nada estourou, nada quebrou.

| # | O que | Onde | Sugestão |
|---|---|---|---|
| 86 | **Toasts flutuam no meio da tela e cobrem conteúdo.** "Conquista: Glória eterna" por cima da lista de artilheiros no fim de temporada; "Contrato assinado com a TIM" por cima do botão principal da partida | Desktop e iPad | Toast ancorado no canto inferior direito no desktop; nunca sobre a área de ação |
| 87 | Botão "Mexer no time" ocupa mais da metade da barra da partida | Desktop e iPad deitado | Largura máxima de ~320 px; o espaço sobra para "Pular" e "Até o fim" |
| 88 | Painel de narração é um bloco vazio enorme nos primeiros minutos | Desktop e iPad deitado | Antes do 1º lance, mostrar escalações ou os "Números do jogo" dentro do painel |
| 49 | O escudo de sigla sobrepondo o nome do clube no cartão do técnico **acontece também no desktop** | Central | Mesma correção |

## Tablet (iPad gen 7, 810×1080 em pé e 1080×810 deitado)

Veredito: a melhor das três telas. Trilho lateral com ícone e rótulo, coluna única larga, partida no topo da Central, folha do intervalo ocupando metade de baixo com o campo esmaecido atrás. Zero estouro de largura em 14 telas por orientação. Nenhum problema exclusivo de tablet: o que aparece são os compartilhados (confete que atravessa telas, toasts no meio, "−0,2% nas chances deles").

A **folha do intervalo** (que o robô da temporada pulava) é bem desenhada: "Intervalo · 45' · Empate em 0 a 0", régua de postura de Retranca a Pressão com "SEGURA ↔ ARRISCA", frase explicando a escolhida, aviso "Primeira decisão da sua carreira", substituições recolhidas, "Voltar para o jogo" fixo. O problema dela não é de interface, é de motor (item 89 abaixo): a régua promete um risco que o jogo não entrega.

## Lógica do jogo: as decisões mudam o resultado? (experimentos no motor)

Método: mesma partida repetida 300 vezes com sementes diferentes, mudando uma coisa de cada vez. Dois cenários: Cruzeiro em casa contra o Grêmio (78,5 x 75,5) e Grêmio fora contra o Botafogo (75,0 x 78,5).

| Postura | Em casa, mais forte (V / E / D, gols) | Fora, mais fraco (V / E / D, gols) |
|---|---|---|
| Retranca | 47 / 29 / 24 · 1,21 x 0,76 | 20 / 27 / 52 · 0,70 x 1,22 |
| Defensiva | 54 / 22 / 25 · 1,54 x 0,84 | 24 / 29 / 47 · 1,01 x 1,36 |
| Equilibrada | 62 / 21 / 17 · 1,91 x 0,82 | 28 / 23 / 49 · 1,18 x 1,49 |
| Ofensiva | 67 / 20 / 13 · 2,11 x 0,87 | **36 / 25 / 39** · 1,50 x 1,54 |
| Pressão | **67 / 22 / 11** · 2,26 x 0,91 | 32 / 29 / 39 · 1,52 x 1,61 |

| Escalação (equilibrada, em casa) | V / E / D | gols |
|---|---|---|
| Os 11 melhores | 62 / 21 / 17 | 1,91 x 0,82 |
| Os 11 piores do elenco | 16 / 28 / 56 | 0,80 x 1,61 |

| # | O que os números dizem | Por que importa | Sugestão |
|---|---|---|---|
| 89 | **Atacar é sempre melhor. Retranca é a pior opção em todos os cenários**, inclusive fora de casa contra time mais forte (20% de vitória e 52% de derrota, contra 36% e 39% da ofensiva). Em pontos por jogo: retranca 1,70 vs pressão 2,23 em casa; 0,87 vs 1,33 fora. Recuar corta os seus gols muito mais do que corta os do adversário | É uma **estratégia dominante** (Sylvester chama de degenerada). A régua "SEGURA ↔ ARRISCA" do intervalo, a decisão mais vendida do jogo, é uma escolha falsa: quem descobre isso só aperta Pressão. E o auxiliar sugere "Equilibrada", que é pior | Postura defensiva precisa reduzir gols sofridos de verdade (retranca: −35% a −40% nos gols contra, −30% nos a favor) e ofensiva precisa expor ao contra-ataque (+25% a +30% nos gols contra). Meta: fora contra time forte, retranca empata mais e perde menos que ofensiva; em casa contra fraco, ofensiva vence mais. Aí a régua vira decisão |
| 90 | **Escalação pesa muito** (62% → 16% de vitória com os piores) | Boa notícia: a decisão existe e é sentida. "Escalar os melhores" resolve sozinho, o que é correto para quem não quer pensar | Nada a mudar aqui |
| 91 | **"Pular" transforma a partida em 3 segundos.** O robô jogou 58 partidas em 4 minutos | A partida é o coração do jogo e dá para esvaziá-la por completo sem custo. Quem pula não vê intervalo, não decide postura, não faz substituição | Opções: "Simular sem narração" já existe e deveria ser o único atalho; "Pular" dentro da partida ao vivo passa a pular até o próximo lance ou até o intervalo, nunca até o fim; ou pular até o fim custa algo (os objetivos do jogo não contam) |

## Desafio: de onde vem a pressão (temporadas passivas por clube)

Robô que nunca mexe em nada, em três clubes com metas diferentes:

| Clube | Meta da diretoria | O que aconteceu |
|---|---|---|
| **Flamengo** (força 82) | "Brigar pelo título e terminar no pódio" | 9º → confiança caiu a 30 → ultimato → **demitido no jogo 45**. Propostas depois: Palmeiras, Cruzeiro, Fortaleza |
| **Cruzeiro** (força 80) | "Brigar pelo título e terminar no G-6" | 4 temporadas: 1º, 6º, 9º, 11º; 2 títulos continentais; Mineiro 3 de 4. Nunca ameaçado |
| **Brusque** (Série C, força 74) | "Classificar ao quadrangular (top 8)" | 7º, meta cumprida, teto da folha aumentado |

| # | O que isso diz | Sugestão |
|---|---|---|
| 92 | **O desafio do jogo é só a régua da diretoria.** A partida não pune passividade, a gestão não pune passividade; só a expectativa do clube pune, e só no topo. No Flamengo o jogo funciona como jogo (pressão, ultimato, demissão). No Cruzeiro e no Brusque dá para ficar anos apertando "Jogar" | Duas alavancas: (a) a meta do Cruzeiro está baixa para a força 80 (G-6 para o 3º ou 4º elenco do país); calibrar meta pela posição esperada da força, não por faixa fixa; (b) pressão também por desempenho relativo: 3 jogos abaixo do esperado já custam confiança, independentemente da meta |
| 93 | **Demitido por fracasso, recebe proposta do 2º melhor clube do país.** Saiu do Flamengo em 9º e o Palmeiras oferece emprego | Quebra a fantasia de carreira: não há queda, logo não há subida. [Inferência] mesma lógica deve valer para demitido de clube pequeno | Reputação do técnico cai com demissão; propostas vêm de clubes de força menor que o anterior, por uma ou duas temporadas |
| 94 | Rótulo "Cargo estável" no pós-jogo com confiança 30, enquanto a Central chama 30 de "Sob pressão" | Dois limiares para a mesma coisa | Uma função só para o rótulo, usada nas duas telas |

## Leitura de game design (pelos frameworks de Schell, Sylvester, Rigby e Ryan)

**Experiência essencial.** O jogo entrega a sensação de "sou o técnico do meu time" com força: escudo, elenco real, calendário real, diretoria com meta, narração em português. É o que o Brasileirinho faz bem e aqui está no mesmo nível ou acima na informação. O que falta é a segunda metade da fantasia: **sentir o peso das decisões**. Hoje a única decisão que pesa é a escalação (item 90); a postura é falsa (89), o mercado é opcional (o robô nunca comprou e foi campeão), a estrutura e os cursos são irrelevantes no caixa (82, 78), e ignorar os pedidos do elenco não custa nada (74).

**Densidade de decisão (Sylvester: flow gaps).** Uma temporada passiva tem exatamente duas decisões: o patrocinador e apertar "Jogar" 58 vezes. Todo o resto é opcional e sem consequência. Isso é um buraco de flow de 70 semanas para quem não cria as próprias metas. O jogo precisa de **momentos obrigatórios de decisão com prazo e consequência** espalhados pela temporada: renovação que vence, jogador que pede para sair, lesão que obriga a mexer, janela que fecha com uma proposta boa na mesa, diretoria que pede resposta.

**Competência (Rigby e Ryan).** O feedback é generoso demais: XP a cada objetivo, conquista a cada marco, nível a cada poucos jogos, "evoluiu" a cada semana. Em uma temporada o técnico vira "Lenda" e o jogador sobe 8 pontos. Recompensa sem escassez perde valor rápido (Koster: o padrão se esgota). Esticar a curva (79) e deixar a conquista rara ser rara.

**Autonomia.** Boa: muitos sistemas, nenhum forçado, "Simular sem narração" para quem quer correr. O risco é o oposto: tanta liberdade que nada é necessário.

**Vínculo.** Indicação e "mandar o placar pro amigo" já entraram; a liga com amigos é o salto. A narração com nomes reais ajuda a presença.

**Curva de dificuldade.** Hoje é plana dentro de cada clube e muda só entre clubes (pela meta). Falta a curva dentro da carreira: a 2ª temporada deveria ser mais difícil que a 1ª (régua sobe, item 76), e o clube pequeno deveria sofrer mais no caixa do que sofre.

**Triangularidade (Schell: escolha entre seguro e arriscado).** É exatamente o que a régua de postura promete e o motor não entrega (89). Corrigir isso é a mudança de design mais importante do jogo, porque é a decisão que o jogador toma mais vezes.

## Ordem sugerida revisada

1. **89** Postura com risco de verdade (meio dia no motor + 1 dia de simulação para calibrar). É o coração do jogo.
2. **66** Jogo do dia no topo da Central no celular (1 h)
3. **48** Campanha acumulando (1 h)
4. **92** Meta da diretoria calibrada pela força do elenco (2 h)
5. **72** Patrocinador: "Recomendado" ou depois do 1º jogo (2 h)
6. **49, 50, 86** Escudo, Estrutura no celular, toast fora da área de ação (2 h)
7. **67** Tela própria de fim de temporada no celular (meio dia)
8. **74 e 93** Consequência para pedido ignorado; reputação cai com demissão (1 dia)
9. **77, 78, 79** Copas da Conmebol, prêmios, curva de XP (1 dia)
10. **56, 57, 91** Datas, vírgulas, o que "Pular" pula (meio dia)

---

# Parte 3 (21/12, 13h a 13h30): pagamento e parceiros, o que estava quebrado e o que foi feito

## Achado crítico

- Às 12:08 o projeto do Supabase estava **pausado** (plano gratuito, inatividade). Com isso, depois da 1ª partida o jogo pedia conta e mostrava "Sem conexao agora" para sempre: sem cadastro, sem login, sem save, sem pagamento. Nenhuma conta nova nem login desde 08/12, enquanto os vídeos começaram ~19/12. [Inferência] todo visitante dos vídeos que chegou na tela de conta foi perdido. Restaurado às 12:12.

## Testado no site publicado (conta QA, sem concluir cobrança)

- Onboarding → 1º jogo → porta de conta → criar conta (2,4 s) → jogo. OK.
- Login em outra sessão recupera a carreira. OK.
- "Quero o passe" → Mercado Pago com "Passe de Tecnico - Prancheta FC", R$ 59, Pix, cartão, boleto, saldo. OK.
- Webhook responde 200 sem token. RLS: jogador só lê o próprio perfil.

## Itens novos

| # | O que | Estado |
|---|---|---|
| 95 | Webhook nunca recebeu pagamento real (`pagamentos` vazia). Prova só com um Pix real de R$ 59 ou "Simular notificação" no painel do MP | **Pendente** (Pedro decide quando) |
| 96 | Cupom era texto livre sem validação nem retorno | **Feito**: tabela `cupons`, RPC `validar_cupom`, normalização, "Cupom X de Fulano aplicado", cupom inválido recusado |
| 97 | Campo de cupom abaixo do botão de compra | **Feito**: acima do botão, com "Aplicar" |
| 98 | parceiros.html prometia link que não existia | **Feito**: `?ref=CODIGO` no site e no jogo guarda e preenche o cupom; texto da página ajustado |
| 99 | Cupom só gravado se o webhook chegasse | **Feito**: tabela `checkouts` gravada antes do MP; webhook completa por `pref_id` |
| 100 | Passe ligável pelo localStorage | **Feito**: logado e servidor diz sem passe, o jogo desliga o passe local |
| 101 | Projeto gratuito pausa sozinho | **Remendo feito**: `/api/ping` no Vercel, cron diário 09:17 UTC, grava em `public.sistema`. [Não verificado] se basta para o Supabase não pausar. Recomendação: Pro (US$ 25/mês) na primeira venda |

## Como operar os parceiros

- Cadastrar: `insert into cupons (codigo, parceiro, contato) values ('JOAOFC', 'João', '@joao');` (código só letras e números, maiúsculo, 3 a 20).
- Link do parceiro: `https://prancheta-fc-one.vercel.app/?ref=JOAOFC` (ou `/jogar/?ref=JOAOFC`).
- Repasse: `select * from repasses;` dá vendas aprovadas, bruto e repasse em centavos por cupom.
- Conferir se o ping está vivo: `select * from sistema;` (`atualizado_em` tem de ser de hoje).
- Cupom `TESTECRIADOR` existe desativado, só para teste. Contas QA `prancheta.qa.pay.*` seguem no banco (3).

---

# Parte 4 (21/12, 13h40 a 16h): o que foi feito

Tudo no ar (commits `6fb2ff4` a `5741153`). Conferido: build, temporadas no Node, robô de temporada inteira (0 erro de JavaScript), telas em 390, 820 e 1440 no claro e no escuro (0 estouro de largura), e o site publicado até a porta de conta.

| # | Estado | Como ficou |
|---|---|---|
| 48 | Feito | "Campanha em 2026" acumula na temporada, com aproveitamento, e "Na carreira" soma tudo |
| 49 | Feito | Escudo de sigla limitado a 46 px no cartão do técnico |
| 50 | Feito | Estrutura no celular: valor e barra em linhas separadas, "atual → próximo" empilha |
| 51 | Feito | Trocar de tela limpa confete e avisos; confete dura até 2,6 s |
| 52 | Feito | Balão de ajuda só com mouse de verdade (o print era do emulador, mas a trava ficou) |
| 53 | Feito | Antes da 1ª rodada: tabela em ordem alfabética sem posição; Central diz quando a liga começa |
| 54 | Feito | Na partida a barra do clube some; o placar é o cabeçalho |
| 55 | Feito | Pular uma data com jogo do usuário joga a partida com a escalação padrão (antes virava W.O.) |
| 56 | Feito | Janela, cursos, obras, propostas, lesão, insatisfação e toasts falam a data. Salário corrigido para "por mês" em 6 textos que diziam "por semana" |
| 57 a 60 | Feito | Vírgula decimal; sinal duplo; "Fim de 2026"; "FIM" repetido |
| 61 | Feito | Barra da partida cabe no celular: velocidade virou um botão só (1×, 2×, 4×) abaixo de 430 px |
| 62 | Feito | "Libera com o passe" |
| 63, 64, 65 | Feito | R$ 0 neutro; "Energia 97%"; torcida abaixo de 1% vira frase sem número |
| 66 | Feito | Celular: jogo do dia primeiro, técnico, tabela e notícias, campanha por último |
| 67 | Feito pelo 66 | No celular o cartão de fim de temporada passa a ser o primeiro da Central. Também corrigido: com o patrocínio vencido no fim do ano, a Central escondia o cartão da temporada |
| 68, 69, 70 | Feito | Mercado com caixa, folha, elenco e verba numa faixa; degradê só quando há filtro escondido; números da tabela na fonte dos pontos |
| 71 | Mantido | "Emprést." |
| 72 | Feito do jeito do Pedro | Sem "Recomendado". Cada proposta mostra por mês, duração, luvas, bônus, garantido, **média garantida por temporada**, **vale até (mês e ano)**, conta de exemplo do bônus por vitória, regra do bônus de título e da renovação. Escolher pede confirmação: "Não dá para trocar depois". Também corrigido: o patrocínio não pagava dezembro, então "1 temporada" durava até janeiro do ano seguinte; agora são 12 parcelas por temporada |
| 73 | Feito | Ficha do seu jogador: "Comparar com [titular da posição]" e "Fazer capitão" primeiro; contrato explicado; vender recolhido. Não criei botão "Renovar" porque o contrato já renova sozinho no fim |
| 74 | Feito | Evento sem resposta tem consequência por tipo, mostrada no cartão antes de vencer. Proposta que vence: quem queria ir fica insatisfeito; anunciado sai da lista |
| 75 | Feito | Aviso de instalar no topo só na primeira sessão; depois vai para o fim da Central |
| 76 | Feito | Meta sobe com o histórico na mesma série (até 2 posições abaixo da campanha anterior; campeão continental ganha "voltar a brigar na Libertadores") |
| 77 | Corrigido o diagnóstico | Os estrangeiros são mais fracos que o top 8 brasileiro (River 78,8 contra 78,7 a 82,3), o que bate com a realidade: brasileiros ganharam as Libertadores de 2019 a 2025. O que deixava o passivo campeão era o motor; com as posturas novas, 8 temporadas passivas do Cruzeiro tiveram 0 título continental |
| 78 | Corrigido o diagnóstico, sem mudança | Os prêmios do jogo são os da Conmebol 2026 (campeão US$ 25 mi, até US$ 40 mi na campanha). Minha estimativa de "US$ 23 a 24 mi, bem abaixo" estava errada |
| 79 | Feito | Curva de XP ~3× mais longa (temporada inteira chega ao nível 5). Quem já subiu não perde nível |
| 80 | Feito | Jovem titular: cerca de +2 a +4 nos jogos e +0 a +2 na virada do ano (antes +8 a +11) |
| 81 | Feito | Série A em 2,47 a 2,51 gols por jogo no Node (real 2025: cerca de 2,5). Artilharia agora conta só gols da liga |
| 82 | Feito | O custo real do curso aparece na linha: até a data X, o elenco recupera 2 a menos por rodada |
| 83 | Sem bug | Bicho de empate é de propósito (2,5% da folha); o rótulo agora diz "Bicho do empate" ou "da vitória" |
| 84 | Feito | Bilheteria estimada entra na projeção; o aviso diz quantos meses o caixa cobre em vez de "Segure os gastos" quando o caixa é grande |
| 85 | Decisão do Pedro | Marcas reais ficam |
| 86, 87, 88 | Feito | Aviso no canto inferior direito a partir de 1000 px; "Mexer no time" com no máximo 320 px; narração começa com as escalações |
| 89 | Feito | Posturas recalibradas (tabela abaixo) |
| 91 | Feito | "Até o fim" no 1º tempo vira "Até o intervalo" e para na decisão de postura |
| 92 | Testado e revertido | Apertei a meta do 3º e 4º elenco para G-4; com o motor novo o Cruzeiro passivo foi demitido em 3 de 8 temporadas. Voltou a G-6: 0 demissões, meta cumprida em 4 de 8. A pressão agora vem do motor e da régua que sobe (76) |
| 93 | Feito | Era um bug de índice: o demitido recebia propostas dos clubes logo acima dele. Agora vêm de clubes ao menos 4 degraus abaixo na força da série |
| 94 | Feito | Um rótulo só de cargo na Central, no Clube e no pós-jogo |

## Posturas depois da recalibração (400 a 500 partidas por linha)

| Postura | Em casa, mais forte (pontos por jogo) | Fora, mais fraco (pontos por jogo) |
|---|---|---|
| Retranca | 1,86 | **1,04** (derrota 45%) |
| Defensiva | 1,91 | 1,01 |
| Equilibrada | 1,90 | 0,87 |
| Ofensiva | 2,03 | 0,99 (derrota 52%) |
| Pressão | **2,06** | 0,99 |

Antes: retranca era a pior em todos os cenários. Agora quem é mais forte ganha mais atacando e quem é mais fraco perde menos se fechando.

Robô que escolhe a postura pela força (8 temporadas, Cruzeiro): média de 69,7 pontos na Série A, 2 títulos. Robô que nunca mexe: 58,9 pontos. Escolher postura vale cerca de 11 pontos por temporada.

### Segunda recalibração (29/12/2026, aprovada pelo Pedro)

Depois da primeira, a ofensiva ainda rendia de 0,12 a 0,19 ponto a mais que a equilibrada em qualquer jogo, e o auxiliar só sabia sugerir ofensiva. Agora ofensiva e pressão criam mais, mas abrem bem mais a defesa. Medido com os 20 clubes da Série A, 6 sementes, 480 temporadas por versão. Pontos por jogo, somando todas as competições:

| Jeito de jogar | Antes | Agora |
|---|---|---|
| Sempre ofensiva | 1,64 | 1,49 |
| Sempre equilibrada | 1,45 | 1,48 |
| Sempre retranca | 1,45 | 1,43 |
| Seguindo o auxiliar | 1,72 | 1,61 |

Quanto o auxiliar sugere ofensiva antes do jogo: clube grande de 99% para 84%, médio de 98% para 66%, pequeno de 72% para 29%.

Custos: seguir o auxiliar rende cerca de 4 pontos a menos num Brasileirão, e só com as posturas os gols por jogo da Série A no `sim.cjs` subiram de 2,53 para 2,65 (8 sementes, 1 temporada). Por isso `P.baseChances` baixou de 9,6 para 9,2, o que trouxe a média de volta a 2,53. A tabela acima foi medida antes dessa redução. O `AMANHA.preco` do `analise.js` não foi medido de novo.

## Pendências

- 95 (webhook real) e link de parceiro: fora deste ciclo por decisão do Pedro.
- Textos de "semana": feitos na Parte 5 (item 102).

---

# Parte 5 (21/12, 16h a 16h40): ajustes depois da Parte 4

Commits `bb7f204` e `5b99ee3`, no ar. Conferido: build, 6 carreiras no Node, telas em 390, 820 e 1440 no claro e no escuro (0 estouro, 0 erro), site publicado até a porta de conta (0 erro de JavaScript).

| # | Estado | Como ficou |
|---|---|---|
| 79 | Refeito | A curva ~3× mais longa tirava recompensa justo do período grátis. Agora sobe rápido no começo e devagar depois: `LEVELS = [0, 100, 300, 600, 1000, 1600, 2600, 4200, 6500, 9500, 13500]`. Desbloqueios em `NIVEL` (análise do rival 2, peneira 3, paciência 4, conversa 6, olheiro 8, elite 10). Nas 6 carreiras do `test_career.js`, fim do 1º ano entre o nível 5 e o 8. O nível nunca cai |
| 93 | Refeito | Demitido só recebe proposta de clube com pelo menos `QUEDA_DEMISSAO` (4) pontos a menos de força na mesma série, completando com a série de baixo. Cruzeiro (80) demitido: Vitória 76, Coritiba 76, Fortaleza (B) 74. A tela de demitido explica a regra |
| 73 | Ajustado | "Pôr à venda" voltou a ficar visível, na mesma linha de "Comparar" e "Fazer capitão". Só a venda rápida (75% do valor) fica recolhida |
| 102 | Feito | Textos de "semana" trocados por data, fim de semana ou rodada. Sobra "uma vez por semana" no aviso do Safari, que é tempo real |

Correção à Parte 4, item 93: não era "bug de índice". O código antigo dava clubes logo abaixo do demitido na força, por isso o Flamengo demitido recebia Palmeiras e Cruzeiro. A regra nova é a mudança de design.
