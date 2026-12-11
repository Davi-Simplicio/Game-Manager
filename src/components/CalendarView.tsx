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

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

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
  const [votingBusy, setVotingBusy] = useState(false);

  const gamesByDate = useMemo(() => {
    const map = new Map<string, Game[]>();
    for (const game of games) {
      const list = map.get(game.date) ?? [];
      list.push(game);
      map.set(game.date, list);
    }
    return map;
  }, [games]);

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

  const monthTitle = new Date(viewYear, viewMonth, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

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

  return (
    <div className="space-y-6">
      {/* Next Match Card */}
      {nextMatch && nextMatchPoll && (
        <section className="card border border-base-300 bg-base-100 shadow-xs">
          <div className="card-body flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="badge badge-neutral badge-sm">Next Match</span>
                <span className="badge badge-ghost badge-sm">
                  {nextMatch.competition}
                </span>
                <span
                  className={`badge badge-sm ${
                    nextMatchPoll.isOpen ? "badge-primary" : "badge-outline"
                  }`}
                >
                  {nextMatchPoll.isOpen ? "Poll Open" : nextMatchPoll.label}
                </span>
              </div>

              <h2 className="text-xl font-bold sm:text-2xl">
                {nextMatch.isHome
                  ? `${teamName} vs ${nextMatch.opponent}`
                  : `${nextMatch.opponent} vs ${teamName}`}
              </h2>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-base-content/70">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4" />
                  {new Date(`${nextMatch.date}T12:00:00`).toLocaleDateString(
                    "en-US",
                    { weekday: "short", month: "short", day: "numeric" }
                  )}{" "}
                  at {nextMatch.time}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" />
                  {nextMatch.location}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4" />
                  {
                    Object.values(nextMatch.pollVotes).filter(
                      (v) => v.status === "yes"
                    ).length
                  }{" "}
                  / {players.length} confirmed
                </span>
              </div>
            </div>

            {/* Quick RSVP */}
            <div className="flex flex-col gap-3 rounded-box border border-base-300 bg-base-200/60 p-4 sm:min-w-[300px]">
              {nextMatchPoll.isOpen && currentPlayer ? (
                <>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-base-content/70">
                      Availability for{" "}
                      <strong className="text-base-content">
                        {currentPlayer.name}
                      </strong>
                    </span>
                    {nextMatch.pollVotes[currentPlayer.id] && (
                      <span className="badge badge-ghost badge-xs uppercase">
                        {nextMatch.pollVotes[currentPlayer.id].status}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        {
                          status: "yes" as const,
                          label: "Playing",
                          icon: <Check className="h-3.5 w-3.5" />,
                          activeClass: "btn-success",
                        },
                        {
                          status: "maybe" as const,
                          label: "Maybe",
                          icon: <HelpCircle className="h-3.5 w-3.5" />,
                          activeClass: "btn-warning",
                        },
                        {
                          status: "no" as const,
                          label: "Out",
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
                          className={`btn btn-sm gap-1 ${
                            selected
                              ? btn.activeClass
                              : "btn-outline border-base-300 bg-base-100"
                          }`}
                        >
                          {btn.icon}
                          {btn.label}
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <p className="text-xs text-base-content/70">
                  {nextMatchPoll.label}. Open the match to view details
                  {isAdminMode ? " or open the poll manually." : "."}
                </p>
              )}

              <button
                type="button"
                onClick={() => onSelectGame(nextMatch)}
                className="btn btn-sm btn-neutral w-full"
              >
                View Match &amp; Poll
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Monthly Calendar */}
      <section className="card border border-base-300 bg-base-100 shadow-xs">
        <div className="card-body p-4 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold sm:text-xl">{monthTitle}</h2>
              <p className="text-xs text-base-content/60">
                Select a match to vote in the poll or check results
                {isAdminMode ? " • Hover any day to add a match" : ""}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goToday}
                className="btn btn-sm btn-ghost border border-base-300"
              >
                Today
              </button>
              <div className="join">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={goPrevMonth}
                  className="btn btn-sm btn-ghost join-item border border-base-300"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={goNextMonth}
                  className="btn btn-sm btn-ghost join-item border border-base-300"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="mb-3 flex flex-wrap items-center gap-4 text-xs text-base-content/70">
            <span className="inline-flex items-center gap-1.5">
              <span className="badge badge-primary badge-xs" />
              Poll Open
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="badge badge-ghost badge-xs border border-base-300" />
              Scheduled
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="badge badge-success badge-xs" />
              Win
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="badge badge-warning badge-xs" />
              Draw
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="badge badge-error badge-xs" />
              Loss
            </span>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 border-b border-base-300 text-center text-xs font-semibold uppercase tracking-wide text-base-content/60">
            {WEEKDAYS.map((day) => (
              <div key={day} className="py-2">
                {day}
              </div>
            ))}
          </div>

          {/* Day grid */}
          <div className="grid grid-cols-7 gap-1.5 pt-2">
            {calendarCells.map((cell) => {
              const dayGames = gamesByDate.get(cell.dateStr) ?? [];
              const isToday = cell.dateStr === todayStr;

              return (
                <div
                  key={cell.dateStr}
                  className={`group flex min-h-[96px] flex-col rounded-box border p-1.5 transition sm:min-h-[112px] sm:p-2 ${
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
                        title={`Schedule game on ${cell.dateStr}`}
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
                      if (outcome === "W") {
                        pillStyle =
                          "border-success/40 bg-success/15 text-base-content hover:bg-success/25";
                      } else if (outcome === "D") {
                        pillStyle =
                          "border-warning/40 bg-warning/15 text-base-content hover:bg-warning/25";
                      } else if (outcome === "L") {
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
                            {game.isHome ? "vs " : "@ "}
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
                              <span className="hidden sm:inline">
                                {confirmedCount}/{players.length} in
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
