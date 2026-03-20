import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const insertBatch = mutation({
  args: {
    clerkUserId: v.string(),
    businessId: v.optional(v.string()),
    periodKey: v.string(),
    source: v.optional(v.string()),
    rows: v.array(
      v.object({
        date: v.string(),
        description: v.string(),
        debit: v.number(),
        credit: v.number(),
      })
    ),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const ids = [];
    for (const row of args.rows) {
      const id = await ctx.db.insert("transactions", {
        clerkUserId: args.clerkUserId,
        businessId: args.businessId,
        periodKey: args.periodKey,
        source: args.source,
        date: row.date,
        description: row.description,
        debit: row.debit,
        credit: row.credit,
        reviewed: false,
        createdAt: now,
        updatedAt: now,
      });
      ids.push(id);
    }
    return ids;
  },
});

export const listByPeriod = query({
  args: { periodKey: v.string() },
  handler: async (ctx, { periodKey }) => {
    return await ctx.db
      .query("transactions")
      .withIndex("byPeriod", (q) => q.eq("periodKey", periodKey))
      .collect();
  },
});

export const listByBusiness = query({
  args: { businessId: v.string() },
  handler: async (ctx, { businessId }) => {
    return await ctx.db
      .query("transactions")
      .withIndex("byBusiness", (q) => q.eq("businessId", businessId))
      .collect();
  },
});

export const markReviewed = mutation({
  args: {
    transactionId: v.id("transactions"),
    reviewed: v.boolean(),
    category: v.optional(v.string()),
    vatCode: v.optional(v.string()),
    confidence: v.optional(v.number()),
    reasoning: v.optional(v.string()),
  },
  handler: async (ctx, { transactionId, ...rest }) => {
    await ctx.db.patch(transactionId, { ...rest, updatedAt: Date.now() });
    return true;
  },
});

export const remove = mutation({
  args: { transactionId: v.id("transactions") },
  handler: async (ctx, { transactionId }) => {
    await ctx.db.delete(transactionId);
    return true;
  },
});
