"use client";

import { useMemo, useState } from "react";
import { Award, Plus, Save, Shield, Trash2, Trophy, Users } from "lucide-react";
import { getMatchOutcome } from "@/lib/poll";
import type { Game, Player, PlayerPosition, TeamSettings } from "@/lib/types";

interface SquadStatsViewProps {
  settings: TeamSettings;
  players: Player[];
  games: Game[];
  isAdminMode: boolean;
  onAddPlayer: (payload: {
    name: string;
    number: number;
    position: PlayerPosition;
    isAdmin: boolean;
  }) => Promise<void>;
  onDeletePlayer: (playerId: string) => Promise<void>;
  onUpdateSettings: (patch: Partial<TeamSettings>) => Promise<void>;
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
  const [sortBy, setSortBy] = useState<"goals" | "assists" | "played">("goals");

  const [name, setName] = useState("");
  const [number, setNumber] = useState(String(players.length + 1));
  const [position, setPosition] = useState<PlayerPosition>("MID");
  const [isAdmin, setIsAdmin] = useState(false);
  const [busy, setBusy] = useState(false);

  const [teamName, setTeamName] = useState(settings.teamName);
  const [defaultPollDays, setDefaultPollDays] = useState(
    String(settings.defaultPollOpensDaysBefore)
  );
  const [settingsSaved, setSettingsSaved] = useState(false);

  const completedGames = useMemo(
    () => games.filter((g) => g.status === "completed" && g.result),
    [games]
  );

  const teamStats = useMemo(() => {
    let wins = 0;
    let draws = 0;
    let losses = 0;
    let goalsFor = 0;
    let goalsAgainst = 0;

    for (const g of completedGames) {
      const outcome = getMatchOutcome(g);
      if (outcome === "W") wins++;
      else if (outcome === "D") draws++;
      else if (outcome === "L") losses++;
      if (g.result) {
        goalsFor += g.result.teamScore;
        goalsAgainst += g.result.opponentScore;
      }
    }

    return { wins, draws, losses, goalsFor, goalsAgainst };
  }, [completedGames]);

  const playerStats = useMemo(() => {
    const rows = players.map((player) => {
      let goals = 0;
      let assists = 0;
      let yellowCards = 0;
      let redCards = 0;
      let mvps = 0;
      let played = 0;

      for (const g of completedGames) {
        if (g.pollVotes[player.id]?.status === "yes") played++;
        if (g.result?.mvpId === player.id) mvps++;
        for (const goal of g.goals) {
          if (goal.scorerId === player.id) goals++;
          if (goal.assistId === player.id) assists++;
        }
        for (const card of g.cards) {
          if (card.playerId === player.id) {
            if (card.type === "yellow") yellowCards++;
            else redCards++;
          }
        }
      }

      return {
        player,
        goals,
        assists,
        contributions: goals + assists,
        yellowCards,
        redCards,
        mvps,
        played,
      };
    });

    return rows.sort((a, b) => {
      if (sortBy === "goals") {
        return b.goals - a.goals || b.assists - a.assists;
      }
      if (sortBy === "assists") {
        return b.assists - a.assists || b.goals - a.goals;
      }
      return b.played - a.played || b.contributions - a.contributions;
    });
  }, [players, completedGames, sortBy]);

