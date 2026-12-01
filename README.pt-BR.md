# Nexus

[English](README.md) · **Português** · [Español](README.es.md)

**Tarefas do dia e uma sequência que te mantém constante.**

O Nexus é um app de tarefas minimalista, pensado para o celular, com uma ideia central: separar o que é *importante fazer hoje* do resto e transformar a constância em uma sequência de dias. Você marca o que é prioritário, conclui, e o medidor no topo avança: primeiro uma meta de 3 dias, que já conta para o primeiro ciclo de 7, e depois ciclos de 7 dias. As tarefas podem ser ligadas a objetivos com início e fim, que mostram o quanto você avançou.

🔗 **Acesse:** [nexusproductivity.com](https://nexusproductivity.com) · 🗺️ [Roadmap](docs/ROADMAP.md) · 💛 [Apoie o projeto](https://nexusproductivity.com/apoiar)

<p align="center">
  <img src="docs/screenshots-app-pt.png" alt="As quatro abas do app: Hoje com o medidor de sequência e as tarefas do dia; Tarefas com busca e filtros; Objetivos com progresso e histórico; Progresso com totais e mapa de calor do último ano" width="100%" />
</p>

> **Novo na v2.0:** conta opcional com e-mail e senha ou Google, sincronização entre celular e computador (inclusive depois de usar offline), app em português, inglês e espanhol, configurações, página de status e página de apoio.

## Funcionalidades

### Tarefas
- **Quatro formas de agendar**
  - **Normal:** fica na lista até ser concluída.
  - **Periódica por dias da semana:** aparece só nos dias escolhidos (ex.: seg, qua, sex) e volta desmarcada no próximo dia em que se aplica.
  - **Periódica a cada X dias:** aparece a cada 2 a 30 dias a partir de uma data de início.
  - **Agendada:** aparece a partir de uma data e, se passar do dia sem ser concluída, fica **atrasada**.
- **Horário opcional** em agendadas e periódicas, com notificação no horário (enquanto o app está aberto).
- **Prioridade:** as prioritárias decidem se o dia conta para a sequência.
- **Aba Tarefas:** todas as tarefas, inclusive as futuras, com busca, filtro por tipo, arrastar para reordenar, editar e remover.

### Sequência e objetivos
- **Sequência diária:** meta inicial de 3 dias que já conta para o primeiro ciclo de 7; os ciclos fecham a cada 7 dias seguidos (7, 14, 21…).
- **Objetivos** com data de início e de fim, um deles em destaque. Tarefas vinculadas fazem o progresso avançar. Concluídos e não alcançados vão para o histórico e podem ser reabertos.
- **Aba Progresso:** sequência atual e recorde, ciclos, dias concluídos, objetivos concluídos e mapa de calor do último ano.
- **Funciona sem abrir todo dia:** ao abrir, todos os dias desde a última visita são avaliados.

### Conta e sincronização
- **Conta opcional:** sem conta, tudo fica só no navegador. Com conta, os dados vão para o servidor e aparecem em todos os aparelhos.
- **Entrar com e-mail e senha ou com o Google**, com medidor de força da senha. Dá para conectar e desconectar o Google em Configurações.
- **Sincronização automática** ao abrir, ao voltar para o app e ao reconectar. Alterações feitas offline são **mescladas** com as de outros aparelhos, e o app avisa quando o mesmo item foi alterado nos dois.
- **Primeiro login:** os dados que já estavam no aparelho viram os dados da conta (ou o app pergunta quais manter, se os dois lados tiverem dados).

### Configurações e mais
- **Configurações:** nome, login com Google, sair, tema claro ou escuro, idioma, privacidade e termos, e exclusão da conta (com todos os dados).
- **Backup:** exporte tudo para um arquivo `.json` e importe de volta, com validação e um resumo antes de substituir qualquer coisa.
- **Três idiomas:** português, inglês e espanhol, com endereços traduzidos (`/configuracoes`, `/settings`, `/configuracion`).
- **Página de status** com a saúde do servidor e do banco.
- **PWA:** pode ser instalado na tela inicial do celular. **Modo escuro** segue o sistema até você escolher.
- **Privado por padrão:** sem anúncios, analytics ou rastreamento. Os únicos cookies são o de idioma e os de sessão do login.

<p align="center">
  <img src="docs/screenshots-account-pt.png" alt="Tela de login com e-mail, senha e Google; Configurações com conta, login com Google, sessão e aparência; página Apoie o Nexus; e a aba Hoje no modo escuro" width="100%" />
</p>

## Regra do "dia feito"

A sequência é avaliada dia a dia, sempre na **data local** do usuário. Para cada dia:

1. **O dia tem tarefas prioritárias que se aplicam a ele?**
   - **Sim** → o dia só conta quando **todas** essas prioritárias forem concluídas naquele dia. As não prioritárias não ajudam nem atrapalham.
   - **Não** → o dia conta se **pelo menos uma tarefa** (de qualquer tipo) for concluída.
2. **Se o dia não contou** (inclusive um dia sem nenhuma tarefa concluída) → a sequência **zera** e o medidor volta para 0/3.

Quando uma prioritária "se aplica" a um dia:

| Tipo | Se aplica ao dia quando… |
| --- | --- |
| Normal | sempre, enquanto não for concluída (pesa todo dia até ser feita) |
| Periódica (dias da semana) | o dia da semana está entre os escolhidos |
| Periódica (a cada X dias) | o dia cai no calendário fixo: início, início + X, início + 2X… |
| Agendada | a partir da data, inclusive enquanto estiver atrasada |

Detalhes que valem lembrar:

- **Dias sem abrir o app:** ao abrir, cada dia desde a última avaliação passa pela regra. Como nada foi concluído nos dias em que o app ficou fechado, esses dias zeram a sequência.
- **Periódica a cada X dias que não foi feita** não fica esperando: some, o dia zera (se for prioritária) e ela volta na próxima data do calendário.
- **Normais e agendadas concluídas** ficam riscadas até o fim do dia e saem na virada. Periódicas nunca são removidas, só voltam desmarcadas.
- **Hoje entra na prévia:** se o dia de hoje já está garantido, o medidor já mostra isso, mas o dia só é confirmado na virada.

As regras estão em funções puras e testadas: [`streak.ts`](src/features/progress/streak.ts) (`dayStatus` e `rollover`) e [`schedule.ts`](src/features/tasks/schedule.ts) (`appliesOn`).

## Stack

| | |
| --- | --- |
| **App** | [Next.js 16](https://nextjs.org) (App Router, Cache Components) · [React 19](https://react.dev) · [TypeScript](https://www.typescriptlang.org) · [Tailwind CSS 4](https://tailwindcss.com) |
| **Dados** | `localStorage` no aparelho · [MySQL](https://www.mysql.com) + [Prisma 7](https://www.prisma.io) no servidor |
| **Login** | [Auth.js v5](https://authjs.dev) (JWT, Google e e-mail/senha) · bcrypt · [zod](https://zod.dev) |
| **Interface** | [dnd-kit](https://dndkit.com) para arrastar e reordenar |
| **Qualidade** | `node:test` rodando TypeScript direto no Node (250 testes) · ESLint · [Husky](https://typicode.github.io/husky) + [lint-staged](https://github.com/lint-staged/lint-staged) (lint, tipos e testes a cada commit) |

## Rodando localmente

Requer Node.js 24+ e [pnpm](https://pnpm.io).

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

Sem banco configurado, o app funciona normalmente no modo sem conta. Para usar conta e sincronização, copie `.env.example` para `.env.local` e preencha:

| Variável | Uso |
| --- | --- |
| `DATABASE_URL` | `mysql://USUARIO:SENHA@HOST:3306/BANCO` (caracteres especiais da senha codificados em URL) |
| `DATABASE_POOL_LIMIT` | conexões por instância (padrão 3) |
| `DATABASE_SSL` | `true` para exigir TLS com certificado válido |
| `AUTH_SECRET` | segredo dos JWTs: `pnpm dlx auth secret` ou `openssl rand -base64 33` |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | cliente OAuth do Google Cloud Console |
| `AUTH_TRUST_HOST` | `true` fora da Vercel (na Vercel é detectado sozinho) |
| `SITE_URL` | endereço público (ex.: `https://nexusproductivity.com`), usado em links absolutos, sitemap e Open Graph |
| `NEXT_PUBLIC_CONTACT_EMAIL` | e-mail de contato das páginas de privacidade e termos |
| `NEXT_PUBLIC_DONATION_URL` | link de doação (só `https`) da página de apoio; sem ele, o botão não aparece |

No Google Cloud Console, cadastre as URIs de redirecionamento `http://localhost:3000/api/auth/callback/google` e `https://SEU-DOMINIO/api/auth/callback/google`.

```bash
pnpm db:deploy  # aplica as migrações no banco (ou pnpm db:migrate em desenvolvimento)
pnpm test       # testes
pnpm lint       # ESLint
pnpm build      # build de produção
```

Na Vercel, configure as mesmas variáveis e rode `pnpm db:deploy` no banco de produção antes do primeiro deploy e a cada migração nova.

## Decisões técnicas

### Banco: MySQL + Prisma
Os dados são relacionais (usuário → tarefas, objetivos, conclusões, histórico) e cabem bem num MySQL gerenciado, fácil de achar em hospedagens externas. O Prisma dá schema versionado (`prisma/schema.prisma`), migrações em SQL e tipos gerados. Na versão 7 ele usa *driver adapter*, aqui o `@prisma/adapter-mariadb`.

- **Serverless na Vercel:** cada instância mantém **um único** `PrismaClient` em `globalThis` ([`client.ts`](src/server/db/client.ts)), com pool pequeno (3 conexões, ociosas fechadas após 60 s), porque muitas instâncias sobem ao mesmo tempo e os planos de MySQL limitam conexões.
- **IDs UUID** em todas as tabelas. Tarefas e objetivos recebem o id no próprio aparelho (`crypto.randomUUID()`), porque o app funciona offline; ids antigos são convertidos na primeira sincronização. Em `tasks` e `goals` a chave é `(user_id, id)`, então um usuário nunca colide com outro.
- **Uma linha por usuário** guarda a sequência, as preferências e a `revision`, o que deixa a checagem de conflito numa única linha. Toda tabela tem `user_id` com `ON DELETE CASCADE`.

### Autenticação: Auth.js v5
- **Sessão em JWT** num cookie httpOnly: o login por credenciais exige isso, e nenhuma consulta ao banco é feita só para ler a sessão.
- **E-mail e senha:** senha guardada só como hash **bcrypt** (custo 12), de 8 caracteres a 72 bytes; e-mail normalizado.
- **Google:** o `PrismaAdapter` cria o usuário e o vínculo em `accounts` no primeiro login.
- **Contas não se ligam sozinhas pelo e-mail:** isso evita que alguém cadastre o e-mail de outra pessoa e tome a conta dela quando ela entrar com o Google. Para usar os dois, a pessoa entra com senha e toca em **Conectar com Google** em Configurações. Desconectar só é permitido se a conta tiver senha, para ninguém ficar sem forma de entrar.
- **Nome da conta:** ao alterar, a sessão é atualizada e o callback `jwt` relê o nome do banco, sem confiar no valor enviado pelo navegador.

### Sincronização: snapshot + revisão + mesclagem
O `localStorage` continua sendo a fonte local (é o que permite usar offline), e o app envia o **estado inteiro**:

1. `PUT /api/state` manda `{ state, baseRevision }`. Numa transação, o servidor faz `UPDATE … WHERE revision = baseRevision` (o que trava a linha), substitui as linhas do usuário e devolve a revisão nova.
2. Se outro aparelho gravou antes, a resposta é **409** com o estado do servidor.
3. Se este aparelho tem alterações não enviadas, o cliente faz uma **mesclagem de três vias** ([`merge.ts`](src/features/sync/merge.ts)) entre a última versão sincronizada, a deste aparelho e a do servidor:
   - o que mudou de um lado só vale; itens novos dos dois lados entram; o que foi apagado de um lado sem mudar do outro sai;
   - conclusões e histórico são combinados item a item;
   - **divergência** (o mesmo item alterado nos dois aparelhos): fica a versão da conta e o app avisa quantos itens divergiram.
4. No **primeiro login**, se a conta está vazia, os dados do aparelho são enviados; se os dois lados têm dados, o app pergunta quais manter.

Tudo que chega passa pela mesma validação do `localStorage` (`validateState`), além de checagem de UUIDs, ids repetidos e limites de tamanho (corpo de até 4 MB, 1000 tarefas, 200 objetivos, 50 000 conclusões).

### Segurança e privacidade
- Toda rota da API pega o `userId` **só da sessão** e toda consulta usa `where: { userId }`. Um `userId` no corpo é ignorado.
- Os handlers recebem as dependências por injeção e são testados com repositórios em memória: sem sessão, um usuário tentando ler ou alterar dados de outro, conflito de revisão, payload inválido.
- Excluir a conta exige digitar a palavra de confirmação, conferida também no servidor, e apaga tudo em cascata.
- Cabeçalhos `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy` e `Permissions-Policy`; sem `X-Powered-By`.
- Só cookies estritamente necessários (idioma e sessão), por isso não há banner de consentimento.

### Idiomas e endereços
O endereço não tem prefixo de idioma, só o nome da página traduzido. O idioma vem do cookie `NEXUS_LOCALE` (escolhido em Configurações), depois do `Accept-Language` do navegador e, sem correspondência, inglês.

| Página | en | pt | es |
| --- | --- | --- | --- |
| Início | `/` | `/` | `/` |
| Entrar | `/login` | `/entrar` | `/acceder` |
| Configurações | `/settings` | `/configuracoes` | `/configuracion` |
| Privacidade | `/privacy` | `/privacidade` | `/privacidad` |
| Termos | `/terms` | `/termos` | `/terminos` |
| Status | `/status` | `/status` | `/estado` |
| Apoiar | `/support` | `/apoiar` | `/apoyar` |

- O [`proxy.ts`](src/proxy.ts) reescreve o endereço para `src/app/[lang]/<pasta em inglês>`, cujas três versões são geradas de forma estática.
- O nome de página de outro idioma redireciona para o do visitante; endereços antigos com prefixo (`/pt/privacidade`) redirecionam sem ele e gravam o idioma.
- Na Vercel é seguro servir três idiomas no mesmo endereço, porque o proxy roda antes do cache. Atrás de outro CDN seria preciso `Vary: Cookie, Accept-Language`.
- O proxy ignora caminhos com ponto no próprio código, não no `matcher`, porque o Next remove a barra invertida de `\.` no `matcher`.

### SEO e compartilhamento
- `robots.txt` bloqueia `/api/` e `/og/`; o `sitemap.xml` lista só as páginas públicas, com as versões de cada idioma.
- Login, Configurações e Status têm `noindex`; a API responde com `X-Robots-Tag: noindex`.
- Toda página tem `canonical`, `hreflang`, Open Graph e Twitter Card, com uma imagem 1200×630 por idioma gerada em [`og/[lang]/route.tsx`](src/app/og/[lang]/route.tsx).

## API

| Método e rota | O que faz | Respostas |
| --- | --- | --- |
| `POST /api/register` | cria conta com `{ name?, email, password }` | 201, 400, 409 (e-mail já cadastrado) |
| `GET /api/state` | estado e revisão da conta | 200, 401 |
| `PUT /api/state` | grava `{ state, baseRevision }` | 200, 400, 401, 409 (outro aparelho gravou antes), 413 |
| `GET /api/account` | se a conta tem senha e Google | 200, 401 |
| `PATCH /api/account` | altera o nome | 200, 400, 401 |
| `DELETE /api/account` | exclui a conta com `{ confirm: "EXCLUIR" }` | 204, 400, 401 |
| `DELETE /api/account/google` | desconecta o Google | 204, 401, 409 (conta sem senha) |
| `GET /api/health` | saúde do banco e do login, sem expor detalhes | 200, 503 |
| `/api/auth/*` | rotas do Auth.js (login, callback do Google, sessão) | — |

## Estrutura

```
public/sw.js          # service worker mínimo para as notificações
prisma/               # schema e migrações do banco
src/
├── app/              # só rotas: páginas em [lang]/, API, imagens OG, manifest e ícones
├── proxy.ts          # idioma e endereços traduzidos
├── features/         # cada funcionalidade com suas regras puras, testes e componentes
│   ├── home/         # tela principal (aba Hoje e navegação entre abas)
│   ├── tasks/        # tarefas, agendamento, ordenação e formulários
│   ├── goals/        # objetivos, progresso, histórico e mensagem de sucesso
│   ├── progress/     # sequência, totais e mapa de calor
│   ├── reminders/    # quais tarefas avisar e quando
│   ├── sync/         # sincronização e mesclagem com a conta
│   ├── account/      # login, cadastro, configurações e exclusão de conta
│   ├── legal/        # privacidade e termos
│   ├── status/       # página de status
│   └── support/      # apoio ao desenvolvedor
├── i18n/             # idiomas, dicionários, endereços traduzidos e SEO
├── server/           # só roda no servidor
│   ├── auth/         # Auth.js, credenciais e hash de senha
│   ├── db/           # Prisma Client, repositórios e conversão estado ↔ linhas
│   └── api/          # handlers das rotas
└── shared/
    ├── lib/          # datas, tipos, ids, tema, viewport e localStorage
    └── ui/           # componentes base, ícones, ilustrações e providers
```

As regras de negócio ficam em arquivos `.ts` puros, ao lado dos componentes de cada funcionalidade, e usam imports relativos para rodar direto no `node --test`. Os componentes usam o alias `@/` para importar de outras áreas.

## Apoie o projeto

O Nexus é gratuito, sem anúncios, e feito por um desenvolvedor independente. Se ele te ajuda, você pode apoiar em [nexusproductivity.com/apoiar](https://nexusproductivity.com/apoiar). 💛
