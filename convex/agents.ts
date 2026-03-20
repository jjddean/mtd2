import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const addClient = mutation({
  args: {
    clerkUserId: v.string(),
    nino: v.string(),
    authorisationCode: v.string(),
    tokenStatus: v.union(v.literal("active"), v.literal("pending")),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    return await ctx.db.insert("agentClients", {
      ...args,
      obligations: 0,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const listByClerk = query({
  args: { clerkUserId: v.string() },
  handler: async (ctx, { clerkUserId }) => {
    return await ctx.db
      .query("agentClients")
      .withIndex("byClerk", (q) => q.eq("clerkUserId", clerkUserId))
      .collect();
  },
});

export const updateObligations = mutation({
  args: {
    id: v.id("agentClients"),
    obligations: v.number(),
    tokenStatus: v.optional(v.union(v.literal("active"), v.literal("pending"))),
  },
  handler: async (ctx, { id, obligations, tokenStatus }) => {
    await ctx.db.patch(id, {
      obligations,
      tokenStatus,
      updatedAt: Date.now(),
    });
    return true;
  },
});
