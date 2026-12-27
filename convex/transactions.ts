import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { requireUserId } from "./lib/auth";

async function getOwned(ctx: QueryCtx, clerkUserId: string, transactionId: Id<"transactions">) {
  const row = await ctx.db.get(transactionId);
  if (!row || row.clerkUserId !== clerkUserId) {
    throw new Error("Not found");
  }
  return row;
}

export const insertBatch = mutation({
  args: {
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
    const clerkUserId = await requireUserId(ctx);
    const now = Date.now();
    const ids = [];
    for (const row of args.rows) {
      const id = await ctx.db.insert("transactions", {
        clerkUserId,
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
    const clerkUserId = await requireUserId(ctx);
    return await ctx.db
      .query("transactions")
      .withIndex("byClerkPeriod", (q) => q.eq("clerkUserId", clerkUserId).eq("periodKey", periodKey))
      .collect();
  },
});

export const listByBusiness = query({
  args: { businessId: v.string() },
  handler: async (ctx, { businessId }) => {
    const clerkUserId = await requireUserId(ctx);
    return await ctx.db
      .query("transactions")
      .withIndex("byClerkBusiness", (q) => q.eq("clerkUserId", clerkUserId).eq("businessId", businessId))
      .collect();
  },
});

// Transactions dated within [fromDate, toDate] (ISO YYYY-MM-DD, inclusive) for the caller.
export const listByDateRange = query({
  args: { fromDate: v.string(), toDate: v.string() },
  handler: async (ctx, { fromDate, toDate }) => {
    const clerkUserId = await requireUserId(ctx);
    const rows = await ctx.db
      .query("transactions")
      .withIndex("byClerk", (q) => q.eq("clerkUserId", clerkUserId))
      .collect();
    return rows.filter((row) => row.date >= fromDate && row.date <= toDate);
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
    const clerkUserId = await requireUserId(ctx);
    await getOwned(ctx, clerkUserId, transactionId);
    await ctx.db.patch(transactionId, { ...rest, updatedAt: Date.now() });
    return true;
  },
});

export const remove = mutation({
  args: { transactionId: v.id("transactions") },
  handler: async (ctx, { transactionId }) => {
    const clerkUserId = await requireUserId(ctx);
    await getOwned(ctx, clerkUserId, transactionId);
    await ctx.db.delete(transactionId);
    return true;
  },
});
