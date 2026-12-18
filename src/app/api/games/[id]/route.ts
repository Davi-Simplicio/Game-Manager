import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { cards, games, goals, matchAttendance } from "@/db/schema";
import { getSessionPlayer } from "@/lib/auth";
import type { AttendanceStatus, CardEvent, GoalEvent } from "@/lib/types";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const sessionPlayer = await getSessionPlayer();
  if (!sessionPlayer) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!sessionPlayer.isAdmin) {
    return NextResponse.json(
      { error: "Permissão de administrador necessária." },
      { status: 403 }
    );
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const db = getDb();

    const [existing] = await db
      .select()
      .from(games)
      .where(eq(games.id, id))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Jogo não encontrado." }, { status: 404 });
    }

    const updates: Partial<typeof games.$inferInsert> = {};

    if (typeof body.opponent === "string" && body.opponent.trim()) {
      updates.opponent = body.opponent.trim();
    }
    if (typeof body.date === "string" && body.date.trim()) {
      updates.date = body.date.trim();
    }
    if (typeof body.time === "string" && body.time.trim()) {
      updates.time = body.time.trim();
    }
    if (typeof body.location === "string" && body.location.trim()) {
      updates.location = body.location.trim();
    }
    if (typeof body.isHome === "boolean") {
      updates.isHome = body.isHome;
    }
    if (typeof body.competition === "string") {
      updates.competition = body.competition.trim() || "Amistoso";
    }
    if (
      body.status === "scheduled" ||
      body.status === "completed" ||
      body.status === "cancelled"
    ) {
      updates.status = body.status;
    }
    if (
      typeof body.pollOpensDaysBefore === "number" &&
      body.pollOpensDaysBefore >= 0
    ) {
      updates.pollOpensDaysBefore = body.pollOpensDaysBefore;
    }
    if (
      body.pollOverride === "auto" ||
      body.pollOverride === "open" ||
      body.pollOverride === "closed"
    ) {
      updates.pollOverride = body.pollOverride;
    }

    if (body.result !== undefined) {
      if (body.result === null) {
        updates.teamScore = null;
        updates.opponentScore = null;
        updates.mvpId = null;
        updates.notes = null;
      } else {
        updates.teamScore = Math.max(0, Number(body.result.teamScore) || 0);
        updates.opponentScore = Math.max(
          0,
          Number(body.result.opponentScore) || 0
        );
        updates.mvpId = body.result.mvpId ? String(body.result.mvpId) : null;
        updates.notes = body.result.notes
          ? String(body.result.notes).trim()
          : null;
      }
    }

    if (Object.keys(updates).length > 0) {
      await db.update(games).set(updates).where(eq(games.id, id));
    }

    if (Array.isArray(body.goals)) {
      await db.delete(goals).where(eq(goals.gameId, id));
      if (body.goals.length > 0) {
        await db.insert(goals).values(
          body.goals.map((g: GoalEvent) => ({
            id: String(g.id || `goal-${crypto.randomUUID().slice(0, 8)}`),
            gameId: id,
            scorerId: g.isGuest ? null : g.scorerId ? String(g.scorerId) : null,
            isGuest: Boolean(g.isGuest || !g.scorerId),
            guestName: g.isGuest
              ? String(g.guestName || "Reserva").trim()
              : null,
            assistId: g.assistId ? String(g.assistId) : null,
            minute:
              g.minute !== undefined &&
              g.minute !== null &&
              String(g.minute) !== ""
                ? Math.max(0, Number(g.minute))
                : null,
            isPenalty: Boolean(g.isPenalty),
          }))
        );
      }
    }

    if (Array.isArray(body.cards)) {
      await db.delete(cards).where(eq(cards.gameId, id));
      if (body.cards.length > 0) {
        await db.insert(cards).values(
          body.cards.map((c: CardEvent) => ({
            id: String(c.id || `card-${crypto.randomUUID().slice(0, 8)}`),
            gameId: id,
            playerId: String(c.playerId),
            type: c.type === "red" ? "red" : "yellow",
            minute:
              c.minute !== undefined &&
              c.minute !== null &&
              String(c.minute) !== ""
                ? Math.max(0, Number(c.minute))
                : null,
          }))
        );
      }
    }

    if (body.attendance && typeof body.attendance === "object") {
      await db.delete(matchAttendance).where(eq(matchAttendance.gameId, id));
      const entries = Object.entries(
        body.attendance as Record<string, AttendanceStatus>
      ).filter(([, st]) => st === "P" || st === "F" || st === "X");
      if (entries.length > 0) {
        await db.insert(matchAttendance).values(
          entries.map(([playerId, status]) => ({
            gameId: id,
            playerId,
            status,
          }))
        );
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Update game error:", err);
    return NextResponse.json(
      { error: "Erro ao atualizar jogo." },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const sessionPlayer = await getSessionPlayer();
  if (!sessionPlayer) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!sessionPlayer.isAdmin) {
    return NextResponse.json(
      { error: "Permissão de administrador necessária." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const db = getDb();
  const deleted = await db
    .delete(games)
    .where(eq(games.id, id))
    .returning({ id: games.id });

  if (deleted.length === 0) {
    return NextResponse.json({ error: "Jogo não encontrado." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
