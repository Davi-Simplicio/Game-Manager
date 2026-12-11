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
  const [time, setTime] = useState("20:00");
  const [location, setLocation] = useState("Arena Central - Pitch 1");
  const [isHome, setIsHome] = useState(true);
  const [competition, setCompetition] = useState("Thursday League");
  const [pollOpensDaysBefore, setPollOpensDaysBefore] = useState(
    String(defaultPollOpensDaysBefore)
  );
  const [openPollNow, setOpenPollNow] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!opponent.trim() || !date || !location.trim()) {
      setError("Please fill in opponent, date, and location.");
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
        competition: competition.trim() || "Friendly",
        pollOpensDaysBefore: Math.max(0, Number(pollOpensDaysBefore) || 0),
        pollOverride: openPollNow ? "open" : "auto",
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not schedule game.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <dialog className="modal modal-open">
      <div className="modal-box w-full max-w-lg p-0">
        <div className="flex items-center justify-between border-b border-base-300 px-5 py-4">
          <div className="flex items-center gap-2">
            <CalendarPlus className="h-5 w-5" />
            <h2 className="text-base font-bold">Schedule New Match</h2>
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
              Opponent Team *
            </span>
            <input
              type="text"
              required
              value={opponent}
              onChange={(e) => setOpponent(e.target.value)}
              placeholder="e.g. Real Bairro FC"
              className="input input-bordered input-sm w-full"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="form-control w-full">
              <span className="label-text mb-1 text-xs font-medium text-base-content/70">
                Match Date *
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
                Kickoff Time *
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
              Location / Pitch *
            </span>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Arena Central - Pitch 2"
              className="input input-bordered input-sm w-full"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="form-control w-full">
              <span className="label-text mb-1 text-xs font-medium text-base-content/70">
                Competition
              </span>
              <input
                type="text"
                value={competition}
                onChange={(e) => setCompetition(e.target.value)}
                placeholder="Friendly / League"
                className="input input-bordered input-sm w-full"
              />
            </label>

            <div className="form-control w-full">
              <span className="label-text mb-1 text-xs font-medium text-base-content/70">
                Venue
              </span>
              <div className="join grid grid-cols-2">
                <button
                  type="button"
                  onClick={() => setIsHome(true)}
                  className={`btn btn-sm join-item ${
                    isHome
                      ? "btn-neutral"
                      : "btn-ghost border border-base-300"
                  }`}
                >
                  Home
                </button>
                <button
                  type="button"
                  onClick={() => setIsHome(false)}
                  className={`btn btn-sm join-item ${
                    !isHome
                      ? "btn-neutral"
                      : "btn-ghost border border-base-300"
                  }`}
                >
                  Away
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 rounded-box border border-base-300 bg-base-200/50 p-3.5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium">
                Auto-open attendance poll (days before match)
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
              Open attendance poll immediately (ignore countdown)
            </label>
          </div>

          <div className="modal-action mt-4">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-ghost btn-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary btn-sm"
            >
              {submitting ? "Scheduling..." : "Schedule Match"}
            </button>
          </div>
        </form>
      </div>

      <form method="dialog" className="modal-backdrop">
        <button type="button" onClick={onClose}>
          close
        </button>
      </form>
    </dialog>
  );
}