  async function handleAddPlayer(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      await onAddPlayer({
        name: name.trim(),
        number: Number(number) || players.length + 1,
        position,
        isAdmin,
      });
      setName("");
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
      {/* Season Summary Stats */}
      <section className="stats stats-vertical w-full border border-base-300 bg-base-100 shadow-xs sm:stats-horizontal">
        <div className="stat">
          <div className="stat-title">Record (W-D-L)</div>
          <div className="stat-value font-mono text-2xl">
            <span className="text-success">{teamStats.wins}</span>-
            <span className="text-warning">{teamStats.draws}</span>-
            <span className="text-error">{teamStats.losses}</span>
          </div>
        </div>
        <div className="stat">
          <div className="stat-title">Goals Scored</div>
          <div className="stat-value font-mono text-2xl">
            {teamStats.goalsFor}
          </div>
        </div>
        <div className="stat">
          <div className="stat-title">Goals Conceded</div>
          <div className="stat-value font-mono text-2xl">
            {teamStats.goalsAgainst}
          </div>
        </div>
        <div className="stat">
          <div className="stat-title">Squad Size</div>
          <div className="stat-value font-mono text-2xl">{players.length}</div>
        </div>
      </section>

      {/* Player Leaderboard */}
      <section className="card border border-base-300 bg-base-100 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-base-200 p-4 sm:px-6">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5" />
            <h2 className="text-base font-bold sm:text-lg">
              Squad &amp; Season Stats
            </h2>
          </div>

          <div className="join">
            {(
              [
                { id: "goals", label: "Top Scorers" },
                { id: "assists", label: "Top Assists" },
                { id: "played", label: "Attendance" },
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

        <div className="overflow-x-auto">
          <table className="table table-zebra">
            <thead>
              <tr>
                <th>#</th>
                <th>Player</th>
                <th>Pos</th>
                <th className="text-center">Played</th>
                <th className="text-center">Goals</th>
                <th className="text-center">Assists</th>
                <th className="text-center">G+A</th>
                <th className="text-center">MVP</th>
                {isAdminMode && <th className="text-right">Action</th>}
              </tr>
            </thead>
            <tbody>
              {playerStats.map((row) => (
                <tr key={row.player.id}>
                  <td className="font-mono text-xs text-base-content/60">
                    {row.player.number}
                  </td>
                  <td>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{row.player.name}</span>
                      {row.player.isAdmin && (
                        <span className="badge badge-neutral badge-xs">
                          ADMIN
                        </span>
                      )}
                    </div>
                  </td>
                  <td>
                    <span className="badge badge-outline badge-xs">
                      {row.player.position}
                    </span>
                  </td>
                  <td className="text-center font-mono">{row.played}</td>
                  <td className="text-center font-mono font-bold">
                    {row.goals}
                  </td>
                  <td className="text-center font-mono">{row.assists}</td>
                  <td className="text-center font-mono">{row.contributions}</td>
                  <td className="text-center">
                    {row.mvps > 0 ? (
                      <span className="badge badge-ghost badge-sm gap-1">
                        <Award className="h-3 w-3" />
                        {row.mvps}
                      </span>
                    ) : (
                      <span className="text-base-content/40">-</span>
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
                              `Remove ${row.player.name} from the squad?`
                            )
                          ) {
                            onDeletePlayer(row.player.id);
                          }
                        }}
                        className="btn btn-ghost btn-xs btn-square text-error"
                        title="Remove player"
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

      {/* Admin Management Forms */}
      {isAdminMode && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Add Player */}
          <form
            onSubmit={handleAddPlayer}
            className="card border border-base-300 bg-base-100 shadow-xs"
          >
            <div className="card-body gap-4 p-5">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                <h3 className="text-sm font-bold">Add Player to Squad</h3>
              </div>

              <div className="grid grid-cols-12 gap-2.5">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Player name"
                  className="input input-bordered input-sm col-span-6"
                />
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={number}
                  onChange={(e) => setNumber(e.target.value)}
                  placeholder="#"
                  className="input input-bordered input-sm col-span-3 text-center font-mono"
                />
                <select
                  value={position}
                  onChange={(e) => setPosition(e.target.value as PlayerPosition)}
                  className="select select-bordered select-sm col-span-3"
                >
                  <option value="GK">GK</option>
                  <option value="DEF">DEF</option>
                  <option value="MID">MID</option>
                  <option value="FWD">FWD</option>
                </select>
              </div>

              <div className="flex items-center justify-between">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-base-content/70">
                  <input
                    type="checkbox"
                    checked={isAdmin}
                    onChange={(e) => setIsAdmin(e.target.checked)}
                    className="checkbox checkbox-xs"
                  />
                  Grant Admin privileges
                </label>

                <button
                  type="submit"
                  disabled={busy}
                  className="btn btn-primary btn-sm gap-1.5"
                >
                  <Plus className="h-4 w-4" />
                  Add Player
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
                <h3 className="text-sm font-bold">Team Settings</h3>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="form-control w-full">
                  <span className="label-text mb-1 text-xs text-base-content/70">
                    Team Name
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
                    Default Poll Opens (days before)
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
                    Saved!
                  </span>
                )}
                <button
                  type="submit"
                  disabled={busy}
                  className="btn btn-neutral btn-sm gap-1.5"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save Settings
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
