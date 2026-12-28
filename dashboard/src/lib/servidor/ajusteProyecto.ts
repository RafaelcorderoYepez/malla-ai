import "server-only";
import { revisarAjuste } from "../clientes/ajuste";
import { ejecutarMotor } from "./motor";
import { supabase, TABLA } from "./supabase";

// Ajustes a la landing que generó el Agente 5 (por proyecto), conservando su diseño.
// Igual que el ajuste por cliente: va directo al motor, sin n8n, y el resultado pasa por revisarAjuste().
// Deshacer: se guarda UNA versión anterior dentro de output_construccion.ajuste_anterior (los proyectos no tienen historial).

export const MAX_CAMBIOS = 1500;

export class ErrorAjuste extends Error {
  constructor(
    mensaje: string,
    readonly estado: number,
  ) {
    super(mensaje);
  }
}

type Construccion = Record<string, unknown> & {
  landing_html?: string | null;
  control_calidad?: Record<string, unknown> & { avisos?: string[] };
  ajuste_anterior?: { landing_html: string; fecha: string; cambios: string } | null;
};

async function leer(id: number) {
  const { data, error } = await supabase().from(TABLA).select("nicho_objetivo,output_construccion").eq("id", id).maybeSingle<{ nicho_objetivo: string; output_construccion: Construccion | null }>();
  if (error) throw new ErrorAjuste(error.message, 502);
  if (!data) throw new ErrorAjuste("No existe ese proyecto", 404);
  return data;
}

async function escribir(id: number, construccion: Construccion) {
  const { error } = await supabase().from(TABLA).update({ output_construccion: construccion }).eq("id", id);
  if (error) throw new ErrorAjuste(error.message, 502);
}

const enCurso = new Set<number>();

export async function ajustarLandingProyecto(id: number, cambios: string): Promise<{ avisos: string[] }> {
  if (enCurso.has(id)) throw new ErrorAjuste("Ya hay un ajuste en curso para este proyecto.", 409);
  enCurso.add(id);
  try {
    const p = await leer(id);
    const anterior = p.output_construccion?.landing_html;
    if (!anterior) throw new ErrorAjuste("Este proyecto aún no tiene landing que ajustar.", 409);

    const r = await ejecutarMotor({
      prompt: "05_5_ajustar_landing_proyecto",
      max_tokens: 32_000,
      max_mensaje: 120_000,
      mensaje: JSON.stringify({ cambios_pedidos: cambios, nicho_objetivo: p.nicho_objetivo, landing_actual: anterior }),
    });
    const revision = revisarAjuste(anterior, r.output, {});
    if (!revision.ok) throw new ErrorAjuste(`${revision.avisos[0]} No se guardó nada; prueba a pedir el cambio de otra forma.`, 502);

    // Se relee: si el agente 5 regeneró la landing mientras el modelo trabajaba, no se pisa.
    const ahora = await leer(id);
    if (ahora.output_construccion?.landing_html !== anterior) throw new ErrorAjuste("La landing cambió mientras se ajustaba. No se guardó nada.", 409);
    await escribir(id, {
      ...ahora.output_construccion,
      landing_html: revision.html,
      control_calidad: { ...ahora.output_construccion.control_calidad, html_caracteres: revision.html.length },
      ajuste_anterior: { landing_html: anterior, fecha: new Date().toISOString(), cambios: cambios.slice(0, 200) },
    });
    return { avisos: revision.avisos };
  } finally {
    enCurso.delete(id);
  }
}

/** Vuelve a la landing previa al último ajuste. Solo hay un nivel: deshacer dos veces seguidas no hace nada más. */
export async function deshacerAjusteProyecto(id: number): Promise<void> {
  const p = await leer(id);
  const c = p.output_construccion;
  const previa = c?.ajuste_anterior;
  if (!c || !previa?.landing_html) throw new ErrorAjuste("No hay ningún ajuste que deshacer.", 409);
  await escribir(id, {
    ...c,
    landing_html: previa.landing_html,
    control_calidad: { ...c.control_calidad, html_caracteres: previa.landing_html.length },
    ajuste_anterior: null,
  });
}
