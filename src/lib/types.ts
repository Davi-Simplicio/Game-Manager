export type PlayerPosition = "GK" | "DEF" | "MID" | "FWD";

export interface Player {
  id: string;
  name: string;
  email?: string;
  number: number;
  position: PlayerPosition;
  isAdmin?: boolean;
}

export type PollVoteStatus = "yes" | "no" | "maybe";

export interface PollVote {
  playerId: string;
  status: PollVoteStatus;
  note?: string;
  updatedAt: string;
}

export interface GoalEvent {
  id: string;
  scorerId: string;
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
