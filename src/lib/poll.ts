import type { Game } from "./types";

export type PollStateReason =
  | "manual_open"
  | "manual_closed"
  | "auto_open"
  | "not_open_yet"
  | "kickoff_passed"
  | "match_finished";

export interface PollState {
  isOpen: boolean;
  reason: PollStateReason;
  opensAt: Date;
  kickoffAt: Date;
  daysUntilOpen: number;
  label: string;
}

export function getGameDateTime(game: Pick<Game, "date" | "time">): Date {
  const [year, month, day] = game.date.split("-").map(Number);
  const [hours, minutes] = (game.time || "20:00").split(":").map(Number);
  return new Date(year, month - 1, day, hours, minutes, 0, 0);
}

export function getPollState(
  game: Pick<Game, "date" | "time" | "status" | "pollOpensDaysBefore" | "pollOverride">,
  now: Date = new Date()
): PollState {
  const kickoffAt = getGameDateTime(game);
  const opensAt = new Date(
    kickoffAt.getTime() - game.pollOpensDaysBefore * 24 * 60 * 60 * 1000
  );
  const msUntilOpen = opensAt.getTime() - now.getTime();
  const daysUntilOpen = Math.max(0, Math.ceil(msUntilOpen / (24 * 60 * 60 * 1000)));

  if (game.status === "completed" || game.status === "cancelled") {
    return {
      isOpen: false,
      reason: "match_finished",
      opensAt,
      kickoffAt,
      daysUntilOpen: 0,
      label: game.status === "completed" ? "Match completed" : "Match cancelled",
    };
  }

  if (game.pollOverride === "open") {
    return {
      isOpen: true,
      reason: "manual_open",
      opensAt,
      kickoffAt,
      daysUntilOpen: 0,
      label: "Poll open (manual)",
    };
  }

  if (game.pollOverride === "closed") {
    return {
      isOpen: false,
      reason: "manual_closed",
      opensAt,
      kickoffAt,
      daysUntilOpen: 0,
      label: "Poll closed by admin",
    };
  }

  if (now >= kickoffAt) {
    return {
      isOpen: false,
      reason: "kickoff_passed",
      opensAt,
      kickoffAt,
      daysUntilOpen: 0,
      label: "Poll closed (kickoff passed)",
    };
  }

  if (now >= opensAt) {
    return {
      isOpen: true,
      reason: "auto_open",
      opensAt,
      kickoffAt,
      daysUntilOpen: 0,
      label: "Poll open",
    };
  }

  return {
    isOpen: false,
    reason: "not_open_yet",
    opensAt,
    kickoffAt,
    daysUntilOpen,
    label:
      daysUntilOpen === 1
        ? "Poll opens tomorrow"
        : `Poll opens in ${daysUntilOpen} days`,
  };
}

export function getMatchOutcome(
  game: Pick<Game, "status" | "result">
): "W" | "D" | "L" | null {
  if (game.status !== "completed" || !game.result) return null;
  if (game.result.teamScore > game.result.opponentScore) return "W";
  if (game.result.teamScore < game.result.opponentScore) return "L";
  return "D";
}
