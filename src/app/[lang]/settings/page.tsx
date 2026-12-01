import type { Metadata } from "next";
import { Settings } from "@/features/account/settings";
import { localeMetadata } from "../metadata";

export function generateMetadata({ params }: PageProps<"/[lang]/settings">): Promise<Metadata> {
  return localeMetadata(params, "settings", (meta) => ({ title: meta.settings }));
}

export default function SettingsPage() {
  return <Settings />;
}
