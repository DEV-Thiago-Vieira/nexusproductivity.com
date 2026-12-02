type Registration = { unregister: () => Promise<boolean> };

type Container = {
  register: (url: string, options: RegistrationOptions) => Promise<unknown>;
  getRegistrations: () => Promise<readonly Registration[]>;
};

export async function syncServiceWorker(container: Container | undefined, { production, release }: { production: boolean; release: string }) {
  if (!container) return;
  try {
    if (production) {
      await container.register(`/sw.js?v=${encodeURIComponent(release)}`, { scope: "/", updateViaCache: "none" });
      return;
    }
    const registrations = await container.getRegistrations();
    await Promise.all(registrations.map((registration) => registration.unregister()));
  } catch {
    return;
  }
}
