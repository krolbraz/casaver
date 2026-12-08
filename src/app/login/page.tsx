"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { CasaVerLogo } from "@/components/CasaVerLogo";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      setErrorMsg("E-mail ou senha inválidos. Confira seus dados e tente novamente.");
      setLoading(false);
      return;
    }

    router.push("/");
    router.refresh();
  }

  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset-password`,
    });

    setLoading(false);

    if (error) {
      setErrorMsg("Não foi possível enviar o e-mail de recuperação. Tente novamente.");
      return;
    }

    setSuccessMsg(
      "Enviamos um link de recuperação para o seu e-mail. Confira a caixa de entrada."
    );
  }

  async function handleGoogleLogin() {
    setGoogleLoading(true);
    setErrorMsg(null);

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setErrorMsg("Não foi possível iniciar o login com Google.");
      setGoogleLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl border border-[#CDBC99]/60 bg-[#F7F5EE] p-7">
        <div className="mb-7 flex flex-col items-center text-center">
          <CasaVerLogo className="mb-3 h-12 w-16" />
          <h1 className="text-xl font-semibold tracking-tight text-[#325E3C]">
            CasaVer
          </h1>
          <p className="mt-1 text-xs text-[#373E39]/70">
            Veja seu lar sempre verde
          </p>
        </div>

        {mode === "login" ? (
          <>
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={googleLoading || loading}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#CDBC99]/80 bg-white px-4 py-2.5 text-sm font-medium text-[#373E39] transition hover:bg-[#EDE9DD]/60 disabled:opacity-60"
            >
              {googleLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
              )}
              Entrar com Google
            </button>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#CDBC99]/45" />
              <span className="text-[11px] text-[#373E39]/55">ou</span>
              <div className="h-px flex-1 bg-[#CDBC99]/45" />
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-xs font-medium text-[#373E39]/80"
                >
                  E-mail
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@exemplo.com"
                  className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3.5 py-2.5 text-sm text-[#373E39] outline-none transition focus:border-[#325E3C]"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="password"
                    className="block text-xs font-medium text-[#373E39]/80"
                  >
                    Senha
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("forgot");
                      setErrorMsg(null);
                      setSuccessMsg(null);
                    }}
                    className="text-xs font-medium text-[#325E3C] hover:underline"
                  >
                    Esqueceu a senha?
                  </button>
                </div>
                <input
                  id="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3.5 py-2.5 text-sm text-[#373E39] outline-none transition focus:border-[#325E3C]"
                />
              </div>

              {errorMsg && (
                <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={loading || googleLoading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#325E3C] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#274a2f] disabled:opacity-60"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {loading ? "Entrando..." : "Entrar"}
              </button>
            </form>
          </>
        ) : (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#373E39]/75 hover:text-[#325E3C]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Voltar para o login
            </button>

            <div>
              <h2 className="text-base font-semibold text-[#325E3C]">
                Recuperar senha
              </h2>
              <p className="mt-1 text-xs text-[#373E39]/75">
                Informe seu e-mail para receber um link de redefinição.
              </p>
            </div>

            <div>
              <label
                htmlFor="forgot-email"
                className="mb-1.5 block text-xs font-medium text-[#373E39]/80"
              >
                E-mail
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                className="w-full rounded-xl border border-[#CDBC99]/70 bg-white px-3.5 py-2.5 text-sm text-[#373E39] outline-none transition focus:border-[#325E3C]"
              />
            </div>

            {errorMsg && (
              <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                {errorMsg}
              </p>
            )}

            {successMsg && (
              <p className="rounded-xl bg-[#325E3C]/10 px-3.5 py-2.5 text-xs text-[#325E3C]">
                {successMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#325E3C] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#274a2f] disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Enviando..." : "Enviar link de recuperação"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
