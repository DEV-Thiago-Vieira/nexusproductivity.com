# Changelog

[English](CHANGELOG.md) · [Português](CHANGELOG.pt-BR.md) · **Español**

## v2.1.5 — Resumen de mañana e historial oculto

### Qué cambió

- **Resumen de las tareas de mañana:** a las 20:00, si hay tareas programadas para el día siguiente, Nexus avisa cuántas son y muestra las tres primeras, en orden de hora. Llega por push con la app cerrada (con cuenta y recordatorios activos) y también con la app abierta.
- **Ocultar el historial de objetivos:** la sección Historial de la pestaña Objetivos tiene un botón para ocultar o mostrar los objetivos cerrados. La elección vale para el dispositivo.
- **Nueva columna:** `push_subscriptions.locale` (migración `20261203000000_push_subscription_locale`; ejecuta `pnpm db:deploy`).

### Decisiones técnicas

**Una sola regla.** La app y el servidor usan las mismas funciones (`tomorrowScheduled`, `eveSummary`) y la misma etiqueta por día, así que el móvil muestra un único aviso aunque lleguen los dos.

**Idioma del dispositivo.** Para escribir el resumen, el servidor ahora guarda el idioma junto con la suscripción. Se reenvía cada vez que se abre la app, y la política de privacidad se actualizó.

**Envío único.** El resumen usa la misma reserva que las entregas de recordatorios, con un id fijo en lugar del id de la tarea, y nunca se envía dos veces el mismo día.

## v2.1.4 — Volver a Ajustes

### Qué cambió

- **Volver a Ajustes:** Términos, Privacidad, Estado, Apoyo y Novedades, cuando se abren desde Ajustes, ahora vuelven a Ajustes en lugar de al inicio. Abiertas desde otro lugar, siguen volviendo al inicio.

### Decisiones técnicas

**Origen solo en memoria.** La app guarda en la memoria de la pestaña si la página se abrió desde Ajustes, sin usar `localStorage`. Pasar de una de esas páginas a otra mantiene el camino de vuelta; ir al inicio, a Ajustes o al inicio de sesión lo olvida.

## v2.1.3 — Versión y novedades en la app

### Qué cambió

- **Versión en Ajustes:** la sección App muestra la versión instalada, con un enlace "Ver novedades".
- **Página de novedades** (`/novedades`) con el historial de versiones en el idioma del usuario, también disponible sin conexión.
- **Changelog en tres idiomas:** inglés, portugués y español.

### Decisiones técnicas

**Una sola fuente.** La página se genera en el build a partir de los archivos `CHANGELOG*.md`, sin texto duplicado. Una prueba garantiza que los tres archivos tienen las mismas versiones y empiezan por la versión del `package.json`.

**Sin enlaces externos.** Las novedades se abren dentro de la app, que sigue sin enviar al usuario ni datos a otros servicios.

## v2.1.2 — Fechas pasadas, icono redondo y foto de Google

### Qué cambió

- **Sin programar en el pasado:** las tareas programadas ya no aceptan una fecha que ya pasó ni, para hoy, una hora que ya pasó. Las periódicas y las de "cada X días" no aceptan un inicio en el pasado. Los calendarios no ofrecen días pasados y el formulario explica qué corregir.
- **Icono redondo:** el icono de la app, el favicon y la imagen para compartir ahora son circulares, con las puntas de la llama redondeadas. El icono también aparece en la sección para instalar la app en Ajustes.
- **Foto de Google al conectar:** quien crea la cuenta con correo y contraseña y después conecta Google ahora ve su foto de perfil.

### Decisiones técnicas

**Solo se valida lo que cambió.** Al editar, la fecha y la hora solo se comprueban si se cambiaron, para que una tarea atrasada pueda seguir editando su texto o su prioridad.

**Iconos por plataforma.** El icono maskable de Android (`/icon/maskable`) y el del iPhone siguen siendo cuadrados: Android recorta la forma por sí mismo e iOS pinta de negro las zonas transparentes.

**Foto solo cuando falta.** Al iniciar sesión con Google, la foto de perfil se guarda solo si la cuenta todavía no tiene una, y solo se aceptan direcciones `https`.

**Código y pruebas.** Se quitaron los comentarios del código y las pruebas se reescribieron en inglés.

## v2.1.1 — Interruptores, recordatorios al crear tareas y orden por hora

### Qué cambió

