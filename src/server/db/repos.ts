import { Prisma } from "@prisma/client";
import { toDayKey } from "../../shared/lib/dates.ts";
import type { AccountDeps } from "../api/account.ts";
import type { CredentialsDeps } from "../auth/credentials.ts";
import { db } from "./client.ts";
import type { RegisterDeps } from "../api/register.ts";
import { rowsToState, stateToRows } from "./rows.ts";
import type { StateRepo } from "../api/state.ts";

const jsonColumn = (value: unknown) => (value === null ? Prisma.DbNull : (value as Prisma.InputJsonValue));

const isUniqueViolation = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";

export const userRepo: RegisterDeps["users"] & Pick<CredentialsDeps, "findByEmail"> = {
  async create(user) {
    try {
      return await db().user.create({ data: user, select: { id: true } });
    } catch (e) {
      if (isUniqueViolation(e)) return null;
      throw e;
    }
  },
  findByEmail: (email) =>
    db().user.findUnique({ where: { email }, select: { id: true, name: true, email: true, image: true, passwordHash: true } }),
};

export async function pingDatabase(): Promise<void> {
  await db().$queryRaw`SELECT 1`;
}

export const accountRepo: AccountDeps["users"] = {
  remove: async (id) => (await db().user.deleteMany({ where: { id } })).count > 0,
  async signInMethods(id) {
    const user = await db().user.findUnique({
      where: { id },
      select: { passwordHash: true, accounts: { where: { provider: "google" }, select: { provider: true } } },
    });
    return user && { password: user.passwordHash !== null, google: user.accounts.length > 0 };
  },
  async unlinkGoogle(id) {
    await db().account.deleteMany({ where: { userId: id, provider: "google" } });
  },
  rename: async (id, name) => (await db().user.updateMany({ where: { id }, data: { name } })).count > 0,
};

const userStateSelect = {
  revision: true,
  streakLength: true,
  streakBest: true,
  streakTotalCycles: true,
  streakCompletedDays: true,
  streakLastDay: true,
  showDone: true,
} as const;

export const stateRepo: StateRepo = {
  load: (userId) =>
    db().$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: userId }, select: userStateSelect });
      if (!user) return null;
      if (user.revision === 0) return { state: null, revision: 0 };
      const owned = { where: { userId } };
      const tasks = await tx.task.findMany(owned);
      const goals = await tx.goal.findMany(owned);
      const completions = await tx.taskCompletion.findMany(owned);
      const history = await tx.dayRecord.findMany({ ...owned, orderBy: { day: "asc" } });
      const { revision, ...row } = user;
      return { state: rowsToState({ user: row, tasks, goals, completions, history }, toDayKey(new Date())), revision };
    }),

  save: (userId, state, baseRevision) =>
    db().$transaction(
      async (tx) => {
        const rows = stateToRows(state);
        const { count } = await tx.user.updateMany({
          where: { id: userId, revision: baseRevision },
          data: { ...rows.user, revision: { increment: 1 }, syncedAt: new Date() },
        });
        if (count === 0) return null;
        const owned = { where: { userId } };
        await tx.task.deleteMany(owned);
        await tx.goal.deleteMany(owned);
        await tx.taskCompletion.deleteMany(owned);
        await tx.dayRecord.deleteMany(owned);
        await tx.task.createMany({ data: rows.tasks.map((t) => ({ ...t, userId, weekdays: jsonColumn(t.weekdays) })) });
        await tx.goal.createMany({ data: rows.goals.map((g) => ({ ...g, userId, closedTaskIds: jsonColumn(g.closedTaskIds) })) });
        await tx.taskCompletion.createMany({ data: rows.completions.map((c) => ({ ...c, userId })) });
        await tx.dayRecord.createMany({ data: rows.history.map((r) => ({ ...r, userId })) });
        return baseRevision + 1;
      },
      { maxWait: 10_000, timeout: 30_000 },
    ),
};
