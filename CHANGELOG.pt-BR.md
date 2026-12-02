# Changelog

[English](CHANGELOG.md) · **Português** · [Español](CHANGELOG.es.md)

## v2.1.5 — Resumo de amanhã e histórico oculto

### O que mudou

- **Resumo das tarefas de amanhã:** às 20h, se houver tarefas agendadas para o dia seguinte, o Nexus avisa quantas são e lista as três primeiras, em ordem de horário. Chega pelo push com o app fechado (com conta e lembretes ativos) e também com o app aberto.
- **Esconder o histórico de objetivos:** a seção Histórico da aba Objetivos tem um botão para ocultar ou mostrar os objetivos encerrados. A escolha vale para o aparelho.
- **Nova coluna:** `push_subscriptions.locale` (migração `20261203000000_push_subscription_locale`; rode `pnpm db:deploy`).

### Decisões técnicas

**Uma só regra.** O app e o servidor usam as mesmas funções (`tomorrowScheduled`, `eveSummary`) e a mesma tag por dia, então o celular mostra um único aviso mesmo quando os dois chegam.

**Idioma do aparelho.** Para escrever o resumo, o servidor passou a guardar o idioma junto com a assinatura. Ele é reenviado sempre que o app abre, e a política de privacidade foi atualizada.

**Envio único.** O resumo usa a mesma reserva das entregas de lembretes, com um id fixo no lugar do id da tarefa, e não é enviado duas vezes no mesmo dia.

## v2.1.4 — Voltar para Configurações

### O que mudou

- **Voltar para Configurações:** Termos, Privacidade, Status, Apoio e Novidades, quando abertos a partir de Configurações, voltam para Configurações em vez do início. Abertos de outro lugar, continuam voltando ao início.

### Decisões técnicas

**Origem só em memória.** O app guarda na memória da aba se a página foi aberta a partir de Configurações, sem usar o `localStorage`. Passar de uma dessas páginas para outra mantém o caminho de volta; ir ao início, a Configurações ou ao login o esquece.

## v2.1.3 — Versão e novidades no app

### O que mudou

- **Versão em Configurações:** a seção Aplicativo mostra a versão instalada, com um link "Ver novidades".
- **Página de novidades** (`/novidades`) com o histórico de versões no idioma do usuário, também disponível offline.
- **Changelog em três idiomas:** inglês, português e espanhol.

### Decisões técnicas

**Uma só fonte.** A página é gerada no build a partir dos arquivos `CHANGELOG*.md`, sem texto duplicado. Um teste garante que os três arquivos têm as mesmas versões e começam pela versão do `package.json`.

**Sem links externos.** As novidades abrem dentro do app, que continua sem enviar o usuário nem dados para outros serviços.

## v2.1.2 — Datas no passado, ícone redondo e foto do Google

### O que mudou

- **Sem agendar no passado:** tarefas agendadas não aceitam data que já passou nem, para hoje, um horário que já passou. Periódicas e "a cada X dias" não aceitam início no passado. Os calendários não oferecem dias passados e o formulário explica o que corrigir.
- **Ícone redondo:** o ícone do app, o favicon e a imagem de compartilhamento ficaram circulares, com as pontas da chama arredondadas. O ícone também aparece na seção de instalar o app em Configurações.
- **Foto do Google ao conectar:** quem cria a conta com e-mail e senha e depois conecta o Google passa a ver a foto do perfil.

### Decisões técnicas

**Validação só do que mudou.** Ao editar, a data e o horário só são conferidos quando foram alterados, para que uma tarefa atrasada continue podendo ter o texto ou a prioridade editados.

**Ícones por plataforma.** O ícone maskable do Android (`/icon/maskable`) e o do iPhone continuam quadrados: o Android recorta a forma sozinho e o iOS pinta de preto as áreas transparentes.

**Foto só quando falta.** No login com Google, a foto do perfil é gravada apenas se a conta ainda não tem uma, e só endereços `https` são aceitos.

**Código e testes.** Os comentários foram removidos do código e os testes foram reescritos em inglês.

## v2.1.1 — Toggles, lembretes ao criar tarefas e ordem por horário

### O que mudou

- **Toggles em Configurações:** "Modo escuro" e "Lembretes neste aparelho" viraram interruptores, no lugar dos botões.
- **Lembretes ao criar tarefas com horário:** ao salvar uma tarefa com horário, o app pede a permissão de notificação e, com conta, já ativa os lembretes com o app fechado neste aparelho. Quem desligou os lembretes em Configurações não é ativado de novo sem pedir; sem conta, o app pede só a permissão para os avisos com o app aberto.
- **Tarefas com data ou horário em ordem:** ao criar ou editar uma tarefa agendada, ou periódica com horário, ela entra na posição cronológica entre as outras com agenda (a das 8h antes da das 9h). A lista continua podendo ser reorganizada arrastando.

