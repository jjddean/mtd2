import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const upsertPeriod = mutation({
  args: {
    clerkUserId: v.string(),
    businessId: v.optional(v.string()),
    periodKey: v.string(),
    taxYear: v.string(),
    period: v.string(),
    status: v.union(v.literal("draft"), v.literal("submitted"), v.literal("accepted")),
    hmrcReference: v.optional(v.string()),
    payload: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const existing = await ctx.db
      .query("periods")
      .withIndex("byPeriodKey", (q) => q.eq("periodKey", args.periodKey))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, { ...args, updatedAt: now });
      return existing._id;
    }
    return await ctx.db.insert("periods", {
      ...args,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const listByClerk = query({
  args: { clerkUserId: v.string() },
  handler: async (ctx, { clerkUserId }) => {
    return await ctx.db
      .query("periods")
      .withIndex("byClerk", (q) => q.eq("clerkUserId", clerkUserId))
      .collect();
  },
});

export const listRecentLogs = query({
  args: {
    clerkUserId: v.string(),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { clerkUserId, limit }) => {
    return await ctx.db
      .query("auditLog")
      .withIndex("byClerk", (q) => q.eq("clerkUserId", clerkUserId))
      .order("desc")
      .take(limit ?? 10);
  },
});

export const insertLog = mutation({
  args: {
    clerkUserId: v.string(),
    action: v.string(),
    entity: v.string(),
    entityId: v.optional(v.string()),
    meta: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("auditLog", {
      ...args,
      createdAt: Date.now(),
    });
  },
});
