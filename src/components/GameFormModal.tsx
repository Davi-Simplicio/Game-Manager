"use client";

import { useState } from "react";
import { CalendarPlus, X } from "lucide-react";

interface GameFormModalProps {
  defaultDate?: string;
  defaultPollOpensDaysBefore: number;
  onClose: () => void;
  onCreate: (payload: {
    opponent: string;
    date: string;
    time: string;
    location: string;
    isHome: boolean;
    competition: string;
    pollOpensDaysBefore: number;
    pollOverride: "auto" | "open";
  }) => Promise<void>;
}

function getTodayYMD() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function GameFormModal({
  defaultDate,
  defaultPollOpensDaysBefore,
  onClose,
  onCreate,
}: GameFormModalProps) {
  const [opponent, setOpponent] = useState("");
  const [date, setDate] = useState(defaultDate || getTodayYMD());
  const [time, setTime] = useState("15:00");
  const [location, setLocation] = useState("Campo Sede");
  const [isHome, setIsHome] = useState(true);
  const [competition, setCompetition] = useState("Amistoso de Sábado");
  const [pollOpensDaysBefore, setPollOpensDaysBefore] = useState(
    String(defaultPollOpensDaysBefore)
  );
  const [openPollNow, setOpenPollNow] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!opponent.trim() || !date || !location.trim()) {
      setError("Preencha adversário, data e local.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onCreate({
        opponent: opponent.trim(),
        date,
        time,
        location: location.trim(),
        isHome,
        competition: competition.trim() || "Amistoso",
        pollOpensDaysBefore: Math.max(0, Number(pollOpensDaysBefore) || 0),
        pollOverride: openPollNow ? "open" : "auto",
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao agendar jogo.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <dialog className="modal modal-bottom sm:modal-middle modal-open">
      <div className="modal-box max-h-[92vh] w-full max-w-lg overflow-y-auto p-0">
        <div className="flex items-center justify-between border-b border-base-300 px-5 py-4">
          <div className="flex items-center gap-2">
            <CalendarPlus className="h-5 w-5" />
            <h2 className="text-base font-bold">Agendar Novo Jogo</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-ghost btn-sm btn-square"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && (
            <div className="alert alert-error alert-soft py-2 text-xs">
              <span>{error}</span>
            </div>
          )}

          <label className="form-control w-full">
            <span className="label-text mb-1 text-xs font-medium text-base-content/70">
              Time Adversário *
            </span>
            <input
              type="text"
              required
              value={opponent}
              onChange={(e) => setOpponent(e.target.value)}
              placeholder="Ex: Veteranos FC"
              className="input input-bordered input-sm w-full"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="form-control w-full">
              <span className="label-text mb-1 text-xs font-medium text-base-content/70">
                Data do Jogo *
              </span>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="input input-bordered input-sm w-full"
              />
            </label>
            <label className="form-control w-full">
              <span className="label-text mb-1 text-xs font-medium text-base-content/70">
                Horário *
              </span>
              <input
                type="time"
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="input input-bordered input-sm w-full"
              />
            </label>
          </div>

          <label className="form-control w-full">
            <span className="label-text mb-1 text-xs font-medium text-base-content/70">
              Local / Campo *
            </span>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Campo Sede"
              className="input input-bordered input-sm w-full"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="form-control w-full">
              <span className="label-text mb-1 text-xs font-medium text-base-content/70">
                Competição / Tipo
              </span>
              <input
                type="text"
                value={competition}
                onChange={(e) => setCompetition(e.target.value)}
                placeholder="Amistoso / Campeonato"
                className="input input-bordered input-sm w-full"
              />
            </label>

            <div className="form-control w-full">
              <span className="label-text mb-1 text-xs font-medium text-base-content/70">
                Mando
              </span>
              <div className="join grid grid-cols-2">
                <button
                  type="button"
                  onClick={() => setIsHome(true)}
                  className={`btn btn-sm join-item ${
                    isHome ? "btn-neutral" : "btn-ghost border border-base-300"
                  }`}
                >
                  Casa
                </button>
                <button
                  type="button"
                  onClick={() => setIsHome(false)}
                  className={`btn btn-sm join-item ${
                    !isHome ? "btn-neutral" : "btn-ghost border border-base-300"
                  }`}
                >
                  Fora
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 rounded-box border border-base-300 bg-base-200/50 p-3.5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium">
                Abrir enquete automaticamente (dias antes do jogo)
              </span>
              <input
                type="number"
                min={0}
                max={30}
                value={pollOpensDaysBefore}
                onChange={(e) => setPollOpensDaysBefore(e.target.value)}
                className="input input-bordered input-xs w-20 text-center font-mono"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-base-content/70">
              <input
                type="checkbox"
                checked={openPollNow}
                onChange={(e) => setOpenPollNow(e.target.checked)}
                className="checkbox checkbox-xs"
              />
              Abrir enquete imediatamente (ignorar contagem regressiva)
            </label>
          </div>

          <div className="modal-action mt-4">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-ghost btn-sm"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary btn-sm"
            >
              {submitting ? "Agendando..." : "Agendar Jogo"}
            </button>
          </div>
        </form>
      </div>

      <form method="dialog" className="modal-backdrop">
        <button type="button" onClick={onClose}>
          fechar
        </button>
      </form>
    </dialog>
  );
}
