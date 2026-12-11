import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { players } from "@/db/schema";
import { getSessionPlayer } from "@/lib/auth";
import type { PlayerPosition } from "@/lib/types";

const VALID_POSITIONS: PlayerPosition[] = ["GK", "DEF", "MID", "FWD"];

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
    const name = String(body.name || "").trim();
    const number = Number(body.number);
    const position = VALID_POSITIONS.includes(body.position)
      ? (body.position as PlayerPosition)
      : "MID";

    if (!name) {
      return NextResponse.json(
        { error: "Player name is required." },
        { status: 400 }
      );
    }

    const db = getDb();
    const existing = await db.select({ id: players.id }).from(players);

    const [created] = await db
      .insert(players)
      .values({
        id: `p-${crypto.randomUUID().slice(0, 8)}`,
        name,
        number:
          Number.isFinite(number) && number > 0 ? number : existing.length + 1,
        position,
        isAdmin: Boolean(body.isAdmin),
      })
      .returning();

    return NextResponse.json(
      {
        id: created.id,
        name: created.name,
        number: created.number,
        position: created.position,
        isAdmin: created.isAdmin,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Add player error:", err);
    return NextResponse.json(
      { error: "Failed to add player." },
      { status: 400 }
    );
  }
}
