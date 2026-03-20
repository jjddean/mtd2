import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL ?? "");

export async function writeTrailLog(args: {
  clerkUserId: string;
  action: string;
  entity: string;
  entityId?: string;
  meta?: Record<string, unknown>;
}) {
  try {
    await convex.mutation(api.periods.insertLog, {
      clerkUserId: args.clerkUserId,
      action: args.action,
      entity: args.entity,
      entityId: args.entityId,
      meta: args.meta,
    });
  } catch {
    return;
  }
}
