import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { CallRecordingModel } from "@/models/CallRecording.model";
import { getSessionFromRequest } from "@/lib/auth-session";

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

    if (!file || !leadId) {
      return NextResponse.json(
        { error: "file and leadId are required" },
        { status: 400 }
      );
    }

    // Keep under MongoDB 16MB document limit (cap at 10MB)
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Recording file must be under 10 MB" },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const doc = await CallRecordingModel.create({
      leadId,
      organisationId,
      mimeType: file.type || "audio/webm",
      size: buffer.length,
      durationSec: isNaN(Number(durationSec)) ? undefined : durationSec,
      data: buffer,
      uploadedBy: session?.email || session?.name || "Staff",
    });

    return NextResponse.json({
      id: doc._id.toString(),
      url: `/api/calls/recording/${doc._id.toString()}`,
      durationSec: doc.durationSec,
    });
  } catch (error: unknown) {
    console.error("POST /api/calls/recording error:", error);
    const message = error instanceof Error ? error.message : "Failed to save recording";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
