# Nexus

[English](README.md) · [Português](README.pt-BR.md) · **Español**

**Las tareas del día y una racha que te mantiene constante.**

Nexus es una app de tareas minimalista, pensada para el móvil, con una idea central: separar lo que es *importante hacer hoy* del resto y convertir la constancia en una racha de días. Marcas lo que es prioritario, lo completas, y el medidor de arriba avanza: primero una meta de 3 días, que ya cuenta para el primer ciclo de 7, y después ciclos de 7 días. Las tareas se pueden vincular a objetivos con fecha de inicio y de fin, que muestran cuánto has avanzado.

🔗 **Abre la app:** [nexusproductivity.com](https://nexusproductivity.com) · 🗺️ [Roadmap](docs/ROADMAP.md) · 💛 [Apoya el proyecto](https://nexusproductivity.com/apoyar)

<p align="center">
  <img src="docs/screenshots-app-es.png" alt="Las cuatro pestañas de la app: Hoy con el medidor de racha y las tareas del día; Tareas con búsqueda y filtros; Objetivos con progreso e historial; Progreso con totales y mapa de calor del último año" width="100%" />
</p>

> **Novedades de la v2.0:** cuenta opcional con correo y contraseña o Google, sincronización entre el móvil y el ordenador (incluso después de usarla sin conexión), app en español, inglés y portugués, configuración, página de estado y página de apoyo.

## Funcionalidades

### Tareas
- **Cuatro formas de programar una tarea**
  - **Normal:** se queda en la lista hasta completarla.
  - **Semanal:** aparece solo los días elegidos (p. ej., lun, mié, vie) y vuelve desmarcada el siguiente día en que aplica.
  - **Cada X días:** aparece cada 2 a 30 días a partir de una fecha de inicio.
  - **Programada:** aparece a partir de una fecha y, si pasa el día sin completarla, queda **atrasada**.
- **Hora opcional** en programadas y periódicas, con notificación a esa hora (mientras la app está abierta).
- **Prioridad:** las prioritarias deciden si el día cuenta para la racha.
- **Pestaña Tareas:** todas las tareas, incluidas las futuras, con búsqueda, filtro por tipo, arrastrar para reordenar, editar y eliminar.

### Racha y objetivos
- **Racha diaria:** una primera meta de 3 días que ya cuenta para el primer ciclo de 7; los ciclos se cierran cada 7 días seguidos (7, 14, 21…).
- **Objetivos** con fecha de inicio y de fin, uno de ellos destacado. Las tareas vinculadas hacen avanzar el progreso. Los completados y los no alcanzados pasan al historial y se pueden reabrir.
- **Pestaña Progreso:** racha actual y mejor racha, ciclos, días completados, objetivos completados y mapa de calor del último año.
- **Funciona sin abrirla todos los días:** al abrirla, se evalúan todos los días desde la última visita.

### Cuenta y sincronización
- **Cuenta opcional:** sin cuenta, todo se queda en el navegador. Con cuenta, los datos van al servidor y aparecen en todos los dispositivos.
- **Accede con correo y contraseña o con Google**, con medidor de seguridad de la contraseña. Google se puede conectar y desconectar en Configuración.
- **Sincronización automática** al abrir la app, al volver a ella y al reconectar. Los cambios hechos sin conexión se **combinan** con los de otros dispositivos, y la app avisa cuando el mismo elemento se cambió en los dos.
- **Primer acceso:** los datos que ya estaban en el dispositivo pasan a ser los de la cuenta (o la app pregunta cuáles conservar, si los dos lados tienen datos).

### Configuración y más
- **Configuración:** nombre, acceso con Google, cerrar sesión, tema claro u oscuro, idioma, privacidad y términos, y eliminación de la cuenta (con todos sus datos).
- **Copia de seguridad:** exporta todo a un archivo `.json` e impórtalo de nuevo, con validación y un resumen antes de reemplazar nada.
- **Tres idiomas:** español, inglés y portugués, con direcciones traducidas (`/configuracion`, `/settings`, `/configuracoes`).
- **Página de estado** con la salud del servidor y de la base de datos.
- **PWA:** se puede instalar en la pantalla de inicio del móvil. El **modo oscuro** sigue al sistema hasta que eliges uno.
- **Privada por defecto:** sin anuncios, analytics ni seguimiento. Las únicas cookies son la de idioma y las de la sesión de acceso.

<p align="center">
  <img src="docs/screenshots-account-es.png" alt="Pantalla de acceso con correo, contraseña y Google; Configuración con cuenta, acceso con Google, sesión y apariencia; página Apoya Nexus; y la pestaña Hoy en modo oscuro" width="100%" />
</p>

## La regla del "día hecho"

La racha se evalúa día a día, siempre según la **fecha local** del usuario. Para cada día:

1. **¿El día tiene tareas prioritarias que aplican a él?**
   - **Sí** → el día solo cuenta cuando **todas** esas prioritarias se completan ese día. Las no prioritarias ni ayudan ni perjudican.
   - **No** → el día cuenta si se completa **al menos una tarea** (de cualquier tipo).
2. **Si el día no contó** (incluido un día sin ninguna tarea completada) → la racha **se reinicia** y el medidor vuelve a 0/3.

Cuándo una prioritaria "aplica" a un día:

| Tipo | Aplica al día cuando… |
| --- | --- |
| Normal | siempre, mientras no se complete (pesa cada día hasta hacerla) |
| Semanal | el día de la semana está entre los elegidos |
| Cada X días | el día cae en el calendario fijo: inicio, inicio + X, inicio + 2X… |
| Programada | a partir de su fecha, incluso mientras está atrasada |

Detalles que conviene saber:

- **Días sin abrir la app:** al abrirla, cada día desde la última evaluación pasa por la regla. Como no se completó nada los días en que la app estuvo cerrada, esos días reinician la racha.
- **Una tarea de cada X días que no se hizo** no se queda esperando: desaparece, el día se reinicia (si es prioritaria) y vuelve en la siguiente fecha del calendario.
- **Las normales y programadas completadas** quedan tachadas hasta el final del día y salen a medianoche. Las periódicas nunca se eliminan, solo vuelven desmarcadas.
- **Hoy entra en la vista previa:** si el día de hoy ya está asegurado, el medidor lo muestra, pero el día solo se confirma a medianoche.

Las reglas están en funciones puras y probadas: [`streak.ts`](src/features/progress/streak.ts) (`dayStatus` y `rollover`) y [`schedule.ts`](src/features/tasks/schedule.ts) (`appliesOn`).

## Stack

| | |
| --- | --- |
| **App** | [Next.js 16](https://nextjs.org) (App Router, Cache Components) · [React 19](https://react.dev) · [TypeScript](https://www.typescriptlang.org) · [Tailwind CSS 4](https://tailwindcss.com) |
| **Datos** | `localStorage` en el dispositivo · [MySQL](https://www.mysql.com) + [Prisma 7](https://www.prisma.io) en el servidor |
| **Acceso** | [Auth.js v5](https://authjs.dev) (JWT, Google y correo/contraseña) · bcrypt · [zod](https://zod.dev) |
| **Interfaz** | [dnd-kit](https://dndkit.com) para arrastrar y reordenar |
| **Calidad** | `node:test` ejecutando TypeScript directamente en Node (250 pruebas) · ESLint · [Husky](https://typicode.github.io/husky) + [lint-staged](https://github.com/lint-staged/lint-staged) (lint, tipos y pruebas en cada commit) |

## Ejecución local

Requiere Node.js 24+ y [pnpm](https://pnpm.io).

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

Sin base de datos, la app funciona normalmente en el modo sin cuenta. Para usar cuenta y sincronización, copia `.env.example` a `.env.local` y complétalo:

| Variable | Uso |
| --- | --- |
| `DATABASE_URL` | `mysql://USUARIO:CONTRASEÑA@HOST:3306/BASE` (caracteres especiales de la contraseña codificados en URL) |
| `DATABASE_POOL_LIMIT` | conexiones por instancia (por defecto 3) |
| `DATABASE_SSL` | `true` para exigir TLS con certificado válido |
| `AUTH_SECRET` | secreto de los JWT: `pnpm dlx auth secret` u `openssl rand -base64 33` |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | cliente OAuth de Google Cloud Console |
| `AUTH_TRUST_HOST` | `true` fuera de Vercel (en Vercel se detecta solo) |
| `SITE_URL` | dirección pública (p. ej., `https://nexusproductivity.com`), usada en enlaces absolutos, sitemap y Open Graph |
| `NEXT_PUBLIC_CONTACT_EMAIL` | correo de contacto de las páginas de privacidad y términos |
| `NEXT_PUBLIC_DONATION_URL` | enlace de donación (solo `https`) de la página de apoyo; sin él, el botón no aparece |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | par de claves de Web Push: `pnpm exec web-push generate-vapid-keys`. Sin ellas, los recordatorios push quedan desactivados y las rutas de push responden 503 |
| `VAPID_SUBJECT` | contacto del remitente que exigen los servicios de push (`mailto:...` o `https://...`) |
| `CRON_SECRET` | secreto que el programador envía en `Authorization: Bearer ...` a `/api/push/dispatch` (`openssl rand -base64 33`) |

En Google Cloud Console, añade las URI de redirección `http://localhost:3000/api/auth/callback/google` y `https://TU-DOMINIO/api/auth/callback/google`.

```bash
pnpm db:deploy  # aplica las migraciones en la base de datos (o pnpm db:migrate en desarrollo)
pnpm test       # pruebas
pnpm lint       # ESLint
pnpm build      # build de producción
```

En Vercel, configura las mismas variables y ejecuta `pnpm db:deploy` contra la base de producción antes del primer deploy y en cada migración nueva.

## Decisiones técnicas

### Base de datos: MySQL + Prisma
Los datos son relacionales (usuario → tareas, objetivos, completados, historial) y encajan bien en un MySQL gestionado, fácil de encontrar en hostings externos. Prisma ofrece un esquema versionado (`prisma/schema.prisma`), migraciones en SQL y tipos generados. La versión 7 usa *driver adapter*, aquí `@prisma/adapter-mariadb`.

- **Serverless en Vercel:** cada instancia mantiene **un único** `PrismaClient` en `globalThis` ([`client.ts`](src/server/db/client.ts)), con un pool pequeño (3 conexiones, las inactivas se cierran tras 60 s), porque muchas instancias arrancan a la vez y los planes de MySQL limitan las conexiones.
- **IDs UUID** en todas las tablas. Las tareas y los objetivos reciben su id en el propio dispositivo (`crypto.randomUUID()`), porque la app funciona sin conexión; los ids antiguos se convierten en la primera sincronización. En `tasks` y `goals` la clave es `(user_id, id)`, así que un usuario nunca choca con otro.
- **Una fila por usuario** guarda la racha, las preferencias y la `revision`, lo que deja la comprobación de conflictos en una sola fila. Todas las tablas tienen `user_id` con `ON DELETE CASCADE`.

### Autenticación: Auth.js v5
- **Sesión JWT** en una cookie httpOnly: el acceso con credenciales lo exige, y no se hace ninguna consulta a la base solo para leer la sesión.
- **Correo y contraseña:** la contraseña se guarda solo como hash **bcrypt** (coste 12), de 8 caracteres a 72 bytes; el correo se normaliza.
- **Google:** el `PrismaAdapter` crea el usuario y el vínculo en `accounts` en el primer acceso.
- **Las cuentas no se vinculan solas por el correo:** así se evita que alguien registre el correo de otra persona y se quede con su cuenta cuando ella acceda con Google. Para usar los dos, la persona accede con contraseña y toca **Conectar Google** en Configuración. Desconectar solo se permite si la cuenta tiene contraseña, para que nadie se quede sin forma de entrar.
- **Nombre de la cuenta:** al cambiarlo, la sesión se actualiza y el callback `jwt` vuelve a leer el nombre de la base, sin confiar en el valor enviado por el navegador.

### Sincronización: snapshot + revisión + combinación
`localStorage` sigue siendo la fuente local (es lo que permite usarla sin conexión), y la app envía el **estado completo**:

1. `PUT /api/state` envía `{ state, baseRevision }`. En una transacción, el servidor ejecuta `UPDATE … WHERE revision = baseRevision` (lo que bloquea la fila), sustituye las filas del usuario y devuelve la nueva revisión.
2. Si otro dispositivo guardó antes, la respuesta es **409** con el estado del servidor.
3. Si este dispositivo tiene cambios sin enviar, el cliente hace una **combinación a tres bandas** ([`merge.ts`](src/features/sync/merge.ts)) entre la última versión sincronizada, la de este dispositivo y la del servidor:
   - lo que cambió en un solo lado prevalece; los elementos nuevos de los dos lados se mantienen; lo que se borró en un lado sin cambios en el otro desaparece;
   - los completados y el historial se combinan elemento a elemento;
   - **conflicto** (el mismo elemento cambiado en los dos dispositivos): se mantiene la versión de la cuenta y la app indica cuántos elementos chocaron.
4. En el **primer acceso**, si la cuenta está vacía, se suben los datos del dispositivo; si los dos lados tienen datos, la app pregunta cuáles conservar.

Todo lo que llega pasa por la misma validación que el `localStorage` (`validateState`), además de comprobar UUIDs, ids repetidos y límites de tamaño (cuerpo de hasta 4 MB, 1000 tareas, 200 objetivos, 50 000 completados).

### Seguridad y privacidad
- Cada ruta de la API toma el `userId` **solo de la sesión** y cada consulta usa `where: { userId }`. Un `userId` en el cuerpo se ignora.
- Los handlers reciben sus dependencias por inyección y se prueban con repositorios en memoria: sin sesión, un usuario intentando leer o cambiar datos de otro, conflicto de revisión, payload inválido.
- Eliminar la cuenta exige escribir la palabra de confirmación, comprobada también en el servidor, y borra todo en cascada.
- Cabeceras `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy` y `Permissions-Policy`; sin `X-Powered-By`.
- Solo cookies estrictamente necesarias (idioma y sesión), por eso no hay banner de consentimiento.

### Idiomas y direcciones
Las direcciones no tienen prefijo de idioma, solo el nombre de la página traducido. El idioma viene de la cookie `NEXUS_LOCALE` (elegida en Configuración), después del `Accept-Language` del navegador y, sin coincidencia, inglés.

| Página | en | pt | es |
| --- | --- | --- | --- |
| Inicio | `/` | `/` | `/` |
| Acceder | `/login` | `/entrar` | `/acceder` |
| Configuración | `/settings` | `/configuracoes` | `/configuracion` |
| Privacidad | `/privacy` | `/privacidade` | `/privacidad` |
| Términos | `/terms` | `/termos` | `/terminos` |
| Estado | `/status` | `/status` | `/estado` |
| Apoyar | `/support` | `/apoiar` | `/apoyar` |

- [`proxy.ts`](src/proxy.ts) reescribe la dirección a `src/app/[lang]/<carpeta en inglés>`, cuyas tres versiones se generan de forma estática.
- El nombre de página de otro idioma redirige al del visitante; las direcciones antiguas con prefijo (`/pt/privacidade`) redirigen sin él y guardan el idioma.
- En Vercel es seguro servir tres idiomas en la misma dirección, porque el proxy se ejecuta antes de la caché. Detrás de otro CDN haría falta `Vary: Cookie, Accept-Language`.
- El proxy ignora las rutas con punto en su propio código, no en el `matcher`, porque Next elimina la barra invertida de `\.` en el `matcher`.

### Recordatorios push
Con la app abierta, los recordatorios siguen saliendo del propio navegador ([`use-reminders.ts`](src/features/reminders/use-reminders.ts)). Para que lleguen con la app cerrada, quien tiene cuenta puede activar el **Web Push**:

1. El navegador se suscribe con la clave pública (`GET /api/push/key`) y envía la suscripción y su zona horaria IANA a `POST /api/push/subscribe`. Cada dispositivo es una suscripción (hasta 10 por cuenta; las más antiguas salen).
2. Un programador llama a `GET /api/push/dispatch` cada minuto con `Authorization: Bearer CRON_SECRET` (comparado en tiempo constante).
3. Para cada suscripción, el servidor convierte la hora actual a la **zona horaria del usuario** y usa las mismas reglas de la app ([`reminders.ts`](src/features/reminders/reminders.ts) y [`schedule.ts`](src/features/tasks/schedule.ts)) para saber qué tareas pendientes tienen recordatorio en ese minuto. Mira los **últimos 5 minutos**, porque el programador puede retrasarse. La base de datos solo devuelve las tareas con hora dentro de esas ventanas, y los envíos se hacen con como máximo 5 suscripciones a la vez, porque el pool tiene 3 conexiones.
4. Antes de enviar, el servidor **reserva** el recordatorio en `push_deliveries`, con clave única `(suscripción, tarea, día, hora)`, y marca `sent_at` después del envío. Así un recordatorio nunca llega dos veces al mismo dispositivo, incluso con dos rondas a la vez.
   - Error temporal (429, 5xx, red): la reserva se deshace y la siguiente ronda lo reintenta.
   - Error permanente (400, 401, 403, 404, 410): la suscripción se borra. Cambiar las claves VAPID cae aquí (403), y los dispositivos deben suscribirse de nuevo.
   - **VAPID mal configurado** (claves o `VAPID_SUBJECT` incorrectos): el servicio de push responde 400, 401 o 403 a todos los envíos, y **se borran todas las suscripciones con recordatorio en esa ronda**. Esto aparece como un `removed` alto en la respuesta de `/api/push/dispatch`. Una vez corregida la configuración, cada dispositivo se recupera cuando el usuario vuelve a abrir la app y se suscribe de nuevo.
   - Si la función se cae entre la reserva y el envío, la reserva sin `sent_at` expira a los 2 minutos y una ronda posterior, aún dentro de la ventana de 5 minutos, envía el recordatorio. Una caída cerca del final de la ventana todavía puede perder ese recordatorio.
   - Los registros con más de 2 días se eliminan.

- **Solo lo necesario:** la notificación lleva `{ title, body, tag, url }` (texto de la tarea, `Nexus · HH:MM`, `idDeLaTarea:HH:MM` y `/`). Va cifrada de extremo a extremo (RFC 8291) hasta el navegador; el servicio de push (Google, Mozilla, Apple, Microsoft) no lee el texto. La `tag` es la misma de la notificación local, así que con la app abierta el aviso no aparece duplicado.
- **Endpoints aceptados:** solo `https` de servicios de push conocidos (`fcm.googleapis.com`, `*.push.services.mozilla.com`, `*.push.apple.com`, `*.notify.windows.com`), para que el servidor no haga peticiones a direcciones arbitrarias. Las claves `p256dh` y `auth` se comprueban (base64url, 65 y 16 bytes) y la zona horaria se valida con `Intl`.
- **El servidor sabe lo que se sincronizó:** una tarea completada sin conexión, antes de sincronizar, todavía puede generar el recordatorio.
- **Programador:** en Vercel Hobby el Cron se ejecuta como máximo una vez al día, y un `vercel.json` con programación por minuto hace fallar el deploy; por eso el repositorio no tiene `vercel.json`. Para recordatorios puntuales, usa Vercel Pro con `{"crons":[{"path":"/api/push/dispatch","schedule":"* * * * *"}]}` (el Cron de Vercel envía el `CRON_SECRET` solo) o un cron externo (cron-job.org, GitHub Actions, un servidor propio) que llame a `curl -H "Authorization: Bearer $CRON_SECRET" https://TU-DOMINIO/api/push/dispatch` cada minuto.
- **Programador elegido: [cron-job.org](https://cron-job.org).** Paso a paso:
  1. Crea una cuenta y haz clic en **Create cronjob**.
  2. En **URL**, usa `https://TU-DOMINIO/api/push/dispatch`.
  3. En **Execution schedule**, elige **Every minute**.
  4. En la pestaña **Advanced**, en **Headers**, añade `Authorization` con el valor `Bearer <CRON_SECRET>` (el mismo valor configurado en Vercel). El método puede quedar en `GET`.
  5. Si el servicio ofrece guardar el cuerpo de la respuesta (**Save responses**), déjalo desactivado.
  6. Guarda y comprueba en el historial que las ejecuciones responden 200. 401 indica un secreto incorrecto; 503, push o `CRON_SECRET` sin configurar.

  La respuesta solo trae contadores (`{ sent, failed, removed }`), sin texto de tareas ni datos de usuarios.
- **iPhone y iPad:** el Web Push solo funciona en iOS/iPadOS 16.4 o posterior y con Nexus **instalado en la pantalla de inicio**; en Safari normal no hay push.

### SEO y compartir
- `robots.txt` bloquea `/api/` y `/og/`; `sitemap.xml` lista solo las páginas públicas, con las versiones de cada idioma.
- Acceder, Configuración y Estado tienen `noindex`; la API responde con `X-Robots-Tag: noindex`.
- Todas las páginas tienen `canonical`, `hreflang`, Open Graph y Twitter Card, con una imagen de 1200×630 por idioma generada en [`og/[lang]/route.tsx`](src/app/og/[lang]/route.tsx).

## API

| Método y ruta | Qué hace | Respuestas |
| --- | --- | --- |
| `POST /api/register` | crea una cuenta con `{ name?, email, password }` | 201, 400, 409 (correo ya registrado) |
| `GET /api/state` | estado y revisión de la cuenta | 200, 401 |
| `PUT /api/state` | guarda `{ state, baseRevision }` | 200, 400, 401, 409 (otro dispositivo guardó antes), 413 |
| `GET /api/account` | si la cuenta tiene contraseña y Google | 200, 401 |
| `PATCH /api/account` | cambia el nombre | 200, 400, 401 |
| `DELETE /api/account` | elimina la cuenta con `{ confirm: "EXCLUIR" }` | 204, 400, 401 |
| `DELETE /api/account/google` | desconecta Google | 204, 401, 409 (cuenta sin contraseña) |
| `GET /api/push/key` | clave pública VAPID `{ publicKey }` | 200, 503 (push no configurado) |
| `POST /api/push/subscribe` | guarda la suscripción `{ endpoint, keys: { p256dh, auth }, timeZone }` del dispositivo (los demás campos se ignoran) | 204, 400, 401, 413, 503 |
| `DELETE /api/push/subscribe` | elimina la suscripción `{ endpoint }` de la propia cuenta | 204, 400, 401, 503 |
| `GET` o `POST /api/push/dispatch` | envía los recordatorios del minuto; exige `Authorization: Bearer CRON_SECRET` | 200 `{ sent, failed, removed }`, 401, 503 |
| `GET /api/health` | salud de la base de datos y del acceso, sin exponer detalles | 200, 503 |
| `/api/auth/*` | rutas de Auth.js (acceso, callback de Google, sesión) | — |

## Estructura

```
public/sw.js          # service worker mínimo para las notificaciones
prisma/               # esquema y migraciones de la base de datos
src/
├── app/              # solo rutas: páginas en [lang]/, API, imágenes OG, manifest e iconos
├── proxy.ts          # idioma y direcciones traducidas
├── features/         # cada funcionalidad con sus reglas puras, pruebas y componentes
│   ├── home/         # pantalla principal (pestaña Hoy y navegación entre pestañas)
│   ├── tasks/        # tareas, programación, orden y formularios
│   ├── goals/        # objetivos, progreso, historial y mensaje de éxito
│   ├── progress/     # racha, totales y mapa de calor
│   ├── reminders/    # qué tareas avisar y cuándo
│   ├── sync/         # sincronización y combinación con la cuenta
│   ├── account/      # acceso, registro, configuración y eliminación de cuenta
│   ├── legal/        # privacidad y términos
│   ├── status/       # página de estado
│   └── support/      # apoyo al desarrollador
├── i18n/             # idiomas, diccionarios, direcciones traducidas y SEO
├── server/           # solo se ejecuta en el servidor
│   ├── auth/         # Auth.js, credenciales y hash de contraseñas
│   ├── db/           # Prisma Client, repositorios y conversión estado ↔ filas
│   ├── push/         # recordatorios en la zona horaria del usuario y envío por Web Push
│   └── api/          # handlers de las rutas
└── shared/
    ├── lib/          # fechas, tipos, ids, tema, viewport y localStorage
    └── ui/           # componentes base, iconos, ilustraciones y providers
```

Las reglas de negocio están en archivos `.ts` puros, junto a los componentes de cada funcionalidad, y usan imports relativos para ejecutarse directamente con `node --test`. Los componentes usan el alias `@/` para importar de otras áreas.

## Apoya el proyecto

Nexus es gratuito, sin anuncios y lo hace un desarrollador independiente. Si te ayuda, puedes apoyarlo en [nexusproductivity.com/apoyar](https://nexusproductivity.com/apoyar). 💛
