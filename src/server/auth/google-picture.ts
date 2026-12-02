const MAX_LENGTH = 2048;

export function googlePicture(provider: string | undefined, profile: unknown): string | null {
  if (provider !== "google" || typeof profile !== "object" || profile === null) return null;
  const picture = (profile as { picture?: unknown }).picture;
  if (typeof picture !== "string" || picture.length > MAX_LENGTH) return null;
  try {
    return new URL(picture).protocol === "https:" ? picture : null;
  } catch {
    return null;
  }
}

export function missingPicture(current: string | null | undefined, provider: string | undefined, profile: unknown): string | null {
  return current ? null : googlePicture(provider, profile);
}
