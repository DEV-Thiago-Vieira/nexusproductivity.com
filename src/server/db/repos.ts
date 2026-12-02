import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { toDayKey } from "../../shared/lib/dates.ts";
import { DEFAULT_LOCALE, isLocale } from "../../i18n/locales.ts";
import type { AccountDeps } from "../api/account.ts";
import type { CredentialsDeps } from "../auth/credentials.ts";
import type { DispatchRepo } from "../api/push-dispatch.ts";
import type { PushRepo } from "../api/push.ts";
import { db } from "./client.ts";
import type { RegisterDeps } from "../api/register.ts";
import { reclaimDelivery } from "./push-sql.ts";
import { rowsToState, rowsToTasks, stateToRows, type TaskRow } from "./rows.ts";
import type { StateRepo } from "../api/state.ts";

const jsonColumn = (value: unknown) => (value === null ? Prisma.DbNull : (value as Prisma.InputJsonValue));

const hasCode = (e: unknown, code: string) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === code;

const isUniqueViolation = (e: unknown) => hasCode(e, "P2002");

const isForeignKeyViolation = (e: unknown) => hasCode(e, "P2003");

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

const MAX_PUSH_DEVICES = 10;

const endpointHash = (endpoint: string) => createHash("sha256").update(endpoint).digest("hex");

export const pushRepo: PushRepo = {
  async save(userId, { endpoint, ...fields }) {
    const hash = endpointHash(endpoint);
    try {
      await db().pushSubscription.upsert({
        where: { endpointHash: hash },
        create: { userId, endpoint, endpointHash: hash, ...fields },
        update: { userId, ...fields },
      });
    } catch (e) {
      if (isForeignKeyViolation(e)) return false;
      if (!isUniqueViolation(e)) throw e;
    }
    const extra = await db().pushSubscription.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      skip: MAX_PUSH_DEVICES,
      select: { id: true },
    });
    if (extra.length > 0) await db().pushSubscription.deleteMany({ where: { id: { in: extra.map((s) => s.id) } } });
    return true;
  },
  async remove(userId, endpoint) {
    await db().pushSubscription.deleteMany({ where: { userId, endpointHash: endpointHash(endpoint) } });
  },
};

async function tasksByUser(userIds: string[], where: Prisma.TaskWhereInput) {
  const rows = await db().task.findMany({ where: { ...where, userId: { in: userIds } } });
  const byUser = new Map<string, TaskRow[]>(userIds.map((id) => [id, []]));
  for (const { userId, ...row } of rows) byUser.get(userId)?.push(row);
  return new Map([...byUser].map(([id, tasks]) => [id, rowsToTasks(tasks)]));
}

export const dispatchRepo: DispatchRepo = {
  async subscriptions() {
    const rows = await db().pushSubscription.findMany({
      select: { id: true, userId: true, endpoint: true, p256dh: true, auth: true, timeZone: true, locale: true },
    });
    return rows.map((row) => ({ ...row, locale: isLocale(row.locale) ? row.locale : DEFAULT_LOCALE }));
  },
  tasksFor: (userIds, times) => tasksByUser(userIds, { time: { in: times } }),
  scheduledFor: (userIds, days) => tasksByUser(userIds, { type: "scheduled", date: { in: days } }),
  async claim(key, at, staleBefore) {
    try {
      await db().pushDelivery.create({ data: { ...key, claimedAt: at } });
      return true;
    } catch (e) {
      if (isForeignKeyViolation(e)) return false;
      if (!isUniqueViolation(e)) throw e;
    }
    return (await db().$executeRaw(reclaimDelivery(key, at, staleBefore))) > 0;
  },
  async confirm(key, at) {
    await db().pushDelivery.updateMany({ where: key, data: { sentAt: at } });
  },
  async release(key) {
    await db().pushDelivery.deleteMany({ where: { ...key, sentAt: null } });
  },
  async remove(id) {
    await db().pushSubscription.deleteMany({ where: { id } });
  },
  async prune(before) {
    await db().pushDelivery.deleteMany({ where: { claimedAt: { lt: before } } });
  },
};