- **Interruptores en Ajustes:** "Modo oscuro" y "Recordatorios en este dispositivo" ahora son interruptores en lugar de botones.
- **Recordatorios al crear tareas con hora:** al guardar una tarea con hora, la app pide el permiso de notificaciones y, con cuenta, activa los recordatorios con la app cerrada en este dispositivo. A quien desactivó los recordatorios en Ajustes no se le vuelven a activar sin preguntar; sin cuenta, la app solo pide el permiso para los avisos con la app abierta.
- **Tareas con fecha u hora en orden:** al crear o editar una tarea programada, o periódica con hora, se coloca en su posición cronológica entre las demás con agenda (la de las 8 antes que la de las 9). La lista se puede seguir reorganizando arrastrando.

### Decisiones técnicas

**Se coloca solo al crear o editar.** La posición cronológica se calcula al crear la tarea o cuando cambia su fecha u hora, comparando solo con las tareas que tienen agenda; las demás no se mueven. Así el orden manual definido arrastrando se respeta hasta el siguiente cambio de agenda. Las periódicas usan su próxima ocurrencia a partir de hoy.

**Permiso dentro del gesto del usuario.** La solicitud de permiso ocurre de forma síncrona al enviar el formulario, para no perder el gesto del usuario en Safari. La activación del push reutiliza el mismo flujo que el interruptor de Ajustes.

## v2.1.0 — Sin conexión y recordatorios con la app cerrada

### Qué cambió

- **Sin conexión de verdad:** sin señal, recargar la página abre la app con los datos del dispositivo, en lugar de la página de error del navegador. La sincronización y la sesión vuelven solas al reconectarse.
- **Recordatorios con la app cerrada en Ajustes → Recordatorios**, por dispositivo y solo con cuenta. La sección avisa cuando se negó el permiso, cuando el navegador no es compatible, cuando falta instalar la app en el iPhone y cuando el servidor no tiene push configurado. Cerrar sesión cancela la suscripción del dispositivo antes de terminar la sesión.
- **Privacidad:** la política explica qué se guarda para los recordatorios y por dónde pasan.
- **Servidor de Web Push:** con cuenta, los recordatorios de tareas con hora pueden llegar incluso con la app cerrada.
- **Nuevas rutas:** `GET /api/push/key`, `POST` y `DELETE /api/push/subscribe` y `GET`/`POST /api/push/dispatch` (protegida por `CRON_SECRET`).
- **Nuevas tablas:** `push_subscriptions` y `push_deliveries` (migración `20261202000000_push_subscriptions`; ejecuta `pnpm db:deploy`).

### Decisiones técnicas

**Las mismas reglas de la app, en la zona horaria del usuario.** El despachador convierte la hora actual a la zona horaria IANA guardada con la suscripción y reutiliza `remindersAt`, sin una segunda regla de programación. Revisa los últimos 5 minutos para tolerar retrasos del programador y solo busca en la base de datos las tareas con hora en esa ventana.

**Entrega única.** Cada recordatorio se reserva con la clave única `(suscripción, tarea, día, hora)` antes del envío y se confirma después. Una reserva sin confirmar caduca en 2 minutos, para no perder el recordatorio si la función se cae a mitad. Los errores 400, 401, 403, 404 y 410 borran la suscripción; 429 y 5xx se reintentan. Los envíos se hacen con un máximo de 5 suscripciones a la vez.

**Sin `vercel.json`.** En Vercel Hobby, Cron se ejecuta como máximo una vez al día y una programación por minuto hace fallar el deploy. El programador elegido es cron-job.org, que llama a `/api/push/dispatch` cada minuto con el secreto (paso a paso en el README).

**Caché por deploy.** El service worker se registra como `/sw.js?v=<versión>`, con la versión tomada de `VERCEL_DEPLOYMENT_ID`, de `VERCEL_GIT_COMMIT_SHA` o de un id aleatorio por build. Cada deploy instala un worker nuevo, con sus propias páginas y shell, y borra las cachés antiguas al activarse. Los archivos del shell anterior pasan a la caché de ejecución, para que una pestaña abierta no pierda sus chunks.

**Primero la red, caché solo sin red.** Las navegaciones siempre esperan al servidor y solo usan la caché cuando la red falla de verdad, para no ejecutar HTML antiguo con chunks de otro deploy. Sin copia de la página, la app abre el shell en el idioma del usuario, leído de la cookie `NEXUS_LOCALE` cuando el navegador lo permite o del último idioma visitado. `/api/*`, las peticiones RSC y las respuestas de error nunca van a la caché.

**Suscripción siempre al día.** Con cuenta y recordatorios activos, la app reenvía la suscripción al abrirse (el servidor hace upsert), lo que también actualiza la zona horaria. Si la clave pública del servidor cambió, la suscripción se rehace con la clave nueva. El evento `pushsubscriptionchange` del service worker también la reenvía cuando el navegador cambia la suscripción.

**Opcional.** Sin las claves VAPID y el `CRON_SECRET`, las rutas de push responden 503 y el resto de la app sigue igual.

