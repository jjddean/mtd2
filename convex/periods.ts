import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireUserId } from "./lib/auth";

export const upsertPeriod = mutation({
  args: {
    businessId: v.optional(v.string()),
    periodKey: v.string(),
    taxYear: v.string(),
    period: v.string(),
    status: v.union(v.literal("draft"), v.literal("submitted"), v.literal("accepted")),
    hmrcReference: v.optional(v.string()),
    payload: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const clerkUserId = await requireUserId(ctx);
    const now = Date.now();
    const existing = await ctx.db
      .query("periods")
      .withIndex("byClerkPeriodKey", (q) => q.eq("clerkUserId", clerkUserId).eq("periodKey", args.periodKey))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, { ...args, updatedAt: now });
      return existing._id;
    }
    return await ctx.db.insert("periods", {
      ...args,
      clerkUserId,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const listByClerk = query({
  args: {},
  handler: async (ctx) => {
    const clerkUserId = await requireUserId(ctx);
    return await ctx.db
      .query("periods")
      .withIndex("byClerk", (q) => q.eq("clerkUserId", clerkUserId))
      .collect();
  },
});

export const listRecentLogs = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, { limit }) => {
    const clerkUserId = await requireUserId(ctx);
    return await ctx.db
      .query("auditLog")
      .withIndex("byClerk", (q) => q.eq("clerkUserId", clerkUserId))
      .order("desc")
      .take(Math.min(Math.max(limit ?? 10, 1), 100));
  },
});

export const insertLog = mutation({
  args: {
    action: v.string(),
    entity: v.string(),
    entityId: v.optional(v.string()),
    meta: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const clerkUserId = await requireUserId(ctx);
    return await ctx.db.insert("auditLog", {
      ...args,
      clerkUserId,
      createdAt: Date.now(),
    });
  },
});
