"use client";

// Pedir cambios a la landing del Agente 5 conservando su diseño, y deshacer el último ajuste.
import { Loader2, RotateCcw, Wand2 } from "lucide-react";
import { useState } from "react";
import { useT } from "@/lib/i18n/idioma";
import { BOTON_NEON } from "../diagnostico/estilosConsultor";

export default function AjusteLandingProyecto({ proyectoId, puedeDeshacer, onCambio }: { proyectoId: number; puedeDeshacer: boolean; onCambio: () => Promise<void> }) {
  const a = useT().constructor.ajuste;
  const [cambios, setCambios] = useState("");
  const [ocupado, setOcupado] = useState<"ajuste" | "deshacer" | null>(null);
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null);

  const llamar = async (clave: "ajuste" | "deshacer", url: string, cuerpo: unknown, exito: string) => {
    setOcupado(clave);
    setMensaje(null);
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) });
      const d = (await r.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!r.ok || !d?.ok) throw new Error(d?.error ?? `HTTP ${r.status}`);
      await onCambio();
      setMensaje({ ok: true, texto: exito });
      return true;
    } catch (e) {
      setMensaje({ ok: false, texto: (e as Error).message });
      return false;
    } finally {
      setOcupado(null);
    }
  };

  const ajustar = async () => {
    if (await llamar("ajuste", `/api/proyectos/${proyectoId}/landing/ajustar`, { cambios }, a.guardado)) setCambios("");
  };
  const deshacer = () => {
    if (confirm(a.confirmarDeshacer)) void llamar("deshacer", `/api/proyectos/${proyectoId}/landing/deshacer`, {}, a.deshecho);
  };

  return (
    <div className="space-y-2 rounded-xl border border-borde bg-panel/40 p-3">
      <label className="block text-sm text-slate-200">
        {a.titulo}
        <span className="block text-xs text-slate-500">{a.ayuda}</span>
        <textarea
          value={cambios}
          maxLength={1500}
          rows={3}
          disabled={!!ocupado}
          onChange={(e) => setCambios(e.target.value)}
          placeholder={a.ejemplo}
          className="mt-1.5 w-full rounded-lg border border-borde bg-black/30 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
        />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={ajustar} disabled={!!ocupado || cambios.trim().length < 5} className={BOTON_NEON}>
          {ocupado === "ajuste" ? <Loader2 className="size-4 animate-spin" /> : <Wand2 className="size-4" />} {a.aplicar}
        </button>
        {puedeDeshacer && (
          <button type="button" onClick={deshacer} disabled={!!ocupado} className="flex items-center gap-1.5 text-sm text-emerald-300 hover:underline disabled:opacity-50">
            {ocupado === "deshacer" ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />} {a.deshacer}
          </button>
        )}
        {ocupado === "ajuste" && <span className="text-xs text-cyan-200">{a.aplicando}</span>}
        {mensaje && <span className={mensaje.ok ? "text-xs text-emerald-300" : "text-xs text-amber-300"}>{mensaje.texto}</span>}
      </div>
    </div>
  );
}