### Decisões técnicas

**Encaixe só ao criar ou editar.** A posição cronológica é calculada quando a tarefa é criada ou quando a data ou o horário mudam, comparando apenas com as tarefas que têm agenda; as demais não saem do lugar. Assim a ordem manual definida arrastando é respeitada até a próxima mudança de agenda. Periódicas usam a próxima ocorrência a partir de hoje.

**Permissão no gesto do usuário.** O pedido de permissão acontece de forma síncrona no envio do formulário, para não perder o gesto do usuário no Safari. A ativação do push reaproveita o mesmo fluxo do toggle de Configurações.

## v2.1.0 — Offline e lembretes com o app fechado

### O que mudou

- **Offline de verdade:** sem sinal, recarregar a página abre o app com os dados do aparelho, em vez da página de erro do navegador. A sincronização e a sessão voltam sozinhas ao reconectar.
- **Lembretes com o app fechado em Configurações → Lembretes**, por aparelho e só com conta. A seção avisa quando a permissão foi negada, quando o navegador não tem suporte, quando falta instalar o app no iPhone e quando o servidor não tem push configurado. Sair da conta cancela a assinatura do aparelho antes de encerrar a sessão.
- **Privacidade:** a política explica o que fica guardado para os lembretes e por onde eles passam.
- **Servidor de Web Push:** com conta, os lembretes de tarefas com horário podem chegar mesmo com o app fechado.
- **Novas rotas:** `GET /api/push/key`, `POST` e `DELETE /api/push/subscribe` e `GET`/`POST /api/push/dispatch` (protegida por `CRON_SECRET`).
- **Novas tabelas:** `push_subscriptions` e `push_deliveries` (migração `20261202000000_push_subscriptions`; rode `pnpm db:deploy`).

### Decisões técnicas

**Mesmas regras do app, no fuso do usuário.** O despachante converte o horário atual para o fuso IANA salvo com a assinatura e reaproveita `remindersAt`, sem uma segunda regra de agendamento. Olha os últimos 5 minutos para tolerar atrasos do agendador e busca no banco só as tarefas com horário nessa janela.

**Entrega única.** Cada lembrete é reservado com a chave única `(assinatura, tarefa, dia, horário)` antes do envio e confirmado depois. Uma reserva sem confirmação expira em 2 minutos, para não perder o lembrete se a função cair no meio. Erros 400, 401, 403, 404 e 410 apagam a assinatura; 429 e 5xx tentam de novo. Os envios rodam com no máximo 5 assinaturas ao mesmo tempo.

**Sem `vercel.json`.** Na Vercel Hobby o Cron roda no máximo uma vez por dia e um agendamento por minuto faz o deploy falhar. O agendador escolhido é o cron-job.org, chamando `/api/push/dispatch` a cada minuto com o segredo (passo a passo no README).

**Cache por deploy.** O service worker é registrado como `/sw.js?v=<versão>`, com a versão vinda de `VERCEL_DEPLOYMENT_ID`, de `VERCEL_GIT_COMMIT_SHA` ou de um id aleatório por build. Cada deploy instala um worker novo, com páginas e shell próprios, e apaga os caches antigos ao ativar. Os arquivos do shell anterior passam para o cache de execução, para que uma aba aberta não perca os chunks dela.

**Rede primeiro, cache só sem rede.** As navegações sempre esperam o servidor e só usam o cache quando a rede falha de verdade, para não rodar HTML antigo com chunks de outro deploy. Sem cópia da página, o app abre o shell do idioma do usuário, lido do cookie `NEXUS_LOCALE` quando o navegador permite ou do último idioma navegado. `/api/*`, as requisições RSC e as respostas de erro nunca vão para o cache.

**Assinatura sempre em dia.** Com conta e lembretes ativos, o app reenvia a assinatura ao abrir (o servidor faz upsert), o que também atualiza o fuso. Se a chave pública do servidor mudou, a assinatura é refeita com a chave nova. O evento `pushsubscriptionchange` do service worker também reenvia quando o navegador troca a assinatura.

**Opcional.** Sem as chaves VAPID e o `CRON_SECRET`, as rotas de push respondem 503 e o resto do app segue igual.

## v2.0.2 — Instalar o app, cabeçalhos fixos e tema no menu

### O que mudou

