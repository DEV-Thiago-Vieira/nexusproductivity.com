# Nexus

**Tarefas do dia e uma sequência que te mantém constante.**

O Nexus é um app de tarefas minimalista, pensado para o celular, com uma ideia central: separar o que é *importante fazer hoje* do resto, e transformar a constância em uma sequência de dias. Você marca o que é prioritário, conclui, e o medidor no topo avança — primeiro uma meta de 3 dias, que já conta para o primeiro ciclo de 7, e depois ciclos de 7 dias. As tarefas podem ser ligadas a objetivos com início e fim, que mostram o quanto você avançou.

🔗 **Acesse:** [nexusproductivity.com](https://nexusproductivity.com)

<p align="center">
  <img src="docs/screenshot.png" alt="Aba Hoje: medidor de sequência no topo, tarefas periódicas, agendadas e normais do dia, uma concluída riscada, campo de nova tarefa e barra de navegação inferior" width="240" />
  <img src="docs/screenshot-tasks.png" alt="Aba Tarefas: busca, filtros por tipo e lista de todas as tarefas com a regra resumida, como dias da semana com horário, a cada 3 dias, data futura e até concluir" width="240" />
</p>
<p align="center">
  <img src="docs/screenshot-goals.png" alt="Aba Objetivos: objetivo em destaque com barra de progresso e prazo, outro objetivo ativo e o histórico com um objetivo concluído e um não alcançado" width="240" />
  <img src="docs/screenshot-progress.png" alt="Aba Progresso: totais de sequência, ciclos, dias e objetivos concluídos, e mapa de calor do último ano com os dias que contaram para a sequência em vermelho" width="240" />
</p>

## Funcionalidades

- **Quatro formas de agendar uma tarefa**
  - **Normal:** fica na lista até ser concluída.
  - **Periódica por dias da semana:** aparece só nos dias escolhidos (ex.: seg, qua, sex), a partir de uma data opcional (por padrão, o dia da criação), e volta desmarcada no próximo dia em que se aplica.
  - **Periódica a cada X dias:** aparece a cada 2 a 30 dias a partir de uma data de início.
  - **Agendada:** aparece a partir de uma data e, se passar do dia sem ser concluída, é marcada como **atrasada**.
- **Horário opcional** em agendadas e periódicas: a tarefa aparece desde o início do dia e o app avisa no horário com uma notificação (enquanto estiver aberto).
- **Prioridade:** qualquer tarefa pode ser prioritária. São as prioritárias que decidem se o dia conta para a sequência (veja a regra abaixo).
- **Sequência diária:** meta inicial de 3 dias que já conta para o primeiro ciclo de 7 (ao chegar a 3/3, o medidor segue em 3/7); os ciclos fecham a cada 7 dias seguidos (7, 14, 21…). Há estatísticas de sequência atual, recorde, ciclos completos e dias concluídos.
- **Objetivos:** com data de início e de fim, um deles em destaque. Tarefas vinculadas fazem o progresso avançar quando são concluídas nos dias previstos; o objetivo em destaque aparece na mensagem de "Tudo concluído por hoje!".
- **Aba Tarefas:** todas as tarefas cadastradas, inclusive as agendadas para o futuro, com a regra e o horário resumidos, a prioridade e o objetivo. Filtro por tipo, busca, arrastar para reordenar, editar e remover.
- **Aba Objetivos:** objetivos ativos e o histórico dos concluídos e não alcançados, que podem ser reabertos. Ao encerrar, o resultado fica guardado e as tarefas são desvinculadas; ao reabrir, voltam a ser vinculadas.
- **Aba Progresso:** totais (dias concluídos, sequência atual e melhor, ciclos, objetivos concluídos) e mapa de calor do último ano.
- **Funciona sem abrir todo dia:** ao abrir o app, todos os dias desde a última visita são avaliados.
- **Organização:** barra de navegação inferior (Hoje · Tarefas · Objetivos · Progresso), listas separadas (Periódicas, Agendadas, Normais), arrastar para reordenar, editar, ocultar concluídas.
- **Modo escuro:** segue o tema do sistema até você escolher um.
- **PWA:** pode ser instalado na tela inicial do celular.
- **Privado por padrão:** tudo fica no `localStorage` do navegador. Sem conta, sem servidor, sem rastreamento.

## Regra do "dia feito"

A sequência é avaliada dia a dia, sempre na **data local** do usuário. Para cada dia:

1. **O dia tem tarefas prioritárias que se aplicam a ele?**
   - **Sim** → o dia só conta quando **todas** essas prioritárias forem concluídas naquele dia. As tarefas não prioritárias não ajudam nem atrapalham.
   - **Não** → o dia conta se **pelo menos uma tarefa** (de qualquer tipo) for concluída naquele dia.
2. **Se o dia não contou** (inclusive um dia sem nenhuma tarefa concluída) → a sequência **zera** e o medidor volta para 0/3.

Quando uma prioritária "se aplica" a um dia:

| Tipo | Se aplica ao dia quando… |
| --- | --- |
| Normal | sempre, enquanto não for concluída (pesa todo dia até ser feita) |
| Periódica (dias da semana) | o dia da semana está entre os escolhidos |
| Periódica (a cada X dias) | o dia cai no calendário fixo: início, início + X, início + 2X… |
| Agendada | a partir da data — inclusive enquanto estiver atrasada |

Detalhes que valem lembrar:

- **Dias sem abrir o app:** ao abrir, cada dia desde a última avaliação passa pela regra. Como nada foi concluído nos dias em que o app ficou fechado, esses dias zeram a sequência.
- **Periódica a cada X dias que não foi feita** não fica esperando: ela some, o dia zera (se for prioritária) e ela volta na próxima data do calendário.
- **Normais e agendadas concluídas** continuam riscadas até o fim do dia e são removidas na virada. Periódicas nunca são removidas, apenas voltam desmarcadas.
- **Hoje entra na prévia:** se o dia de hoje já está garantido, o medidor e a mensagem "Sequência garantida hoje" já mostram isso, mas o dia só é confirmado na virada.

A regra está em funções puras em [`src/lib/streak.ts`](src/lib/streak.ts) (`dayStatus` e `rollover`) e [`src/lib/schedule.ts`](src/lib/schedule.ts) (`appliesOn`), cobertas por testes.

## Stack

- [Next.js 16](https://nextjs.org) (App Router) + [React 19](https://react.dev)
- [TypeScript](https://www.typescriptlang.org)
- [Tailwind CSS 4](https://tailwindcss.com)
- [dnd-kit](https://dndkit.com) para arrastar e reordenar
- `node:test` para testes, rodando TypeScript direto no Node
- ESLint, [Husky](https://typicode.github.io/husky) e [lint-staged](https://github.com/lint-staged/lint-staged): cada commit passa por lint, checagem de tipos e testes

## Rodando localmente

Requer Node.js 24+ e [pnpm](https://pnpm.io).

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

Outros comandos:

```bash
pnpm test       # testes (node --test)
pnpm lint       # ESLint
pnpm build      # build de produção
```

## Estrutura

```
public/
└── sw.js           # service worker mínimo para as notificações
src/
├── app/            # rotas, layout, manifest e ícones do PWA
├── components/     # interface (abas, listas, formulários, objetivos, mapa de calor…)
└── lib/            # regras puras e testadas
    ├── dates.ts      # datas e horários no fuso local
    ├── schedule.ts   # em que dias cada tarefa aparece
    ├── streak.ts     # regra do dia feito e sequência
    ├── tasks.ts      # criar, editar, concluir, reordenar
    ├── goals.ts      # objetivos, progresso, histórico e mensagem de sucesso
    ├── progress.ts   # totais e mapa de calor da aba de progresso
    ├── reminders.ts  # quais tarefas avisar e quando
    ├── theme.ts      # tema claro/escuro
    └── storage.ts    # leitura, validação e migração do localStorage
```
