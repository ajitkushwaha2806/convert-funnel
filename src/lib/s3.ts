import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import crypto from "crypto";

function getS3Config() {
  const bucket = process.env.AWS_S3_BUCKET?.trim();
  const region = process.env.AWS_REGION?.trim() || "ap-south-1";
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY?.trim();
  const publicBaseUrl = process.env.AWS_S3_PUBLIC_URL?.trim();

  if (!bucket || !accessKeyId || !secretAccessKey) {
    return null;
  }

  return { bucket, region, accessKeyId, secretAccessKey, publicBaseUrl };
}

export function isS3Configured(): boolean {
  return Boolean(getS3Config());
}

function extensionFromMime(mimeType: string): string {
  const m = mimeType.toLowerCase();
  if (m.includes("mp4") || m.includes("m4a")) return "m4a";
  if (m.includes("mpeg") || m.includes("mp3")) return "mp3";
  if (m.includes("wav")) return "wav";
  if (m.includes("ogg")) return "ogg";
  if (m.includes("amr")) return "amr";
  if (m.includes("3gp")) return "3gp";
  return "webm";
}

/**
 * Upload a call recording into the `leadio/` folder inside the configured S3 bucket.
 */
export async function uploadLeadioRecordingToS3(params: {
  buffer: Buffer;
  mimeType: string;
  leadId: string;
  organisationId?: string;
}): Promise<{ key: string; url: string } | null> {
  const cfg = getS3Config();
  if (!cfg) return null;

  const client = new S3Client({
    region: cfg.region,
    credentials: {
      accessKeyId: cfg.accessKeyId,
      secretAccessKey: cfg.secretAccessKey,
    },
  });

  const ext = extensionFromMime(params.mimeType);
  const orgSegment = (params.organisationId || "default").replace(/[^a-zA-Z0-9_-]/g, "");
  const leadSegment = params.leadId.replace(/[^a-zA-Z0-9_-]/g, "");
  const uniqueId = crypto.randomBytes(6).toString("hex");
  const key = `leadio/recordings/${orgSegment}/${leadSegment}/${Date.now()}-${uniqueId}.${ext}`;

  await client.send(
    new PutObjectCommand({
      Bucket: cfg.bucket,
      Key: key,
      Body: params.buffer,
      ContentType: params.mimeType || "audio/mp4",
      CacheControl: "public, max-age=31536000, immutable",
    })
  );

  const baseUrl =
    cfg.publicBaseUrl?.replace(/\/+$/, "") ||
    `https://${cfg.bucket}.s3.${cfg.region}.amazonaws.com`;

  return {
    key,
    url: `${baseUrl}/${key}`,
  };
}