## v2.0.2 — Instalar la app, encabezados fijos y tema en el menú

### Qué cambió

- **Instalar la app desde Ajustes**, en el ordenador o en el móvil. En Chrome, Edge y Android aparece el botón "Instalar Nexus"; en el iPhone, los pasos de Safari; en otros navegadores, cómo instalarla desde el menú. Si la app ya está instalada, la sección lo indica.
- **Encabezado fijo** en Ajustes, Apoyo, Privacidad, Términos y Estado, con el título y "Volver" siempre a mano.
- **Página de apoyo más rápida en el móvil:** el botón de donar aparece arriba del todo y el final de la página tiene "Volver a la app".
- **Tema en el menú de la cuenta:** un icono discreto de sol o luna junto al nombre y el correo.

### Decisiones técnicas

**Encabezado fijo y desplazamiento.** Al navegar, Next se desplaza hasta el primer elemento de la página, pero salta los elementos `sticky`. Con el encabezado fijo como primer elemento, la parte superior del contenido quedaba escondida detrás de él. El encabezado y el contenido ahora están en un contenedor común que no es `sticky`, y la página se abre arriba de verdad.

**Instalación.** La invitación a instalar de la pestaña Hoy y la nueva sección de Ajustes usan la misma lógica: el evento `beforeinstallprompt`, la detección del iPhone y la de la app ya instalada.

## v2.0.1 — Copia de seguridad de los datos

### Qué cambió

- **Exportar e importar datos** en Ajustes → Copia de seguridad, con o sin cuenta. La exportación descarga un archivo `nexus-backup-AAAA-MM-DD.json` con tareas, objetivos, completados, historial y racha. La importación muestra cuántas tareas y objetivos tiene el archivo y solo reemplaza los datos del dispositivo después de confirmar.

### Decisiones técnicas

**Archivo tratado como no confiable.** La copia tiene que ser de Nexus y estar en un formato conocido, pasa por la misma validación que el `localStorage` (`validateState`) y se rechaza por encima de 5 MB antes de leerla. Los ids antiguos se convierten a UUID. No se envía nada a un servidor al exportar o importar.

**Importar con cuenta.** Los datos importados quedan marcados como pendientes y se suben en la siguiente sincronización, pasando por la misma fusión de tres vías que se usa entre dispositivos.

## v2.0.0 — Cuenta, sincronización e idiomas

### Qué cambió

- **Cuenta opcional** con correo y contraseña o Google. Sin cuenta, todo sigue solo en el navegador; con cuenta, los datos aparecen en todos los dispositivos.
- **Sincronización entre el móvil y el ordenador** al abrir la app, al volver a ella y al reconectarse. Los cambios hechos sin conexión se fusionan con los de otros dispositivos, y la app avisa cuando el mismo elemento se cambió en los dos.
- **Migración en el primer inicio de sesión:** los datos del dispositivo pasan a ser los de la cuenta, o la app pregunta cuáles conservar si ambos lados tienen datos.
- **Ajustes:** nombre de la cuenta, conectar y desconectar Google, cerrar sesión, tema, idioma, privacidad, términos, estado, apoyo y eliminación de la cuenta con todos sus datos.
- **Tres idiomas** (portugués, inglés y español), con direcciones traducidas y sin prefijo de idioma.
- **Encabezado más simple:** saludo con el nombre, racha, apoyo y cuenta. El tema pasó a Ajustes.
- **Aviso para quien no tiene cuenta** de que los datos se quedan solo en el dispositivo.
- **Medidor de seguridad de la contraseña** y botón para mostrar la contraseña en el registro.
- **Páginas de Privacidad, Términos, Estado y Apoyo**, además de una página 404 traducida.
- **SEO y compartir:** `robots.txt`, `sitemap.xml`, `hreflang`, Open Graph e imagen para compartir por idioma.
- **Invitación discreta a apoyar** al crear la cuenta y al llegar a 7, 30, 100 y 365 días seguidos.
- **README en tres idiomas** con capturas nuevas.

### Decisiones técnicas

**Base de datos e inicio de sesión.** MySQL con Prisma 7 (un único `PrismaClient` por instancia y un pool pequeño, por Vercel) y Auth.js v5 con sesión en JWT. Contraseñas guardadas con bcrypt. Las cuentas no se vinculan automáticamente por el correo, para que nadie se apodere de la cuenta de otra persona; Google se conecta desde Ajustes.

**Sincronización.** El dispositivo envía el estado completo con un número de revisión. Si otro dispositivo escribió antes, el servidor lo rechaza (409) y el cliente hace una fusión de tres vías entre la última versión sincronizada, la del dispositivo y la de la cuenta.

