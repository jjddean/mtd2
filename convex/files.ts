import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const insertFile = mutation({
  args: {
    clerkUserId: v.string(),
    transactionId: v.optional(v.string()),
    periodKey: v.optional(v.string()),
    key: v.string(),
    filename: v.string(),
    contentType: v.string(),
    size: v.number(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("files", {
      ...args,
      createdAt: Date.now(),
    });
  },
});

export const listByPeriod = query({
  args: { periodKey: v.string() },
  handler: async (ctx, { periodKey }) => {
    return await ctx.db
      .query("files")
      .withIndex("byPeriodKey", (q) => q.eq("periodKey", periodKey))
      .collect();
  },
});

export const listByPeriodForClerk = query({
  args: {
    clerkUserId: v.string(),
    periodKey: v.string(),
  },
  handler: async (ctx, { clerkUserId, periodKey }) => {
    const rows = await ctx.db
      .query("files")
      .withIndex("byPeriodKey", (q) => q.eq("periodKey", periodKey))
      .collect();
    return rows.filter((row) => row.clerkUserId === clerkUserId);
  },
});

export const getByKeyForClerk = query({
  args: {
    clerkUserId: v.string(),
    key: v.string(),
  },
  handler: async (ctx, { clerkUserId, key }) => {
    const rows = await ctx.db
      .query("files")
      .withIndex("byClerk", (q) => q.eq("clerkUserId", clerkUserId))
      .collect();
    return rows.find((row) => row.key === key) ?? null;
  },
});

export const listByClerk = query({
  args: { clerkUserId: v.string() },
  handler: async (ctx, { clerkUserId }) => {
    return await ctx.db
      .query("files")
      .withIndex("byClerk", (q) => q.eq("clerkUserId", clerkUserId))
      .collect();
  },
});

export const removeByKeys = mutation({
  args: {
    clerkUserId: v.string(),
    keys: v.array(v.string()),
  },
  handler: async (ctx, { clerkUserId, keys }) => {
    if (!keys.length) return 0;
    const rows = await ctx.db
      .query("files")
      .withIndex("byClerk", (q) => q.eq("clerkUserId", clerkUserId))
      .collect();
    const toDelete = rows.filter((row) => keys.includes(row.key));
    for (const row of toDelete) {
      await ctx.db.delete(row._id);
    }
    return toDelete.length;
  },
});
