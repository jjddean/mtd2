import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const upsertBusiness = mutation({
  args: {
    clerkUserId: v.string(),
    businessId: v.optional(v.string()),
    nino: v.string(),
    utr: v.string(),
    businessName: v.string(),
    businessType: v.union(v.literal("self-employment"), v.literal("uk-property")),
    accountingMethod: v.union(v.literal("cash"), v.literal("accruals")),
    tradingStartDate: v.string(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const existing = await ctx.db
      .query("businesses")
      .withIndex("byClerkUserId", (q) => q.eq("clerkUserId", args.clerkUserId))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, { ...args, updatedAt: now });
      return existing._id;
    }
    return await ctx.db.insert("businesses", {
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
      .query("businesses")
      .withIndex("byClerkUserId", (q) => q.eq("clerkUserId", clerkUserId))
      .collect();
  },
});
