"use client";

import { useState } from "react";
import { Lock, Plus, Save, Trash2, Users } from "lucide-react";
import type { Player, PlayerPosition } from "@/lib/types";

interface FamilyRegistryViewProps {
  players: Player[];
  onUpdatePlayer: (playerId: string, patch: Partial<Player>) => Promise<void>;
  onAddFamilyMember: (payload: {
    playerId: string;
    name: string;
    relationship?: string;
    cpf?: string;
    rg?: string;
  }) => Promise<void>;
  onDeleteFamilyMember: (familyId: string) => Promise<void>;
}

export function FamilyRegistryView({
  players,
  onUpdatePlayer,
  onAddFamilyMember,
  onDeleteFamilyMember,
}: FamilyRegistryViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFullName, setEditFullName] = useState("");
  const [editNumber, setEditNumber] = useState("1");
  const [editPosition, setEditPosition] = useState<PlayerPosition>("MID");
  const [editCpf, setEditCpf] = useState("");
  const [editRg, setEditRg] = useState("");
  const [editAge, setEditAge] = useState("");
  const [editIsActive, setEditIsActive] = useState(true);
  const [editIsAdmin, setEditIsAdmin] = useState(false);

  // Add family form
  const [famPlayerId, setFamPlayerId] = useState(players[0]?.id ?? "");
  const [famName, setFamName] = useState("");
  const [famRel, setFamRel] = useState("Esposa / Filho(a)");
  const [famCpf, setFamCpf] = useState("");
  const [famRg, setFamRg] = useState("");
  const [busy, setBusy] = useState(false);

  function startEdit(p: Player) {
    setEditingId(p.id);
    setEditFullName(p.fullName ?? "");
    setEditNumber(String(p.number));
    setEditPosition(p.position);
    setEditCpf(p.cpf ?? "");
    setEditRg(p.rg ?? "");
    setEditAge(p.age ? String(p.age) : "");
    setEditIsActive(p.isActive);
    setEditIsAdmin(Boolean(p.isAdmin));
  }

  async function saveEdit(playerId: string) {
    setBusy(true);
    try {
      await onUpdatePlayer(playerId, {
        fullName: editFullName.trim() || undefined,
        number: Math.max(1, Number(editNumber) || 1),
        position: editPosition,
        cpf: editCpf.trim() || undefined,
        rg: editRg.trim() || undefined,
        age: editAge ? Number(editAge) : undefined,
        isActive: editIsActive,
        isAdmin: editIsAdmin,
      });
      setEditingId(null);
    } finally {
      setBusy(false);
    }
  }

  async function handleAddFamily(e: React.FormEvent) {
    e.preventDefault();
    if (!famPlayerId || !famName.trim()) return;
    setBusy(true);
    try {
      await onAddFamilyMember({
        playerId: famPlayerId,
        name: famName.trim(),
        relationship: famRel.trim() || undefined,
        cpf: famCpf.trim() || undefined,
        rg: famRg.trim() || undefined,
      });
      setFamName("");
      setFamCpf("");
      setFamRg("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="alert alert-soft text-xs">
        <Lock className="h-4 w-4 shrink-0" />
        <span>
          <strong>Área Restrita (Admin):</strong> Cadastro de documentos (CPF,
          RG) e familiares (baseado na antiga <em>Planilha1</em>). Jogadores
          comuns não têm acesso a estes dados.
        </span>
      </div>

      {/* Add Family Member Form */}
      <form
        onSubmit={handleAddFamily}
        className="card border border-base-300 bg-base-100 shadow-xs"
      >
        <div className="card-body gap-3 p-5">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            <h2 className="text-sm font-bold">Adicionar Familiar</h2>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-12">
            <select
              value={famPlayerId}
              onChange={(e) => setFamPlayerId(e.target.value)}
              className="select select-bordered select-sm sm:col-span-3"
            >
              {players.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={famName}
              onChange={(e) => setFamName(e.target.value)}
              placeholder="Nome completo do familiar"
              className="input input-bordered input-sm sm:col-span-3"
            />
            <input
              type="text"
              value={famRel}
              onChange={(e) => setFamRel(e.target.value)}
              placeholder="Parentesco"
              className="input input-bordered input-sm sm:col-span-2"
            />
            <input
              type="text"
              value={famCpf}
              onChange={(e) => setFamCpf(e.target.value)}
              placeholder="CPF"
              className="input input-bordered input-sm font-mono sm:col-span-2"
            />
            <input
              type="text"
              value={famRg}
              onChange={(e) => setFamRg(e.target.value)}
              placeholder="RG"
              className="input input-bordered input-sm font-mono sm:col-span-2"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busy}
              className="btn btn-primary btn-sm gap-1"
            >
              <Plus className="h-4 w-4" />
              Adicionar Familiar
            </button>
          </div>
        </div>
      </form>

      {/* Mobile Cards (< md) */}
      <div className="space-y-3 md:hidden">
        {players.map((p) => {
          const isEditing = editingId === p.id;
          return (
            <div
              key={p.id}
              className="card border border-base-300 bg-base-100 shadow-xs"
            >
              <div className="card-body gap-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold">{p.name}</span>
                      <span className="badge badge-ghost badge-xs font-mono">
                        #{p.number} {p.position}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      <span className="badge badge-outline badge-xs">
                        {p.memberType === "staff" ? "Com. Técnica" : "Jogador"}
                      </span>
                      <span
                        className={`badge badge-xs ${
                          p.isActive ? "badge-success" : "badge-ghost"
                        }`}
                      >
                        {p.isActive ? "Ativo" : "Inativo"}
                      </span>
                      {p.isAdmin && (
                        <span className="badge badge-neutral badge-xs">
                          Admin
                        </span>
                      )}
                    </div>
                  </div>
                  {!isEditing && (
                    <button
                      type="button"
                      onClick={() => startEdit(p)}
                      className="btn btn-ghost btn-xs border border-base-300"
                    >
                      Editar
                    </button>
                  )}
                </div>

                {isEditing ? (
                  <div className="space-y-2.5 border-t border-base-200 pt-3">
                    <div className="grid grid-cols-3 gap-2">
                      <label className="form-control">
                        <span className="label-text mb-0.5 text-[11px] text-base-content/60">
                          Camisa #
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={99}
                          value={editNumber}
                          onChange={(e) => setEditNumber(e.target.value)}
                          className="input input-bordered input-xs w-full font-mono"
                        />
                      </label>
                      <label className="form-control">
                        <span className="label-text mb-0.5 text-[11px] text-base-content/60">
                          Posição
                        </span>
                        <select
                          value={editPosition}
                          onChange={(e) =>
                            setEditPosition(e.target.value as PlayerPosition)
                          }
                          className="select select-bordered select-xs w-full"
                        >
                          <option value="GK">GK</option>
                          <option value="DEF">DEF</option>
                          <option value="MID">MID</option>
                          <option value="FWD">FWD</option>
                        </select>
                      </label>
                      <label className="form-control">
                        <span className="label-text mb-0.5 text-[11px] text-base-content/60">
                          Idade
                        </span>
                        <input
                          type="number"
                          min={10}
                          max={99}
                          value={editAge}
                          onChange={(e) => setEditAge(e.target.value)}
                          className="input input-bordered input-xs w-full font-mono"
                        />
                      </label>
                    </div>

                    <label className="form-control w-full">
                      <span className="label-text mb-0.5 text-[11px] text-base-content/60">
                        Nome Completo
                      </span>
                      <input
                        type="text"
                        value={editFullName}
                        onChange={(e) => setEditFullName(e.target.value)}
                        className="input input-bordered input-xs w-full"
                      />
                    </label>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="form-control">
                        <span className="label-text mb-0.5 text-[11px] text-base-content/60">
                          CPF
                        </span>
                        <input
                          type="text"
                          value={editCpf}
                          onChange={(e) => setEditCpf(e.target.value)}
                          className="input input-bordered input-xs w-full font-mono"
                        />
                      </label>
                      <label className="form-control">
                        <span className="label-text mb-0.5 text-[11px] text-base-content/60">
                          RG
                        </span>
                        <input
                          type="text"
                          value={editRg}
                          onChange={(e) => setEditRg(e.target.value)}
                          className="input input-bordered input-xs w-full font-mono"
                        />
                      </label>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <div className="flex items-center gap-4 text-xs">
                        <label className="flex cursor-pointer items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={editIsActive}
                            onChange={(e) => setEditIsActive(e.target.checked)}
                            className="checkbox checkbox-xs"
                          />
                          Ativo
                        </label>
                        <label className="flex cursor-pointer items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={editIsAdmin}
                            onChange={(e) => setEditIsAdmin(e.target.checked)}
                            className="checkbox checkbox-xs"
                          />
                          Admin
                        </label>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="btn btn-ghost btn-xs"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => saveEdit(p.id)}
                          className="btn btn-primary btn-xs gap-1"
                        >
                          <Save className="h-3 w-3" />
                          Salvar
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1 text-xs text-base-content/75">
                    {p.fullName && <div>Nome: {p.fullName}</div>}
                    <div className="flex flex-wrap gap-x-4 gap-y-0.5 font-mono">
                      <span>Idade: {p.age ?? "—"}</span>
                      <span>CPF: {p.cpf || "—"}</span>
                      <span>RG: {p.rg || "—"}</span>
                    </div>
                    {p.family && p.family.length > 0 && (
                      <div className="mt-2 space-y-1 border-l-2 border-base-300 pl-2">
                        <div className="text-[10px] font-semibold uppercase text-base-content/50">
                          Familiares ({p.family.length})
                        </div>
                        {p.family.map((f) => (
                          <div
                            key={f.id}
                            className="flex items-center justify-between gap-2"
                          >
                            <span>
                              {f.name}
                              {f.cpf ? ` • ${f.cpf}` : ""}
                            </span>
                            <button
                              type="button"
                              onClick={() => onDeleteFamilyMember(f.id)}
                              className="btn btn-ghost btn-xs btn-square text-error"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Members & Family Table (md+) */}
      <div className="card hidden border border-base-300 bg-base-100 shadow-xs md:block">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Membro</th>
                <th>Camisa / Pos</th>
                <th>Nome Completo</th>
                <th>Idade</th>
                <th>CPF</th>
                <th>RG</th>
                <th>Status</th>
                <th className="text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {players.map((p) => {
                const isEditing = editingId === p.id;
                return (
                  <tr key={p.id} className="align-top">
                    <td>
                      <div className="font-semibold">{p.name}</div>
                      <div className="mt-0.5 flex flex-wrap gap-1">
                        <span className="badge badge-outline badge-xs">
                          {p.memberType === "staff"
                            ? "Com. Técnica"
                            : "Jogador"}
                        </span>
                        {p.isAdmin && (
                          <span className="badge badge-neutral badge-xs">
                            Admin
                          </span>
                        )}
                      </div>
                      {p.family && p.family.length > 0 && (
                        <div className="mt-2 space-y-1 border-l-2 border-base-300 pl-2 text-xs text-base-content/75">
                          <div className="font-semibold text-[11px] uppercase text-base-content/50">
                            Familiares ({p.family.length})
                          </div>
                          {p.family.map((f) => (
                            <div
                              key={f.id}
                              className="flex items-center justify-between gap-2"
                            >
                              <span>
                                {f.name}
                                {f.cpf ? ` • CPF: ${f.cpf}` : ""}
                                {f.rg ? ` • RG: ${f.rg}` : ""}
                              </span>
                              <button
                                type="button"
                                onClick={() => onDeleteFamilyMember(f.id)}
                                className="btn btn-ghost btn-xs btn-square text-error"
                                title="Remover familiar"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>

                    <td>
                      {isEditing ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={1}
                            max={99}
                            value={editNumber}
                            onChange={(e) => setEditNumber(e.target.value)}
                            className="input input-bordered input-xs w-14 font-mono"
                            title="Número da camisa"
                          />
                          <select
                            value={editPosition}
                            onChange={(e) =>
                              setEditPosition(e.target.value as PlayerPosition)
                            }
                            className="select select-bordered select-xs w-20"
                            title="Posição"
                          >
                            <option value="GK">GK</option>
                            <option value="DEF">DEF</option>
                            <option value="MID">MID</option>
                            <option value="FWD">FWD</option>
                          </select>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 font-mono text-xs">
                          <span className="font-bold">#{p.number}</span>
                          <span className="badge badge-ghost badge-xs">
                            {p.position}
                          </span>
                        </div>
                      )}
                    </td>

                    <td>
                      {isEditing ? (
                        <input
                          type="text"
                          value={editFullName}
                          onChange={(e) => setEditFullName(e.target.value)}
                          placeholder="Nome completo"
                          className="input input-bordered input-xs w-44"
                        />
                      ) : (
                        <span className="text-sm">
                          {p.fullName || (
                            <span className="text-base-content/40">—</span>
                          )}
                        </span>
                      )}
                    </td>

                    <td>
                      {isEditing ? (
                        <input
                          type="number"
                          min={10}
                          max={99}
                          value={editAge}
                          onChange={(e) => setEditAge(e.target.value)}
                          className="input input-bordered input-xs w-16 font-mono"
                        />
                      ) : (
                        <span className="font-mono text-sm">
                          {p.age ?? "—"}
                        </span>
                      )}
                    </td>

                    <td className="font-mono text-xs">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editCpf}
                          onChange={(e) => setEditCpf(e.target.value)}
                          placeholder="000.000.000-00"
                          className="input input-bordered input-xs w-32 font-mono"
                        />
                      ) : (
                        p.cpf || "—"
                      )}
                    </td>

                    <td className="font-mono text-xs">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editRg}
                          onChange={(e) => setEditRg(e.target.value)}
                          placeholder="RG"
                          className="input input-bordered input-xs w-28 font-mono"
                        />
                      ) : (
                        p.rg || "—"
                      )}
                    </td>

                    <td>
                      {isEditing ? (
                        <div className="flex flex-col gap-1 text-xs">
                          <label className="flex cursor-pointer items-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={editIsActive}
                              onChange={(e) =>
                                setEditIsActive(e.target.checked)
                              }
                              className="checkbox checkbox-xs"
                            />
                            Ativo
                          </label>
                          <label className="flex cursor-pointer items-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={editIsAdmin}
                              onChange={(e) => setEditIsAdmin(e.target.checked)}
                              className="checkbox checkbox-xs"
                            />
                            Admin
                          </label>
                        </div>
                      ) : (
                        <span
                          className={`badge badge-xs ${
                            p.isActive ? "badge-success" : "badge-ghost"
                          }`}
                        >
                          {p.isActive ? "Ativo" : "Inativo"}
                        </span>
                      )}
                    </td>

                    <td className="text-right">
                      {isEditing ? (
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => saveEdit(p.id)}
                            className="btn btn-primary btn-xs gap-1"
                          >
                            <Save className="h-3 w-3" />
                            Salvar
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="btn btn-ghost btn-xs"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startEdit(p)}
                          className="btn btn-ghost btn-xs border border-base-300"
                        >
                          Editar
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
