const rawDomain =
  process.env.CLERK_FRONTEND_API_URL ??
  process.env.NEXT_PUBLIC_CLERK_FRONTEND_API_URL ??
  "";

const normalizedDomain = rawDomain
  .trim()
  .replace(/[`'",\s]+$/g, "")
  .replace(/\/+$/g, "");

export default {
  providers: [
    {
      domain: normalizedDomain,
      applicationID: "convex",
    },
  ],
};
