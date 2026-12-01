import type { Metadata } from "next";
import { Nexus } from "@/features/home/nexus";
import { localeMetadata } from "./metadata";

export function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  return localeMetadata(params, "home", (meta) => ({ title: meta.home }));
}

export default function Home() {
  return <Nexus />;
}
