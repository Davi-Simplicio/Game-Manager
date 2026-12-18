export type PlayerPosition = "GK" | "DEF" | "MID" | "FWD";
export type MemberType = "player" | "staff";

export interface FamilyMember {
  id: string;
  playerId: string;
  name: string;
  relationship?: string;
  cpf?: string;
  rg?: string;
}

export interface Player {
  id: string;
  name: string; // Nickname / display name (e.g. Roti, Gimar, Teco)
  fullName?: string;
  email?: string;
  number: number;
  position: PlayerPosition;
  memberType: MemberType;
  age?: number;
  isActive: boolean;
  isAdmin?: boolean;
  // Admin-only sensitive documents (Planilha1)
  cpf?: string;
  rg?: string;
  family?: FamilyMember[];
}

export type PollVoteStatus = "yes" | "no" | "maybe";

export interface PollVote {
  playerId: string;
  status: PollVoteStatus;
  note?: string;
  updatedAt: string;
}

// Official post-game attendance from Excel: P (Presente), F (Falta), X (Fora do elenco)
export type AttendanceStatus = "P" | "F" | "X";

export interface GoalEvent {
  id: string;
  scorerId?: string; // undefined when isGuest is true
  isGuest?: boolean;
  guestName?: string;
  assistId?: string;
  minute?: number;
  isPenalty?: boolean;
}

export interface CardEvent {
  id: string;
  playerId: string;
  type: "yellow" | "red";
  minute?: number;
}

export interface GameResult {
  teamScore: number;
  opponentScore: number;
  mvpId?: string;
  notes?: string;
}

export type GameStatus = "scheduled" | "completed" | "cancelled";
export type PollOverride = "auto" | "open" | "closed";

export interface Game {
  id: string;
  opponent: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  location: string;
  isHome: boolean;
  competition: string;
  status: GameStatus;
  pollOpensDaysBefore: number;
  pollOverride: PollOverride;
  pollVotes: Record<string, PollVote>;
  attendance: Record<string, AttendanceStatus>;
  result?: GameResult;
  goals: GoalEvent[];
  cards: CardEvent[];
}

export interface TeamSettings {
  teamName: string;
  defaultPollOpensDaysBefore: number;
}

export interface Database {
  settings: TeamSettings;
  players: Player[];
  games: Game[];
}
