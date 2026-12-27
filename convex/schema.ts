import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { paymentAttemptSchemaValidator } from "./paymentAttemptTypes";

export default defineSchema({
    users: defineTable({
      name: v.string(),
      externalId: v.string(),
    }).index("byExternalId", ["externalId"]),
    
    paymentAttempts: defineTable(paymentAttemptSchemaValidator)
      .index("byPaymentId", ["payment_id"])
      .index("byUserId", ["userId"])
      .index("byPayerUserId", ["payer.user_id"]),
    hmrcTokens: defineTable({
      clerkUserId: v.string(),
      accessToken: v.string(),
      refreshToken: v.string(),
      tokenType: v.string(),
      scope: v.optional(v.string()),
      expiresAt: v.number(),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("byClerkUserId", ["clerkUserId"]),
    businesses: defineTable({
      clerkUserId: v.string(),
      businessId: v.optional(v.string()),
      nino: v.string(),
      utr: v.string(),
      businessName: v.string(),
      businessType: v.union(v.literal("self-employment"), v.literal("uk-property")),
      accountingMethod: v.union(v.literal("cash"), v.literal("accruals")),
      tradingStartDate: v.string(),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("byClerkUserId", ["clerkUserId"])
      .index("byBusinessId", ["businessId"]),
    transactions: defineTable({
      clerkUserId: v.string(),
      businessId: v.optional(v.string()),
      periodKey: v.string(),
      source: v.optional(v.string()),
      date: v.string(),
      description: v.string(),
      debit: v.number(),
      credit: v.number(),
      category: v.optional(v.string()),
      vatCode: v.optional(v.string()),
      confidence: v.optional(v.number()),
      reasoning: v.optional(v.string()),
      reviewed: v.boolean(),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("byClerk", ["clerkUserId"])
      .index("byPeriod", ["periodKey"])
      .index("byBusiness", ["businessId"])
      .index("byClerkPeriod", ["clerkUserId", "periodKey"])
      .index("byClerkBusiness", ["clerkUserId", "businessId"]),
    periods: defineTable({
      clerkUserId: v.string(),
      businessId: v.optional(v.string()),
      periodKey: v.string(),
      taxYear: v.string(),
      period: v.string(),
      status: v.union(v.literal("draft"), v.literal("submitted"), v.literal("accepted")),
      hmrcReference: v.optional(v.string()),
      payload: v.optional(v.any()),
      updatedAt: v.number(),
      createdAt: v.number(),
    })
      .index("byClerk", ["clerkUserId"])
      .index("byPeriodKey", ["periodKey"])
      .index("byBusiness", ["businessId"])
      .index("byClerkPeriodKey", ["clerkUserId", "periodKey"]),
    agentClients: defineTable({
      clerkUserId: v.string(),
      nino: v.string(),
      authorisationCode: v.string(),
      obligations: v.number(),
      tokenStatus: v.union(v.literal("active"), v.literal("pending")),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
      .index("byClerk", ["clerkUserId"])
      .index("byNino", ["nino"]),
    files: defineTable({
      clerkUserId: v.string(),
      transactionId: v.optional(v.string()),
      periodKey: v.optional(v.string()),
      key: v.string(),
      filename: v.string(),
      contentType: v.string(),
      size: v.number(),
      createdAt: v.number(),
    })
      .index("byClerk", ["clerkUserId"])
      .index("byPeriodKey", ["periodKey"])
      .index("byClerkPeriod", ["clerkUserId", "periodKey"])
      .index("byClerkKey", ["clerkUserId", "key"]),
    auditLog: defineTable({
      clerkUserId: v.string(),
      action: v.string(),
      entity: v.string(),
      entityId: v.optional(v.string()),
      meta: v.optional(v.any()),
      createdAt: v.number(),
    })
      .index("byClerk", ["clerkUserId"])
      .index("byEntity", ["entity"]),
  });
