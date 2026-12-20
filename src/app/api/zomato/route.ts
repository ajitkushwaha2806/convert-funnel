import { NextRequest, NextResponse } from "next/server";
import { fetchZomatoPage } from "@/lib/zomato-client";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const url = searchParams.get("url") || "";
    const includeRaw = searchParams.get("raw") === "true";

    if (!url.trim()) {
      return NextResponse.json(
        { error: "Missing required query param: url" },
        { status: 400 }
      );
    }

    const result = await fetchZomatoPage(url);
    if (!result.ok) {
      return NextResponse.json(
        {
          ok: false,
          status: result.status,
          pageUrl: result.pageUrl,
          error: result.error,
        },
        { status: result.status || 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      status: result.status,
      pageUrl: result.pageUrl,
      restaurant: result.restaurant,
      ...(includeRaw ? { raw: result.raw } : {}),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch Zomato page";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
