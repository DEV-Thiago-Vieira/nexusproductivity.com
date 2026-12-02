import { ImageResponse } from "next/og";
import { AppIconArt } from "@/shared/ui/app-icon-art";

const ICONS = [
  { id: "32", size: 32, shape: "circle" },
  { id: "192", size: 192, shape: "circle" },
  { id: "512", size: 512, shape: "circle" },
  { id: "maskable", size: 512, shape: "square" },
] as const;

export function generateImageMetadata() {
  return ICONS.map(({ id, size }) => ({ id, contentType: "image/png", size: { width: size, height: size } }));
}

export default async function Icon({ id }: { id: Promise<string> }) {
  const key = await id;
  const icon = ICONS.find((i) => i.id === key) ?? ICONS[0];
  return new ImageResponse(<AppIconArt size={icon.size} shape={icon.shape} />, { width: icon.size, height: icon.size });
}