**Rutas e idiomas.** El `proxy.ts` elige el idioma por la cookie, luego por el navegador y por último inglés, y reescribe la dirección traducida a `src/app/[lang]/`, manteniendo las páginas estáticas.

**Organización.** El código pasó a organizarse por funcionalidad (`features/`, `i18n/`, `server/`, `shared/`), con las reglas puras junto a los componentes.

## v1.3.1 — Ajustes de navegación y de la pestaña Tareas

### Qué cambió

- **Cada pestaña se abre arriba.** Antes, al desplazarse en una pestaña y cambiar a otra, la página seguía en la misma posición. Ahora la pestaña recién abierta empieza arriba, sin animación, y volver a una pestaña restaura la posición en que se dejó. En la pestaña Tareas, el filtro y la búsqueda también siguen como estaban.
- **Arrastrar para reordenar en la pestaña Tareas**, como en la pestaña Hoy. El orden es el mismo en las dos pestañas.
- **Filas más simples en la pestaña Tareas.** Cada tarea muestra el título y una sola línea gris con la regla y la hora (p. ej.: "Lun, Mié, Vie · 19:00", "Cada 3 días · desde el 25 de nov.", "12 de dic. · 14:30", "Hasta completar"). La prioridad aparece solo como una banderita, y el objetivo con la misma etiqueta discreta de la pestaña Hoy. Las programadas atrasadas siguen destacadas, salvo cuando ya están completadas.
- **Las completadas hoy aparecen tachadas en la pestaña Tareas**, con el mismo estilo de la pestaña Hoy. Las normales y programadas siguen tachadas hasta el cambio de día, cuando salen de la lista como antes; las periódicas y las de "cada X días" se tachan solo el día en que se hicieron. La pestaña Tareas no marca ni desmarca y siempre muestra todas, sin el botón para ocultar completadas de la pestaña Hoy. Para lectores de pantalla, la tarea se anuncia como completada hoy. El título, la búsqueda, los filtros y la lista única quedaron como estaban.
- **Bandera de prioridad atenuada en tareas completadas**, en las pestañas Hoy y Tareas, acompañando al texto tachado.
- **Texto a todo el ancho en el ordenador.** En pantallas con ratón, los botones de editar y eliminar aparecen sobre la fila al pasar el ratón o al enfocarla, en lugar de reservar espacio vacío a la derecha. En el móvil siguen siempre visibles.
- **Capturas de todas las pestañas** en el README.

### Decisiones técnicas

**Posición de desplazamiento por pestaña.** La posición de cada pestaña se guarda en memoria al salir de ella (no se guarda en `localStorage`). Al entrar, la pestaña vuelve a esa posición o arriba si aún no se visitó, con `window.scrollTo` sin animación, en un `useLayoutEffect` para que no aparezca un fotograma en la posición equivocada. Antes de desplazarse, la altura del pie se mide al momento (`--footer-height`): al volver de Objetivos o Progreso a Hoy o Tareas, el formulario de nueva tarea reaparece, y sin esto el espacio inferior seguiría siendo el anterior y una posición guardada cerca del final quedaría cortada.

**Reordenar con filtro o búsqueda activos.** La lista visible usa `SortableList` y `moveTask`, como la pestaña Hoy, que ya reordena listas parciales (solo las tareas del día, separadas por tipo). La tarea arrastrada va a la posición de la tarea sobre la que se soltó en el orden completo, y las demás mantienen su orden relativo, incluidas las ocultas por el filtro. Así el resultado es el mismo con o sin filtro, y no fue necesario bloquear el arrastre durante la búsqueda.

**Filtro y búsqueda de la pestaña Tareas.** Están en el estado de la app, en memoria (sin `localStorage`), como la posición de desplazamiento y el texto de la nueva tarea. Antes se borraban al cambiar de pestaña, y el desplazamiento restaurado podía caer en un punto sin relación con la lista. Subir el estado fue más simple que mantener el panel montado y oculto: el panel se sigue desmontando y no se queda renderizando la lista entera fuera de la vista.

**Resumen de la regla.** `describeSchedule` pasó a generar el texto corto de la fila, ya con la hora, y los nombres de los días quedaron con inicial mayúscula. El tipo dejó de tener una etiqueta propia en la fila y queda implícito en el resumen.

## v1.3.0 — Tareas, progreso e historial

### Qué cambió

