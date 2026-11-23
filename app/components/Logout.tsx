"use client";
import { api } from "@/lib/client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export default function Logout() {
  const router = useRouter();
  const [error, setError] = useState("");
  return (
    <>
      <button
        className="text-white/70"
        onClick={async () => {
          try {
            await api("/api/auth/session", "DELETE");
            router.replace("/login");
            router.refresh();
          } catch {
            setError("No se pudo cerrar sesión. Intenta de nuevo.");
          }
        }}
      >
        Cerrar sesión
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
