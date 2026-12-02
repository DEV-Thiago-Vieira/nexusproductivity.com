import { useCallback } from "react";
import { useSession } from "next-auth/react";
import { promptReminders } from "./browser-push.ts";

export function useReminderPrompt() {
  const { status } = useSession();
  return useCallback(() => promptReminders(status === "authenticated"), [status]);
}
