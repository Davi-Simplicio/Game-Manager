import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { games, teamSettings } from "@/db/schema";
import { getSessionPlayer } from "@/lib/auth";

export async function POST(request: Request) {
  const sessionPlayer = await getSessionPlayer();
  if (!sessionPlayer) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!sessionPlayer.isAdmin) {
    return NextResponse.json(
      { error: "Admin permission required." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const opponent = String(body.opponent || "").trim();
    const date = String(body.date || "").trim();
    const time = String(body.time || "20:00").trim();
    const location = String(body.location || "").trim();

    if (!opponent || !date || !location) {
      return NextResponse.json(
        { error: "Opponent, date, and location are required." },
        { status: 400 }
      );
    }

    const db = getDb();
    const [settings] = await db.select().from(teamSettings).limit(1);

    const id = `g-${crypto.randomUUID().slice(0, 8)}`;
    const [created] = await db
      .insert(games)
      .values({
        id,
        opponent,
        date,
        time,
        location,
        isHome: Boolean(body.isHome ?? true),
        competition: String(body.competition || "Friendly").trim(),
        status: "scheduled",
        pollOpensDaysBefore: Number(
          body.pollOpensDaysBefore ?? settings?.defaultPollOpensDaysBefore ?? 5
        ),
        pollOverride:
          body.pollOverride === "open" || body.pollOverride === "closed"
            ? body.pollOverride
            : "auto",
      })
      .returning();

    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error("Create game error:", err);
    return NextResponse.json(
      { error: "Failed to schedule game." },
      { status: 400 }
    );
  }
}
