"use client";
import { useEffect, useState } from "react";
import { MessageCircle, Save } from "lucide-react";
import { api } from "@/lib/client";
import type { WhatsAppConfig } from "@/lib/whatsapp-config";

export default function AdminWhatsApp({ canWrite, machineAccessConfigured }: { canWrite: boolean; machineAccessConfigured: boolean }) {
  const [config, setConfig] = useState<WhatsAppConfig | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  async function load() {
    setError("");
    try { setConfig(await api<WhatsAppConfig>("/api/admin/whatsapp")); }
    catch (e) { setError(e instanceof Error ? e.message : "No se pudo cargar la configuración."); }
  }
  useEffect(() => {
    let active = true;
    void api<WhatsAppConfig>("/api/admin/whatsapp")
      .then(value => { if (active) setConfig(value); })
      .catch(e => { if (active) setError(e instanceof Error ? e.message : "No se pudo cargar la configuración."); });
    return () => { active = false; };
  }, []);
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!config || !canWrite) return;
    setBusy(true); setError(""); setNotice("");
    try {
      setConfig(await api<WhatsAppConfig>("/api/admin/whatsapp", "PATCH", config));
      setNotice("Configuración guardada. El servicio de El Pedalazo la aplicará en su próxima consulta.");
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo guardar la configuración."); }
    finally { setBusy(false); }
  }
  return <>
    <div className="admin-pageheading"><div><h1>WhatsApp</h1><p>Prepara las respuestas del asistente de bicicletas de El Pedalazo.</p></div><MessageCircle size={28} aria-hidden="true"/></div>
    {error && <div className="admin-error" role="alert">{error}{!config && <button onClick={() => void load()}>Reintentar</button>}</div>}
    {notice && <p className="admin-success" role="status">{notice}</p>}
    <section className="admin-surface whatsapp-status" aria-labelledby="whatsapp-connection">
      <h2 id="whatsapp-connection">Preparación del servicio</h2>
      <dl><div><dt>Acceso a la configuración</dt><dd>{machineAccessConfigured ? "Configurado en el servidor" : "Sin configurar en el servidor"}</dd></div><div><dt>Conexión con WhatsApp</dt><dd>Sin conexión verificada</dd></div><div><dt>Catálogo de El Pedalazo</dt><dd>Productos y categorías de esta tienda</dd></div></dl>
      <p>La presencia de credenciales no confirma una conexión. Meta y OpenAI se configuran en el entorno del nuevo servicio de El Pedalazo; este panel no consulta su estado en vivo.</p>
      <p>Guardar estos ajustes no despliega el bot, no conecta un proveedor y no envía mensajes.</p>
    </section>
    {!config && !error && <p role="status">Cargando configuración…</p>}
    {config && <form className="admin-surface whatsapp-form" onSubmit={save}>
      <h2>Respuestas del asistente</h2>
      {!canWrite && <p>Tu acceso permite consultar esta configuración. Un superadministrador puede modificarla.</p>}
      <fieldset disabled={!canWrite || busy}>
        <label className="whatsapp-enabled"><input type="checkbox" checked={config.enabled} onChange={e => { setNotice(""); setConfig({ ...config, enabled: e.target.checked }); }}/><span>Permitir respuestas automáticas<small>Preferencia para el nuevo servicio cuando esté desplegado y conectado. Desactivada de forma inicial.</small></span></label>
        <label>Saludo inicial<textarea rows={4} required maxLength={1000} value={config.greeting} onChange={e => { setNotice(""); setConfig({ ...config, greeting: e.target.value }); }}/><small>De 1 a 1000 caracteres.</small></label>
        <label>Mensaje para derivar a una persona<textarea rows={4} required maxLength={1000} value={config.handoffMessage} onChange={e => { setNotice(""); setConfig({ ...config, handoffMessage: e.target.value }); }}/><small>De 1 a 1000 caracteres. Explica cómo continuará la atención humana.</small></label>
        <label>Horario de atención<textarea rows={2} maxLength={500} value={config.businessHours} placeholder="Ej.: lunes a viernes de 9:00 a 18:00, hora de Colombia" onChange={e => { setNotice(""); setConfig({ ...config, businessHours: e.target.value }); }}/><small>Opcional, hasta 500 caracteres. Texto informativo; no programa horarios automáticos.</small></label>
        {canWrite && <button className="admin-primary" type="submit"><Save size={17}/>{busy ? "Guardando…" : "Guardar configuración"}</button>}
      </fieldset>
    </form>}
  </>;
}
