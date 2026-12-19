import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { ChallengeModel } from "@/models/Challenge.model";
import { CHALLENGE_CONFIG } from "@/helpers/challenge.helper";

/**
 * GET /api/challenges
 * Returns all saved challenges (creates default 14–21 Dec sprint if none exist)
 */
export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const organisationId = request.nextUrl.searchParams.get("organisationId") || undefined;
    const query = organisationId ? { organisationId } : {};
    let challenges = await ChallengeModel.find(query).sort({ createdAt: -1 }).lean();

    if (challenges.length === 0 && !organisationId) {
      const created = await ChallengeModel.create({
        title: CHALLENGE_CONFIG.title,
        target: CHALLENGE_CONFIG.target,
        startDate: new Date(CHALLENGE_CONFIG.startDateISO),
        endDate: new Date(CHALLENGE_CONFIG.endDateISO),
        isActive: true,
      });
      challenges = [created.toObject()];
    }

    return NextResponse.json({
      challenges: challenges.map((c) => ({
        id: c._id.toString(),
        title: c.title,
        target: c.target,
        startDate: c.startDate.toISOString(),
        endDate: c.endDate.toISOString(),
        isActive: c.isActive,
      })),
    });
  } catch (error) {
    console.error("GET /api/challenges error:", error);
    return NextResponse.json({ error: "Failed to fetch challenges" }, { status: 500 });
  }
}

/**
 * POST /api/challenges
 * Create a new challenge and mark it active
 */
export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const title = String(body.title || "").trim();
    const target = Number(body.target);
    const startDateStr = body.startDate;
    const endDateStr = body.endDate;
    const organisationId = body.organisationId ? String(body.organisationId) : undefined;

    if (!title || !target || target <= 0 || !startDateStr || !endDateStr) {
      return NextResponse.json(
        { error: "Title, positive target, start date, and end date are required" },
        { status: 400 }
      );
    }

    const startDate = new Date(startDateStr);
    const endDate = new Date(endDateStr);
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime()) || endDate <= startDate) {
      return NextResponse.json(
        { error: "End date must be after start date" },
        { status: 400 }
      );
    }

    const scopeFilter = organisationId ? { organisationId } : {};
    await ChallengeModel.updateMany(scopeFilter, { $set: { isActive: false } });

    const created = await ChallengeModel.create({
      organisationId,
      title,
      target,
      startDate,
      endDate,
      isActive: true,
    });

    return NextResponse.json(
      {
        id: created._id.toString(),
        title: created.title,
        target: created.target,
        startDate: created.startDate.toISOString(),
        endDate: created.endDate.toISOString(),
        isActive: created.isActive,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/challenges error:", error);
    return NextResponse.json({ error: "Failed to create challenge" }, { status: 500 });
  }
}

/**
 * PATCH /api/challenges
 * Activate a specific challenge by id
 */
export async function PATCH(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const { id, organisationId } = body;

    if (!id) {
      return NextResponse.json({ error: "Challenge ID is required" }, { status: 400 });
    }

    const scopeFilter = organisationId ? { organisationId } : {};
    await ChallengeModel.updateMany(scopeFilter, { $set: { isActive: false } });
    const updated = await ChallengeModel.findByIdAndUpdate(
      id,
      { $set: { isActive: true } },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ error: "Challenge not found" }, { status: 404 });
    }

    return NextResponse.json({
      id: updated._id.toString(),
      title: updated.title,
      target: updated.target,
      startDate: updated.startDate.toISOString(),
      endDate: updated.endDate.toISOString(),
      isActive: updated.isActive,
    });
  } catch (error) {
    console.error("PATCH /api/challenges error:", error);
    return NextResponse.json({ error: "Failed to switch challenge" }, { status: 500 });
  }
}

/**
 * DELETE /api/challenges?id=...
 * Delete a challenge
 */
export async function DELETE(request: NextRequest) {
  try {
    await connectDB();
    const id = request.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Challenge ID is required" }, { status: 400 });
    }

    await ChallengeModel.findByIdAndDelete(id);
    const remaining = await ChallengeModel.findOne().sort({ createdAt: -1 });
    if (remaining && !remaining.isActive) {
      remaining.isActive = true;
      await remaining.save();
    }

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/challenges error:", error);
    return NextResponse.json({ error: "Failed to delete challenge" }, { status: 500 });
  }
}
