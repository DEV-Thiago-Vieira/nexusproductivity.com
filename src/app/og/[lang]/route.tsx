import { ImageResponse } from "next/og";
import { getDictionary } from "@/i18n/dictionaries/index.ts";
import { isLocale, LOCALES } from "@/i18n/locales.ts";
import { AppIconArt } from "@/shared/ui/app-icon-art";

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

const STREAK = [1, 1, 1, 1, 1, 0, 0];

export async function GET(_request: Request, { params }: RouteContext<"/og/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) return new Response("Not found", { status: 404 });
  const { meta } = getDictionary(lang);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 96px", background: "#f7f6f3", color: "#1c1917" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 32 }}>
          <div style={{ display: "flex", width: 132, height: 132, borderRadius: 32, overflow: "hidden" }}>
            <AppIconArt size={132} />
          </div>
          <div style={{ fontSize: 104, fontWeight: 800, letterSpacing: -3 }}>Nexus</div>
        </div>
        <div style={{ marginTop: 44, fontSize: 52, fontWeight: 700, lineHeight: 1.15, maxWidth: 940 }}>{meta.ogTagline}</div>
        <div style={{ marginTop: 28, fontSize: 30, color: "#78716c" }}>{meta.ogFeatures}</div>
        <div style={{ display: "flex", gap: 14, marginTop: 56 }}>
          {STREAK.map((on, i) => (
            <div key={i} style={{ width: 110, height: 16, borderRadius: 8, background: on ? "#ef4444" : "#e7e5e4" }} />
          ))}
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
