import { Prisma } from "@prisma/client";
import type { DeliveryKey } from "../api/push-dispatch.ts";

export const toDbDateTime = (date: Date) => date.toISOString().slice(0, 23).replace("T", " ");

export const reclaimDelivery = (key: DeliveryKey, at: Date, staleBefore: Date) => Prisma.sql`
  UPDATE \`push_deliveries\` SET \`claimed_at\` = ${toDbDateTime(at)}
  WHERE \`subscription_id\` = ${key.subscriptionId} AND \`task_id\` = ${key.taskId} AND \`day\` = ${key.day} AND \`time\` = ${key.time}
    AND \`sent_at\` IS NULL AND \`claimed_at\` < ${toDbDateTime(staleBefore)}
`;
