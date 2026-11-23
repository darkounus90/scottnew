"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { accountDestination } from "@/lib/account-access";
import type { Admin } from "@/lib/client";
import { api } from "@/lib/client";
export default function LoginForm() {
  const [register, setRegister] = useState(false), [name, setName] = useState("");
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const router = useRouter();
  const [googleEnabled, setGoogleEnabled] = useState<boolean | null>(null);
  const [googleBusy, setGoogleBusy] = useState(false);
  useEffect(() => {
    const messages: Record<string, string> = {
      invalid_flow: "La solicitud de Google expiró o no es válida. Intenta de nuevo.",
      unavailable: "Google no está configurado. Usa tu correo y contraseña.",
      cancelled: "Cancelaste el acceso con Google. Puedes intentarlo de nuevo.",
      failed: "No se pudo iniciar sesión con Google. Intenta de nuevo o ingresa con tu contraseña.",
    };
    const reason = new URLSearchParams(window.location.search).get("google");
    fetch("/api/auth/google/config", { cache: "no-store" })
      .then(async (response) => {
        if (reason) setError(messages[reason] ?? "No se pudo iniciar sesión con Google.");
        if (!response.ok) throw new Error("Config unavailable");
        const config = await response.json();
        setGoogleEnabled(config.enabled === true);
      }).catch(() => setGoogleEnabled(false));
  }, []);
  return (
    <main className="min-h-screen bg-pedal-bgMain flex items-start justify-center px-6 py-12 sm:py-20">
      <form
        className="w-full max-w-md bg-pedal-bgSurface border border-white/20 p-8 rounded-2xl space-y-6 text-white"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            const result = await api<{ user: Admin }>(register ? "/api/auth/register" : "/api/auth/session", "POST",
              register ? { name, email, password } : { email, password });
            router.replace(accountDestination(result.user.role));
            router.refresh();
          } catch (err) {
            setError(
              err instanceof Error ? err.message : "No se pudo iniciar sesión.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        <h1 className="text-3xl font-bold font-syne">{register ? "Crear cuenta de cliente" : "Iniciar sesión"}</h1>
        <p className="text-sm text-white/70">Clientes y administradores, un mismo acceso.</p>
        <button
          type="button"
          disabled={!googleEnabled || busy}
          aria-describedby="google-help"
          onClick={() => {
            setGoogleBusy(true);
            window.location.assign(new URL("/api/auth/google", window.location.origin).href);
          }}
          className="w-full p-3 rounded-lg border border-white/30 font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {googleBusy ? "Conectando con Google..." : "Continuar con Google"}
        </button>
        <p id="google-help" className="text-sm text-white/70">
          {googleEnabled === null ? "Comprobando disponibilidad de Google..." :
            googleEnabled ? "Ingresa con tu cuenta de Google. Si eres nuevo, crearemos tu cuenta de cliente." :
              "Google aún no está configurado. Puedes ingresar con correo y contraseña."}
        </p>
        <p className="text-sm text-white/60">O ingresa con tu contraseña</p>
        {register && <label className="block">Nombre
          <input required autoComplete="name" maxLength={120} value={name} onChange={e => setName(e.target.value)} className="w-full p-3 bg-black border border-white/25 rounded-lg" />
        </label>}
        <label className="block">
          Correo
          <input
            autoComplete="username"
            required
            type="email"
            className="w-full p-3 bg-black border border-white/25 rounded-lg"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="block">
          Contraseña
          <input
            autoComplete={register ? "new-password" : "current-password"}
            minLength={register ? 12 : 1}
            required
            type="password"
            maxLength={128}
            className="w-full p-3 bg-black border border-white/25 rounded-lg"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && (
          <p role="alert" aria-live="assertive" className="text-red-300">
            {error}
          </p>
        )}
        <button
          disabled={busy}
          type="submit"
          className="bg-pedal-primary-glow text-black w-full p-3 font-bold rounded-lg cursor-pointer disabled:cursor-wait"
        >
          {busy ? "Procesando..." : register ? "Crear mi cuenta" : "Ingresar"}
        </button>
        {register && <p className="text-sm text-white/70">Usa una contraseña de 12 a 128 caracteres.</p>}
        <button type="button" disabled={busy} className="text-sm underline text-white/80 cursor-pointer disabled:cursor-not-allowed" onClick={() => { setRegister(!register); setError(""); }}>
          {register ? "Ya tengo cuenta. Iniciar sesión" : "¿Eres nuevo? Crear cuenta de cliente"}
        </button>
      </form>
    </main>
  );
}
