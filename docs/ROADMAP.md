# Roadmap — Nexus

O Nexus centraliza a vida produtiva em um só lugar: as atividades do dia, o que está planejado e o registro do que já foi feito, ligados aos objetivos de longo prazo.

**Princípio:** menos, porém melhor. Cada versão tem escopo fechado e critérios de pronto. Ideias novas entram na seção [Backlog](#backlog) e só sobem para uma versão quando atendem a uma necessidade real de uso.

**Prazo:** 05/12/2026. Mínimo obrigatório: v2.0. Versões seguintes são bônus.

| Versão | Tema | Status |
| --- | --- | --- |
| v1.0 | Tarefas e sequência | ✅ Entregue |
| v1.1 | Agendamento e regra de dia feito | ✅ Entregue |
| v1.2 | Objetivos, horários e modo escuro | ✅ Entregue |
| v1.3 | Tarefas, progresso e histórico | ✅ Entregue |
| v2.0 | Conta e sincronização | ✅ Entregue |
| v2.1 | Offline e lembretes com o app fechado | ✅ Entregue |
| v2.2 | Apps para desktop e celular | ⏳ Próxima |
| v2.3 | Pomodoro | Planejada |
| v2.4 | Escrita e galeria | Planejada |
| v2.5 | Agenda | Planejada |
| v3.0 | Integrações | Planejada |

---

## v1.0 — Tarefas e sequência ✅

- Criar, editar e remover tarefas.
- Tipos: **normal** (permanece até ser concluída) e **recorrente** (volta desmarcada no dia seguinte).
- Medidor de sequência: meta inicial de 3 dias, seguida de ciclos de 7 dias repetidos indefinidamente. Desde a v1.3 os 3 dias iniciais contam para o primeiro ciclo (ciclos fecham nos dias 7, 14, 21…).
- Falhar um dia zera a sequência.
- Dados salvos no `localStorage`.
- Deploy na Vercel com domínio próprio.

## v1.1 — Agendamento e regra de dia feito ✅

- **Periódica:** aparece apenas nos dias da semana selecionados.
- **Intervalo:** aparece a cada X dias (2 a 30) a partir de uma data inicial.
- **Agendada:** aparece a partir de uma data e se comporta como normal.
- **Prioritária:** marcação que define quais tarefas decidem se o dia conta.
- **Regra de dia feito:**
  - dia com prioritárias aplicáveis → todas concluídas;
  - dia sem prioritárias → ao menos uma tarefa concluída;
  - caso contrário → a sequência zera.
- Avaliação retroativa dos dias em que o app não foi aberto.
- Registro da data de conclusão de cada tarefa.
- Migração dos dados da v1.0 sem perda.
- PWA: manifesto, ícones e convite de instalação.
- 45 testes automatizados.

---

## v1.2 — Objetivos, horários e modo escuro ✅

- **Objetivos** com título, data de início e data de fim (o fim pode ser estendido); um deles pode ficar em **destaque**.
- Vínculo opcional de tarefas a um objetivo.
- **Progresso do objetivo**: ocorrências concluídas das tarefas vinculadas ÷ ocorrências previstas no período. Concluído quando tudo é feito ou marcado manualmente; não alcançado depois do fim.
- Registro de cada conclusão de tarefa (base para a aba de progresso).
- Mensagem de sucesso com o objetivo em destaque (progresso e tempo restante) ou a frase padrão: *"Fazer o mínimo todos os dias é melhor que fazer muito e não acabar nada."*
- **Horário opcional** em agendadas e periódicas, com aviso por notificação enquanto o app está aberto.
- Abas Hoje / Objetivos.
- **Modo escuro** (alternância manual, preferência salva, padrão do sistema na primeira visita).
- Migração dos dados da v1.1 sem perda.
- Hábitos foram planejados, mas saíram do escopo: duplicavam o papel das tarefas periódicas.

---

## v1.3 — Tarefas, progresso e histórico ✅

- Barra de navegação inferior: **Hoje · Tarefas · Objetivos · Progresso**.
- **Aba Tarefas:** todas as tarefas cadastradas (inclusive agendadas futuras), com tipo, regra de agendamento, horário, prioridade e objetivo; filtro por tipo, busca por texto, editar e remover com confirmação.
- **Aba Progresso:** totais (dias concluídos, sequência atual, melhor sequência, ciclos completos, objetivos concluídos) e **mapa de calor anual** com destaque nos dias que contaram para a sequência.
- **Histórico diário** gravado na virada de cada dia (data, tarefas concluídas, dia feito).
- **Aba Objetivos com histórico:** concluídos e não alcançados saem da lista ativa, com data de encerramento; podem ser reabertos.
- Os 3 dias iniciais passaram a contar para o primeiro ciclo de 7 (ciclos fecham nos dias 7, 14, 21…).
- Funções de agregação puras e testadas; migração dos dados da v1.2 sem perda.
- A frequência das tarefas periódicas (por semana e por mês) ficou para o backlog.

---

## v2.0 — Conta e sincronização ✅

**Objetivo:** transformar o Nexus em um projeto full-stack, com dados sincronizados entre aparelhos.

**Funcionalidades**
- Cadastro, login e logout.
- Dados armazenados em banco de dados no servidor.
- API para tarefas, objetivos e sequência.
- Sincronização entre celular e computador.
- Migração dos dados do `localStorage` para a conta no primeiro login.
- Funcionamento básico offline, com sincronização ao reconectar (desejável).

**Notas técnicas**
- Autenticação com biblioteca consolidada; senhas nunca armazenadas em texto puro.
- Modelagem relacional sugerida: `users`, `tasks`, `task_completions`, `goals`.
- Regras de negócio (agendamento, sequência) continuam em funções puras, reaproveitadas no servidor.
- Cada usuário acessa apenas os próprios dados (verificação em toda rota da API).
- Segredos apenas em variáveis de ambiente.

**Critérios de pronto**
- Mesma conta mostra os mesmos dados no celular e no computador.
- Dados antigos migrados sem perda.
- Testes da API e das regras de acesso.
- README com as decisões técnicas (por que esse banco, esse modelo de autenticação, essa estratégia de sincronização).

---

## v2.1 — Offline e lembretes com o app fechado ✅

**Objetivo:** cumprir o que a v2.0 deixou como desejável. O app abre e funciona sem sinal, e os lembretes de tarefas com horário chegam mesmo com o app fechado.

**Funcionalidades**
- **Offline de verdade:** service worker com cache das páginas de cada idioma e dos arquivos do app; recarregar sem sinal abre o app com os dados do `localStorage`, e a sincronização volta sozinha ao reconectar.
- **Lembretes via push** para tarefas com horário, no fuso de cada aparelho. A v1.2 já avisa enquanto o app está aberto.
- Ativar e desativar os lembretes pela interface, por aparelho; sair da conta cancela a assinatura daquele aparelho.
- Página de privacidade atualizada.

**Notas técnicas**
- Web Push com chaves VAPID; a assinatura de cada aparelho guarda o fuso do usuário, porque os horários das tarefas são locais.
- Disparo por cron a cada minuto chamando `/api/push/dispatch`, protegido por `CRON_SECRET`. Na web será usado o **cron-job.org**: o cron da Vercel no plano Hobby roda no máximo 1x/dia e o agendamento do GitHub Actions tem intervalo mínimo de 5 min e atrasos frequentes (serve, no máximo, como reserva).
- O despachante tolera atrasos de até 5 min e nunca envia o mesmo lembrete duas vezes, então mais de uma fonte de cron pode chamá-lo sem conflito.
- A resposta do despachante é mínima (`{ sent, failed, removed }`), sem dados de tarefas, porque fica visível no painel do serviço de cron.
- iOS só recebe push com o PWA instalado na tela inicial (16.4+).
- A página de privacidade deve citar que as assinaturas são guardadas e que a entrega passa pelos serviços de push (Google, Mozilla, Apple, Microsoft), com o conteúdo criptografado.
- O cache do service worker é versionado por deploy, para nunca servir uma página de um build antigo junto com dados mais novos.
- Páginas: rede primeiro; o cache só entra quando a rede falha.

**Critérios de pronto**
- Recarregar a página sem sinal, no celular e no computador, abre o app com os dados.
- Lembrete chega com o app fechado no celular e no computador.
- Assinatura e cancelamento pela interface, com aviso claro quando o push não está disponível.
- Testes do service worker, da API de push e do despachante.

---

## v2.2 — Apps para desktop e celular

**Objetivo:** levar o Nexus para fora do navegador, com instaladores baixados direto do site e lembretes que funcionam offline, sem depender de push nem de cron.

**Distribuição:** sem assinatura de código e sem publicação em lojas. Os instaladores ficam no GitHub Releases e são baixados pela página de downloads.

**Funcionalidades**
- **Desktop com Electron** (Windows, macOS e Linux): app na bandeja, início opcional com o computador e lembretes agendados pelo processo principal, com notificação do sistema.
- **Android com Capacitor**, reaproveitando o app web: APK baixado direto, com lembretes de `@capacitor/local-notifications` agendados no próprio aparelho.
- **iPhone e iPad continuam com o PWA**: sem App Store não há como distribuir um app nativo de iOS de forma prática.
- **Página de downloads** no site, que detecta a plataforma do visitante e destaca o instalador certo, com links para as demais, para o PWA e instruções de instalação de cada sistema (avisos de app não reconhecido, permitir APK de fonte externa).
- Mesma conta e sincronização da web em todas as plataformas.

**Notas técnicas**
- Isolar o "como avisar" atrás de uma interface única (ex.: `scheduleReminders(tasks)`), com implementações para web (push), Electron e Capacitor, reaproveitando as regras puras de `src/features/reminders/reminders.ts`.
- A interface vai empacotada no app; rotas de `/api`, proxy de idiomas e next-auth continuam no servidor da Vercel. Avaliar o que o export estático do Next suporta e como o login (credenciais e Google) funciona fora do navegador.
- Web Push não funciona no Electron; no Electron e no Capacitor os lembretes são sempre locais.
- Builds e instaladores gerados por CI (GitHub Actions) e publicados como assets do GitHub Releases, ligados à tag `vX.Y.Z`.
- Sem assinatura, o Windows (SmartScreen) e o macOS (Gatekeeper) avisam que o app não é reconhecido; a página de downloads explica como abrir. Publicar checksums SHA-256 de cada arquivo para conferência.
- Atualização: no Windows, Linux e Android, o app avisa quando há versão nova no GitHub Releases. No macOS, a atualização automática exige assinatura, então lá o app só avisa e leva à página de downloads.

**Critérios de pronto**
- Instaladores para Windows, macOS, Linux e Android baixáveis pela página de downloads, com instruções de instalação.
- Mesma conta mostra os mesmos dados na web, no desktop e no celular.
- Lembrete chega no horário em cada plataforma, inclusive offline nos apps nativos.
- Testes da interface de lembretes e de cada implementação.

---

## v2.3 — Pomodoro

- Cronômetro com foco de 25 min e pausas de 5/15 min (todos ajustáveis).
- Vínculo opcional com uma tarefa.
- Pausar, retomar e encerrar antes do fim.
- Tempo total registrado por tarefa e por objetivo, exibido na aba de progresso.

## v2.4 — Escrita e galeria

- **Aba de escrita privada**, com dois usos:
  - diário do dia (o que foi feito, como foi o dia);
  - artigos (ex.: documentação de desenhos e do processo artístico).
- **Galeria de imagens** (ex.: evolução dos desenhos), com data e descrição.
- Compressão e redimensionamento no navegador antes do envio (ex.: WebP, ~1200 px).
- Cotas por plano: limite no plano gratuito, conta do administrador sem limite.
- Conteúdo visível apenas ao próprio usuário.

## v2.5 — Agenda

- Visões de dia, mês e ano com as atividades planejadas.
- Lembrete do fim do dia (push na web, notificação local nos apps).
- Preferências de notificação por usuário.

---

## v3.0 — Integrações

- **Google Calendar:** sincronizar eventos e tarefas agendadas.
- **Integração com IA via MCP:** servidor MCP do Nexus, conectável a assistentes de IA. O usuário escolhe o que compartilhar (tarefas, progresso, diário, galeria).
- **Análise de padrões do diário:** identificar relações entre hábitos, humor e produtividade, com consentimento explícito.

---

## Backlog

Ideias registradas, sem versão definida:

- Mensagens de sucesso personalizáveis.
- Frequência das tarefas periódicas (por semana e por mês) na aba de progresso.

**Descartadas:** monitoramento de sono por smartwatch.

## Processo por versão

1. Branch `feature/vX.Y` a partir da `main`.
2. Implementação com commits pequenos e descritivos.
3. Testes passando.
4. Pull request com descrição do que mudou e por quê.
5. Merge, atualização da versão no `package.json` e tag `vX.Y.Z` (ex.: `v1.2.0`).