- **Instalar o app pelas Configurações**, no computador ou no celular. No Chrome, no Edge e no Android aparece o botão "Instalar o Nexus"; no iPhone, os passos do Safari; nos outros navegadores, como instalar pelo menu. Se o app já estiver instalado, a seção avisa.
- **Cabeçalho fixo** em Configurações, Apoio, Privacidade, Termos e Status, com o título e o "Voltar" sempre à mão.
- **Página de apoio mais rápida no celular:** o botão de doar aparece logo no topo, e o fim da página tem "Voltar ao app".
- **Tema no menu da conta:** um ícone discreto de sol ou lua ao lado do nome e do e-mail.

### Decisões técnicas

**Cabeçalho fixo e rolagem.** Ao navegar, o Next rola até o primeiro elemento da página, mas pula elementos `sticky`. Com o cabeçalho fixo como primeiro elemento, o topo do conteúdo ficava escondido atrás dele. O cabeçalho e o conteúdo agora ficam num contêiner comum, que não é `sticky`, e a página abre no topo de verdade.

**Instalação.** O convite de instalação da aba Hoje e a nova seção de Configurações usam a mesma lógica: o evento `beforeinstallprompt`, a detecção do iPhone e a do app já instalado.

## v2.0.1 — Backup dos dados

### O que mudou

- **Exportar e importar dados** em Configurações → Backup, com ou sem conta. A exportação baixa um arquivo `nexus-backup-AAAA-MM-DD.json` com tarefas, objetivos, conclusões, histórico e sequência. A importação mostra quantas tarefas e objetivos o arquivo tem e só substitui os dados do aparelho depois da confirmação.

### Decisões técnicas

**Arquivo tratado como não confiável.** O backup precisa ser do Nexus e estar num formato conhecido, passa pela mesma validação do `localStorage` (`validateState`) e é recusado acima de 5 MB antes de ser lido. Ids antigos são convertidos para UUID. Nada é enviado a um servidor ao exportar ou importar.

**Importar com conta.** Os dados importados ficam marcados como pendentes e sobem na próxima sincronização, passando pela mesma mesclagem de três vias usada entre aparelhos.

## v2.0.0 — Conta, sincronização e idiomas

### O que mudou

- **Conta opcional** com e-mail e senha ou Google. Sem conta, tudo continua só no navegador; com conta, os dados aparecem em todos os aparelhos.
- **Sincronização entre celular e computador** ao abrir o app, ao voltar para ele e ao reconectar. Alterações feitas offline são mescladas com as de outros aparelhos, e o app avisa quando o mesmo item foi alterado nos dois.
- **Migração no primeiro login:** os dados do aparelho viram os dados da conta, ou o app pergunta quais manter se os dois lados tiverem dados.
- **Configurações:** nome da conta, conectar e desconectar o Google, sair, tema, idioma, privacidade, termos, status, apoio e exclusão da conta com todos os dados.
- **Três idiomas** (português, inglês e espanhol), com endereços traduzidos e sem prefixo de idioma.
- **Cabeçalho mais simples:** saudação com o primeiro nome, sequência, apoio e conta. O tema foi para Configurações.
- **Aviso para quem não tem conta** de que os dados ficam só no aparelho.
- **Medidor de força da senha** e botão para mostrar a senha no cadastro.
- **Páginas de Privacidade, Termos, Status e Apoio**, além de uma página 404 traduzida.
- **SEO e compartilhamento:** `robots.txt`, `sitemap.xml`, `hreflang`, Open Graph e imagem de compartilhamento por idioma.
- **Convite de apoio discreto** ao criar a conta e ao chegar a 7, 30, 100 e 365 dias seguidos.
- **README em três idiomas** com capturas novas.

### Decisões técnicas

**Banco e login.** MySQL com Prisma 7 (um único `PrismaClient` por instância e pool pequeno, por causa da Vercel) e Auth.js v5 com sessão em JWT. Senhas guardadas com bcrypt. Contas não são ligadas automaticamente pelo e-mail, para ninguém tomar a conta de outra pessoa; o Google é conectado de dentro de Configurações.

**Sincronização.** O aparelho envia o estado inteiro com um número de revisão. Se outro aparelho gravou antes, o servidor recusa (409) e o cliente faz uma mesclagem de três vias entre a última versão sincronizada, a do aparelho e a da conta.

**Rotas e idiomas.** O `proxy.ts` escolhe o idioma pelo cookie, depois pelo navegador e por fim inglês, e reescreve o endereço traduzido para `src/app/[lang]/`, mantendo as páginas estáticas.

