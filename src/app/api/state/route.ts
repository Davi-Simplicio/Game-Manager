import { asc } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb, isDatabaseConfigured } from "@/db";
import {
  cards,
  familyMembers,
  games,
  goals,
  matchAttendance,
  players,
  pollVotes,
  teamSettings,
} from "@/db/schema";
import { getSessionPlayer } from "@/lib/auth";
import type {
  AttendanceStatus,
  CardEvent,
  FamilyMember,
  Game,
  GameStatus,
  GoalEvent,
  MemberType,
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

  const isAdmin = Boolean(currentPlayer.isAdmin);
  const db = getDb();

  const [
    settingsRows,
    playerRows,
    familyRows,
    gameRows,
    voteRows,
    attendanceRows,
    goalRows,
    cardRows,
  ] = await Promise.all([
    db.select().from(teamSettings).limit(1),
    db.select().from(players).orderBy(asc(players.name)),
    isAdmin ? db.select().from(familyMembers).orderBy(asc(familyMembers.name)) : Promise.resolve([]),
    db.select().from(games).orderBy(asc(games.date), asc(games.time)),
    db.select().from(pollVotes),
    db.select().from(matchAttendance),
    db.select().from(goals),
    db.select().from(cards),
  ]);

  const settingsRow = settingsRows[0] ?? {
    teamName: "KIFERRO",
    defaultPollOpensDaysBefore: 5,
  };

  const familyByPlayer = new Map<string, FamilyMember[]>();
  if (isAdmin) {
    for (const f of familyRows) {
      const list = familyByPlayer.get(f.playerId) ?? [];
      list.push({
        id: f.id,
        playerId: f.playerId,
        name: f.name,
        relationship: f.relationship ?? undefined,
        cpf: f.cpf ?? undefined,
        rg: f.rg ?? undefined,
      });
      familyByPlayer.set(f.playerId, list);
    }
  }

  const formattedPlayers: Player[] = playerRows.map((p) => ({
    id: p.id,
    name: p.name,
    fullName: p.fullName ?? undefined,
    email: p.email ?? undefined,
    number: p.number,
    position: p.position as PlayerPosition,
    memberType: (p.memberType === "staff" ? "staff" : "player") as MemberType,
    age: p.age ?? undefined,
    isActive: p.isActive,
    isAdmin: p.isAdmin,
    // Strip sensitive PII for non-admin users
    ...(isAdmin
      ? {
          cpf: p.cpf ?? undefined,
          rg: p.rg ?? undefined,
          family: familyByPlayer.get(p.id) ?? [],
        }
      : {}),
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

  const attendanceByGame = new Map<string, Record<string, AttendanceStatus>>();
  for (const a of attendanceRows) {
    const map = attendanceByGame.get(a.gameId) ?? {};
    if (a.status === "P" || a.status === "F" || a.status === "X") {
      map[a.playerId] = a.status;
    }
    attendanceByGame.set(a.gameId, map);
  }

  const goalsByGame = new Map<string, GoalEvent[]>();
  for (const g of goalRows) {
    const list = goalsByGame.get(g.gameId) ?? [];
    list.push({
      id: g.id,
      scorerId: g.scorerId ?? undefined,
      isGuest: g.isGuest,
      guestName: g.guestName ?? undefined,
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
    attendance: attendanceByGame.get(g.id) ?? {},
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
