// Fails fast when required env vars are missing. Runs before `dev` and `build`.
// Locally, vars come from .env.local (restore with `npm run env:pull`); on Vercel, from project settings.
import { existsSync, readFileSync } from "node:fs";

const REQUIRED = [
  "NEXT_PUBLIC_CONVEX_URL",
  "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
  "CLERK_SECRET_KEY",
  "HMRC_ENVIRONMENT",
  "HMRC_CLIENT_ID",
  "HMRC_CLIENT_SECRET",
  "HMRC_REDIRECT_URI",
  "HMRC_TOKEN_ENCRYPTION_KEY",
];

const fileVars = {};
if (existsSync(".env.local")) {
  for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) fileVars[m[1]] = m[2].replace(/^"(.*)"$/, "$1");
  }
}

const missing = REQUIRED.filter((k) => !(process.env[k] || fileVars[k]));
if (missing.length) {
  console.error(`\nMissing env vars: ${missing.join(", ")}`);
  if (!process.env.VERCEL) console.error("Run `npm run env:pull` to restore .env.local from Vercel.\n");
  process.exit(1);
}
const key = process.env.HMRC_TOKEN_ENCRYPTION_KEY || fileVars.HMRC_TOKEN_ENCRYPTION_KEY;
if (Buffer.from(key, "base64").length !== 32) {
  console.error("HMRC_TOKEN_ENCRYPTION_KEY must be 32 bytes, base64-encoded.");
  process.exit(1);
}
console.log("env check ok");