**Organização.** O código passou a ser organizado por funcionalidade (`features/`, `i18n/`, `server/`, `shared/`), com as regras puras ao lado dos componentes.

## v1.3.1 — Ajustes de navegação e da aba Tarefas

### O que mudou

- **Cada aba abre no topo.** Antes, ao rolar uma aba e trocar para outra, a página continuava na mesma posição. Agora a aba recém-aberta começa no topo, sem animação, e voltar para uma aba restaura a posição em que ela foi deixada. Na aba Tarefas, o filtro e a busca também continuam como estavam.
- **Arrastar para reordenar na aba Tarefas**, como na aba Hoje. A ordem é a mesma nas duas abas.
- **Linhas mais simples na aba Tarefas.** Cada tarefa mostra o título e uma única linha cinza com a regra e o horário (ex.: "Seg, Qua, Sex · 19:00", "A cada 3 dias · desde 25 de nov.", "12 de dez. · 14:30", "Até concluir"). A prioridade aparece só como uma bandeira pequena, e o objetivo com o mesmo selo discreto da aba Hoje. Agendadas atrasadas continuam em destaque, menos quando já foram concluídas.
- **Concluídas hoje ficam riscadas na aba Tarefas**, com o mesmo estilo da aba Hoje. Normais e agendadas ficam riscadas até a virada do dia, quando saem da lista como antes; periódicas e "a cada X dias" ficam riscadas só no dia em que foram feitas. A aba Tarefas não marca nem desmarca e sempre mostra todas, sem o botão de ocultar concluídas da aba Hoje. Para leitor de tela, a tarefa é anunciada como concluída hoje. O título, a busca, os filtros e a lista única ficaram como estavam.
- **Bandeira de prioridade esmaecida em tarefas concluídas**, nas abas Hoje e Tarefas, acompanhando o texto riscado.
- **Texto com a largura toda no computador.** Em telas com mouse, os botões de editar e remover aparecem por cima da linha ao passar o mouse ou focar, em vez de reservar espaço vazio à direita. No celular continuam sempre visíveis.
- **Screenshots de todas as abas** no README.

### Decisões técnicas

**Posição de rolagem por aba.** A posição de cada aba é guardada em memória ao sair dela (não é salva no `localStorage`). Ao entrar, a aba volta para essa posição ou para o topo se ainda não foi visitada, com `window.scrollTo` sem animação, num `useLayoutEffect` para não aparecer um quadro na posição errada. Antes de rolar, a altura do rodapé é medida na hora (`--footer-height`): ao voltar de Objetivos ou Progresso para Hoje ou Tarefas, o formulário de nova tarefa reaparece, e sem isso o espaço inferior ainda seria o antigo e a posição salva perto do fim seria cortada.

**Reordenar com filtro ou busca ativos.** A lista visível usa `SortableList` e `moveTask`, como na aba Hoje, que já reordena listas parciais (só as tarefas do dia, separadas por tipo). A tarefa arrastada vai para a posição da tarefa sobre a qual foi solta na ordem completa, e as demais mantêm a ordem relativa, inclusive as que estão escondidas pelo filtro. Assim o resultado é o mesmo com ou sem filtro, e não foi preciso bloquear o arraste durante a busca.

**Filtro e busca da aba Tarefas.** Ficam no estado do app, em memória (sem `localStorage`), como a posição de rolagem e o texto da nova tarefa. Antes eles eram apagados ao trocar de aba, e a rolagem restaurada podia cair num ponto sem relação com a lista. Subir o estado foi mais simples do que manter o painel montado e escondido: o painel continua sendo desmontado e não fica renderizando a lista inteira fora de vista.

**Resumo da regra.** `describeSchedule` passou a gerar o texto curto da linha, já com o horário, e os nomes dos dias ficaram com inicial maiúscula. O tipo deixou de ter um rótulo próprio na linha e fica implícito no resumo.

## v1.3.0 — Tarefas, progresso e histórico

### O que mudou

