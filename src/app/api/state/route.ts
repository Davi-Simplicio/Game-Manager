import { asc } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb, isDatabaseConfigured } from "@/db";
import {
  cards,
  games,
  goals,
  players,
  pollVotes,
  teamSettings,
} from "@/db/schema";
import { getSessionPlayer } from "@/lib/auth";
import type {
  CardEvent,
  Game,
  GameStatus,
  GoalEvent,
  Player,
  PlayerPosition,
  PollOverride,
  PollVote,
  PollVoteStatus,
} from "@/lib/types";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL is not configured.", configured: false },
      { status: 503 }
    );
  }

  const currentPlayer = await getSessionPlayer();
  if (!currentPlayer) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();

  const [settingsRows, playerRows, gameRows, voteRows, goalRows, cardRows] =
    await Promise.all([
      db.select().from(teamSettings).limit(1),
      db.select().from(players).orderBy(asc(players.number), asc(players.name)),
      db.select().from(games).orderBy(asc(games.date), asc(games.time)),
      db.select().from(pollVotes),
      db.select().from(goals),
      db.select().from(cards),
    ]);

  const settingsRow = settingsRows[0] ?? {
    teamName: "FC Pelada United",
    defaultPollOpensDaysBefore: 5,
  };

  const formattedPlayers: Player[] = playerRows.map((p) => ({
    id: p.id,
    name: p.name,
    email: p.email ?? undefined,
    number: p.number,
    position: p.position as PlayerPosition,
    isAdmin: p.isAdmin,
  }));

  const votesByGame = new Map<string, Record<string, PollVote>>();
  for (const v of voteRows) {
    const map = votesByGame.get(v.gameId) ?? {};
    map[v.playerId] = {
      playerId: v.playerId,
      status: v.status as PollVoteStatus,
      note: v.note ?? undefined,
      updatedAt: v.updatedAt.toISOString(),
    };
    votesByGame.set(v.gameId, map);
  }

  const goalsByGame = new Map<string, GoalEvent[]>();
  for (const g of goalRows) {
    const list = goalsByGame.get(g.gameId) ?? [];
    list.push({
      id: g.id,
      scorerId: g.scorerId,
      assistId: g.assistId ?? undefined,
      minute: g.minute ?? undefined,
      isPenalty: g.isPenalty,
    });
    goalsByGame.set(g.gameId, list);
  }

  const cardsByGame = new Map<string, CardEvent[]>();
  for (const c of cardRows) {
    const list = cardsByGame.get(c.gameId) ?? [];
    list.push({
      id: c.id,
      playerId: c.playerId,
      type: c.type === "red" ? "red" : "yellow",
      minute: c.minute ?? undefined,
    });
    cardsByGame.set(c.gameId, list);
  }

  const formattedGames: Game[] = gameRows.map((g) => ({
    id: g.id,
    opponent: g.opponent,
    date: g.date,
    time: g.time,
    location: g.location,
    isHome: g.isHome,
    competition: g.competition,
    status: g.status as GameStatus,
    pollOpensDaysBefore: g.pollOpensDaysBefore,
    pollOverride: g.pollOverride as PollOverride,
    pollVotes: votesByGame.get(g.id) ?? {},
    result:
      g.teamScore !== null && g.opponentScore !== null
        ? {
            teamScore: g.teamScore,
            opponentScore: g.opponentScore,
            mvpId: g.mvpId ?? undefined,
            notes: g.notes ?? undefined,
          }
        : undefined,
    goals: goalsByGame.get(g.id) ?? [],
    cards: cardsByGame.get(g.id) ?? [],
  }));

  return NextResponse.json({
    settings: {
      teamName: settingsRow.teamName,
      defaultPollOpensDaysBefore: settingsRow.defaultPollOpensDaysBefore,
    },
    players: formattedPlayers,
    games: formattedGames,
    currentPlayer,
  });
}
