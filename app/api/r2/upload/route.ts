import { NextResponse } from "next/server";
import { ConvexHttpClient } from "convex/browser";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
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
  const bucket = process.env.R2_BUCKET_NAME;
  const s3 = client();
  if (!bucket || !s3) {
    return NextResponse.json({ error: "R2 not configured" }, { status: 500 });
  }
  const formData = await request.formData();
  const file = formData.get("file");
  const periodKey = String(formData.get("periodKey") ?? "");
  const transactionId = String(formData.get("transactionId") ?? "");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing file" }, { status: 400 });
  }
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    return NextResponse.json({ error: "Invalid image type" }, { status: 400 });
  }
  if (file.size > 8 * 1024 * 1024) {
    return NextResponse.json({ error: "Image too large" }, { status: 400 });
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const key = `${userId}/${Date.now()}-${safeName}`;
  const body = Buffer.from(await file.arrayBuffer());
  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: file.type,
    })
  );
  await convex.mutation(api.files.insertFile, {
    clerkUserId: userId,
    transactionId: transactionId || undefined,
    periodKey: periodKey || undefined,
    key,
    filename: file.name,
    contentType: file.type,
    size: file.size,
  });
  return NextResponse.json({ ok: true, key });
}
