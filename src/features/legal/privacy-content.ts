import type { LegalDoc } from "./legal";
import type { Locale } from "../../i18n/locales.ts";

export const PRIVACY: Record<Locale, LegalDoc> = {
  pt: {
    title: "Política de Privacidade",
    intro: "O Nexus é um app de tarefas e objetivos. Esta página explica quais dados ele guarda e o que é feito com eles.",
    blocks: [
      {
        title: "Dados coletados",
        body: [
          "Sem conta, suas tarefas e objetivos não saem do aparelho: tudo fica salvo só neste navegador.",
          "Com conta, guardamos:",
          {
            list: [
              "nome, e-mail e foto da sua conta Google, quando você entra com o Google;",
              "nome, e-mail e senha (em forma de hash, nunca o texto da senha), quando você cria conta com e-mail;",
              "as tarefas, objetivos, conclusões e o histórico de dias que você cria no app.",
            ],
          },
        ],
      },
      {
        title: "Cookies",
        body: [
          "O Nexus usa apenas cookies necessários ao funcionamento: um que guarda o idioma escolhido e, com conta, os de sessão do login. Não há cookies de publicidade nem de rastreamento.",
        ],
      },
      {
        title: "Uso",
        body: [
          "Os dados servem só para o login e para o funcionamento do app, como sincronizar entre o celular e o computador. Nada é vendido ou compartilhado com terceiros, e o Nexus não usa anúncios, analytics ou rastreamento.",
        ],
      },
      {
        title: "Armazenamento",
        body: [
          "Os dados da conta ficam em um banco de dados MySQL externo, e o app é hospedado na Vercel. A conexão é feita por HTTPS e cada conta só tem acesso aos próprios dados.",
        ],
      },
      {
        title: "Notificações",
        body: [
          "Se você ativar os lembretes com o app fechado, guardamos no servidor a assinatura de notificações deste aparelho (um endereço técnico e as chaves de criptografia criadas pelo navegador) o fuso horário e o idioma dele, para enviar cada lembrete na hora certa e no seu idioma, inclusive o resumo das 20h com as tarefas agendadas para o dia seguinte.",
          "A entrega passa pelo serviço de notificações do navegador, mantido pelo Google, pela Mozilla, pela Apple ou pela Microsoft. O conteúdo do lembrete vai criptografado e esses serviços não conseguem lê-lo.",
          "Para não repetir um lembrete, o servidor guarda um registro de cada envio, com o identificador da tarefa, o dia e o horário. Esses registros são apagados depois de 2 dias.",
          "Ao desativar os lembretes neste aparelho ou sair da conta, a assinatura é apagada do servidor. Sem conexão, o cancelamento acontece só no aparelho, e o servidor apaga a assinatura na próxima tentativa de envio, quando o serviço de notificações a recusar. Ao excluir a conta, todas as assinaturas dela são apagadas.",
        ],
      },
      {
        title: "Exclusão",
        body: [
          [
            "Você pode excluir a conta e todos os dados dela a qualquer momento, em ",
            { route: "settings", text: "Configurações" },
            ". A exclusão é imediata e permanente.",
          ],
        ],
      },
    ],
    contact: {
      title: "Contato",
      lead: "Dúvidas sobre privacidade:",
      fallback: "Dúvidas sobre privacidade podem ser enviadas pelo e-mail de contato do Nexus.",
    },
  },
  en: {
    title: "Privacy Policy",
    intro: "Nexus is a tasks and goals app. This page explains what data it keeps and what is done with it.",
    blocks: [
      {
        title: "Data collected",
        body: [
          "Without an account, your tasks and goals never leave the device: everything is saved only in this browser.",
          "With an account, we keep:",
          {
            list: [
              "the name, email and photo of your Google account, when you sign in with Google;",
              "your name, email and password (as a hash, never the password text), when you create an account with email;",
              "the tasks, goals, completions and day history you create in the app.",
            ],
          },
        ],
      },
      {
        title: "Cookies",
        body: [
          "Nexus only uses cookies needed for it to work: one that stores your chosen language and, with an account, the sign-in session cookies. There are no advertising or tracking cookies.",
        ],
      },
      {
        title: "Use",
        body: [
          "The data is used only for signing in and for the app to work, such as syncing between your phone and your computer. Nothing is sold or shared with third parties, and Nexus does not use ads, analytics or tracking.",
        ],
      },
      {
        title: "Storage",
        body: [
          "Account data is kept in an external MySQL database, and the app is hosted on Vercel. The connection uses HTTPS and each account can only access its own data.",
        ],
      },
      {
        title: "Notifications",
        body: [
          "If you turn on reminders with the app closed, we keep this device's notification subscription on the server (a technical address and the encryption keys created by the browser) along with its time zone and language, so each reminder is sent at the right time and in your language, including the 8 pm summary of the tasks scheduled for the next day.",
          "Delivery goes through the browser's notification service, run by Google, Mozilla, Apple or Microsoft. The reminder content is encrypted and these services cannot read it.",
          "To avoid repeating a reminder, the server keeps a record of each delivery, with the task identifier, the day and the time. These records are deleted after 2 days.",
          "When you turn off reminders on this device or sign out, the subscription is deleted from the server. Without a connection, the cancellation only happens on the device, and the server deletes the subscription on the next delivery attempt, when the notification service rejects it. When you delete your account, all its subscriptions are deleted.",
        ],
      },
      {
        title: "Deletion",
        body: [
          [
            "You can delete your account and all its data at any time, in ",
            { route: "settings", text: "Settings" },
            ". Deletion is immediate and permanent.",
          ],
        ],
      },
    ],
    contact: {
      title: "Contact",
      lead: "Questions about privacy:",
      fallback: "Questions about privacy can be sent to the Nexus contact email.",
    },
  },
  es: {
    title: "Política de Privacidad",
    intro: "Nexus es una app de tareas y objetivos. Esta página explica qué datos guarda y qué se hace con ellos.",
    blocks: [
      {
        title: "Datos recopilados",
        body: [
          "Sin cuenta, tus tareas y objetivos no salen del dispositivo: todo queda guardado solo en este navegador.",
          "Con cuenta, guardamos:",
          {
            list: [
              "el nombre, el correo y la foto de tu cuenta de Google, cuando accedes con Google;",
              "el nombre, el correo y la contraseña (como hash, nunca el texto de la contraseña), cuando creas una cuenta con correo;",
              "las tareas, objetivos, finalizaciones y el historial de días que creas en la app.",
            ],
          },
        ],
      },
      {
        title: "Cookies",
        body: [
          "Nexus solo usa las cookies necesarias para funcionar: una que guarda el idioma elegido y, con cuenta, las de la sesión de inicio. No hay cookies de publicidad ni de seguimiento.",
        ],
      },
      {
        title: "Uso",
        body: [
          "Los datos sirven solo para el acceso y para el funcionamiento de la app, como sincronizar entre el móvil y el ordenador. Nada se vende ni se comparte con terceros, y Nexus no usa anuncios, analíticas ni rastreo.",
        ],
      },
      {
        title: "Almacenamiento",
        body: [
          "Los datos de la cuenta se guardan en una base de datos MySQL externa, y la app está alojada en Vercel. La conexión se hace por HTTPS y cada cuenta solo tiene acceso a sus propios datos.",
        ],
      },
      {
        title: "Notificaciones",
        body: [
          "Si activas los recordatorios con la app cerrada, guardamos en el servidor la suscripción de notificaciones de este dispositivo (una dirección técnica y las claves de cifrado creadas por el navegador) y su zona horaria e idioma, para enviar cada recordatorio a la hora correcta y en tu idioma, incluido el resumen de las 20:00 con las tareas programadas para el día siguiente.",
          "La entrega pasa por el servicio de notificaciones del navegador, gestionado por Google, Mozilla, Apple o Microsoft. El contenido del recordatorio va cifrado y esos servicios no pueden leerlo.",
          "Para no repetir un recordatorio, el servidor guarda un registro de cada envío, con el identificador de la tarea, el día y la hora. Estos registros se borran después de 2 días.",
          "Al desactivar los recordatorios en este dispositivo o cerrar sesión, la suscripción se borra del servidor. Sin conexión, la cancelación ocurre solo en el dispositivo, y el servidor borra la suscripción en el siguiente intento de envío, cuando el servicio de notificaciones la rechace. Al eliminar la cuenta, se borran todas sus suscripciones.",
        ],
      },
      {
        title: "Eliminación",
        body: [
          [
            "Puedes eliminar la cuenta y todos sus datos en cualquier momento, en ",
            { route: "settings", text: "Configuración" },
            ". La eliminación es inmediata y permanente.",
          ],
        ],
      },
    ],
    contact: {
      title: "Contacto",
      lead: "Dudas sobre privacidad:",
      fallback: "Las dudas sobre privacidad pueden enviarse al correo de contacto de Nexus.",
    },
  },
};
