import type { NextRequest } from "next/server";
import { ajustarLandingProyecto, ErrorAjuste, MAX_CAMBIOS } from "@/lib/servidor/ajusteProyecto";
import { esAdmin, NO_AUTORIZADO } from "@/lib/servidor/admin";
import { ErrorMotor } from "@/lib/servidor/motor";

// POST /api/proyectos/:id/landing/ajustar { cambios } → modifica la landing del Agente 5 conservando su diseño.
export async function POST(request: NextRequest, ctx: RouteContext<"/api/proyectos/[id]/landing/ajustar">) {
  if (!(await esAdmin())) return NO_AUTORIZADO();
  const numero = Number((await ctx.params).id);
  if (!Number.isInteger(numero) || numero <= 0) return Response.json({ ok: false, error: "id inválido" }, { status: 400 });
  const cuerpo = (await request.json().catch(() => null)) as { cambios?: unknown } | null;
  const cambios = typeof cuerpo?.cambios === "string" ? cuerpo.cambios.trim() : "";
  if (cambios.length < 5 || cambios.length > MAX_CAMBIOS) {
    return Response.json({ ok: false, error: `Describe los cambios (entre 5 y ${MAX_CAMBIOS} caracteres).` }, { status: 400 });
  }
  try {
    return Response.json({ ok: true, ...(await ajustarLandingProyecto(numero, cambios)) });
  } catch (e) {
    const estado = e instanceof ErrorAjuste || e instanceof ErrorMotor ? e.estado : 502;
    return Response.json({ ok: false, error: (e as Error).message }, { status: estado });
  }
}
