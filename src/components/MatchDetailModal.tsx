"use client";

import { useState } from "react";
import {
  Award,
  Calendar,
  Check,
  Clock,
  HelpCircle,
  Lock,
  MapPin,
  Plus,
  Save,
  Shield,
  Trash2,
  Unlock,
  Users,
  X,
} from "lucide-react";
import { getMatchOutcome, getPollState } from "@/lib/poll";
import type {
  CardEvent,
  Game,
  GameStatus,
  GoalEvent,
  Player,
  PollOverride,
  PollVoteStatus,
} from "@/lib/types";

interface MatchDetailModalProps {
  teamName: string;
  game: Game;
  players: Player[];
  currentPlayer?: Player;
  isAdminMode: boolean;
  onClose: () => void;
  onVote: (
    gameId: string,
    playerId: string,
    status: PollVoteStatus,
    note?: string,
    asAdmin?: boolean
  ) => Promise<void>;
  onUpdateGame: (gameId: string, patch: Partial<Game>) => Promise<void>;
  onDeleteGame: (gameId: string) => Promise<void>;
}

export function MatchDetailModal({
  teamName,
  game,
  players,
  currentPlayer,
  isAdminMode,
  onClose,
  onVote,
  onUpdateGame,
  onDeleteGame,
}: MatchDetailModalProps) {
  const pollState = getPollState(game);
  const outcome = getMatchOutcome(game);

  const [tab, setTab] = useState<"poll" | "result">(
    game.status === "completed" ? "result" : "poll"
  );

  const existingVote = currentPlayer ? game.pollVotes[currentPlayer.id] : undefined;
  const [voteNote, setVoteNote] = useState(existingVote?.note ?? "");
  const [busy, setBusy] = useState(false);

  // Admin result editing state
  const [status, setStatus] = useState<GameStatus>(game.status);
  const [teamScore, setTeamScore] = useState(
    String(game.result?.teamScore ?? game.goals.length)
  );
  const [opponentScore, setOpponentScore] = useState(
    String(game.result?.opponentScore ?? 0)
  );
  const [mvpId, setMvpId] = useState(game.result?.mvpId ?? "");
  const [notes, setNotes] = useState(game.result?.notes ?? "");
  const [goals, setGoals] = useState<GoalEvent[]>(game.goals);
  const [cards, setCards] = useState<CardEvent[]>(game.cards);

  // New goal form
  const [newScorerId, setNewScorerId] = useState(players[0]?.id ?? "");
  const [newAssistId, setNewAssistId] = useState("");
  const [newGoalMinute, setNewGoalMinute] = useState("");
  const [newIsPenalty, setNewIsPenalty] = useState(false);

  // New card form
  const [newCardPlayerId, setNewCardPlayerId] = useState(players[0]?.id ?? "");
  const [newCardType, setNewCardType] = useState<"yellow" | "red">("yellow");
  const [newCardMinute, setNewCardMinute] = useState("");

  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const playerMap = new Map(players.map((p) => [p.id, p]));

  const yesPlayers = players.filter((p) => game.pollVotes[p.id]?.status === "yes");
  const maybePlayers = players.filter((p) => game.pollVotes[p.id]?.status === "maybe");
  const noPlayers = players.filter((p) => game.pollVotes[p.id]?.status === "no");
  const pendingPlayers = players.filter((p) => !game.pollVotes[p.id]);

  async function handlePlayerVote(statusChoice: PollVoteStatus) {
    if (!currentPlayer) return;
    setBusy(true);
    try {
      await onVote(game.id, currentPlayer.id, statusChoice, voteNote, isAdminMode);
    } finally {
      setBusy(false);
    }
  }

  async function handleAdminMarkPlayer(
    playerId: string,
    statusChoice: PollVoteStatus
  ) {
    setBusy(true);
    try {
      await onVote(
        game.id,
        playerId,
        statusChoice,
        game.pollVotes[playerId]?.note,
        true
      );
    } finally {
      setBusy(false);
    }
  }

  async function handlePollOverride(override: PollOverride) {
    setBusy(true);
    try {
      await onUpdateGame(game.id, { pollOverride: override });
    } finally {
      setBusy(false);
    }
  }

  function handleAddGoal() {
    if (!newScorerId) return;
    const goal: GoalEvent = {
      id: `goal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      scorerId: newScorerId,
      assistId: newAssistId && newAssistId !== newScorerId ? newAssistId : undefined,
      minute: newGoalMinute ? Number(newGoalMinute) : undefined,
      isPenalty: newIsPenalty,
    };
    const nextGoals = [...goals, goal];
    setGoals(nextGoals);
    if (Number(teamScore) < nextGoals.length) {
      setTeamScore(String(nextGoals.length));
    }
    setNewGoalMinute("");
    setNewAssistId("");
    setNewIsPenalty(false);
  }

  function handleRemoveGoal(id: string) {
    setGoals((prev) => prev.filter((g) => g.id !== id));
  }

  function handleAddCard() {
    if (!newCardPlayerId) return;
    const card: CardEvent = {
      id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      playerId: newCardPlayerId,
      type: newCardType,
      minute: newCardMinute ? Number(newCardMinute) : undefined,
    };
    setCards((prev) => [...prev, card]);
    setNewCardMinute("");
  }

  function handleRemoveCard(id: string) {
    setCards((prev) => prev.filter((c) => c.id !== id));
  }

  async function handleSaveResult() {
    setBusy(true);
    setSaveMessage(null);
    try {
      await onUpdateGame(game.id, {
        status,
        result:
          status === "completed"
            ? {
                teamScore: Math.max(0, Number(teamScore) || 0),
                opponentScore: Math.max(0, Number(opponentScore) || 0),
                mvpId: mvpId || undefined,
                notes: notes.trim() || undefined,
              }
            : undefined,
        goals,
        cards,
      });
      setSaveMessage("Match saved!");
      setTimeout(() => setSaveMessage(null), 2500);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Delete match against ${game.opponent}?`)) return;
    setBusy(true);
    try {
      await onDeleteGame(game.id);
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog className="modal modal-open">
      <div className="modal-box flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden p-0">
        {/* Header */}
        <div className="border-b border-base-300 bg-base-100 p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="badge badge-ghost badge-sm">
                  {game.competition}
                </span>
                <span className="badge badge-outline badge-sm">
                  {game.isHome ? "Home" : "Away"}
                </span>
                {outcome && (
                  <span
                    className={`badge badge-sm font-bold ${
                      outcome === "W"
                        ? "badge-success"
                        : outcome === "D"
                        ? "badge-warning"
                        : "badge-error"
                    }`}
                  >
                    {outcome === "W" ? "WIN" : outcome === "D" ? "DRAW" : "LOSS"}
                  </span>
                )}
              </div>

              <h2 className="text-xl font-bold sm:text-2xl">
                {game.isHome ? (
                  <>
                    {teamName}{" "}
                    {game.status === "completed" && game.result ? (
                      <span className="mx-1.5 rounded bg-base-200 px-2.5 py-0.5 font-mono">
                        {game.result.teamScore} - {game.result.opponentScore}
                      </span>
                    ) : (
                      <span className="mx-1 text-base-content/50">vs</span>
                    )}{" "}
                    {game.opponent}
                  </>
                ) : (
                  <>
                    {game.opponent}{" "}
                    {game.status === "completed" && game.result ? (
                      <span className="mx-1.5 rounded bg-base-200 px-2.5 py-0.5 font-mono">
                        {game.result.opponentScore} - {game.result.teamScore}
                      </span>
                    ) : (
                      <span className="mx-1 text-base-content/50">vs</span>
                    )}{" "}
                    {teamName}
                  </>
                )}
              </h2>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-base-content/70 sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  {new Date(`${game.date}T12:00:00`).toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  {game.time}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" />
                  {game.location}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="btn btn-ghost btn-sm btn-square"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Modal Tabs */}
          <div role="tablist" className="tabs tabs-border mt-4">
            <button
              type="button"
              role="tab"
              onClick={() => setTab("poll")}
              className={`tab gap-1.5 ${tab === "poll" ? "tab-active font-semibold" : ""}`}
            >
              <Users className="h-4 w-4" />
              Attendance Poll ({yesPlayers.length}/{players.length})
            </button>
            <button
              type="button"
              role="tab"
              onClick={() => setTab("result")}
              className={`tab gap-1.5 ${tab === "result" ? "tab-active font-semibold" : ""}`}
            >
              <Award className="h-4 w-4" />
              Result, Goals &amp; Assists
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto bg-base-200/40 p-5">
          {tab === "poll" ? (
            <>
              {/* Poll Status & Admin Override Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-box border border-base-300 bg-base-100 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-box bg-base-200 text-base-content">
                    {pollState.isOpen ? (
                      <Unlock className="h-4 w-4" />
                    ) : (
                      <Lock className="h-4 w-4" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-semibold">{pollState.label}</p>
                    <p className="text-xs text-base-content/60">
                      Auto-opens {game.pollOpensDaysBefore} days before kickoff
                    </p>
                  </div>
                </div>

                {isAdminMode && game.status === "scheduled" && (
                  <div className="join">
                    {(["auto", "open", "closed"] as PollOverride[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        disabled={busy}
                        onClick={() => handlePollOverride(mode)}
                        className={`btn btn-xs join-item ${
                          game.pollOverride === mode
                            ? "btn-neutral"
                            : "btn-ghost border border-base-300"
                        }`}
                      >
                        {mode === "open"
                          ? "Force Open"
                          : mode === "closed"
                          ? "Close"
                          : "Auto"}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Active Player Voting Card */}
              {currentPlayer && (pollState.isOpen || isAdminMode) && (
                <div className="space-y-3 rounded-box border border-base-300 bg-base-100 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">
                      {currentPlayer.name}, can you play on this day?
                    </p>
                    {!pollState.isOpen && isAdminMode && (
                      <span className="badge badge-warning badge-xs">
                        Admin override
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handlePlayerVote("yes")}
                      className={`btn btn-sm gap-1.5 ${
                        existingVote?.status === "yes"
                          ? "btn-success"
                          : "btn-outline border-base-300"
                      }`}
                    >
                      <Check className="h-4 w-4" />
                      Playing
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handlePlayerVote("maybe")}
                      className={`btn btn-sm gap-1.5 ${
                        existingVote?.status === "maybe"
                          ? "btn-warning"
                          : "btn-outline border-base-300"
                      }`}
                    >
                      <HelpCircle className="h-4 w-4" />
                      Maybe
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handlePlayerVote("no")}
                      className={`btn btn-sm gap-1.5 ${
                        existingVote?.status === "no"
                          ? "btn-error"
                          : "btn-outline border-base-300"
                      }`}
                    >
                      <X className="h-4 w-4" />
                      Not Playing
                    </button>
                  </div>

                  <input
                    type="text"
                    value={voteNote}
                    onChange={(e) => setVoteNote(e.target.value)}
                    placeholder="Optional note (e.g., arriving 10m late, bringing ball)..."
                    className="input input-bordered input-sm w-full"
                  />
                </div>
              )}

              {/* Summary Counters */}
              <div className="stats stats-horizontal w-full border border-base-300 bg-base-100 shadow-xs">
                <div className="stat place-items-center p-3">
                  <div className="stat-title text-xs">Playing</div>
                  <div className="stat-value text-xl text-success">
                    {yesPlayers.length}
                  </div>
                </div>
                <div className="stat place-items-center p-3">
                  <div className="stat-title text-xs">Maybe</div>
                  <div className="stat-value text-xl text-warning">
                    {maybePlayers.length}
                  </div>
                </div>
                <div className="stat place-items-center p-3">
                  <div className="stat-title text-xs">Out</div>
                  <div className="stat-value text-xl text-error">
                    {noPlayers.length}
                  </div>
                </div>
                <div className="stat place-items-center p-3">
                  <div className="stat-title text-xs">No Reply</div>
                  <div className="stat-value text-xl text-base-content/50">
                    {pendingPlayers.length}
                  </div>
                </div>
              </div>

              {/* Squad Response List */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
                  Squad Responses
                </h3>
                <div className="divide-y divide-base-200 overflow-hidden rounded-box border border-base-300 bg-base-100">
                  {players.map((player) => {
                    const vote = game.pollVotes[player.id];
                    return (
                      <div
                        key={player.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"
                      >
                        <div className="flex items-center gap-3">
                          <span className="badge badge-ghost badge-sm font-mono font-bold">
                            {player.number}
                          </span>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold">
                                {player.name}
                              </span>
                              <span className="badge badge-outline badge-xs">
                                {player.position}
                              </span>
                            </div>
                            {vote?.note && (
                              <p className="text-xs text-base-content/60">
                                &ldquo;{vote.note}&rdquo;
                              </p>
                            )}
                          </div>
                        </div>

                        <div>
                          {isAdminMode ? (
                            <div className="join">
                              {(["yes", "maybe", "no"] as PollVoteStatus[]).map(
                                (st) => (
                                  <button
                                    key={st}
                                    type="button"
                                    disabled={busy}
                                    onClick={() =>
                                      handleAdminMarkPlayer(player.id, st)
                                    }
                                    className={`btn btn-xs join-item ${
                                      vote?.status === st
                                        ? st === "yes"
                                          ? "btn-success"
                                          : st === "maybe"
                                          ? "btn-warning"
                                          : "btn-error"
                                        : "btn-ghost border border-base-300"
                                    }`}
                                  >
                                    {st === "yes"
                                      ? "In"
                                      : st === "maybe"
                                      ? "Maybe"
                                      : "Out"}
                                  </button>
                                )
                              )}
                            </div>
                          ) : vote ? (
                            <span
                              className={`badge badge-sm ${
                                vote.status === "yes"
                                  ? "badge-success"
                                  : vote.status === "maybe"
                                  ? "badge-warning"
                                  : "badge-error"
                              }`}
                            >
                              {vote.status === "yes"
                                ? "Playing"
                                : vote.status === "maybe"
                                ? "Maybe"
                                : "Not Playing"}
                            </span>
                          ) : (
                            <span className="text-xs text-base-content/50">
                              Awaiting reply
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            /* RESULT, GOALS & ASSISTS TAB */
            <div className="space-y-5">
              {!isAdminMode ? (
                game.status !== "completed" || !game.result ? (
                  <div className="rounded-box border border-base-300 bg-base-100 p-8 text-center">
                    <p className="text-sm font-medium">
                      Result has not been registered yet.
                    </p>
                    <p className="mt-1 text-xs text-base-content/60">
                      Switch to Admin mode to record the final score, goals, and
                      assists.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="rounded-box border border-base-300 bg-base-100 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
                          Match Report
                        </span>
                        {game.result.mvpId && (
                          <span className="badge badge-neutral gap-1">
                            <Award className="h-3.5 w-3.5" />
                            MVP: {playerMap.get(game.result.mvpId)?.name ?? "Unknown"}
                          </span>
                        )}
                      </div>
                      {game.result.notes && (
                        <p className="mt-2 text-sm text-base-content/80">
                          {game.result.notes}
                        </p>
                      )}
                    </div>

                    <div className="rounded-box border border-base-300 bg-base-100 p-4">
                      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-base-content/60">
                        Goals &amp; Assists ({game.goals.length})
                      </h3>
                      {game.goals.length === 0 ? (
                        <p className="text-xs text-base-content/60">
                          No goals recorded for {teamName}.
                        </p>
                      ) : (
                        <ul className="divide-y divide-base-200">
                          {game.goals.map((g) => (
                            <li
                              key={g.id}
                              className="flex items-center justify-between py-2 text-sm"
                            >
                              <div className="flex items-center gap-2">
                                <span className="badge badge-ghost badge-xs font-mono">
                                  {g.minute ? `${g.minute}'` : "Goal"}
                                </span>
                                <span className="font-semibold">
                                  {playerMap.get(g.scorerId)?.name ?? "Unknown"}
                                </span>
                                {g.isPenalty && (
                                  <span className="badge badge-outline badge-xs">
                                    PEN
                                  </span>
                                )}
                              </div>
                              {g.assistId && (
                                <span className="text-xs text-base-content/70">
                                  Assist:{" "}
                                  <strong>
                                    {playerMap.get(g.assistId)?.name ?? "Unknown"}
                                  </strong>
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {game.cards.length > 0 && (
                      <div className="rounded-box border border-base-300 bg-base-100 p-4">
                        <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-base-content/60">
                          Cards ({game.cards.length})
                        </h3>
                        <ul className="space-y-2">
                          {game.cards.map((c) => (
                            <li
                              key={c.id}
                              className="flex items-center gap-2.5 text-sm"
                            >
                              <span
                                className={`inline-block h-4 w-3 rounded-[2px] ${
                                  c.type === "red" ? "bg-error" : "bg-warning"
                                }`}
                              />
                              <span>
                                {playerMap.get(c.playerId)?.name ?? "Unknown"}
                              </span>
                              {c.minute && (
                                <span className="font-mono text-xs text-base-content/60">
                                  {c.minute}&apos;
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )
              ) : (
                /* ADMIN RESULT REGISTRATION FORM */
                <div className="space-y-4">
                  <div className="alert alert-soft py-2.5 text-xs">
                    <Shield className="h-4 w-4 shrink-0" />
                    <span>
                      Admin Mode: Register final score, goal scorers, assists,
                      cards, and MVP.
                    </span>
                  </div>

                  {/* Match Status & Score */}
                  <div className="grid gap-3 rounded-box border border-base-300 bg-base-100 p-4 sm:grid-cols-3">
                    <label className="form-control w-full">
                      <span className="label-text mb-1 text-xs font-medium text-base-content/70">
                        Match Status
                      </span>
                      <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value as GameStatus)}
                        className="select select-bordered select-sm w-full"
                      >
                        <option value="scheduled">Scheduled</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </label>

                    <label className="form-control w-full">
                      <span className="label-text mb-1 text-xs font-medium text-base-content/70">
                        {teamName} Goals
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={teamScore}
                        onChange={(e) => {
                          setTeamScore(e.target.value);
                          if (status === "scheduled") setStatus("completed");
                        }}
                        className="input input-bordered input-sm w-full font-mono"
                      />
                    </label>

                    <label className="form-control w-full">
                      <span className="label-text mb-1 text-xs font-medium text-base-content/70">
                        {game.opponent} Goals
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={opponentScore}
                        onChange={(e) => {
                          setOpponentScore(e.target.value);
                          if (status === "scheduled") setStatus("completed");
                        }}
                        className="input input-bordered input-sm w-full font-mono"
                      />
                    </label>

                    <label className="form-control w-full sm:col-span-1">
                      <span className="label-text mb-1 text-xs font-medium text-base-content/70">
                        Man of the Match (MVP)
                      </span>
                      <select
                        value={mvpId}
                        onChange={(e) => setMvpId(e.target.value)}
                        className="select select-bordered select-sm w-full"
                      >
                        <option value="">None selected</option>
                        {players.map((p) => (
                          <option key={p.id} value={p.id}>
                            #{p.number} {p.name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="form-control w-full sm:col-span-2">
                      <span className="label-text mb-1 text-xs font-medium text-base-content/70">
                        Match Notes
                      </span>
                      <input
                        type="text"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Quick summary of how the match went..."
                        className="input input-bordered input-sm w-full"
                      />
                    </label>
                  </div>

                  {/* Goals & Assists Editor */}
                  <div className="space-y-3 rounded-box border border-base-300 bg-base-100 p-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-base-content/70">
                      Goals &amp; Assists ({goals.length})
                    </h3>

                    <div className="grid gap-2 sm:grid-cols-12">
                      <select
                        value={newScorerId}
                        onChange={(e) => setNewScorerId(e.target.value)}
                        className="select select-bordered select-sm sm:col-span-4"
                      >
                        {players.map((p) => (
                          <option key={p.id} value={p.id}>
                            Goal: {p.name}
                          </option>
                        ))}
                      </select>

                      <select
                        value={newAssistId}
                        onChange={(e) => setNewAssistId(e.target.value)}
                        className="select select-bordered select-sm sm:col-span-4"
                      >
                        <option value="">No assist</option>
                        {players
                          .filter((p) => p.id !== newScorerId)
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              Assist: {p.name}
                            </option>
                          ))}
                      </select>

                      <input
                        type="number"
                        min={1}
                        max={120}
                        placeholder="Min"
                        value={newGoalMinute}
                        onChange={(e) => setNewGoalMinute(e.target.value)}
                        className="input input-bordered input-sm sm:col-span-2"
                      />

                      <button
                        type="button"
                        onClick={handleAddGoal}
                        className="btn btn-primary btn-sm gap-1 sm:col-span-2"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add
                      </button>
                    </div>

                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-base-content/70">
                      <input
                        type="checkbox"
                        checked={newIsPenalty}
                        onChange={(e) => setNewIsPenalty(e.target.checked)}
                        className="checkbox checkbox-xs"
                      />
                      Penalty goal
                    </label>

                    {goals.length > 0 && (
                      <ul className="divide-y divide-base-200 pt-1">
                        {goals.map((g) => (
                          <li
                            key={g.id}
                            className="flex items-center justify-between py-2 text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <span className="badge badge-ghost badge-xs font-mono">
                                {g.minute ? `${g.minute}'` : "Goal"}
                              </span>
                              <span className="font-semibold">
                                {playerMap.get(g.scorerId)?.name ?? "Unknown"}
                              </span>
                              {g.isPenalty && (
                                <span className="badge badge-outline badge-xs">
                                  PEN
                                </span>
                              )}
                              {g.assistId && (
                                <span className="text-base-content/60">
                                  (Assist:{" "}
                                  {playerMap.get(g.assistId)?.name ?? "Unknown"})
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveGoal(g.id)}
                              className="btn btn-ghost btn-xs btn-square text-error"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Cards Editor */}
                  <div className="space-y-3 rounded-box border border-base-300 bg-base-100 p-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-base-content/70">
                      Yellow / Red Cards ({cards.length})
                    </h3>
                    <div className="grid gap-2 sm:grid-cols-12">
                      <select
                        value={newCardPlayerId}
                        onChange={(e) => setNewCardPlayerId(e.target.value)}
                        className="select select-bordered select-sm sm:col-span-5"
                      >
                        {players.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>

                      <select
                        value={newCardType}
                        onChange={(e) =>
                          setNewCardType(e.target.value as "yellow" | "red")
                        }
                        className="select select-bordered select-sm sm:col-span-3"
                      >
                        <option value="yellow">Yellow Card</option>
                        <option value="red">Red Card</option>
                      </select>

                      <input
                        type="number"
                        min={1}
                        max={120}
                        placeholder="Min"
                        value={newCardMinute}
                        onChange={(e) => setNewCardMinute(e.target.value)}
                        className="input input-bordered input-sm sm:col-span-2"
                      />

                      <button
                        type="button"
                        onClick={handleAddCard}
                        className="btn btn-neutral btn-sm gap-1 sm:col-span-2"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add
                      </button>
                    </div>

                    {cards.length > 0 && (
                      <ul className="divide-y divide-base-200 pt-1">
                        {cards.map((c) => (
                          <li
                            key={c.id}
                            className="flex items-center justify-between py-2 text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className={`inline-block h-3.5 w-2.5 rounded-[2px] ${
                                  c.type === "red" ? "bg-error" : "bg-warning"
                                }`}
                              />
                              <span className="font-medium">
                                {playerMap.get(c.playerId)?.name ?? "Unknown"}
                              </span>
                              {c.minute && (
                                <span className="font-mono text-base-content/60">
                                  {c.minute}&apos;
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveCard(c.id)}
                              className="btn btn-ghost btn-xs btn-square text-error"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Save & Delete Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleDelete}
                      className="btn btn-outline btn-error btn-sm gap-1.5"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete Match
                    </button>

                    <div className="flex items-center gap-3">
                      {saveMessage && (
                        <span className="text-xs font-medium text-success">
                          {saveMessage}
                        </span>
                      )}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleSaveResult}
                        className="btn btn-primary btn-sm gap-1.5"
                      >
                        <Save className="h-4 w-4" />
                        Save Match Result
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <form method="dialog" className="modal-backdrop">
        <button type="button" onClick={onClose}>
          close
        </button>
      </form>
    </dialog>
  );
}