- **Barra de navegación inferior** con icono y etiqueta: Hoy · Tareas · Objetivos · Progreso. El encabezado queda con el nombre, la racha y el cambio de tema.
- **Pestaña Tareas**: lista de todas las tareas registradas, aparezcan hoy o no (normales, periódicas, cada X días y programadas, incluidas las futuras). Cada una muestra el tipo, la regla de programación, la hora, si es prioritaria y el objetivo. Hay filtro por tipo, búsqueda por texto, edición y eliminación con confirmación.
- **Pestaña Progreso**: totales (días completados, racha actual, mejor racha, ciclos completos y objetivos completados) y **mapa de calor del último año**, un cuadrado por día. El color se intensifica según el número de tareas completadas: los días que contaron para la racha son rojos y los demás días con completados, verdes (los mismos 4 niveles de intensidad en los dos colores). Tocar un día muestra los detalles. El mapa también se puede recorrer con el teclado.
- **Historial de objetivos**: los completados y los no alcanzados salen de la lista activa y pasan a la sección Historial, con la fecha de cierre. Se pueden **reabrir**. Al cerrar, las tareas vinculadas se desvinculan y el objetivo pierde el destaque; al reabrir, las tareas se vuelven a vincular (el destaque no vuelve solo). El formulario avisa cuando la fecha de fin elegida ya pasó, porque guardar cerrará el objetivo.
- **Las periódicas por días de la semana tienen fecha de inicio opcional** ("A partir de"), que viene rellenada con el día de creación. Antes de ella la tarea no aparece ni cuenta.
- **Los 3 días iniciales cuentan para el primer ciclo.** Al completar 3/3, el medidor sigue en 3/7 (antes volvía a 0/7). Los ciclos se cierran cada 7 días seguidos (día 7, 14, 21…), y ya no en 10, 17, 24….
- Se quitaron las estadísticas que se desplegaban en el encabezado, porque duplicaban la pestaña Progreso.
- **Eliminar una tarea en la pestaña Hoy siempre pide confirmación**, como en la pestaña Tareas (antes solo lo pedían las prioritarias). En las prioritarias, el aviso recuerda que deja de contar para la racha.
- El texto escrito en una nueva tarea se mantiene al cambiar de pestaña.

### Decisiones técnicas

**Navegación.** Cuatro pestañas no cabían en el selector superior en pantallas de 360 px, junto al botón de tema. Por eso la navegación pasó a ser una barra inferior fija, como en las apps móviles, al alcance del pulgar. Cada elemento tiene icono y etiqueta, un área táctil de 56 px y `aria-current` en la pestaña activa. La barra respeta el área segura del iPhone (`env(safe-area-inset-bottom)`), y el contenido gana un espacio inferior igual a la altura real del pie (medida con `ResizeObserver` en la variable CSS `--footer-height`), para no quedar oculto ni con el formulario de nueva tarea desplegado. El mismo valor se usa como `scroll-padding-bottom`, para que un campo enfocado se desplace por encima del pie. El encabezado fijo se mide igual (`--header-height`) y se usa como `scroll-padding-top`. En pantallas táctiles (`pointer: coarse`), la barra de navegación se oculta mientras el campo de nueva tarea está enfocado y el teclado está abierto, para dejar espacio encima; en el ordenador se queda. El teclado se detecta por la altura de `visualViewport` (funciones puras en `lib/viewport.ts`), así que la barra vuelve en cuanto el teclado se cierra, aunque el campo siga enfocado (botón atrás de Android). El formulario de nueva tarea sigue montado (solo oculto) en las pestañas sin él, por eso el borrador no se pierde al cambiar de pestaña. En el encabezado, el grupo de la racha y el tema no se encoge y la píldora no salta de línea; lo que se encoge es el bloque del nombre y la fecha, que se trunca. En pantallas anchas la barra sigue abajo, centrada con el mismo ancho que el contenido, que es la opción más simple y coherente. La barra para añadir tareas aparece encima de ella en Hoy y en Tareas. Objetivos tiene su propia pestaña (lista activa e Historial), y Progreso muestra solo los totales y el mapa de calor. La pestaña activa no se guarda: la app siempre se abre en Hoy.

**Historial diario (`history`).** Antes no había registro de qué días "se hicieron". Ahora, cada día cerrado por la evaluación de la racha (`rollover`, incluida la evaluación retroactiva de los días sin abrir la app) guarda `{ day, count, done }`: la fecha, el número de completados registrados en el día y si contó para la racha. El registro empieza vacío y solo crece a partir de la v1.3.

