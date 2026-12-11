"use client";

import { Calendar, Clock, MapPin, Users } from "lucide-react";
import { getMatchOutcome, getPollState } from "@/lib/poll";
import type { Game, Player } from "@/lib/types";

interface MatchesListViewProps {
  teamName: string;
  games: Game[];
  players: Player[];
  onSelectGame: (game: Game) => void;
}

export function MatchesListView({
  teamName,
  games,
  players,
  onSelectGame,
}: MatchesListViewProps) {
  const upcoming = games.filter((g) => g.status === "scheduled");
  const completed = [...games]
    .filter((g) => g.status === "completed")
    .reverse();

  const playerMap = new Map(players.map((p) => [p.id, p]));

  return (
    <div className="space-y-8">
      {/* Upcoming Fixtures */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold">
          Upcoming Fixtures ({upcoming.length})
        </h2>

        {upcoming.length === 0 ? (
          <div className="card border border-base-300 bg-base-100">
            <div className="card-body items-center text-center text-sm text-base-content/60">
              No upcoming matches scheduled yet.
            </div>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {upcoming.map((game) => {
              const poll = getPollState(game);
              const yesCount = Object.values(game.pollVotes).filter(
                (v) => v.status === "yes"
              ).length;
              const noCount = Object.values(game.pollVotes).filter(
                (v) => v.status === "no"
              ).length;

              return (
                <button
                  key={game.id}
                  type="button"
                  onClick={() => onSelectGame(game)}
                  className="card cursor-pointer border border-base-300 bg-base-100 text-left shadow-xs transition hover:border-base-content/30"
                >
                  <div className="card-body gap-3 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="badge badge-ghost badge-sm">
                        {game.competition}
                      </span>
                      <span
                        className={`badge badge-sm ${
                          poll.isOpen ? "badge-primary" : "badge-outline"
                        }`}
                      >
                        {poll.label}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold">
                      {game.isHome
                        ? `${teamName} vs ${game.opponent}`
                        : `${game.opponent} vs ${teamName}`}
                    </h3>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-base-content/70">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {new Date(`${game.date}T12:00:00`).toLocaleDateString(
                          "en-US",
                          { weekday: "short", month: "short", day: "numeric" }
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {game.time}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {game.location}
                      </span>
                    </div>

                    <div className="flex items-center justify-between border-t border-base-200 pt-3 text-xs">
                      <span className="inline-flex items-center gap-1.5 text-base-content/75">
                        <Users className="h-3.5 w-3.5" />
                        <strong>{yesCount} in</strong>
                        <span>•</span>
                        <span>{noCount} out</span>
                        <span className="text-base-content/50">
                          ({players.length} squad)
                        </span>
                      </span>
                      <span className="font-semibold text-primary">
                        {poll.isOpen ? "Vote now →" : "Details →"}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Past Results */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold">
          Completed Matches ({completed.length})
        </h2>

        {completed.length === 0 ? (
          <div className="card border border-base-300 bg-base-100">
            <div className="card-body items-center text-center text-sm text-base-content/60">
              No completed matches recorded yet.
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {completed.map((game) => {
              const outcome = getMatchOutcome(game);
              const scorerSummary = game.goals
                .map((g) => {
                  const name = playerMap.get(g.scorerId)?.name ?? "Unknown";
                  return g.minute ? `${name} ${g.minute}'` : name;
                })
                .join(", ");

              return (
                <button
                  key={game.id}
                  type="button"
                  onClick={() => onSelectGame(game)}
                  className="card w-full cursor-pointer border border-base-300 bg-base-100 text-left shadow-xs transition hover:border-base-content/30"
                >
                  <div className="card-body flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-base-content/60">
                        <span>
                          {new Date(`${game.date}T12:00:00`).toLocaleDateString(
                            "en-US",
                            { month: "short", day: "numeric", year: "numeric" }
                          )}
                        </span>
                        <span>•</span>
                        <span>{game.competition}</span>
                        <span>•</span>
                        <span>{game.location}</span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <span
                          className={`badge badge-sm font-bold ${
                            outcome === "W"
                              ? "badge-success"
                              : outcome === "D"
                              ? "badge-warning"
                              : "badge-error"
                          }`}
                        >
                          {outcome}
                        </span>
                        <h3 className="text-base font-bold sm:text-lg">
                          {teamName} vs {game.opponent}
                        </h3>
                      </div>

                      {scorerSummary && (
                        <p className="text-xs text-base-content/70">
                          Goals: {scorerSummary}
                        </p>
                      )}
                    </div>

                    {game.result && (
                      <div className="rounded-box border border-base-300 bg-base-200 px-4 py-2 font-mono text-xl font-bold">
                        {game.result.teamScore}{" "}
                        <span className="text-base-content/40">-</span>{" "}
                        {game.result.opponentScore}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
