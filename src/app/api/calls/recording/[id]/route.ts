import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { CallRecordingModel } from "@/models/CallRecording.model";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid recording ID" }, { status: 400 });
    }

    await connectDB();
    const doc = await CallRecordingModel.findById(id).lean();
    if (!doc) {
      return NextResponse.json({ error: "Recording not found" }, { status: 404 });
    }

    const bytes = new Uint8Array(doc.data as Buffer);
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": doc.mimeType || "audio/webm",
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error: unknown) {
    console.error("GET /api/calls/recording/[id] error:", error);
    return NextResponse.json({ error: "Failed to load recording" }, { status: 500 });
  }
}