**Mapa de calor.**
- Navegación por teclado con *roving tabindex*: solo un día recibe el Tab. Las flechas avanzan un día (arriba y abajo) o una semana (a los lados), Inicio y Fin van al primer día y a hoy, y la selección sigue al foco. El mapa usa el patrón `listbox`: cada día es un `option` con `aria-selected`, y hoy tiene `aria-current="date"`. Antes los días eran botones con `aria-pressed`, que indica un botón de alternar y no encaja con elegir un elemento entre varios. Un `grid` exigiría filas (`row`), y en el mapa las semanas son columnas. Los cuadrados vacíos (días futuros) se ocultan a la tecnología de asistencia. Además, la línea de descripción bajo el mapa muestra el día enfocado. Esa línea no es `aria-live`, porque la etiqueta de cada cuadrado ya se lee al recibir el foco, y así nada se anuncia dos veces. El movimiento es una función pura con pruebas (`heatmapMove`), que no sale del mapa ni va a días futuros.
- Cubre 53 semanas, de domingo a sábado, terminando en la semana actual. Los días futuros quedan vacíos.
- La cuenta sale del historial; en los días sin historial (antes de la v1.3), sale del registro de completados (`completions`).
- La intensidad tiene 5 niveles, proporcionales al día con más completados del período.
- El rojo de "contó para la racha" solo aparece donde hay historial: los días antiguos no se reconstruyen y quedan en verde. Hoy queda en rojo solo cuando el día ya está asegurado (la misma vista previa del medidor). El color de cada día sale de una función pura (`heatShade`). La leyenda muestra la escala verde ("Menos … Más") y un cuadrado rojo para "Contó para la racha".
- En el móvil, el mapa se desplaza en horizontal dentro de la tarjeta y se abre mostrando la semana actual. La página no se desplaza en horizontal. Las etiquetas de mes empiezan en la primera semana totalmente visible (se recalcula al desplazar y al redimensionar), así que el primer mes nunca aparece cortado.

**Reabrir un objetivo.**
- Reabrir limpia `completedOn` y guarda `reopenedOn` con la fecha de hoy.
- Si la fecha de fin ya pasó, hay que elegir una nueva fecha de fin, a partir de hoy. Si aún no pasó, el objetivo se reabre con el mismo fin.
- Un objetivo reabierto no vuelve a completarse solo antes de la fecha de fin, aunque todas las tareas vinculadas ya estén hechas. Sin esta regla, un objetivo de tareas únicas ya completadas volvería al momento al historial, y no se podrían vincular tareas nuevas. Se puede marcar como completado en cualquier momento; después del fin, con todo hecho, cuenta como completado.
- Fecha de cierre en el historial: el día en que se marcó como completado; para los no alcanzados, la fecha de fin; para los completados automáticamente, el día del último completado vinculado (o el fin, si se reabrió).

**Cierre de objetivos: resultado congelado y tareas desvinculadas.**
- Cada objetivo ganó `closed: { on, state, progress, taskIds } | null`. "Completado" (manual o automático) y "no alcanzado" dependen del tiempo y del progreso, así que no son eventos: `closeFinishedGoals(state, hoy)` detecta los objetivos que pasaron a estar cerrados, guarda la fecha, el estado, el progreso de ese momento y los ids de las tareas vinculadas, y después desvincula esas tareas (`goalId` y `linkedOn` pasan a `null`).
- Es idempotente y se ejecuta al cargar, en el cambio de día y después de cualquier cambio en el estado (marcar una tarea, completar un objetivo, editar la fecha de fin…).
- Un objetivo con `closed` usa siempre los valores guardados en el progreso, el estado, el Historial, los totales y el mensaje de éxito; nada se recalcula. Por eso desvincular las tareas no cambia el resultado mostrado.
- El registro de completados sigue guardando el objetivo de cada completado.
- Los objetivos cerrados no aparecen como opción de vínculo en el formulario de tarea.
- Cerrar quita el destaque (`featured = false`), para que el mensaje de éxito vuelva a la frase predeterminada. Reabrir no lo devuelve. Los datos guardados con un objetivo cerrado destacado pierden el destaque al cargar.
- El formulario de objetivo muestra un aviso cuando el fin elegido es anterior a hoy (`endsBeforeToday`): al guardar, el objetivo se cerrará y las tareas se desvincularán.
- Reabrir limpia `closed` y vuelve a vincular, con `linkedOn` = hoy, las tareas de `taskIds` que todavía existen y no tienen objetivo. Una tarea que se vinculó a otro objetivo mientras tanto no se le quita. A partir de ahí el progreso se recalcula con normalidad: los completados únicos ya registrados para el objetivo siguen contando, y los recurrentes cuentan desde la reapertura.
- El completado automático (todas las tareas hechas antes del fin) solo se congela en el cambio de día. El mismo día el objetivo ya aparece en el Historial, pero las tareas siguen vinculadas, y desmarcar la última tarea (por ejemplo, por un toque accidental) lo devuelve a la lista activa. Marcar como completado y llegar al fin cierran al momento.

