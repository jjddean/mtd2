import { api } from "@/convex/_generated/api";
import { getUserConvex } from "@/lib/convex/server";

// Writes an audit entry for the current signed-in user.
// clerkUserId is accepted for call-site compatibility; Convex uses the auth identity.
export async function writeTrailLog(args: {
  clerkUserId?: string;
  action: string;
  entity: string;
  entityId?: string;
  meta?: Record<string, unknown>;
}) {
  try {
    const convex = await getUserConvex();
    await convex.mutation(api.periods.insertLog, {
      action: args.action,
      entity: args.entity,
      entityId: args.entityId,
      meta: args.meta,
    });
  } catch {
    return;
  }
}
