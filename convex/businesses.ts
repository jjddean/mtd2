import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireUserId } from "./lib/auth";

export const upsertBusiness = mutation({
  args: {
    nino: v.string(),
    utr: v.string(),
    businessName: v.string(),
    businessType: v.union(v.literal("self-employment"), v.literal("uk-property")),
    accountingMethod: v.union(v.literal("cash"), v.literal("accruals")),
    tradingStartDate: v.string(),
  },
  handler: async (ctx, args) => {
    const clerkUserId = await requireUserId(ctx);
    const nino = args.nino.replace(/\s+/g, "").toUpperCase();
    if (!/^[A-CEGHJ-PR-TW-Z]{2}\d{6}[A-D]$/.test(nino)) {
      throw new Error("Invalid NINO format");
    }
    args = { ...args, nino };
    const now = Date.now();
    const existing = await ctx.db
      .query("businesses")
      .withIndex("byClerkUserId", (q) => q.eq("clerkUserId", clerkUserId))
      .unique();
    if (existing) {
      // businessId is set separately (setBusinessId) and kept unless the NINO changes.
      const patch = existing.nino === nino ? args : { ...args, businessId: undefined };
      await ctx.db.patch(existing._id, { ...patch, updatedAt: now });
      return existing._id;
    }
    return await ctx.db.insert("businesses", {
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
      .query("businesses")
      .withIndex("byClerkUserId", (q) => q.eq("clerkUserId", clerkUserId))
      .collect();
  },
});

export const setBusinessId = mutation({
  args: { businessId: v.string() },
  handler: async (ctx, { businessId }) => {
    const clerkUserId = await requireUserId(ctx);
    const existing = await ctx.db
      .query("businesses")
      .withIndex("byClerkUserId", (q) => q.eq("clerkUserId", clerkUserId))
      .unique();
    if (!existing) {
      throw new Error("Save business details first");
    }
    await ctx.db.patch(existing._id, { businessId, updatedAt: Date.now() });
    return existing._id;
  },
});