**Fecha de inicio de las periódicas.** El tipo periódica ganó un `start?` opcional. Sin él (datos antiguos) la tarea vale desde siempre, como antes. `appliesOn` solo considera los días a partir de `start`, así que la lista del día, la regla de día hecho (incluida la evaluación retroactiva), los recordatorios y las ocurrencias previstas de los objetivos siguen la fecha sin código extra; en el progreso del objetivo, el inicio efectivo es el mayor entre el inicio del objetivo, el vínculo y el inicio de la tarea. El formulario reutiliza el campo de fecha de "cada X días": la fecha pasa de un modo al otro, una tarea nueva viene con hoy, y se puede borrar ("Sin fecha"). En la pestaña Tareas, la regla muestra "a partir de …" cuando la fecha es futura.

**Nueva regla de ciclos.** `completesCycle` pasa a ser `length % 7 === 0` y `cyclesIn`, `floor(length / 7)`. El total de ciclos ya guardado (`streak.totalCycles`) no se recalcula, porque no hay historial fiable para ello; la regla nueva vale a partir de ahora. Los ciclos de la racha actual y de la mejor racha se derivan de su longitud y cambian automáticamente.

**Formulario de edición compartido.** El formulario para editar tareas salió de `TaskItem` a `TaskEditor`, usado por la lista del día y por la pestaña Tareas. Como se monta con los valores de la tarea, el `reset` del borrador de programación dejó de ser necesario y se eliminó. `Kind`, `KIND_LABELS` y `kindOf` pasaron a `lib/schedule.ts`, para que la lógica de filtro pueda usarlos.

**Migración del `localStorage` (v1.2 → v1.3).** La clave sigue siendo `nexus:v1`.
- Los datos sin `history` se leen con el historial vacío.
- Los objetivos sin `reopenedOn` o `closed` (o con un valor no válido) quedan con `null`. Los objetivos ya cerrados y todavía con tareas vinculadas se congelan y desvinculan en la primera ejecución.
- Las periódicas sin `start` siguen sin él; una fecha de inicio no válida se elimina, sin borrar la tarea.
- Los registros del historial se validan (fecha válida, cuenta entera no negativa, `done` booleano), se ordenan por fecha y sin días repetidos. Los registros no válidos o de días aún no cerrados se descartan uno a uno; un historial no válido nunca borra tareas, objetivos ni la racha.
- Hay una prueba con un payload real de la v1.2.

### Pruebas

- `progress.test.ts`: mapa de calor, etiquetas de mes, descripción del día y totales.
- `goals.test.ts`: historial de objetivos, reapertura y estado del objetivo reabierto.
- `tasks.test.ts` y `schedule.test.ts`: filtro por tipo y texto, descripción de la regla.
- `streak.test.ts`: registro del historial diario y nueva regla de ciclos.
- `storage.test.ts`: migración de la v1.2 y validación del historial.

## v1.2.0 — Objetivos y modo oscuro

### Qué cambió

- **Objetivos** con título, fecha de inicio y fecha de fin. Uno de ellos se puede marcar como **objetivo destacado**.
- Los objetivos se pueden **reordenar arrastrando**, como las tareas.
- **Vínculo de tareas con objetivos** (opcional), en el formulario de crear y de editar. La lista del día muestra el objetivo vinculado de forma discreta.
- **Progreso del objetivo** calculado a partir de las tareas vinculadas.
- **Mensaje de éxito**: al completar el día, muestra el objetivo destacado con el progreso y el tiempo restante; sin él, la frase *"Hacer lo mínimo todos los días es mejor que hacer mucho y no terminar nada."*
- **Hora opcional** en tareas programadas y periódicas. La tarea sigue apareciendo desde el inicio del día; la hora sirve para **avisar** con una notificación del navegador.
- **Pestañas Hoy / Objetivos**, para no saturar la pantalla principal.
- **Modo oscuro** con cambio manual; en la primera visita sigue el tema del sistema.

### Decisiones técnicas

**Los hábitos salieron del alcance.** La primera versión de la v1.2 tenía hábitos como entidad aparte. En la práctica duplicaban el papel de las tareas periódicas, así que el vínculo quedó solo entre tarea y objetivo.

**Progreso = ocurrencias completadas ÷ ocurrencias previstas en todo el período.**
- Periódicas y "cada X días": cada día en que la tarea vale, entre el inicio y el fin del objetivo, es una ocurrencia.
- Normales y programadas: una ocurrencia cada una (las programadas solo cuentan si la fecha cae antes del fin del objetivo).
- La cuenta de una tarea recurrente empieza el día en que se vinculó (`linkedOn`), y no en el inicio del objetivo. Vincular a mitad del período no genera fallos retroactivos. Cambiar el objetivo de una tarea reinicia la cuenta.
- El progreso considera todo el período, así que solo llega al 100% si se hace todo antes de la fecha de fin.

**Estados del objetivo.**
- Completado: se hicieron todas las ocurrencias o el usuario lo marcó como completado.
- No alcanzado: pasó la fecha de fin sin estar completado.
- En curso: en cualquier otro caso.
- La fecha de fin se puede editar para ampliar el plazo.

