import { NextResponse } from "next/server";
import { revokeCurrentAuthSession } from "@/lib/auth-refresh";

export async function POST() {
  await revokeCurrentAuthSession();
  return NextResponse.json({ loggedOut: true });
}
