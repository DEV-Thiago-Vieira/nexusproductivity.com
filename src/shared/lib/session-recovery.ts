type Target = Pick<EventTarget, "addEventListener" | "removeEventListener">;

export function watchReconnect(target: Target, status: string, recover: () => Promise<unknown>) {
  if (status !== "unauthenticated") return () => {};
  const listener = () => void recover().catch(() => undefined);
  target.addEventListener("online", listener);
  return () => target.removeEventListener("online", listener);
}