- **Barra de navegação inferior** com ícone e rótulo: Hoje · Tarefas · Objetivos · Progresso. O cabeçalho fica com o nome, a sequência e a alternância de tema.
- **Aba Tarefas**: lista de todas as tarefas cadastradas, apareçam hoje ou não (normais, periódicas, a cada X dias e agendadas, inclusive futuras). Cada uma mostra o tipo, a regra de agendamento, o horário, se é prioritária e o objetivo. Há filtro por tipo, busca por texto, edição e remoção com confirmação.
- **Aba Progresso**: totais (dias concluídos, sequência atual, melhor sequência, ciclos completos e objetivos concluídos) e **mapa de calor do último ano**, um quadrado por dia. A cor fica mais forte conforme o número de tarefas concluídas: os dias que contaram para a sequência são vermelhos e os demais dias com conclusões, verdes (mesmos 4 níveis de intensidade nas duas cores). Tocar em um dia mostra os detalhes. O mapa também pode ser navegado pelo teclado.
- **Histórico de objetivos**: concluídos e não alcançados saem da lista ativa e vão para a seção Histórico, com a data de encerramento. Podem ser **reabertos**. Ao encerrar, as tarefas vinculadas são desvinculadas e o objetivo perde o destaque; ao reabrir, as tarefas voltam a ser vinculadas (o destaque não volta sozinho). O formulário avisa quando a data de fim escolhida já passou, porque salvar vai encerrar o objetivo.
- **Periódicas por dias da semana têm data de início opcional** ("A partir de"), que vem preenchida com o dia da criação. Antes dela a tarefa não aparece nem conta.
- **Os 3 dias iniciais contam para o primeiro ciclo.** Ao completar 3/3, o medidor segue em 3/7 (antes voltava a 0/7). Os ciclos fecham a cada 7 dias seguidos (dia 7, 14, 21…), e não mais em 10, 17, 24….
- As estatísticas que expandiam no cabeçalho saíram, porque estavam duplicadas com a aba Progresso.
- **Remover uma tarefa na aba Hoje sempre pede confirmação**, como na aba Tarefas (antes só as prioritárias pediam). Nas prioritárias, o aviso lembra que ela deixa de contar para a sequência.
- O texto digitado em uma nova tarefa continua lá ao trocar de aba.

### Decisões técnicas

**Navegação.** Quatro abas não cabiam no seletor do topo em telas de 360 px, ao lado do botão de tema. Por isso a navegação virou uma barra inferior fixa, como em apps de celular, ao alcance do polegar. Cada item tem ícone e rótulo, alvo de toque de 56 px e `aria-current` na aba ativa. A barra respeita a área segura do iPhone (`env(safe-area-inset-bottom)`), e o conteúdo ganha espaço inferior igual à altura real do rodapé (medida com `ResizeObserver` na variável CSS `--footer-height`), para não ficar escondido nem com o formulário de nova tarefa expandido. O mesmo valor vira `scroll-padding-bottom`, para que um campo focado role para cima do rodapé. O cabeçalho fixo é medido do mesmo jeito (`--header-height`) e vira `scroll-padding-top`. Em telas de toque (`pointer: coarse`), a barra de navegação some enquanto o campo de nova tarefa está focado e o teclado está aberto, para sobrar espaço acima dele; no computador ela fica. O teclado é detectado pela altura de `visualViewport` (funções puras em `lib/viewport.ts`), então a barra volta assim que o teclado fecha, mesmo que o campo continue focado (botão voltar do Android). O formulário de nova tarefa continua montado (só fica oculto) nas abas sem ele, por isso o rascunho não se perde ao trocar de aba. No cabeçalho, o grupo da sequência e do tema não encolhe e a pílula não quebra linha; quem encolhe é o bloco do nome e da data, que é truncado. Em telas largas ela continua embaixo, centralizada na mesma largura do conteúdo, que é a opção mais simples e consistente. A barra de adicionar tarefa aparece acima dela em Hoje e em Tarefas. Objetivos tem aba própria (lista ativa e Histórico), e Progresso mostra só os totais e o mapa de calor. A aba ativa não é salva: o app sempre abre em Hoje.

**Histórico diário (`history`).** Antes não havia registro de quais dias "foram feitos". Agora, cada dia fechado pela avaliação da sequência (`rollover`, inclusive na avaliação retroativa dos dias sem abrir o app) grava `{ day, count, done }`: a data, o número de conclusões registradas no dia e se ele contou para a sequência. O registro começa vazio e só cresce a partir da v1.3.

