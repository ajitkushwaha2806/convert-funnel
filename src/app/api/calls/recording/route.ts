import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { CallRecordingModel } from "@/models/CallRecording.model";
import { getSessionFromRequest } from "@/lib/auth-session";
import { uploadLeadioRecordingToS3 } from "@/lib/s3";

export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const session = await getSessionFromRequest(request);
    const formData = await request.formData();

    const file = formData.get("file") as File | null;
    const leadId = String(formData.get("leadId") || "");
    const organisationId = String(formData.get("organisationId") || "") || undefined;
    const durationRaw = formData.get("durationSec");
    const durationSec = durationRaw ? Number(durationRaw) : undefined;
    const parsedDuration = isNaN(Number(durationSec)) ? undefined : durationSec;

    if (!file || !leadId) {
      return NextResponse.json(
        { error: "file and leadId are required" },
        { status: 400 }
      );
    }

    if (file.size > 15 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Recording file must be under 15 MB" },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const mimeType = file.type || "audio/webm";

    // Upload to S3 `leadio/recordings/...` when AWS credentials & bucket are configured
    const s3Result = await uploadLeadioRecordingToS3({
      buffer,
      mimeType,
      leadId,
      organisationId,
    });

    if (s3Result) {
      return NextResponse.json({
        id: s3Result.key,
        storage: "s3",
        url: s3Result.url,
        durationSec: parsedDuration,
      });
    }

    // Fallback to MongoDB when S3 env vars are not configured
    const doc = await CallRecordingModel.create({
      leadId,
      organisationId,
      mimeType,
      size: buffer.length,
      durationSec: parsedDuration,
      data: buffer,
      uploadedBy: session?.email || session?.name || "Staff",
    });

    return NextResponse.json({
      id: doc._id.toString(),
      storage: "mongodb",
      url: `/api/calls/recording/${doc._id.toString()}`,
      durationSec: doc.durationSec,
    });
  } catch (error: unknown) {
    console.error("POST /api/calls/recording error:", error);
    const message = error instanceof Error ? error.message : "Failed to save recording";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
