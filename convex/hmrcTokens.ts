import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireUserId } from "./lib/auth";

// Token values are AES-256-GCM ciphertext produced server-side (lib/auth/token-crypto.ts).
// The encryption key never reaches Convex or the browser.

export const upsertTokens = mutation({
  args: {
    accessToken: v.string(),
    refreshToken: v.string(),
    tokenType: v.string(),
    scope: v.optional(v.string()),
    expiresAt: v.number(),
  },
  handler: async (ctx, args) => {
    const clerkUserId = await requireUserId(ctx);
    const now = Date.now();
    const existing = await ctx.db
      .query("hmrcTokens")
      .withIndex("byClerkUserId", (q) => q.eq("clerkUserId", clerkUserId))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, { ...args, updatedAt: now });
      return existing._id;
    }
    return await ctx.db.insert("hmrcTokens", {
      ...args,
      clerkUserId,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const getTokens = query({
  args: {},
  handler: async (ctx) => {
    const clerkUserId = await requireUserId(ctx);
    return await ctx.db
      .query("hmrcTokens")
      .withIndex("byClerkUserId", (q) => q.eq("clerkUserId", clerkUserId))
      .unique();
  },
});

// Connection status for the UI: never returns token values.
export const getStatus = query({
  args: {},
  handler: async (ctx) => {
    const clerkUserId = await requireUserId(ctx);
    const record = await ctx.db
      .query("hmrcTokens")
      .withIndex("byClerkUserId", (q) => q.eq("clerkUserId", clerkUserId))
      .unique();
    return { connected: Boolean(record), expiresAt: record?.expiresAt ?? null };
  },
});

export const clearTokens = mutation({
  args: {},
  handler: async (ctx) => {
    const clerkUserId = await requireUserId(ctx);
    const existing = await ctx.db
      .query("hmrcTokens")
      .withIndex("byClerkUserId", (q) => q.eq("clerkUserId", clerkUserId))
      .unique();
    if (!existing) {
      return false;
    }
    await ctx.db.delete(existing._id);
    return true;
  },
});