**Mapa de calor.**
- Navegação por teclado com *roving tabindex*: só um dia recebe Tab. As setas andam um dia (para cima e para baixo) ou uma semana (para os lados), Home e End vão ao primeiro dia e a hoje, e a seleção acompanha o foco. O mapa usa o padrão de `listbox`: cada dia é um `option` com `aria-selected`, e hoje tem `aria-current="date"`. Antes os dias eram botões com `aria-pressed`, que indica um botão de alternar e não combina com selecionar um item entre vários. Um `grid` exigiria linhas (`row`), e no mapa as semanas são colunas. Os quadrados vazios (dias futuros) ficam ocultos da tecnologia assistiva. Além disso, a linha de descrição abaixo do mapa mostra o dia focado. Essa linha não é `aria-live`, porque o rótulo de cada quadrado já é lido ao receber o foco, e assim nada é anunciado duas vezes. O movimento é uma função pura testada (`heatmapMove`), que não sai do mapa nem vai para dias futuros.
- Cobre 53 semanas, de domingo a sábado, terminando na semana de hoje. Dias futuros ficam vazios.
- A contagem vem do histórico; nos dias sem histórico (antes da v1.3), vem do registro de conclusões (`completions`).
- A intensidade tem 5 níveis, proporcionais ao dia com mais conclusões no período.
- O vermelho de "contou para a sequência" só aparece onde há histórico: dias antigos não são reconstruídos e ficam em verde. Hoje fica vermelho só quando o dia já está garantido (mesma prévia do medidor). A cor de cada dia sai de uma função pura (`heatShade`). A legenda mostra a escala verde ("Menos … Mais") e um quadrado vermelho para "Contou para a sequência".
- No celular, o mapa rola na horizontal dentro do card e abre mostrando a semana atual. A página não rola na horizontal. Os rótulos de mês começam na primeira semana inteiramente visível (recalculado ao rolar e ao redimensionar), então o primeiro mês nunca aparece cortado.

**Reabrir objetivo.**
- Reabrir limpa `completedOn` e grava `reopenedOn` com a data de hoje.
- Se a data de fim já passou, é preciso escolher uma nova data de fim, a partir de hoje. Se ainda não passou, o objetivo é reaberto com o mesmo fim.
- Um objetivo reaberto não volta a se concluir sozinho antes da data de fim, mesmo que todas as tarefas vinculadas já estejam feitas. Sem essa regra, um objetivo de tarefas únicas já concluídas voltaria na hora para o histórico, e não daria para vincular tarefas novas a ele. Ele pode ser marcado como concluído a qualquer momento; depois do fim, com tudo feito, conta como concluído.
- Data de encerramento no histórico: o dia em que foi marcado como concluído; para não alcançados, a data de fim; para os concluídos automaticamente, o dia da última conclusão vinculada (ou o fim, se ele foi reaberto).

**Encerramento de objetivos: resultado congelado e tarefas desvinculadas.**
- Cada objetivo ganhou `closed: { on, state, progress, taskIds } | null`. "Concluído" (manual ou automático) e "não alcançado" dependem do tempo e do progresso, então não são eventos: `closeFinishedGoals(state, hoje)` detecta os objetivos que passaram a estar encerrados, guarda a data, o estado, o progresso daquele momento e os ids das tarefas vinculadas, e então desvincula essas tarefas (`goalId` e `linkedOn` viram `null`).
- Ela é idempotente e roda ao carregar, na virada do dia e depois de qualquer mudança no estado (marcar tarefa, concluir objetivo, editar a data de fim…).
- Objetivo com `closed` usa sempre os valores guardados no progresso, no estado, no Histórico, nos totais e na mensagem de sucesso; nada é recalculado. Por isso desvincular as tarefas não muda o resultado mostrado.
- O registro de conclusões continua guardando o objetivo de cada conclusão.
- Objetivos encerrados não aparecem como opção de vínculo no formulário de tarefa.
- Encerrar tira o destaque (`featured = false`), para a mensagem de sucesso voltar à frase padrão. Reabrir não o devolve. Dados salvos com um objetivo encerrado em destaque perdem o destaque ao carregar.
- O formulário de objetivo mostra um aviso quando o fim escolhido é antes de hoje (`endsBeforeToday`): ao salvar, o objetivo será encerrado e as tarefas, desvinculadas.
- Reabrir limpa `closed` e revincula, com `linkedOn` = hoje, as tarefas de `taskIds` que ainda existem e estão sem objetivo. Uma tarefa que foi ligada a outro objetivo nesse meio tempo não é tirada dele. A partir daí o progresso é recalculado normalmente: conclusões únicas já registradas para o objetivo continuam contando, e as recorrentes contam a partir da reabertura.
- A conclusão automática (todas as tarefas feitas antes do fim) só é congelada na virada do dia. No mesmo dia o objetivo já aparece no Histórico, mas as tarefas continuam vinculadas, e desmarcar a última tarefa (por exemplo, num toque acidental) o devolve à lista ativa. Marcar como concluído e chegar ao fim encerram na hora.

