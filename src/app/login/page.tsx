"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Database, LogIn, UserPlus } from "lucide-react";
import type { PlayerPosition } from "@/lib/types";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [dbConfigured, setDbConfigured] = useState<boolean | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [number, setNumber] = useState("10");
  const [position, setPosition] = useState<PlayerPosition>("MID");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        const data = await res.json();
        if (cancelled) return;
        setDbConfigured(Boolean(data.configured));
        if (data.player) {
          router.replace("/");
        }
      } catch {
        if (!cancelled) setDbConfigured(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : {
              name,
              email,
              password,
              number: Number(number) || 10,
              position,
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setError("Could not connect to the server.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-base-200 p-4">
      <div className="w-full max-w-md space-y-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold">Football Game Manager</h1>
          <p className="mt-1 text-sm text-base-content/60">
            Sign in to view the calendar, vote in match polls, and track stats.
          </p>
        </div>

        {dbConfigured === false && (
          <div className="alert alert-warning text-xs">
            <Database className="h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">Database not connected yet</p>
              <p className="mt-0.5">
                Add your free Neon <code>DATABASE_URL</code> and{" "}
                <code>AUTH_SECRET</code> to <code>.env.local</code>, then run{" "}
                <code>pnpm run db:push</code>.
              </p>
            </div>
          </div>
        )}

        <div className="card border border-base-300 bg-base-100 shadow-xs">
          <div className="card-body gap-4 p-6">
            <div role="tablist" className="tabs tabs-box grid grid-cols-2">
              <button
                type="button"
                role="tab"
                onClick={() => {
                  setMode("login");
                  setError(null);
                }}
                className={`tab gap-1.5 ${
                  mode === "login" ? "tab-active font-semibold" : ""
                }`}
              >
                <LogIn className="h-4 w-4" />
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                onClick={() => {
                  setMode("register");
                  setError(null);
                }}
                className={`tab gap-1.5 ${
                  mode === "register" ? "tab-active font-semibold" : ""
                }`}
              >
                <UserPlus className="h-4 w-4" />
                Create Account
              </button>
            </div>

            {error && (
              <div className="alert alert-error alert-soft py-2 text-xs">
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === "register" && (
                <>
                  <label className="form-control w-full">
                    <span className="label-text mb-1 text-xs font-medium text-base-content/70">
                      Player Name
                    </span>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Davi, Cleber, João, Pedro"
                      className="input input-bordered input-sm w-full"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="form-control w-full">
                      <span className="label-text mb-1 text-xs font-medium text-base-content/70">
                        Jersey #
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={99}
                        value={number}
                        onChange={(e) => setNumber(e.target.value)}
                        className="input input-bordered input-sm w-full font-mono"
                      />
                    </label>

                    <label className="form-control w-full">
                      <span className="label-text mb-1 text-xs font-medium text-base-content/70">
                        Position
                      </span>
                      <select
                        value={position}
                        onChange={(e) =>
                          setPosition(e.target.value as PlayerPosition)
                        }
                        className="select select-bordered select-sm w-full"
                      >
                        <option value="GK">GK</option>
                        <option value="DEF">DEF</option>
                        <option value="MID">MID</option>
                        <option value="FWD">FWD</option>
                      </select>
                    </label>
                  </div>
                </>
              )}

              <label className="form-control w-full">
                <span className="label-text mb-1 text-xs font-medium text-base-content/70">
                  Email
                </span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input input-bordered input-sm w-full"
                />
              </label>

              <label className="form-control w-full">
                <span className="label-text mb-1 text-xs font-medium text-base-content/70">
                  Password
                </span>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="input input-bordered input-sm w-full"
                />
              </label>

              {mode === "register" && (
                <p className="text-xs text-base-content/60">
                  The first account created automatically becomes team Admin.
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || dbConfigured === false}
                className="btn btn-primary btn-sm mt-2 w-full"
              >
                {submitting
                  ? "Please wait..."
                  : mode === "login"
                  ? "Sign In"
                  : "Create Account"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}
