import { NextResponse } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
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

export async function GET(request: Request) {
  const userId = await requireClerkUser();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const s3 = client();
  const bucket = process.env.R2_BUCKET_NAME;
  if (!s3 || !bucket) {
    return NextResponse.json({ error: "R2 not configured" }, { status: 500 });
  }
  const { searchParams } = new URL(request.url);
  const key = searchParams.get("key");
  if (!key) {
    return NextResponse.json({ error: "Missing key" }, { status: 400 });
  }
  const file = await convex.query(api.files.getByKeyForClerk, {
    clerkUserId: userId,
    key,
  });
  if (!file) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }
  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: key,
  });
  const url = await getSignedUrl(s3, command, { expiresIn: 60 * 10 });
  return NextResponse.json({ url, expiresIn: 600 });
}
