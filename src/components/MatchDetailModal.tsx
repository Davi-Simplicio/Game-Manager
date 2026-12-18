"use client";

import { useState } from "react";
import {
  Award,
  Calendar,
  Check,
  ClipboardCheck,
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
  AttendanceStatus,
  CardEvent,
  Game,
  GameStatus,
  GoalEvent,
  Player,
  PollOverride,
  PollVoteStatus,
} from "@/lib/types";

const GUEST_SCORER_VALUE = "__GUEST__";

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
    note?: string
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

  const [tab, setTab] = useState<"poll" | "attendance" | "result">(
    game.status === "completed" ? "result" : "poll"
  );

  const existingVote = currentPlayer ? game.pollVotes[currentPlayer.id] : undefined;
  const [voteNote, setVoteNote] = useState(existingVote?.note ?? "");
  const [busy, setBusy] = useState(false);

  // Official post-game attendance (P / F / X)
  const [attendance, setAttendance] = useState<Record<string, AttendanceStatus>>(
    game.attendance
  );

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

  const fieldPlayers = players.filter((p) => p.memberType !== "staff");
  const staffMembers = players.filter((p) => p.memberType === "staff");
  const activeMembers = players.filter((p) => p.isActive);

  // New goal form
  const [newScorerId, setNewScorerId] = useState(
    fieldPlayers[0]?.id ?? GUEST_SCORER_VALUE
  );
  const [newGuestName, setNewGuestName] = useState("Reserva");
  const [newAssistId, setNewAssistId] = useState("");
  const [newGoalMinute, setNewGoalMinute] = useState("");
  const [newIsPenalty, setNewIsPenalty] = useState(false);

  // New card form
  const [newCardPlayerId, setNewCardPlayerId] = useState(
    fieldPlayers[0]?.id ?? players[0]?.id ?? ""
  );
  const [newCardType, setNewCardType] = useState<"yellow" | "red">("yellow");
  const [newCardMinute, setNewCardMinute] = useState("");

  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const playerMap = new Map(players.map((p) => [p.id, p]));

  const yesPlayers = activeMembers.filter(
    (p) => game.pollVotes[p.id]?.status === "yes"
  );
  const maybePlayers = activeMembers.filter(
    (p) => game.pollVotes[p.id]?.status === "maybe"
  );
  const noPlayers = activeMembers.filter(
    (p) => game.pollVotes[p.id]?.status === "no"
  );
  const pendingPlayers = activeMembers.filter((p) => !game.pollVotes[p.id]);

  const presentOfficialCount = Object.values(attendance).filter(
    (st) => st === "P"
  ).length;

  async function handlePlayerVote(statusChoice: PollVoteStatus) {
    if (!currentPlayer) return;
    setBusy(true);
    try {
      await onVote(game.id, currentPlayer.id, statusChoice, voteNote);
    } finally {
      setBusy(false);
    }
  }

  async function handleAdminMarkPlayerVote(
    playerId: string,
    statusChoice: PollVoteStatus
  ) {
    setBusy(true);
    try {
      await onVote(
        game.id,
        playerId,
        statusChoice,
        game.pollVotes[playerId]?.note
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

  function handleCopyPollToAttendance() {
    const next: Record<string, AttendanceStatus> = {};
    for (const p of players) {
      if (!p.isActive) {
        next[p.id] = "X";
      } else if (game.pollVotes[p.id]?.status === "yes") {
        next[p.id] = "P";
      } else {
        next[p.id] = "F";
      }
    }
    setAttendance(next);
  }

  function handleSetAttendance(playerId: string, st: AttendanceStatus) {
    setAttendance((prev) => ({ ...prev, [playerId]: st }));
  }

  async function handleSaveAttendance() {
    setBusy(true);
    setSaveMessage(null);
    try {
      await onUpdateGame(game.id, { attendance });
      setSaveMessage("Presença salva!");
      setTimeout(() => setSaveMessage(null), 2500);
    } finally {
      setBusy(false);
    }
  }

  function handleAddGoal() {
    if (!newScorerId) return;
    const isGuest = newScorerId === GUEST_SCORER_VALUE;
    const goal: GoalEvent = {
      id: `goal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      scorerId: isGuest ? undefined : newScorerId,
      isGuest,
      guestName: isGuest ? newGuestName.trim() || "Reserva" : undefined,
      assistId:
        newAssistId && newAssistId !== newScorerId ? newAssistId : undefined,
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
        attendance,
      });
      setSaveMessage("Resultado salvo!");
      setTimeout(() => setSaveMessage(null), 2500);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Excluir o jogo contra ${game.opponent}?`)) return;
    setBusy(true);
    try {
      await onDeleteGame(game.id);
      onClose();
    } finally {
      setBusy(false);
    }
  }

  function renderScorerName(g: GoalEvent): string {
    if (g.isGuest || !g.scorerId) {
      return g.guestName || "Reserva";
    }
    return playerMap.get(g.scorerId)?.name ?? "Desconhecido";
  }

  return (
    <dialog className="modal modal-bottom sm:modal-middle modal-open">
      <div className="modal-box flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden p-0">
        {/* Header */}
        <div className="border-b border-base-300 bg-base-100 p-4 sm:p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="badge badge-ghost badge-sm">
                  {game.competition}
                </span>
                <span className="badge badge-outline badge-sm">
                  {game.isHome ? "Casa" : "Fora"}
                </span>
                {outcome && (
                  <span
                    className={`badge badge-sm font-bold ${
                      outcome === "V"
                        ? "badge-success"
                        : outcome === "E"
                        ? "badge-warning"
                        : "badge-error"
                    }`}
                  >
                    {outcome === "V"
                      ? "VITÓRIA"
                      : outcome === "E"
                      ? "EMPATE"
                      : "DERROTA"}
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
                      <span className="mx-1 text-base-content/50">x</span>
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
                      <span className="mx-1 text-base-content/50">x</span>
                    )}{" "}
                    {teamName}
                  </>
                )}
              </h2>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-base-content/70 sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  {new Date(`${game.date}T12:00:00`).toLocaleDateString("pt-BR", {
                    weekday: "long",
                    day: "2-digit",
                    month: "short",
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
              aria-label="Fechar"
              className="btn btn-ghost btn-sm btn-square"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Modal Tabs */}
          <div
            role="tablist"
            className="tabs tabs-border mt-3 flex-nowrap overflow-x-auto"
          >
            <button
              type="button"
              role="tab"
              onClick={() => setTab("poll")}
              className={`tab shrink-0 gap-1 text-xs sm:gap-1.5 sm:text-sm ${
                tab === "poll" ? "tab-active font-semibold" : ""
              }`}
            >
              <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              Enquete ({yesPlayers.length}/{activeMembers.length})
            </button>
            <button
              type="button"
              role="tab"
              onClick={() => setTab("attendance")}
              className={`tab shrink-0 gap-1 text-xs sm:gap-1.5 sm:text-sm ${
                tab === "attendance" ? "tab-active font-semibold" : ""
              }`}
            >
              <ClipboardCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              Presença ({presentOfficialCount})
            </button>
            <button
              type="button"
              role="tab"
              onClick={() => setTab("result")}
              className={`tab shrink-0 gap-1 text-xs sm:gap-1.5 sm:text-sm ${
                tab === "result" ? "tab-active font-semibold" : ""
              }`}
            >
              <Award className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              Placar &amp; Gols
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto bg-base-200/40 p-3.5 sm:space-y-5 sm:p-5">
          {tab === "poll" && (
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
                      Abre automaticamente {game.pollOpensDaysBefore} dias antes
                      do jogo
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
                          ? "Abrir Agora"
                          : mode === "closed"
                          ? "Fechar"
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
                      {currentPlayer.name}, você vai poder jogar neste dia?
                    </p>
                    {!pollState.isOpen && isAdminMode && (
                      <span className="badge badge-warning badge-xs">
                        Modo Admin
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
                      Vou jogar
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
                      Talvez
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
                      Não vou
                    </button>
                  </div>

                  <input
                    type="text"
                    value={voteNote}
                    onChange={(e) => setVoteNote(e.target.value)}
                    placeholder="Observação opcional (ex: chego 10min atrasado)..."
                    className="input input-bordered input-sm w-full"
                  />
                </div>
              )}

              {/* Summary Counters */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="rounded-box border border-base-300 bg-base-100 p-2.5 text-center">
                  <div className="text-[11px] text-base-content/60">
                    Vão jogar
                  </div>
                  <div className="font-mono text-xl font-bold text-success">
                    {yesPlayers.length}
                  </div>
                </div>
                <div className="rounded-box border border-base-300 bg-base-100 p-2.5 text-center">
                  <div className="text-[11px] text-base-content/60">Talvez</div>
                  <div className="font-mono text-xl font-bold text-warning">
                    {maybePlayers.length}
                  </div>
                </div>
                <div className="rounded-box border border-base-300 bg-base-100 p-2.5 text-center">
                  <div className="text-[11px] text-base-content/60">
                    Não vão
                  </div>
                  <div className="font-mono text-xl font-bold text-error">
                    {noPlayers.length}
                  </div>
                </div>
                <div className="rounded-box border border-base-300 bg-base-100 p-2.5 text-center">
                  <div className="text-[11px] text-base-content/60">
                    Sem resposta
                  </div>
                  <div className="font-mono text-xl font-bold text-base-content/50">
                    {pendingPlayers.length}
                  </div>
                </div>
              </div>

              {/* Squad Response List */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
                  Respostas da Enquete
                </h3>
                <div className="divide-y divide-base-200 overflow-hidden rounded-box border border-base-300 bg-base-100">
                  {activeMembers.map((player) => {
                    const vote = game.pollVotes[player.id];
                    return (
                      <div
                        key={player.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"
                      >
                        <div className="flex items-center gap-3">
                          <span className="badge badge-ghost badge-sm font-mono font-bold">
                            {player.memberType === "staff" ? "CT" : player.number}
                          </span>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold">
                                {player.name}
                              </span>
                              <span className="badge badge-outline badge-xs">
                                {player.memberType === "staff"
                                  ? "Com. Técnica"
                                  : player.position}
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
                                      handleAdminMarkPlayerVote(player.id, st)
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
                                      ? "Vou"
                                      : st === "maybe"
                                      ? "Talvez"
                                      : "Não"}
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
                                ? "Vou jogar"
                                : vote.status === "maybe"
                                ? "Talvez"
                                : "Não vou"}
                            </span>
                          ) : (
                            <span className="text-xs text-base-content/50">
                              Aguardando
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === "attendance" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-box border border-base-300 bg-base-100 p-4">
                <div>
                  <p className="text-sm font-semibold">
                    Lista de Presença Oficial (P / F / X)
                  </p>
                  <p className="text-xs text-base-content/60">
                    <strong>P</strong> = Presente • <strong>F</strong> = Falta •{" "}
                    <strong>X</strong> = Fora do elenco (não conta na %)
                  </p>
                </div>

                {isAdminMode && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyPollToAttendance}
                      className="btn btn-ghost btn-xs border border-base-300"
                    >
                      Copiar da Enquete
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleSaveAttendance}
                      className="btn btn-primary btn-xs gap-1"
                    >
                      <Save className="h-3.5 w-3.5" />
                      Salvar Presença
                    </button>
                  </div>
                )}
              </div>

              {saveMessage && (
                <div className="alert alert-success alert-soft py-2 text-xs">
                  <span>{saveMessage}</span>
                </div>
              )}

              {/* Jogadores */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
                  Jogadores ({fieldPlayers.length})
                </h3>
                <div className="divide-y divide-base-200 overflow-hidden rounded-box border border-base-300 bg-base-100">
                  {fieldPlayers.map((player) => {
                    const st = attendance[player.id];
                    return (
                      <div
                        key={player.id}
                        className="flex items-center justify-between gap-2 px-4 py-2"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-xs text-base-content/60">
                            #{player.number}
                          </span>
                          <span className="text-sm font-medium">
                            {player.name}
                          </span>
                          {!player.isActive && (
                            <span className="badge badge-ghost badge-xs">
                              Inativo
                            </span>
                          )}
                        </div>

                        {isAdminMode ? (
                          <div className="join">
                            {(["P", "F", "X"] as AttendanceStatus[]).map(
                              (opt) => (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() =>
                                    handleSetAttendance(player.id, opt)
                                  }
                                  className={`btn btn-xs join-item w-8 ${
                                    st === opt
                                      ? opt === "P"
                                        ? "btn-success"
                                        : opt === "F"
                                        ? "btn-error"
                                        : "btn-neutral"
                                      : "btn-ghost border border-base-300"
                                  }`}
                                >
                                  {opt}
                                </button>
                              )
                            )}
                          </div>
                        ) : st ? (
                          <span
                            className={`badge badge-sm font-bold ${
                              st === "P"
                                ? "badge-success"
                                : st === "F"
                                ? "badge-error"
                                : "badge-ghost"
                            }`}
                          >
                            {st === "P"
                              ? "Presente"
                              : st === "F"
                              ? "Falta"
                              : "Fora (X)"}
                          </span>
                        ) : (
                          <span className="text-xs text-base-content/40">
                            —
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Comissão Técnica */}
              {staffMembers.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
                    Comissão Técnica ({staffMembers.length})
                  </h3>
                  <div className="divide-y divide-base-200 overflow-hidden rounded-box border border-base-300 bg-base-100">
                    {staffMembers.map((member) => {
                      const st = attendance[member.id];
                      return (
                        <div
                          key={member.id}
                          className="flex items-center justify-between gap-2 px-4 py-2"
                        >
                          <span className="text-sm font-medium">
                            {member.name}
                          </span>
                          {isAdminMode ? (
                            <div className="join">
                              {(["P", "F", "X"] as AttendanceStatus[]).map(
                                (opt) => (
                                  <button
                                    key={opt}
                                    type="button"
                                    onClick={() =>
                                      handleSetAttendance(member.id, opt)
                                    }
                                    className={`btn btn-xs join-item w-8 ${
                                      st === opt
                                        ? opt === "P"
                                          ? "btn-success"
                                          : opt === "F"
                                          ? "btn-error"
                                          : "btn-neutral"
                                        : "btn-ghost border border-base-300"
                                    }`}
                                  >
                                    {opt}
                                  </button>
                                )
                              )}
                            </div>
                          ) : st ? (
                            <span
                              className={`badge badge-sm font-bold ${
                                st === "P"
                                  ? "badge-success"
                                  : st === "F"
                                  ? "badge-error"
                                  : "badge-ghost"
                              }`}
                            >
                              {st === "P"
                                ? "Presente"
                                : st === "F"
                                ? "Falta"
                                : "Fora (X)"}
                            </span>
                          ) : (
                            <span className="text-xs text-base-content/40">
                              —
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "result" && (
            <div className="space-y-5">
              {!isAdminMode ? (
                game.status !== "completed" || !game.result ? (
                  <div className="rounded-box border border-base-300 bg-base-100 p-8 text-center">
                    <p className="text-sm font-medium">
                      O resultado ainda não foi registrado.
                    </p>
                    <p className="mt-1 text-xs text-base-content/60">
                      Um administrador pode registrar o placar, gols e
                      assistências após o jogo.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="rounded-box border border-base-300 bg-base-100 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
                          Resumo da Partida
                        </span>
                        {game.result.mvpId && (
                          <span className="badge badge-neutral gap-1">
                            <Award className="h-3.5 w-3.5" />
                            Craque:{" "}
                            {playerMap.get(game.result.mvpId)?.name ??
                              "Desconhecido"}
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
                        Gols &amp; Assistências ({game.goals.length})
                      </h3>
                      {game.goals.length === 0 ? (
                        <p className="text-xs text-base-content/60">
                          Nenhum gol registrado para o {teamName}.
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
                                  {g.minute ? `${g.minute}'` : "Gol"}
                                </span>
                                <span className="font-semibold">
                                  {renderScorerName(g)}
                                </span>
                                {g.isGuest && (
                                  <span className="badge badge-outline badge-xs">
                                    Reserva
                                  </span>
                                )}
                                {g.isPenalty && (
                                  <span className="badge badge-outline badge-xs">
                                    PEN
                                  </span>
                                )}
                              </div>
                              {g.assistId && (
                                <span className="text-xs text-base-content/70">
                                  Assistência:{" "}
                                  <strong>
                                    {playerMap.get(g.assistId)?.name ??
                                      "Desconhecido"}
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
                          Cartões ({game.cards.length})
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
                                {playerMap.get(c.playerId)?.name ??
                                  "Desconhecido"}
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
                      Modo Admin: Registre o placar final, autores dos gols
                      (incluindo Reserva/Convidado), assistências, cartões e
                      craque do jogo.
                    </span>
                  </div>

                  {/* Match Status & Score */}
                  <div className="grid gap-3 rounded-box border border-base-300 bg-base-100 p-4 sm:grid-cols-3">
                    <label className="form-control w-full">
                      <span className="label-text mb-1 text-xs font-medium text-base-content/70">
                        Status do Jogo
                      </span>
                      <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value as GameStatus)}
                        className="select select-bordered select-sm w-full"
                      >
                        <option value="scheduled">Agendado</option>
                        <option value="completed">Realizado</option>
                        <option value="cancelled">Cancelado</option>
                      </select>
                    </label>

                    <label className="form-control w-full">
                      <span className="label-text mb-1 text-xs font-medium text-base-content/70">
                        Gols {teamName}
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
                        Gols {game.opponent}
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
                        Craque do Jogo (MVP)
                      </span>
                      <select
                        value={mvpId}
                        onChange={(e) => setMvpId(e.target.value)}
                        className="select select-bordered select-sm w-full"
                      >
                        <option value="">Nenhum</option>
                        {fieldPlayers.map((p) => (
                          <option key={p.id} value={p.id}>
                            #{p.number} {p.name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="form-control w-full sm:col-span-2">
                      <span className="label-text mb-1 text-xs font-medium text-base-content/70">
                        Observações
                      </span>
                      <input
                        type="text"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Resumo da partida..."
                        className="input input-bordered input-sm w-full"
                      />
                    </label>
                  </div>

                  {/* Goals & Assists Editor */}
                  <div className="space-y-3 rounded-box border border-base-300 bg-base-100 p-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-base-content/70">
                      Gols &amp; Assistências ({goals.length})
                    </h3>

                    <div className="grid gap-2 sm:grid-cols-12">
                      <select
                        value={newScorerId}
                        onChange={(e) => setNewScorerId(e.target.value)}
                        className="select select-bordered select-sm sm:col-span-4"
                      >
                        <option value={GUEST_SCORER_VALUE}>
                          ★ Reserva / Convidado
                        </option>
                        {fieldPlayers.map((p) => (
                          <option key={p.id} value={p.id}>
                            Gol: {p.name}
                          </option>
                        ))}
                      </select>

                      {newScorerId === GUEST_SCORER_VALUE ? (
                        <input
                          type="text"
                          value={newGuestName}
                          onChange={(e) => setNewGuestName(e.target.value)}
                          placeholder="Nome do reserva"
                          className="input input-bordered input-sm sm:col-span-4"
                        />
                      ) : (
                        <select
                          value={newAssistId}
                          onChange={(e) => setNewAssistId(e.target.value)}
                          className="select select-bordered select-sm sm:col-span-4"
                        >
                          <option value="">Sem assistência</option>
                          {fieldPlayers
                            .filter((p) => p.id !== newScorerId)
                            .map((p) => (
                              <option key={p.id} value={p.id}>
                                Assist.: {p.name}
                              </option>
                            ))}
                        </select>
                      )}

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
                      Gol de pênalti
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
                                {g.minute ? `${g.minute}'` : "Gol"}
                              </span>
                              <span className="font-semibold">
                                {renderScorerName(g)}
                              </span>
                              {g.isGuest && (
                                <span className="badge badge-outline badge-xs">
                                  Reserva
                                </span>
                              )}
                              {g.isPenalty && (
                                <span className="badge badge-outline badge-xs">
                                  PEN
                                </span>
                              )}
                              {g.assistId && (
                                <span className="text-base-content/60">
                                  (Assist.:{" "}
                                  {playerMap.get(g.assistId)?.name ??
                                    "Desconhecido"}
                                  )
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
                      Cartões Amarelos / Vermelhos ({cards.length})
                    </h3>
                    <div className="grid gap-2 sm:grid-cols-12">
                      <select
                        value={newCardPlayerId}
                        onChange={(e) => setNewCardPlayerId(e.target.value)}
                        className="select select-bordered select-sm sm:col-span-5"
                      >
                        {fieldPlayers.map((p) => (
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
                        <option value="yellow">Amarelo</option>
                        <option value="red">Vermelho</option>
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
                                {playerMap.get(c.playerId)?.name ??
                                  "Desconhecido"}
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
                      Excluir Jogo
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
                        Salvar Resultado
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
          fechar
        </button>
      </form>
    </dialog>
  );
}