**Registro de completados (`completions`).** Antes, cada tarea guardaba solo la fecha de su último completado (`doneOn`), y las normales y programadas completadas se eliminaban en el cambio de día. Eso no basta para medir el progreso. Ahora cada completado se convierte en un registro `{ taskId, goalId, day, once }`, que se añade al marcar y se quita al desmarcar el mismo día. El registro sobrevive a la eliminación de la tarea de la lista, lo que permite contar tareas únicas ya completadas. También prepara el historial de la pestaña de progreso (v1.3).

**Hora y avisos sin servidor.**
- La hora (`time`, en formato `HH:MM` local) es opcional y solo existe en programadas y periódicas.
- La app no tiene servidor y no envía datos fuera. Por eso el aviso se programa en el propio navegador: un temporizador salta a la siguiente hora de las tareas pendientes de hoy.
- Así, el aviso funciona mientras la app está abierta, en primer plano o en otra pestaña. Con la app cerrada no hay aviso; eso depende de push con servidor, previsto para la v2.3.
- El permiso de notificaciones solo se pide cuando el usuario guarda una tarea con hora.
- La elección de qué tareas avisar y cuándo (`nextReminderTime`, `remindersAt`) es una función pura con pruebas. Las tareas ya completadas no avisan.

**Service worker mínimo.** En Android, Chrome solo muestra notificaciones de una página a través de un service worker. El `public/sw.js` hace solo eso: al tocar la notificación, enfoca la app o la abre. No hay caché sin conexión ni push. Se sirve sin caché (`Cache-Control: no-cache`), como recomienda la guía de PWA de Next.js, para que las actualizaciones lleguen al momento.

**Eliminar un objetivo.** Las tareas vinculadas siguen existiendo, solo pierden el vínculo.

**Migración del `localStorage` (v1.1 → v1.2).** La clave sigue siendo `nexus:v1`.
- Los datos sin `goals` y `completions` se leen con una lista vacía de objetivos y tareas sin vínculo.
- El registro de completados empieza con los completados que ya estaban en las tareas (`doneOn`), para no perder el día en curso.
- La racha y las estadísticas no cambian.
- Los completados anteriores a la v1.2 no los guardaba la versión antigua, así que no entran en el progreso.

**Validación al cargar.**
- Los objetivos y los registros de completados se validan como las tareas. Si algún dato no es válido, el estado vuelve al inicial, manteniendo el comportamiento de las versiones anteriores.
- Al cargar, los datos también se dejan coherentes: un solo objetivo destacado y ningún vínculo a un objetivo inexistente.

**Modo oscuro sin "parpadeo".**
- Un script inline en el `<head>` aplica `data-theme` antes del primer pintado, como recomienda la guía de Next.js *Preventing flash before hydration*. El script es una constante del código, sin contenido del usuario.
- La preferencia se guarda en `nexus:theme`. Sin ella, vale `prefers-color-scheme`.
- El script tiene pruebas: se ejecuta con `localStorage` y `matchMedia` simulados y tiene que dar el mismo resultado que `resolveTheme`.

**Paleta oscura con variables.** En lugar de repartir `dark:` por todos los componentes, el tema oscuro redefine las variables de color de Tailwind (`--color-stone-*`, `--color-white`, `--color-red-*`, `--color-emerald-*`) bajo `[data-theme="dark"]`. Las ilustraciones pasaron a usar clases de color en lugar de hexadecimales fijos en los tonos neutros.

**Arrastrar para reordenar compartido.** La configuración del arrastre (sensores táctiles, de ratón y de teclado, y anuncios para lectores de pantalla) salió de la lista de tareas a `SortableList`, usado por tareas y objetivos. La reordenación en sí es una función pura (`moveById`). Con el orden manual, el objetivo destacado ya no queda fijo arriba.

**Componentes compartidos.** La casilla redonda, las acciones de elemento, los botones de formulario, la confirmación de eliminación y los estilos de tarjeta se extrajeron a `ui.tsx` y los usan tareas y objetivos.

**Finales de línea.** El repositorio pasó a tener `.gitattributes` con `eol=lf`, porque las ediciones en Windows mezclaban CRLF y LF y generaban diffs falsos.

### Pruebas

Lógica pura con pruebas en `node:test`:
- `goals.test.ts`: progreso, estados, etiquetas, destaque, eliminación y mensaje de éxito.
- `tasks.test.ts`: vínculo y registro de completados.
- `storage.test.ts`: migración y validación.
- `theme.test.ts`: tema y script inline.
- `reminders.test.ts` y `dates.test.ts`: próximos avisos y utilidades de hora.
