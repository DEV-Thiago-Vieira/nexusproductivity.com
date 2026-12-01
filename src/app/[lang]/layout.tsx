import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { notFound } from "next/navigation";
import { LocaleProvider } from "@/i18n/provider";
import { Providers } from "@/shared/ui/providers";
import { getDictionary } from "@/i18n/dictionaries/index.ts";
import { DEFAULT_LOCALE, HTML_LANG, isLocale, LOCALES } from "@/i18n/locales.ts";
import { SITE_URL } from "@/shared/lib/site.ts";
import { themeScript } from "@/shared/lib/theme.ts";
import "../globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  return {
    title: "Nexus",
    metadataBase: SITE_URL,
    description: getDictionary(isLocale(lang) ? lang : DEFAULT_LOCALE).meta.description,
    applicationName: "Nexus",
    appleWebApp: { capable: true, title: "Nexus", statusBarStyle: "default" },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: "#f7f6f3",
};

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <html lang={HTML_LANG[lang]} data-theme="light" className={`${jakarta.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <LocaleProvider locale={lang}>
          <Providers>{children}</Providers>
        </LocaleProvider>
      </body>
    </html>
  );
}