**Data de início das periódicas.** O tipo periódica ganhou `start?` opcional. Sem ele (dados antigos) a tarefa vale desde sempre, como antes. `appliesOn` só considera dias a partir de `start`, então a lista do dia, a regra de dia feito (inclusive a avaliação retroativa), os lembretes e as ocorrências previstas dos objetivos seguem a data sem código extra; no progresso do objetivo, o início efetivo é o maior entre o início do objetivo, o vínculo e o início da tarefa. O formulário reaproveita o campo de data do "a cada X dias": a data passa de um modo para o outro, uma tarefa nova vem com hoje, e ela pode ser limpa ("Sem data"). Na aba Tarefas, a regra mostra "a partir de …" quando a data é futura.

**Nova regra de ciclos.** `completesCycle` passa a ser `length % 7 === 0` e `cyclesIn`, `floor(length / 7)`. O total de ciclos já guardado (`streak.totalCycles`) não é recalculado, porque não há histórico confiável para isso; a regra nova vale a partir de agora. Os ciclos da sequência atual e da melhor sequência são derivados do tamanho e mudam automaticamente.

**Formulário de edição compartilhado.** O formulário de editar tarefa saiu de `TaskItem` para `TaskEditor`, usado pela lista do dia e pela aba Tarefas. Como ele é montado com os valores da tarefa, o `reset` do rascunho de agendamento deixou de ser necessário e foi removido. `Kind`, `KIND_LABELS` e `kindOf` foram para `lib/schedule.ts`, para que a lógica de filtro possa usá-los.

**Migração do `localStorage` (v1.2 → v1.3).** A chave continua `nexus:v1`.
- Dados sem `history` são lidos com histórico vazio.
- Objetivos sem `reopenedOn` ou `closed` (ou com valor inválido) ficam com `null`. Objetivos já encerrados e ainda com tarefas vinculadas são congelados e desvinculados na primeira execução.
- Periódicas sem `start` continuam sem ele; uma data de início inválida é removida, sem apagar a tarefa.
- Registros do histórico são validados (data válida, contagem inteira não negativa, `done` booleano), ordenados por data e sem dias repetidos. Registros inválidos ou de dias ainda não fechados são descartados um a um; um histórico inválido nunca apaga tarefas, objetivos ou a sequência.
- Há teste com um payload real da v1.2.

### Testes

- `progress.test.ts`: mapa de calor, rótulos de mês, descrição do dia e totais.
- `goals.test.ts`: histórico de objetivos, reabertura e estado do objetivo reaberto.
- `tasks.test.ts` e `schedule.test.ts`: filtro por tipo e texto, descrição da regra.
- `streak.test.ts`: gravação do histórico diário e nova regra de ciclos.
- `storage.test.ts`: migração da v1.2 e validação do histórico.

## v1.2.0 — Objetivos e modo escuro

### O que mudou

- **Objetivos** com título, data de início e data de fim. Um deles pode ser marcado como **objetivo em destaque**.
- Objetivos podem ser **reordenados arrastando**, como as tarefas.
- **Vínculo de tarefas a objetivos** (opcional), no formulário de criar e de editar. A lista do dia mostra o objetivo vinculado discretamente.
- **Progresso do objetivo** calculado a partir das tarefas vinculadas.
- **Mensagem de sucesso**: ao concluir o dia, mostra o objetivo em destaque com o progresso e o tempo restante; sem ele, a frase *"Fazer o mínimo todos os dias é melhor que fazer muito e não acabar nada."*
- **Horário opcional** em tarefas agendadas e periódicas. A tarefa continua aparecendo desde o início do dia; o horário serve para **avisar** com uma notificação do navegador.
- **Abas Hoje / Objetivos**, para não poluir a tela principal.
- **Modo escuro** com alternância manual; na primeira visita segue o tema do sistema.

### Decisões técnicas

**Hábitos foram retirados do escopo.** A primeira versão da v1.2 tinha hábitos como entidade separada. Na prática eles duplicavam o papel das tarefas periódicas, então o vínculo ficou só entre tarefa e objetivo.

**Progresso = ocorrências concluídas ÷ ocorrências previstas no período inteiro.**
- Periódicas e "a cada X dias": cada dia em que a tarefa vale, entre o início e o fim do objetivo, é uma ocorrência.
- Normais e agendadas: uma ocorrência cada (agendadas só contam se a data cair até o fim do objetivo).
- A contagem de uma tarefa recorrente começa no dia em que ela foi vinculada (`linkedOn`), e não no início do objetivo. Vincular no meio do período não gera falhas retroativas. Trocar o objetivo de uma tarefa recomeça a contagem.
- O progresso considera o período inteiro, então só chega a 100% se tudo for feito até a data de fim.

**Estados do objetivo.**
- Concluído: todas as ocorrências foram feitas ou o usuário marcou como concluído.
- Não alcançado: passou da data de fim sem estar concluído.
- Em andamento: caso contrário.
- A data de fim pode ser editada para estender o prazo.

