import type { Metadata } from "next";
import { StatusPage } from "@/features/status/status-page";
import { localeMetadata } from "../metadata";

export function generateMetadata({ params }: PageProps<"/[lang]/status">): Promise<Metadata> {
  return localeMetadata(params, "status", (meta) => ({ title: meta.status }));
}

export default function Status() {
  return <StatusPage />;
}
