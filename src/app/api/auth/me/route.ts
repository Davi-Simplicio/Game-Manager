import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/db";
import { getSessionPlayer } from "@/lib/auth";

export async function GET() {
  await cookies();

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ configured: false, player: null });
  }

  try {
    const player = await getSessionPlayer();
    return NextResponse.json({ configured: true, player });
  } catch (err) {
    console.error("Auth check error:", err);
    return NextResponse.json({ configured: true, player: null });
  }
}
