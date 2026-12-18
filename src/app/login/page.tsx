"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Database, LogIn, UserPlus } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [dbConfigured, setDbConfigured] = useState<boolean | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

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
        mode === "login" ? { email, password } : { name, email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Falha na autenticação.");
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setError("Não foi possível conectar ao servidor.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-base-200 p-4">
      <div className="w-full max-w-md space-y-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold">KIFERRO — Gestão de Jogos</h1>
          <p className="mt-1 text-sm text-base-content/60">
            Entre para ver o calendário, confirmar presença nos jogos e acompanhar
            estatísticas.
          </p>
        </div>

        {dbConfigured === false && (
          <div className="alert alert-warning text-xs">
            <Database className="h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">Banco de dados ainda não conectado</p>
              <p className="mt-0.5">
                Adicione sua <code>DATABASE_URL</code> do Neon e{" "}
                <code>AUTH_SECRET</code> em <code>.env.local</code> e execute{" "}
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
                Entrar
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
                Criar Conta
              </button>
            </div>

            {error && (
              <div className="alert alert-error alert-soft py-2 text-xs">
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === "register" && (
                <label className="form-control w-full">
                  <span className="label-text mb-1 text-xs font-medium text-base-content/70">
                    Nome / Apelido no Time
                  </span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Davi, Roti, Gimar, Teco..."
                    className="input input-bordered input-sm w-full"
                  />
                </label>
              )}

              <label className="form-control w-full">
                <span className="label-text mb-1 text-xs font-medium text-base-content/70">
                  E-mail
                </span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@exemplo.com"
                  className="input input-bordered input-sm w-full"
                />
              </label>

              <label className="form-control w-full">
                <span className="label-text mb-1 text-xs font-medium text-base-content/70">
                  Senha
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
                  placeholder="Mínimo 6 caracteres"
                  className="input input-bordered input-sm w-full"
                />
              </label>

              {mode === "register" && (
                <p className="text-xs text-base-content/60">
                  A primeira conta criada torna-se Administrador automaticamente.
                  Se seu nome já estiver no elenco, sua conta será vinculada.
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || dbConfigured === false}
                className="btn btn-primary btn-sm mt-2 w-full"
              >
                {submitting
                  ? "Aguarde..."
                  : mode === "login"
                  ? "Entrar"
                  : "Criar Conta"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}
