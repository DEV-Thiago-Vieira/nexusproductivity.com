import type { LegalDoc } from "./legal";
import type { Locale } from "../../i18n/locales.ts";

export const TERMS: Record<Locale, LegalDoc> = {
  pt: {
    title: "Termos de Uso",
    intro: "Ao usar o Nexus, você concorda com estes termos. Eles são curtos e escritos em linguagem simples.",
    blocks: [
      {
        title: "O que é o Nexus",
        body: [
          "O Nexus é um app gratuito de produtividade pessoal, com tarefas, objetivos e sequências. A conta é opcional: sem conta, os dados ficam só neste aparelho.",
        ],
      },
      {
        title: "Sua conta",
        body: [
          {
            list: [
              "informe dados verdadeiros ao criar a conta;",
              "mantenha sua senha em segurança e não a compartilhe;",
              "cada conta é de uma única pessoa;",
              "entrar com o Google também está sujeito aos termos do Google.",
            ],
          },
        ],
      },
      {
        title: "Uso aceitável",
        body: [
          "Não use o Nexus para abusos, não tente acessar dados de outras pessoas e não sobrecarregue o serviço com acessos automatizados.",
        ],
      },
      {
        title: "Seu conteúdo",
        body: [
          [
            "As tarefas, objetivos e demais dados que você cria são seus. O Nexus só os guarda para fazer o app funcionar, como explica a ",
            { route: "privacy", text: "Política de Privacidade" },
            ".",
          ],
        ],
      },
      {
        title: "Disponibilidade",
        body: [
          "O Nexus é oferecido “no estado em que se encontra”, sem garantias. Ele pode mudar ou ser descontinuado. Não use o app como a única cópia de dados importantes.",
        ],
      },
      {
        title: "Responsabilidade",
        body: [
          "Na extensão máxima permitida por lei, o Nexus não se responsabiliza por perdas ou danos decorrentes do uso ou da impossibilidade de uso do app.",
        ],
      },
      {
        title: "Encerramento da conta",
        body: [
          [
            "Você pode excluir sua conta a qualquer momento, em ",
            { route: "settings", text: "Configurações" },
            ". Podemos suspender contas que violem estes termos.",
          ],
        ],
      },
      {
        title: "Alterações",
        body: ["Estes termos podem mudar. Quando isso acontecer, a data de atualização abaixo também muda."],
      },
      {
        title: "Lei aplicável",
        body: ["Estes termos são regidos pelas leis do Brasil."],
      },
    ],
    contact: {
      title: "Contato",
      lead: "Dúvidas sobre estes termos:",
      fallback: "Dúvidas sobre estes termos podem ser enviadas pelo e-mail de contato do Nexus.",
    },
  },
  en: {
    title: "Terms of Service",
    intro: "By using Nexus, you agree to these terms. They are short and written in plain language.",
    blocks: [
      {
        title: "What Nexus is",
        body: [
          "Nexus is a free personal productivity app, with tasks, goals and streaks. An account is optional: without one, your data stays only on this device.",
        ],
      },
      {
        title: "Your account",
        body: [
          {
            list: [
              "provide accurate information when creating your account;",
              "keep your password secure and do not share it;",
              "each account belongs to a single person;",
              "signing in with Google is also subject to Google's terms.",
            ],
          },
        ],
      },
      {
        title: "Acceptable use",
        body: [
          "Do not use Nexus for abuse, do not try to access other people's data and do not overload the service with automated requests.",
        ],
      },
      {
        title: "Your content",
        body: [
          [
            "The tasks, goals and other data you create are yours. Nexus only stores them to make the app work, as explained in the ",
            { route: "privacy", text: "Privacy Policy" },
            ".",
          ],
        ],
      },
      {
        title: "Availability",
        body: [
          "Nexus is provided “as is”, without warranties. It may change or be discontinued. Do not use the app as the only copy of important data.",
        ],
      },
      {
        title: "Liability",
        body: [
          "To the fullest extent permitted by law, Nexus is not liable for losses or damages arising from the use of, or inability to use, the app.",
        ],
      },
      {
        title: "Account termination",
        body: [
          [
            "You can delete your account at any time, in ",
            { route: "settings", text: "Settings" },
            ". We may suspend accounts that violate these terms.",
          ],
        ],
      },
      {
        title: "Changes",
        body: ["These terms may change. When they do, the update date below changes too."],
      },
      {
        title: "Governing law",
        body: ["These terms are governed by the laws of Brazil."],
      },
    ],
    contact: {
      title: "Contact",
      lead: "Questions about these terms:",
      fallback: "Questions about these terms can be sent to the Nexus contact email.",
    },
  },
  es: {
    title: "Términos de Uso",
    intro: "Al usar Nexus, aceptas estos términos. Son breves y están escritos en lenguaje sencillo.",
    blocks: [
      {
        title: "Qué es Nexus",
        body: [
          "Nexus es una app gratuita de productividad personal, con tareas, objetivos y rachas. La cuenta es opcional: sin cuenta, los datos quedan solo en este dispositivo.",
        ],
      },
      {
        title: "Tu cuenta",
        body: [
          {
            list: [
              "proporciona datos verdaderos al crear la cuenta;",
              "mantén tu contraseña segura y no la compartas;",
              "cada cuenta pertenece a una sola persona;",
              "acceder con Google también está sujeto a los términos de Google.",
            ],
          },
        ],
      },
      {
        title: "Uso aceptable",
        body: [
          "No uses Nexus para abusos, no intentes acceder a datos de otras personas y no sobrecargues el servicio con accesos automatizados.",
        ],
      },
      {
        title: "Tu contenido",
        body: [
          [
            "Las tareas, objetivos y demás datos que creas son tuyos. Nexus solo los guarda para que la app funcione, como explica la ",
            { route: "privacy", text: "Política de Privacidad" },
            ".",
          ],
        ],
      },
      {
        title: "Disponibilidad",
        body: [
          "Nexus se ofrece “tal cual”, sin garantías. Puede cambiar o dejar de estar disponible. No uses la app como la única copia de datos importantes.",
        ],
      },
      {
        title: "Responsabilidad",
        body: [
          "En la máxima medida permitida por la ley, Nexus no se responsabiliza de pérdidas o daños derivados del uso o de la imposibilidad de usar la app.",
        ],
      },
      {
        title: "Cierre de la cuenta",
        body: [
          [
            "Puedes eliminar tu cuenta en cualquier momento, en ",
            { route: "settings", text: "Configuración" },
            ". Podemos suspender las cuentas que infrinjan estos términos.",
          ],
        ],
      },
      {
        title: "Cambios",
        body: ["Estos términos pueden cambiar. Cuando eso ocurra, la fecha de actualización de abajo también cambiará."],
      },
      {
        title: "Ley aplicable",
        body: ["Estos términos se rigen por las leyes de Brasil."],
      },
    ],
    contact: {
      title: "Contacto",
      lead: "Dudas sobre estos términos:",
      fallback: "Las dudas sobre estos términos pueden enviarse al correo de contacto de Nexus.",
    },
  },
};
