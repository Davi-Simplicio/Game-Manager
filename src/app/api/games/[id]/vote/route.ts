import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { games, players, pollVotes } from "@/db/schema";
import { getSessionPlayer } from "@/lib/auth";
import { getPollState } from "@/lib/poll";
import type { GameStatus, PollOverride, PollVoteStatus } from "@/lib/types";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const sessionPlayer = await getSessionPlayer();
  if (!sessionPlayer) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const playerId = String(body.playerId || sessionPlayer.id).trim();
    const status = body.status as PollVoteStatus;
    const note = typeof body.note === "string" ? body.note.trim() : null;

    if (!["yes", "no", "maybe"].includes(status)) {
      return NextResponse.json(
        { error: "Valid status (yes, no, maybe) is required." },
        { status: 400 }
      );
    }

    if (playerId !== sessionPlayer.id && !sessionPlayer.isAdmin) {
      return NextResponse.json(
        { error: "You can only vote for yourself." },
        { status: 403 }
      );
    }

    const db = getDb();
    const [game] = await db
      .select()
      .from(games)
      .where(eq(games.id, id))
      .limit(1);

    if (!game) {
      return NextResponse.json({ error: "Game not found." }, { status: 404 });
    }

    const [targetPlayer] = await db
      .select({ id: players.id })
      .from(players)
      .where(eq(players.id, playerId))
      .limit(1);

    if (!targetPlayer) {
      return NextResponse.json({ error: "Player not found." }, { status: 404 });
    }

    const pollState = getPollState({
      date: game.date,
      time: game.time,
      status: game.status as GameStatus,
      pollOpensDaysBefore: game.pollOpensDaysBefore,
      pollOverride: game.pollOverride as PollOverride,
    });

    if (!pollState.isOpen && !sessionPlayer.isAdmin) {
      return NextResponse.json(
        { error: `Poll is currently closed (${pollState.label}).` },
        { status: 403 }
      );
    }

    await db
      .insert(pollVotes)
      .values({
        gameId: id,
        playerId,
        status,
        note: note || null,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [pollVotes.gameId, pollVotes.playerId],
        set: {
          status,
          note: note || null,
          updatedAt: new Date(),
        },
      });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Vote error:", err);
    return NextResponse.json(
      { error: "Failed to record poll vote." },
      { status: 400 }
    );
  }
}
