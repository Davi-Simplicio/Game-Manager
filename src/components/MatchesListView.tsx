"use client";

import { useMemo, useState } from "react";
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
  const seasons = useMemo(() => {
    const years = new Set(games.map((g) => g.date.slice(0, 4)));
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [games]);

  const [selectedSeason, setSelectedSeason] = useState<string>("all");

  const filteredGames = useMemo(() => {
    if (selectedSeason === "all") return games;
    return games.filter((g) => g.date.startsWith(selectedSeason));
  }, [games, selectedSeason]);

  const upcoming = filteredGames.filter((g) => g.status === "scheduled");
  const completed = [...filteredGames]
    .filter((g) => g.status === "completed")
    .reverse();

  const playerMap = new Map(players.map((p) => [p.id, p]));
  const activeCount = players.filter((p) => p.isActive).length;

  return (
    <div className="space-y-6">
      {/* Season Filter */}
      {seasons.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm font-medium text-base-content/70">
            Filtrar por temporada:
          </div>
          <div className="join">
            <button
              type="button"
              onClick={() => setSelectedSeason("all")}
              className={`btn btn-xs join-item ${
                selectedSeason === "all"
                  ? "btn-neutral"
                  : "btn-ghost border border-base-300 bg-base-100"
              }`}
            >
              Todas ({games.length})
            </button>
            {seasons.map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => setSelectedSeason(yr)}
                className={`btn btn-xs join-item ${
                  selectedSeason === yr
                    ? "btn-neutral"
                    : "btn-ghost border border-base-300 bg-base-100"
                }`}
              >
                {yr}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Upcoming Fixtures */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold">
          Próximos Jogos ({upcoming.length})
        </h2>

        {upcoming.length === 0 ? (
          <div className="card border border-base-300 bg-base-100">
            <div className="card-body items-center text-center text-sm text-base-content/60">
              Nenhum jogo agendado nesta temporada.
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
                        ? `${teamName} x ${game.opponent}`
                        : `${game.opponent} x ${teamName}`}
                    </h3>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-base-content/70">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {new Date(`${game.date}T12:00:00`).toLocaleDateString(
                          "pt-BR",
                          { weekday: "short", day: "2-digit", month: "short" }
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
                        <strong>{yesCount} vão</strong>
                        <span>•</span>
                        <span>{noCount} não vão</span>
                        <span className="text-base-content/50">
                          ({activeCount} elenco)
                        </span>
                      </span>
                      <span className="font-semibold text-primary">
                        {poll.isOpen ? "Votar →" : "Detalhes →"}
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
          Jogos Realizados ({completed.length})
        </h2>

        {completed.length === 0 ? (
          <div className="card border border-base-300 bg-base-100">
            <div className="card-body items-center text-center text-sm text-base-content/60">
              Nenhum jogo realizado registrado nesta temporada.
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {completed.map((game) => {
              const outcome = getMatchOutcome(game);
              const presentCount = Object.values(game.attendance).filter(
                (st) => st === "P"
              ).length;
              const scorerSummary = game.goals
                .map((g) => {
                  const name = g.isGuest
                    ? g.guestName || "Reserva"
                    : playerMap.get(g.scorerId || "")?.name ?? "Desconhecido";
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
                            "pt-BR",
                            { day: "2-digit", month: "short", year: "numeric" }
                          )}
                        </span>
                        <span>•</span>
                        <span>{game.competition}</span>
                        <span>•</span>
                        <span>{game.location}</span>
                        {presentCount > 0 && (
                          <>
                            <span>•</span>
                            <span>{presentCount} presentes</span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-2.5">
                        <span
                          className={`badge badge-sm font-bold ${
                            outcome === "V"
                              ? "badge-success"
                              : outcome === "E"
                              ? "badge-warning"
                              : "badge-error"
                          }`}
                        >
                          {outcome}
                        </span>
                        <h3 className="text-base font-bold sm:text-lg">
                          {teamName} x {game.opponent}
                        </h3>
                      </div>

                      {scorerSummary && (
                        <p className="text-xs text-base-content/70">
                          Gols: {scorerSummary}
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
