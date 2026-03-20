import { NextResponse } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import { DeleteObjectsCommand, S3Client } from "@aws-sdk/client-s3";
import { api } from "@/convex/_generated/api";
import { requireClerkUser } from "@/lib/hmrc/route-helpers";

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL ?? "");

function client() {
  const accessKeyId = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID ?? process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY ?? process.env.R2_SECRET_ACCESS_KEY;
  const endpoint = process.env.R2_ENDPOINT;
  if (!accessKeyId || !secretAccessKey || !endpoint) {
    return null;
  }
  return new S3Client({
    region: "auto",
    endpoint,
    credentials: { accessKeyId, secretAccessKey },
  });
}

export async function POST(request: Request) {
  const userId = await requireClerkUser();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const s3 = client();
  const bucket = process.env.R2_BUCKET_NAME;
  if (!s3 || !bucket) {
    return NextResponse.json({ error: "R2 not configured" }, { status: 500 });
  }
  const body = await request.json().catch(() => ({}));
  const days = Number(body?.days ?? 90);
  const safeDays = Number.isFinite(days) ? Math.min(3650, Math.max(7, Math.floor(days))) : 90;
  const cutoff = Date.now() - safeDays * 24 * 60 * 60 * 1000;
  const files = await convex.query(api.files.listByClerk, { clerkUserId: userId });
  const expired = files.filter((file) => file.createdAt < cutoff);
  if (!expired.length) {
    return NextResponse.json({ deleted: 0, cutoffDays: safeDays });
  }
  await s3.send(
    new DeleteObjectsCommand({
      Bucket: bucket,
      Delete: {
        Objects: expired.map((file) => ({ Key: file.key })),
      },
    })
  );
  const removed = await convex.mutation(api.files.removeByKeys, {
    clerkUserId: userId,
    keys: expired.map((file) => file.key),
  });
  return NextResponse.json({ deleted: removed, cutoffDays: safeDays });
}
