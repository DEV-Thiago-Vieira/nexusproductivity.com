export const SITE_URL = URL.parse(process.env.SITE_URL ?? "") ?? new URL("http://localhost:3000");

export function httpsUrl(value: string | undefined): string | null {
  const url = URL.parse(value?.trim() ?? "");
  return url?.protocol === "https:" && url.hostname ? url.toString() : null;
}

export const DONATION_URL = httpsUrl(process.env.NEXT_PUBLIC_DONATION_URL);