**Registro de conclusões (`completions`).** Antes, cada tarefa guardava só a data da última conclusão (`doneOn`), e normais e agendadas concluídas eram removidas na virada do dia. Isso não basta para medir progresso. Agora cada conclusão vira um registro `{ taskId, goalId, day, once }`, adicionado ao marcar e removido ao desmarcar no mesmo dia. O registro sobrevive à remoção da tarefa da lista, o que permite contar tarefas únicas já concluídas. Ele também prepara o histórico da aba de progresso (v1.3).

**Horário e avisos sem servidor.**
- O horário (`time`, no formato `HH:MM` local) é opcional e existe só em agendadas e periódicas.
- O app não tem servidor e não envia dados para fora. Por isso o aviso é agendado no próprio navegador: um timer dispara no próximo horário das tarefas pendentes de hoje.
- Com isso, o aviso funciona enquanto o app estiver aberto, em primeiro plano ou em outra aba. Com o app fechado não há aviso; isso depende de push com servidor, previsto para a v2.3.
- A permissão de notificação só é pedida quando o usuário salva uma tarefa com horário.
- A escolha de quais tarefas avisar e quando (`nextReminderTime`, `remindersAt`) é função pura, testada. Tarefas já concluídas não avisam.

**Service worker mínimo.** No Android, o Chrome só mostra notificações de uma página por meio de um service worker. O `public/sw.js` faz só isso: ao tocar na notificação, foca o app ou o abre. Não há cache offline nem push. Ele é servido sem cache (`Cache-Control: no-cache`), como recomenda o guia de PWA do Next.js, para que atualizações cheguem na hora.

**Remoção de objetivo.** As tarefas vinculadas continuam existindo, só perdem o vínculo.

**Migração do `localStorage` (v1.1 → v1.2).** A chave continua `nexus:v1`.
- Dados sem `goals` e `completions` são lidos com uma lista vazia de objetivos e tarefas sem vínculo.
- O registro de conclusões começa com as conclusões que já estavam nas tarefas (`doneOn`), para não perder o dia corrente.
- A sequência e as estatísticas não mudam.
- Conclusões anteriores à v1.2 não foram guardadas pela versão antiga, então não entram no progresso.

**Validação ao carregar.**
- Objetivos e registros de conclusão são validados como as tarefas. Se algum dado for inválido, o estado volta ao inicial, mantendo o comportamento das versões anteriores.
- Ao carregar, os dados também são deixados coerentes: só um objetivo em destaque e nenhum vínculo para objetivo inexistente.

**Modo escuro sem "piscar".**
- Um script inline no `<head>` aplica `data-theme` antes da primeira pintura, como recomenda o guia do Next.js *Preventing flash before hydration*. O script é uma constante do código, sem conteúdo do usuário.
- A preferência fica em `nexus:theme`. Sem ela, vale `prefers-color-scheme`.
- O script tem teste: ele é executado com `localStorage` e `matchMedia` simulados e precisa dar o mesmo resultado de `resolveTheme`.

**Paleta escura por variáveis.** Em vez de espalhar `dark:` por todos os componentes, o tema escuro redefine as variáveis de cor do Tailwind (`--color-stone-*`, `--color-white`, `--color-red-*`, `--color-emerald-*`) sob `[data-theme="dark"]`. As ilustrações passaram a usar classes de cor em vez de hexadecimais fixos nos tons neutros.

**Arrastar para reordenar compartilhado.** A configuração de arrastar (sensores de toque, mouse e teclado, e anúncios para leitor de tela) saiu da lista de tarefas para `SortableList`, usada por tarefas e objetivos. A reordenação em si é uma função pura (`moveById`). Com a ordem manual, o objetivo em destaque não é mais fixado no topo.

**Componentes compartilhados.** Checkbox redondo, ações de item, botões de formulário, confirmação de remoção e estilos de card foram extraídos para `ui.tsx` e são usados por tarefas e objetivos.

**Finais de linha.** O repositório passou a ter `.gitattributes` com `eol=lf`, porque edições no Windows estavam misturando CRLF e LF e gerando diffs falsos.

### Testes

Lógica pura com testes em `node:test`:
- `goals.test.ts`: progresso, estados, rótulos, destaque, remoção e mensagem de sucesso.
- `tasks.test.ts`: vínculo e registro de conclusões.
- `storage.test.ts`: migração e validação.
- `theme.test.ts`: tema e script inline.
- `reminders.test.ts` e `dates.test.ts`: próximos avisos e utilitários de horário.
