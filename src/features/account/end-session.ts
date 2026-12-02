import { signOut } from "next-auth/react";
import { turnOffPush } from "@/features/reminders/browser-push.ts";
import { signOutAfter } from "@/features/reminders/push.ts";

export const endSession = () => signOutAfter(turnOffPush, () => signOut({ redirect: false }));
