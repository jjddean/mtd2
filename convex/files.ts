import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireUserId } from "./lib/auth";

export const insertFile = mutation({
  args: {
    transactionId: v.optional(v.string()),
    periodKey: v.optional(v.string()),
    key: v.string(),
    filename: v.string(),
    contentType: v.string(),
    size: v.number(),
  },
  handler: async (ctx, args) => {
    const clerkUserId = await requireUserId(ctx);
    if (!args.key.startsWith(`${clerkUserId}/`)) {
      throw new Error("Invalid key");
    }
    if (args.transactionId) {
      const txId = ctx.db.normalizeId("transactions", args.transactionId);
      const tx = txId ? await ctx.db.get(txId) : null;
      if (!tx || tx.clerkUserId !== clerkUserId) {
        throw new Error("Transaction not found");
      }
    }
    return await ctx.db.insert("files", {
      ...args,
      clerkUserId,
      createdAt: Date.now(),
    });
  },
});

export const listByPeriodForClerk = query({
  args: { periodKey: v.string() },
  handler: async (ctx, { periodKey }) => {
    const clerkUserId = await requireUserId(ctx);
    return await ctx.db
      .query("files")
      .withIndex("byClerkPeriod", (q) => q.eq("clerkUserId", clerkUserId).eq("periodKey", periodKey))
      .collect();
  },
});

export const getByKeyForClerk = query({
  args: { key: v.string() },
  handler: async (ctx, { key }) => {
    const clerkUserId = await requireUserId(ctx);
    return await ctx.db
      .query("files")
      .withIndex("byClerkKey", (q) => q.eq("clerkUserId", clerkUserId).eq("key", key))
      .unique();
  },
});

export const listByClerk = query({
  args: {},
  handler: async (ctx) => {
    const clerkUserId = await requireUserId(ctx);
    return await ctx.db
      .query("files")
      .withIndex("byClerk", (q) => q.eq("clerkUserId", clerkUserId))
      .collect();
  },
});

export const removeByKeys = mutation({
  args: { keys: v.array(v.string()) },
  handler: async (ctx, { keys }) => {
    const clerkUserId = await requireUserId(ctx);
    let removed = 0;
    for (const key of keys) {
      const row = await ctx.db
        .query("files")
        .withIndex("byClerkKey", (q) => q.eq("clerkUserId", clerkUserId).eq("key", key))
        .unique();
      if (row) {
        await ctx.db.delete(row._id);
        removed += 1;
      }
    }
    return removed;
  },
});
