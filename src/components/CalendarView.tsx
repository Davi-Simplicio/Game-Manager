"use client";

import { useMemo, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  HelpCircle,
  MapPin,
  Plus,
  Users,
  X,
} from "lucide-react";
import { getMatchOutcome, getPollState } from "@/lib/poll";
import type { Game, Player, PollVoteStatus } from "@/lib/types";

interface CalendarViewProps {
  teamName: string;
  games: Game[];
  players: Player[];
  currentPlayer?: Player;
  isAdminMode: boolean;
  onSelectGame: (game: Game) => void;
  onQuickCreateGame: (dateStr: string) => void;
  onQuickVote: (gameId: string, status: PollVoteStatus) => Promise<void>;
}

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function formatYMD(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function CalendarView({
  teamName,
  games,
  players,
  currentPlayer,
  isAdminMode,
  onSelectGame,
  onQuickCreateGame,
  onQuickVote,
}: CalendarViewProps) {
  const today = useMemo(() => new Date(), []);
  const todayStr = useMemo(
    () => formatYMD(today.getFullYear(), today.getMonth(), today.getDate()),
    [today]
  );

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [votingBusy, setVotingBusy] = useState(false);

  const activePlayers = useMemo(
    () => players.filter((p) => p.isActive),
    [players]
  );

  const gamesByDate = useMemo(() => {
    const map = new Map<string, Game[]>();
    for (const game of games) {
      const list = map.get(game.date) ?? [];
      list.push(game);
      map.set(game.date, list);
    }
    return map;
  }, [games]);

  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const monthGames = useMemo(
    () => games.filter((g) => g.date.startsWith(monthPrefix)),
    [games, monthPrefix]
  );

  const selectedDayGames = gamesByDate.get(selectedDate) ?? [];

  const nextMatch = useMemo(() => {
    return games.find((g) => g.status === "scheduled" && g.date >= todayStr);
  }, [games, todayStr]);

  const nextMatchPoll = nextMatch ? getPollState(nextMatch) : null;

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startWeekday = firstDay.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

    const cells: { dateStr: string; day: number; inMonth: boolean }[] = [];

    for (let i = startWeekday - 1; i >= 0; i--) {
      const day = prevMonthDays - i;
      const d = new Date(viewYear, viewMonth - 1, day);
      cells.push({
        dateStr: formatYMD(d.getFullYear(), d.getMonth(), d.getDate()),
        day,
        inMonth: false,
      });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({
        dateStr: formatYMD(viewYear, viewMonth, day),
        day,
        inMonth: true,
      });
    }

    const remaining = 42 - cells.length;
    for (let day = 1; day <= remaining; day++) {
      const d = new Date(viewYear, viewMonth + 1, day);
      cells.push({
        dateStr: formatYMD(d.getFullYear(), d.getMonth(), d.getDate()),
        day,
        inMonth: false,
      });
    }

    return cells;
  }, [viewYear, viewMonth]);

  const monthTitle = new Date(viewYear, viewMonth, 1).toLocaleDateString(
    "pt-BR",
    {
      month: "long",
      year: "numeric",
    }
  );

  function goPrevMonth() {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function goNextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function goToday() {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    setSelectedDate(todayStr);
  }

  async function handleQuickVote(status: PollVoteStatus) {
    if (!nextMatch) return;
    setVotingBusy(true);
    try {
      await onQuickVote(nextMatch.id, status);
    } finally {
      setVotingBusy(false);
    }
  }

  function getDotClass(game: Game): string {
    const outcome = getMatchOutcome(game);
    const poll = getPollState(game);
    if (outcome === "V") return "bg-success";
    if (outcome === "E") return "bg-warning";
    if (outcome === "D") return "bg-error";
    if (poll.isOpen) return "bg-primary";
    return "bg-base-content/40";
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Next Match Card */}
      {nextMatch && nextMatchPoll && (
        <section className="card border border-base-300 bg-base-100 shadow-xs">
          <div className="card-body flex-col justify-between gap-4 p-4 sm:p-6 lg:flex-row lg:items-center">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="badge badge-neutral badge-sm">Próximo Jogo</span>
                <span className="badge badge-ghost badge-sm">
                  {nextMatch.competition}
                </span>
                <span
                  className={`badge badge-sm ${
                    nextMatchPoll.isOpen ? "badge-primary" : "badge-outline"
                  }`}
                >
                  {nextMatchPoll.isOpen ? "Enquete Aberta" : nextMatchPoll.label}
                </span>
              </div>

              <h2 className="text-lg font-bold sm:text-2xl">
                {nextMatch.isHome
                  ? `${teamName} x ${nextMatch.opponent}`
                  : `${nextMatch.opponent} x ${teamName}`}
              </h2>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-base-content/70 sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  {new Date(`${nextMatch.date}T12:00:00`).toLocaleDateString(
                    "pt-BR",
                    { weekday: "short", day: "2-digit", month: "short" }
                  )}{" "}
                  às {nextMatch.time}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  {nextMatch.location}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  {
                    Object.values(nextMatch.pollVotes).filter(
                      (v) => v.status === "yes"
                    ).length
                  }{" "}
                  / {activePlayers.length} confirmados
                </span>
              </div>
            </div>

            {/* Quick RSVP */}
            <div className="flex flex-col gap-3 rounded-box border border-base-300 bg-base-200/60 p-3.5 sm:min-w-[310px] sm:p-4">
              {nextMatchPoll.isOpen && currentPlayer ? (
                <>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-base-content/70">
                      Presença de{" "}
                      <strong className="text-base-content">
                        {currentPlayer.name}
                      </strong>
                    </span>
                    {nextMatch.pollVotes[currentPlayer.id] && (
                      <span className="badge badge-ghost badge-xs">
                        {nextMatch.pollVotes[currentPlayer.id].status === "yes"
                          ? "Vou jogar"
                          : nextMatch.pollVotes[currentPlayer.id].status ===
                            "maybe"
                          ? "Talvez"
                          : "Não vou"}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        {
                          status: "yes" as const,
                          label: "Vou",
                          icon: <Check className="h-3.5 w-3.5" />,
                          activeClass: "btn-success",
                        },
                        {
                          status: "maybe" as const,
                          label: "Talvez",
                          icon: <HelpCircle className="h-3.5 w-3.5" />,
                          activeClass: "btn-warning",
                        },
                        {
                          status: "no" as const,
                          label: "Não vou",
                          icon: <X className="h-3.5 w-3.5" />,
                          activeClass: "btn-error",
                        },
                      ]
                    ).map((btn) => {
                      const selected =
                        nextMatch.pollVotes[currentPlayer.id]?.status ===
                        btn.status;
                      return (
                        <button
                          key={btn.status}
                          type="button"
                          disabled={votingBusy}
                          onClick={() => handleQuickVote(btn.status)}
                          className={`btn btn-sm h-9 gap-1 ${
                            selected
                              ? btn.activeClass
                              : "btn-outline border-base-300 bg-base-100"
                          }`}
                        >
                          {btn.icon}
                          <span>{btn.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <p className="text-xs text-base-content/70">
                  {nextMatchPoll.label}. Abra o jogo para ver detalhes
                  {isAdminMode ? " ou abrir a enquete manualmente." : "."}
                </p>
              )}

              <button
                type="button"
                onClick={() => onSelectGame(nextMatch)}
                className="btn btn-sm btn-neutral h-9 w-full"
              >
                Abrir Jogo &amp; Enquete
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Monthly Calendar */}
      <section className="card border border-base-300 bg-base-100 shadow-xs">
        <div className="card-body p-3.5 sm:p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 sm:mb-4">
            <div>
              <h2 className="text-base font-bold capitalize sm:text-xl">
                {monthTitle}
              </h2>
              <p className="hidden text-xs text-base-content/60 md:block">
                Clique em um jogo para votar na enquete ou ver resultado
                {isAdminMode ? " • Passe o mouse em um dia para agendar jogo" : ""}
              </p>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={goToday}
                className="btn btn-xs sm:btn-sm btn-ghost border border-base-300"
              >
                Hoje
              </button>
              <div className="join">
                <button
                  type="button"
                  aria-label="Mês anterior"
                  onClick={goPrevMonth}
                  className="btn btn-xs sm:btn-sm btn-ghost join-item border border-base-300"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Próximo mês"
                  onClick={goNextMonth}
                  className="btn btn-xs sm:btn-sm btn-ghost join-item border border-base-300"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-base-content/70 sm:gap-4 sm:text-xs">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-primary" />
              Enquete Aberta
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-base-content/40" />
              Agendado
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-success" />
              Vitória
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-warning" />
              Empate
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-error" />
              Derrota
            </span>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 border-b border-base-300 text-center text-[11px] font-semibold uppercase tracking-wide text-base-content/60 sm:text-xs">
            {WEEKDAYS.map((day) => (
              <div key={day} className="py-1.5 sm:py-2">
                {day}
              </div>
            ))}
          </div>

          {/* MOBILE Compact Touch Calendar (< md) */}
          <div className="grid grid-cols-7 gap-1 pt-2 md:hidden">
            {calendarCells.map((cell) => {
              const dayGames = gamesByDate.get(cell.dateStr) ?? [];
              const isToday = cell.dateStr === todayStr;
              const isSelected = cell.dateStr === selectedDate;

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateStr)}
                  className={`flex h-12 flex-col items-center justify-center gap-1 rounded-box border text-xs transition ${
                    cell.inMonth
                      ? "border-transparent"
                      : "border-transparent opacity-35"
                  } ${
                    isSelected
                      ? "border-primary bg-primary/10 font-bold text-primary"
                      : isToday
                      ? "bg-base-200 font-bold"
                      : "hover:bg-base-200/60"
                  }`}
                >
                  <span>{cell.day}</span>
                  <div className="flex h-1.5 items-center gap-0.5">
                    {dayGames.slice(0, 3).map((g) => (
                      <span
                        key={g.id}
                        className={`h-1.5 w-1.5 rounded-full ${getDotClass(g)}`}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          {/* MOBILE Selected Day + Month Games List (< md) */}
          <div className="mt-4 space-y-3 border-t border-base-200 pt-4 md:hidden">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-base-content/70">
                {new Date(`${selectedDate}T12:00:00`).toLocaleDateString(
                  "pt-BR",
                  { weekday: "long", day: "2-digit", month: "short" }
                )}
              </h3>
              {isAdminMode && (
                <button
                  type="button"
                  onClick={() => onQuickCreateGame(selectedDate)}
                  className="btn btn-primary btn-xs gap-1"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Agendar neste dia
                </button>
              )}
            </div>

            {selectedDayGames.length > 0 ? (
              <div className="space-y-2">
                {selectedDayGames.map((game) => {
                  const outcome = getMatchOutcome(game);
                  const poll = getPollState(game);
                  const yesCount = Object.values(game.pollVotes).filter(
                    (v) => v.status === "yes"
                  ).length;
                  return (
                    <button
                      key={game.id}
                      type="button"
                      onClick={() => onSelectGame(game)}
                      className="flex w-full items-center justify-between gap-3 rounded-box border border-base-300 bg-base-200/50 p-3 text-left active:bg-base-200"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold">
                          {game.isHome ? `${teamName} x ${game.opponent}` : `${game.opponent} x ${teamName}`}
                        </div>
                        <div className="mt-0.5 text-xs text-base-content/70">
                          {game.time} • {game.location}
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        {game.status === "completed" && game.result ? (
                          <span
                            className={`badge badge-sm font-mono font-bold ${
                              outcome === "V"
                                ? "badge-success"
                                : outcome === "E"
                                ? "badge-warning"
                                : "badge-error"
                            }`}
                          >
                            {outcome} {game.result.teamScore}-
                            {game.result.opponentScore}
                          </span>
                        ) : (
                          <span
                            className={`badge badge-sm ${
                              poll.isOpen ? "badge-primary" : "badge-ghost"
                            }`}
                          >
                            {yesCount}/{activePlayers.length} vão
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-base-content/50">
                Nenhum jogo neste dia.
              </p>
            )}

            {monthGames.length > 0 && (
              <div className="space-y-2 pt-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
                  Todos os jogos do mês ({monthGames.length})
                </h4>
                <div className="divide-y divide-base-200 overflow-hidden rounded-box border border-base-300">
                  {monthGames.map((game) => {
                    const outcome = getMatchOutcome(game);
                    const poll = getPollState(game);
                    return (
                      <button
                        key={game.id}
                        type="button"
                        onClick={() => onSelectGame(game)}
                        className="flex w-full items-center justify-between gap-2 bg-base-100 px-3 py-2.5 text-left active:bg-base-200"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold">
                            {new Date(`${game.date}T12:00:00`).toLocaleDateString(
                              "pt-BR",
                              { day: "2-digit", month: "2-digit" }
                            )}{" "}
                            • {game.isHome ? "x " : "@ "}
                            {game.opponent}
                          </div>
                          <div className="text-[11px] text-base-content/60">
                            {game.time} • {game.location}
                          </div>
                        </div>
                        {game.status === "completed" && game.result ? (
                          <span
                            className={`badge badge-xs font-mono font-bold ${
                              outcome === "V"
                                ? "badge-success"
                                : outcome === "E"
                                ? "badge-warning"
                                : "badge-error"
                            }`}
                          >
                            {outcome} {game.result.teamScore}-
                            {game.result.opponentScore}
                          </span>
                        ) : (
                          <span
                            className={`badge badge-xs ${
                              poll.isOpen ? "badge-primary" : "badge-outline"
                            }`}
                          >
                            {poll.isOpen ? "Enquete" : "Agendado"}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* DESKTOP Full Calendar Grid (md+) */}
          <div className="hidden grid-cols-7 gap-1.5 pt-2 md:grid">
            {calendarCells.map((cell) => {
              const dayGames = gamesByDate.get(cell.dateStr) ?? [];
              const isToday = cell.dateStr === todayStr;

              return (
                <div
                  key={cell.dateStr}
                  className={`group flex min-h-[112px] flex-col rounded-box border p-2 transition ${
                    cell.inMonth
                      ? "border-base-300 bg-base-100"
                      : "border-base-200 bg-base-200/40 opacity-50"
                  } ${isToday ? "ring-2 ring-primary/60" : ""}`}
                >
                  <div className="mb-1 flex items-center justify-between">
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                        isToday
                          ? "bg-primary text-primary-content"
                          : "text-base-content/80"
                      }`}
                    >
                      {cell.day}
                    </span>

                    {isAdminMode && (
                      <button
                        type="button"
                        title={`Agendar jogo em ${cell.dateStr}`}
                        onClick={() => onQuickCreateGame(cell.dateStr)}
                        className="btn btn-ghost btn-xs btn-square opacity-0 transition group-hover:opacity-100"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col gap-1">
                    {dayGames.map((game) => {
                      const outcome = getMatchOutcome(game);
                      const poll = getPollState(game);
                      const confirmedCount = Object.values(game.pollVotes).filter(
                        (v) => v.status === "yes"
                      ).length;

                      let pillStyle =
                        "border-base-300 bg-base-200 text-base-content hover:bg-base-300/70";
                      if (outcome === "V") {
                        pillStyle =
                          "border-success/40 bg-success/15 text-base-content hover:bg-success/25";
                      } else if (outcome === "E") {
                        pillStyle =
                          "border-warning/40 bg-warning/15 text-base-content hover:bg-warning/25";
                      } else if (outcome === "D") {
                        pillStyle =
                          "border-error/40 bg-error/15 text-base-content hover:bg-error/25";
                      } else if (poll.isOpen) {
                        pillStyle =
                          "border-primary/40 bg-primary/10 text-base-content hover:bg-primary/20";
                      }

                      return (
                        <button
                          key={game.id}
                          type="button"
                          onClick={() => onSelectGame(game)}
                          className={`w-full cursor-pointer rounded border p-1.5 text-left transition ${pillStyle}`}
                        >
                          <div className="truncate text-[11px] font-semibold leading-tight">
                            {game.isHome ? "x " : "@ "}
                            {game.opponent}
                          </div>
                          <div className="mt-0.5 flex items-center justify-between text-[10px] text-base-content/75">
                            {game.status === "completed" && game.result ? (
                              <span className="font-bold">
                                {outcome} {game.result.teamScore}-
                                {game.result.opponentScore}
                              </span>
                            ) : (
                              <span>{game.time}</span>
                            )}
                            {game.status === "scheduled" && (
                              <span>
                                {confirmedCount}/{activePlayers.length}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
