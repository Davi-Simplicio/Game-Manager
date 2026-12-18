"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Database as DatabaseIcon } from "lucide-react";
import type {
  Database,
  Game,
  MemberType,
  Player,
  PlayerPosition,
  PollVoteStatus,
  TeamSettings,
} from "@/lib/types";
import { CalendarView } from "./CalendarView";
import { FamilyRegistryView } from "./FamilyRegistryView";
import { GameFormModal } from "./GameFormModal";
import { MatchDetailModal } from "./MatchDetailModal";
import { MatchesListView } from "./MatchesListView";
import { Navbar, type ActiveTab } from "./Navbar";
import { SquadStatsView } from "./SquadStatsView";

interface StateResponse extends Database {
  currentPlayer: Player;
}

export function GameManagerApp() {
  const router = useRouter();
  const [state, setState] = useState<StateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [unconfigured, setUnconfigured] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>("calendar");
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);
  const [createGameDate, setCreateGameDate] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      if (res.status === 503) {
        setUnconfigured(true);
        return;
      }
      if (!res.ok) throw new Error("Erro ao carregar dados do time");
      const data = (await res.json()) as StateResponse;
      setState(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro inesperado");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/state", { cache: "no-store" });
        if (cancelled) return;
        if (res.status === 401) {
          router.replace("/login");
          return;
        }
        if (res.status === 503) {
          setUnconfigured(true);
          return;
        }
        if (!res.ok) throw new Error("Erro ao carregar dados do time");
        const data = (await res.json()) as StateResponse;
        if (!cancelled) setState(data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Erro inesperado");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  async function handleVote(
    gameId: string,
    playerId: string,
    status: PollVoteStatus,
    note?: string
  ) {
    const res = await fetch(`/api/games/${gameId}/vote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ playerId, status, note }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.error || "Não foi possível registrar seu voto.");
      return;
    }
    await fetchState();
  }

  async function handleCreateGame(payload: {
    opponent: string;
    date: string;
    time: string;
    location: string;
    isHome: boolean;
    competition: string;
    pollOpensDaysBefore: number;
    pollOverride: "auto" | "open";
  }) {
    const res = await fetch("/api/games", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || "Erro ao agendar jogo");
    }
    await fetchState();
  }

  async function handleUpdateGame(gameId: string, patch: Partial<Game>) {
    const res = await fetch(`/api/games/${gameId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.error || "Erro ao atualizar jogo");
      return;
    }
    await fetchState();
  }

  async function handleDeleteGame(gameId: string) {
    const res = await fetch(`/api/games/${gameId}`, { method: "DELETE" });
    if (!res.ok) {
      alert("Erro ao excluir jogo");
      return;
    }
    setSelectedGameId(null);
    await fetchState();
  }

  async function handleAddPlayer(payload: {
    name: string;
    fullName?: string;
    number: number;
    position: PlayerPosition;
    memberType: MemberType;
    age?: number;
    isAdmin: boolean;
  }) {
    const res = await fetch("/api/players", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      alert("Erro ao adicionar membro");
      return;
    }
    await fetchState();
  }

  async function handleUpdatePlayer(playerId: string, patch: Partial<Player>) {
    const res = await fetch(`/api/players/${playerId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!res.ok) {
      alert("Erro ao atualizar membro");
      return;
    }
    await fetchState();
  }

  async function handleDeletePlayer(playerId: string) {
    const res = await fetch(`/api/players/${playerId}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.error || "Erro ao remover membro");
      return;
    }
    await fetchState();
  }

  async function handleAddFamilyMember(payload: {
    playerId: string;
    name: string;
    relationship?: string;
    cpf?: string;
    rg?: string;
  }) {
    const res = await fetch("/api/family", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      alert("Erro ao adicionar familiar");
      return;
    }
    await fetchState();
  }

  async function handleDeleteFamilyMember(familyId: string) {
    const res = await fetch(`/api/family/${familyId}`, { method: "DELETE" });
    if (!res.ok) {
      alert("Erro ao remover familiar");
      return;
    }
    await fetchState();
  }

  async function handleUpdateSettings(patch: Partial<TeamSettings>) {
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!res.ok) {
      alert("Erro ao salvar configurações");
      return;
    }
    await fetchState();
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex items-center gap-3 text-base-content/70">
          <span className="loading loading-spinner loading-md" />
          <span>Carregando calendário...</span>
        </div>
      </div>
    );
  }

  if (unconfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="card w-full max-w-lg border border-base-300 bg-base-100 shadow-xs">
          <div className="card-body gap-4">
            <div className="flex items-center gap-2">
              <DatabaseIcon className="h-5 w-5" />
              <h2 className="card-title text-lg">Conecte seu Banco Neon</h2>
            </div>
            <p className="text-sm text-base-content/70">
              Este sistema usa PostgreSQL (Neon) e login real. Siga estes 3
              passos:
            </p>
            <ol className="list-decimal space-y-2 pl-5 text-sm">
              <li>
                Crie um banco gratuito em{" "}
                <a
                  href="https://neon.tech"
                  target="_blank"
                  rel="noreferrer"
                  className="link link-primary"
                >
                  neon.tech
                </a>{" "}
                e copie sua connection string.
              </li>
              <li>
                Copie <code>.env.local.example</code> para{" "}
                <code>.env.local</code> e cole sua <code>DATABASE_URL</code> e
                um <code>AUTH_SECRET</code> aleatório.
              </li>
              <li>
                Execute <code>pnpm run db:push</code> (e opcionalmente{" "}
                <code>pnpm run db:import-excel</code> para importar 2024 e 2025)
                e reinicie com <code>pnpm run dev</code>.
              </li>
            </ol>
          </div>
        </div>
      </div>
    );
  }

  if (error || !state) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="card border border-base-300 bg-base-100 p-6 text-center shadow-xs">
          <p className="font-semibold text-error">
            {error || "Falha ao carregar os dados"}
          </p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setError(null);
              fetchState();
            }}
            className="btn btn-neutral btn-sm mt-3"
          >
            Tentar novamente
          </button>
        </div>
      </div>
    );
  }

  const { currentPlayer } = state;
  const isAdminMode = Boolean(currentPlayer.isAdmin);
  const selectedGame = selectedGameId
    ? state.games.find((g) => g.id === selectedGameId) ?? null
    : null;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        teamName={state.settings.teamName}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        currentPlayer={currentPlayer}
        onLogout={handleLogout}
        onNewGame={() => {
          setCreateGameDate(null);
          setShowCreateModal(true);
        }}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-4 pb-20 sm:px-6 sm:py-6 md:pb-6">
        {activeTab === "calendar" && (
          <CalendarView
            teamName={state.settings.teamName}
            games={state.games}
            players={state.players}
            currentPlayer={currentPlayer}
            isAdminMode={isAdminMode}
            onSelectGame={(game) => setSelectedGameId(game.id)}
            onQuickCreateGame={(dateStr) => {
              setCreateGameDate(dateStr);
              setShowCreateModal(true);
            }}
            onQuickVote={async (gameId, status) => {
              await handleVote(gameId, currentPlayer.id, status);
            }}
          />
        )}

        {activeTab === "matches" && (
          <MatchesListView
            teamName={state.settings.teamName}
            games={state.games}
            players={state.players}
            onSelectGame={(game) => setSelectedGameId(game.id)}
          />
        )}

        {activeTab === "squad" && (
          <SquadStatsView
            settings={state.settings}
            players={state.players}
            games={state.games}
            isAdminMode={isAdminMode}
            onAddPlayer={handleAddPlayer}
            onDeletePlayer={handleDeletePlayer}
            onUpdateSettings={handleUpdateSettings}
          />
        )}

        {activeTab === "registry" && isAdminMode && (
          <FamilyRegistryView
            players={state.players}
            onUpdatePlayer={handleUpdatePlayer}
            onAddFamilyMember={handleAddFamilyMember}
            onDeleteFamilyMember={handleDeleteFamilyMember}
          />
        )}
      </main>

      {selectedGame && (
        <MatchDetailModal
          key={selectedGame.id}
          teamName={state.settings.teamName}
          game={selectedGame}
          players={state.players}
          currentPlayer={currentPlayer}
          isAdminMode={isAdminMode}
          onClose={() => setSelectedGameId(null)}
          onVote={handleVote}
          onUpdateGame={handleUpdateGame}
          onDeleteGame={handleDeleteGame}
        />
      )}

      {showCreateModal && (
        <GameFormModal
          defaultDate={createGameDate ?? undefined}
          defaultPollOpensDaysBefore={state.settings.defaultPollOpensDaysBefore}
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateGame}
        />
      )}
    </div>
  );
}
