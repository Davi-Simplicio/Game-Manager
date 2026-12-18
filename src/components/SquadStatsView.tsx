"use client";

import { useMemo, useState } from "react";
import { Award, Plus, Save, Shield, Trash2, Trophy, Users } from "lucide-react";
import { getMatchOutcome } from "@/lib/poll";
import type {
  Game,
  MemberType,
  Player,
  PlayerPosition,
  TeamSettings,
} from "@/lib/types";

interface SquadStatsViewProps {
  settings: TeamSettings;
  players: Player[];
  games: Game[];
  isAdminMode: boolean;
  onAddPlayer: (payload: {
    name: string;
    fullName?: string;
    number: number;
    position: PlayerPosition;
    memberType: MemberType;
    age?: number;
    isAdmin: boolean;
  }) => Promise<void>;
  onDeletePlayer: (playerId: string) => Promise<void>;
  onUpdateSettings: (patch: Partial<TeamSettings>) => Promise<void>;
}

function avgAge(list: Player[]): string {
  const ages = list.map((p) => p.age).filter((a): a is number => Boolean(a));
  if (ages.length === 0) return "—";
  const avg = ages.reduce((acc, v) => acc + v, 0) / ages.length;
  return avg.toFixed(1);
}

export function SquadStatsView({
  settings,
  players,
  games,
  isAdminMode,
  onAddPlayer,
  onDeletePlayer,
  onUpdateSettings,
}: SquadStatsViewProps) {
  const seasons = useMemo(() => {
    const years = new Set(games.map((g) => g.date.slice(0, 4)));
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [games]);

  const [selectedSeason, setSelectedSeason] = useState<string>(
    seasons[0] ?? "all"
  );
  const [sortBy, setSortBy] = useState<"goals" | "assists" | "attendance">(
    "goals"
  );

  // Admin add member state
  const [name, setName] = useState("");
  const [fullName, setFullName] = useState("");
  const [number, setNumber] = useState(String(players.length + 1));
  const [age, setAge] = useState("");
  const [position, setPosition] = useState<PlayerPosition>("MID");
  const [memberType, setMemberType] = useState<MemberType>("player");
  const [isAdmin, setIsAdmin] = useState(false);
  const [busy, setBusy] = useState(false);

  // Admin team settings state
  const [teamName, setTeamName] = useState(settings.teamName);
  const [defaultPollDays, setDefaultPollDays] = useState(
    String(settings.defaultPollOpensDaysBefore)
  );
  const [settingsSaved, setSettingsSaved] = useState(false);

  const completedGames = useMemo(
    () =>
      games.filter(
        (g) =>
          g.status === "completed" &&
          g.result &&
          (selectedSeason === "all" || g.date.startsWith(selectedSeason))
      ),
    [games, selectedSeason]
  );

  const teamStats = useMemo(() => {
    let wins = 0;
    let draws = 0;
    let losses = 0;
    let goalsFor = 0;
    let goalsAgainst = 0;
    let guestGoals = 0;

    for (const g of completedGames) {
      const outcome = getMatchOutcome(g);
      if (outcome === "V") wins++;
      else if (outcome === "E") draws++;
      else if (outcome === "D") losses++;
      if (g.result) {
        goalsFor += g.result.teamScore;
        goalsAgainst += g.result.opponentScore;
      }
      for (const goal of g.goals) {
        if (goal.isGuest || !goal.scorerId) guestGoals++;
      }
    }

    const total = wins + draws + losses;
    const winRate = total > 0 ? Math.round((wins / total) * 100) : 0;

    return { wins, draws, losses, goalsFor, goalsAgainst, guestGoals, winRate };
  }, [completedGames]);

  const fieldPlayers = useMemo(
    () => players.filter((p) => p.memberType !== "staff"),
    [players]
  );
  const staffMembers = useMemo(
    () => players.filter((p) => p.memberType === "staff"),
    [players]
  );

  function computeRows(list: Player[]) {
    return list.map((player) => {
      let goals = 0;
      let assists = 0;
      let mvps = 0;
      let presences = 0;
      let absences = 0;

      for (const g of completedGames) {
        if (g.result?.mvpId === player.id) mvps++;
        for (const goal of g.goals) {
          if (!goal.isGuest && goal.scorerId === player.id) goals++;
          if (goal.assistId === player.id) assists++;
        }

        // Use official P/F/X attendance if recorded; fall back to poll vote only if game has no official attendance
        const hasOfficial = Object.keys(g.attendance).length > 0;
        if (hasOfficial) {
          const st = g.attendance[player.id];
          if (st === "P") presences++;
          else if (st === "F") absences++;
          // "X" or undefined is excluded from %
        } else {
          const vote = g.pollVotes[player.id]?.status;
          if (vote === "yes") presences++;
          else if (vote === "no") absences++;
        }
      }

      const denom = presences + absences;
      const pct = denom > 0 ? Math.round((presences / denom) * 100) : 0;

      return {
        player,
        goals,
        assists,
        mvps,
        presences,
        absences,
        pct,
      };
    });
  }

  const playerRows = useMemo(() => {
    const rows = computeRows(fieldPlayers);
    return rows.sort((a, b) => {
      if (sortBy === "goals") {
        return b.goals - a.goals || b.assists - a.assists || b.pct - a.pct;
      }
      if (sortBy === "assists") {
        return b.assists - a.assists || b.goals - a.goals;
      }
      return b.pct - a.pct || b.presences - a.presences;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fieldPlayers, completedGames, sortBy]);

  const staffRows = useMemo(
    () => computeRows(staffMembers).sort((a, b) => b.pct - a.pct),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [staffMembers, completedGames]
  );

  async function handleAddPlayer(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      await onAddPlayer({
        name: name.trim(),
        fullName: fullName.trim() || undefined,
        number: Number(number) || players.length + 1,
        position,
        memberType,
        age: age ? Number(age) : undefined,
        isAdmin,
      });
      setName("");
      setFullName("");
      setAge("");
      setNumber(String(players.length + 2));
      setIsAdmin(false);
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await onUpdateSettings({
        teamName: teamName.trim() || settings.teamName,
        defaultPollOpensDaysBefore: Math.max(0, Number(defaultPollDays) || 0),
      });
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 2000);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Season Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">
            Estatísticas da Temporada{" "}
            {selectedSeason === "all" ? "(Geral)" : selectedSeason}
          </h2>
          <p className="text-xs text-base-content/60">
            Média de idade — Jogadores: <strong>{avgAge(fieldPlayers)}</strong>
            {staffMembers.length > 0 && (
              <>
                {" "}
                • Comissão Técnica: <strong>{avgAge(staffMembers)}</strong>
              </>
            )}{" "}
            • Geral: <strong>{avgAge(players)}</strong>
          </p>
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
            Todas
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

      {/* Season Summary Stats */}
      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        <div className="rounded-box border border-base-300 bg-base-100 p-3.5 shadow-xs sm:p-4">
          <div className="text-xs text-base-content/60">Campanha (V-E-D)</div>
          <div className="mt-1 font-mono text-xl font-bold sm:text-2xl">
            <span className="text-success">{teamStats.wins}</span>-
            <span className="text-warning">{teamStats.draws}</span>-
            <span className="text-error">{teamStats.losses}</span>
          </div>
          <div className="mt-0.5 text-[11px] text-base-content/60">
            {teamStats.winRate}% de vitórias
          </div>
        </div>
        <div className="rounded-box border border-base-300 bg-base-100 p-3.5 shadow-xs sm:p-4">
          <div className="text-xs text-base-content/60">Gols Marcados</div>
          <div className="mt-1 font-mono text-xl font-bold sm:text-2xl">
            {teamStats.goalsFor}
          </div>
          <div className="mt-0.5 text-[11px] text-base-content/60">
            {teamStats.guestGoals > 0
              ? `Inclui ${teamStats.guestGoals} de Reserva`
              : `${completedGames.length} jogos`}
          </div>
        </div>
        <div className="rounded-box border border-base-300 bg-base-100 p-3.5 shadow-xs sm:p-4">
          <div className="text-xs text-base-content/60">Gols Sofridos</div>
          <div className="mt-1 font-mono text-xl font-bold sm:text-2xl">
            {teamStats.goalsAgainst}
          </div>
          <div className="mt-0.5 text-[11px] text-base-content/60">
            Saldo: {teamStats.goalsFor - teamStats.goalsAgainst >= 0 ? "+" : ""}
            {teamStats.goalsFor - teamStats.goalsAgainst}
          </div>
        </div>
        <div className="rounded-box border border-base-300 bg-base-100 p-3.5 shadow-xs sm:p-4">
          <div className="text-xs text-base-content/60">Elenco / Com. Téc.</div>
          <div className="mt-1 font-mono text-xl font-bold sm:text-2xl">
            {fieldPlayers.length}{" "}
            <span className="text-sm font-normal text-base-content/50">
              / {staffMembers.length}
            </span>
          </div>
          <div className="mt-0.5 text-[11px] text-base-content/60">
            Média: {avgAge(players)} anos
          </div>
        </div>
      </section>

      {/* Jogadores Table */}
      <section className="card border border-base-300 bg-base-100 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-base-200 p-4 sm:px-6">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5" />
            <h3 className="text-base font-bold sm:text-lg">
              Jogadores ({fieldPlayers.length})
            </h3>
          </div>

          <div className="join">
            {(
              [
                { id: "goals", label: "Artilharia" },
                { id: "assists", label: "Assistências" },
                { id: "attendance", label: "% Presença" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSortBy(opt.id)}
                className={`btn btn-xs join-item ${
                  sortBy === opt.id
                    ? "btn-neutral"
                    : "btn-ghost border border-base-300"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile Cards (< md) */}
        <div className="divide-y divide-base-200 md:hidden">
          {playerRows.map((row) => (
            <div key={row.player.id} className="space-y-2 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="badge badge-ghost badge-sm font-mono font-bold">
                    #{row.player.number}
                  </span>
                  <span className="font-semibold">{row.player.name}</span>
                  {row.player.age && (
                    <span className="text-xs text-base-content/60">
                      {row.player.age}a
                    </span>
                  )}
                  {!row.player.isActive && (
                    <span className="badge badge-ghost badge-xs">Inativo</span>
                  )}
                </div>
                {isAdminMode && (
                  <button
                    type="button"
                    disabled={players.length <= 1}
                    onClick={() => {
                      if (
                        window.confirm(`Remover ${row.player.name} do elenco?`)
                      ) {
                        onDeletePlayer(row.player.id);
                      }
                    }}
                    className="btn btn-ghost btn-xs btn-square text-error"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-5 gap-1 rounded-box bg-base-200/60 p-2 text-center text-xs">
                <div>
                  <div className="text-[10px] text-base-content/60">Gols</div>
                  <div className="font-mono font-bold">{row.goals}</div>
                </div>
                <div>
                  <div className="text-[10px] text-base-content/60">Assist</div>
                  <div className="font-mono">{row.assists}</div>
                </div>
                <div>
                  <div className="text-[10px] text-base-content/60">P</div>
                  <div className="font-mono text-success">{row.presences}</div>
                </div>
                <div>
                  <div className="text-[10px] text-base-content/60">F</div>
                  <div className="font-mono text-error">{row.absences}</div>
                </div>
                <div>
                  <div className="text-[10px] text-base-content/60">% P</div>
                  <div className="font-mono font-semibold">
                    {row.presences + row.absences > 0 ? `${row.pct}%` : "—"}
                  </div>
                </div>
              </div>
            </div>
          ))}

          {teamStats.guestGoals > 0 && (
            <div className="flex items-center justify-between bg-base-200/70 px-3.5 py-3 text-xs">
              <span className="badge badge-outline badge-sm">
                RESERVA / CONVIDADOS
              </span>
              <span className="font-mono font-bold">
                {teamStats.guestGoals} gols
              </span>
            </div>
          )}
        </div>

        {/* Desktop Table (md+) */}
        <div className="hidden overflow-x-auto md:block">
          <table className="table table-zebra table-sm sm:table-md">
            <thead>
              <tr>
                <th>#</th>
                <th>Jogador</th>
                <th className="text-center">Idade</th>
                <th className="text-center">Gols</th>
                <th className="text-center">Assist.</th>
                <th className="text-center">P</th>
                <th className="text-center">F</th>
                <th className="text-center">% P</th>
                <th className="text-center">MVP</th>
                {isAdminMode && <th className="text-right">Ação</th>}
              </tr>
            </thead>
            <tbody>
              {playerRows.map((row) => (
                <tr key={row.player.id}>
                  <td className="font-mono text-xs text-base-content/60">
                    {row.player.number}
                  </td>
                  <td>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{row.player.name}</span>
                      {!row.player.isActive && (
                        <span className="badge badge-ghost badge-xs">
                          Inativo
                        </span>
                      )}
                      {row.player.isAdmin && (
                        <span className="badge badge-neutral badge-xs">
                          Admin
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="text-center font-mono text-xs text-base-content/70">
                    {row.player.age ?? "—"}
                  </td>
                  <td className="text-center font-mono font-bold">
                    {row.goals}
                  </td>
                  <td className="text-center font-mono">{row.assists}</td>
                  <td className="text-center font-mono text-success">
                    {row.presences}
                  </td>
                  <td className="text-center font-mono text-error">
                    {row.absences}
                  </td>
                  <td className="text-center font-mono font-semibold">
                    {row.presences + row.absences > 0 ? `${row.pct}%` : "—"}
                  </td>
                  <td className="text-center">
                    {row.mvps > 0 ? (
                      <span className="badge badge-ghost badge-sm gap-1">
                        <Award className="h-3 w-3" />
                        {row.mvps}
                      </span>
                    ) : (
                      <span className="text-base-content/40">—</span>
                    )}
                  </td>
                  {isAdminMode && (
                    <td className="text-right">
                      <button
                        type="button"
                        disabled={players.length <= 1}
                        onClick={() => {
                          if (
                            window.confirm(
                              `Remover ${row.player.name} do elenco?`
                            )
                          ) {
                            onDeletePlayer(row.player.id);
                          }
                        }}
                        className="btn btn-ghost btn-xs btn-square text-error"
                        title="Remover jogador"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}

              {/* Reserva / Convidados Summary Row (matches Excel Row 24) */}
              {teamStats.guestGoals > 0 && (
                <tr className="bg-base-200/70 font-medium">
                  <td className="font-mono text-xs">—</td>
                  <td>
                    <span className="badge badge-outline badge-sm">
                      RESERVA / CONVIDADOS
                    </span>
                  </td>
                  <td className="text-center">—</td>
                  <td className="text-center font-mono font-bold">
                    {teamStats.guestGoals}
                  </td>
                  <td className="text-center">—</td>
                  <td className="text-center">—</td>
                  <td className="text-center">—</td>
                  <td className="text-center">—</td>
                  <td className="text-center">—</td>
                  {isAdminMode && <td />}
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Comissão Técnica Table */}
      {staffRows.length > 0 && (
        <section className="card border border-base-300 bg-base-100 shadow-xs">
          <div className="flex items-center justify-between border-b border-base-200 p-4 sm:px-6">
            <h3 className="text-base font-bold">
              Comissão Técnica ({staffRows.length})
            </h3>
            <span className="text-xs text-base-content/60">
              Média de idade: <strong>{avgAge(staffMembers)}</strong>
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="table table-sm sm:table-md">
              <thead>
                <tr>
                  <th>Membro</th>
                  <th className="text-center">Idade</th>
                  <th className="text-center">Presenças (P)</th>
                  <th className="text-center">Faltas (F)</th>
                  <th className="text-center">% Presença</th>
                  {isAdminMode && <th className="text-right">Ação</th>}
                </tr>
              </thead>
              <tbody>
                {staffRows.map((row) => (
                  <tr key={row.player.id}>
                    <td className="font-semibold">{row.player.name}</td>
                    <td className="text-center font-mono text-xs">
                      {row.player.age ?? "—"}
                    </td>
                    <td className="text-center font-mono text-success">
                      {row.presences}
                    </td>
                    <td className="text-center font-mono text-error">
                      {row.absences}
                    </td>
                    <td className="text-center font-mono font-semibold">
                      {row.presences + row.absences > 0 ? `${row.pct}%` : "—"}
                    </td>
                    {isAdminMode && (
                      <td className="text-right">
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm(
                                `Remover ${row.player.name} da comissão técnica?`
                              )
                            ) {
                              onDeletePlayer(row.player.id);
                            }
                          }}
                          className="btn btn-ghost btn-xs btn-square text-error"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Admin Management Forms */}
      {isAdminMode && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Add Member */}
          <form
            onSubmit={handleAddPlayer}
            className="card border border-base-300 bg-base-100 shadow-xs"
          >
            <div className="card-body gap-4 p-5">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                <h3 className="text-sm font-bold">
                  Adicionar Jogador / Comissão Técnica
                </h3>
              </div>

              <div className="grid grid-cols-12 gap-2.5">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Apelido (ex: Roti)"
                  className="input input-bordered input-sm col-span-6"
                />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nome completo (opcional)"
                  className="input input-bordered input-sm col-span-6"
                />
                <select
                  value={memberType}
                  onChange={(e) => setMemberType(e.target.value as MemberType)}
                  className="select select-bordered select-sm col-span-5"
                >
                  <option value="player">Jogador</option>
                  <option value="staff">Comissão Técnica</option>
                </select>
                <select
                  value={position}
                  onChange={(e) => setPosition(e.target.value as PlayerPosition)}
                  disabled={memberType === "staff"}
                  className="select select-bordered select-sm col-span-3"
                >
                  <option value="GK">GK</option>
                  <option value="DEF">DEF</option>
                  <option value="MID">MID</option>
                  <option value="FWD">FWD</option>
                </select>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={number}
                  onChange={(e) => setNumber(e.target.value)}
                  placeholder="#"
                  className="input input-bordered input-sm col-span-2 text-center font-mono"
                />
                <input
                  type="number"
                  min={15}
                  max={95}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="Idade"
                  className="input input-bordered input-sm col-span-2 text-center font-mono"
                />
              </div>

              <div className="flex items-center justify-between">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-base-content/70">
                  <input
                    type="checkbox"
                    checked={isAdmin}
                    onChange={(e) => setIsAdmin(e.target.checked)}
                    className="checkbox checkbox-xs"
                  />
                  Conceder acesso Admin
                </label>

                <button
                  type="submit"
                  disabled={busy}
                  className="btn btn-primary btn-sm gap-1.5"
                >
                  <Plus className="h-4 w-4" />
                  Adicionar
                </button>
              </div>
            </div>
          </form>

          {/* Team Settings */}
          <form
            onSubmit={handleSaveSettings}
            className="card border border-base-300 bg-base-100 shadow-xs"
          >
            <div className="card-body gap-4 p-5">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4" />
                <h3 className="text-sm font-bold">Configurações do Time</h3>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="form-control w-full">
                  <span className="label-text mb-1 text-xs text-base-content/70">
                    Nome do Time
                  </span>
                  <input
                    type="text"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    className="input input-bordered input-sm w-full"
                  />
                </label>
                <label className="form-control w-full">
                  <span className="label-text mb-1 text-xs text-base-content/70">
                    Enquete abre (dias antes)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={defaultPollDays}
                    onChange={(e) => setDefaultPollDays(e.target.value)}
                    className="input input-bordered input-sm w-full font-mono"
                  />
                </label>
              </div>

              <div className="flex items-center justify-end gap-3">
                {settingsSaved && (
                  <span className="text-xs font-medium text-success">
                    Salvo!
                  </span>
                )}
                <button
                  type="submit"
                  disabled={busy}
                  className="btn btn-neutral btn-sm gap-1.5"
                >
                  <Save className="h-3.5 w-3.5" />
                  Salvar Configurações
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
