import crypto from "node:crypto";
import { and, eq, ilike, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb, isDatabaseConfigured } from "@/db";
import { players, teamSettings } from "@/db/schema";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import type { PlayerPosition } from "@/lib/types";

const VALID_POSITIONS: PlayerPosition[] = ["GK", "DEF", "MID", "FWD"];

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL is not configured yet." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "")
      .trim()
      .toLowerCase();
    const password = String(body.password || "");
    const number = Number(body.number);
    const position = VALID_POSITIONS.includes(body.position)
      ? (body.position as PlayerPosition)
      : "MID";

    if (!name || !email || password.length < 6) {
      return NextResponse.json(
        {
          error:
            "Name, valid email, and password (at least 6 characters) are required.",
        },
        { status: 400 }
      );
    }

    const db = getDb();

    // Ensure default team_settings row exists
    await db
      .insert(teamSettings)
      .values({ id: 1, teamName: "FC Pelada United", defaultPollOpensDaysBefore: 5 })
      .onConflictDoNothing();

    // Check if email already taken
    const [existingEmail] = await db
      .select({ id: players.id })
      .from(players)
      .where(eq(players.email, email))
      .limit(1);

    if (existingEmail) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    // Check if there is already any admin user; if not, first registered account becomes Admin
    const existingAdmins = await db
      .select({ id: players.id })
      .from(players)
      .where(eq(players.isAdmin, true))
      .limit(1);
    const shouldBeAdmin = existingAdmins.length === 0;

    const passwordHash = await hashPassword(password);

    // If an admin pre-created this player without an email, claim that row
    const [unclaimed] = await db
      .select()
      .from(players)
      .where(and(ilike(players.name, name), isNull(players.email)))
      .limit(1);

    let playerRow;
    if (unclaimed) {
      const [updated] = await db
        .update(players)
        .set({
          email,
          passwordHash,
          number: Number.isFinite(number) && number > 0 ? number : unclaimed.number,
          position,
          isAdmin: unclaimed.isAdmin || shouldBeAdmin,
        })
        .where(eq(players.id, unclaimed.id))
        .returning();
      playerRow = updated;
    } else {
      const allPlayers = await db.select({ id: players.id }).from(players);
      const [inserted] = await db
        .insert(players)
        .values({
          id: `p-${crypto.randomUUID().slice(0, 8)}`,
          name,
          email,
          passwordHash,
          number:
            Number.isFinite(number) && number > 0
              ? number
              : allPlayers.length + 1,
          position,
          isAdmin: shouldBeAdmin,
        })
        .returning();
      playerRow = inserted;
    }

    await setSessionCookie(playerRow.id);

    return NextResponse.json(
      {
        player: {
          id: playerRow.id,
          name: playerRow.name,
          email: playerRow.email ?? undefined,
          number: playerRow.number,
          position: playerRow.position,
          isAdmin: playerRow.isAdmin,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Failed to create account." },
      { status: 500 }
    );
  }
}
