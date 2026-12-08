import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireUserId } from "./lib/auth";

export const addClient = mutation({
  args: {
    nino: v.string(),
    authorisationCode: v.string(),
    tokenStatus: v.union(v.literal("active"), v.literal("pending")),
  },
  handler: async (ctx, args) => {
    const clerkUserId = await requireUserId(ctx);
    const now = Date.now();
    return await ctx.db.insert("agentClients", {
      ...args,
      clerkUserId,
      obligations: 0,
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
    const clerkUserId = await requireUserId(ctx);
    const row = await ctx.db.get(id);
    if (!row || row.clerkUserId !== clerkUserId) {
      throw new Error("Not found");
    }
    await ctx.db.patch(id, {
      obligations,
      ...(tokenStatus ? { tokenStatus } : {}),
      updatedAt: Date.now(),
    });
    return true;
  },
});
