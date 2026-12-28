import type { NextRequest } from "next/server";
import { deshacerAjusteProyecto, ErrorAjuste } from "@/lib/servidor/ajusteProyecto";
import { esAdmin, NO_AUTORIZADO } from "@/lib/servidor/admin";

// POST /api/proyectos/:id/landing/deshacer → vuelve a la landing previa al último ajuste.
export async function POST(_req: NextRequest, ctx: RouteContext<"/api/proyectos/[id]/landing/deshacer">) {
  if (!(await esAdmin())) return NO_AUTORIZADO();
  const numero = Number((await ctx.params).id);
  if (!Number.isInteger(numero) || numero <= 0) return Response.json({ ok: false, error: "id inválido" }, { status: 400 });
  try {
    await deshacerAjusteProyecto(numero);
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ ok: false, error: (e as Error).message }, { status: e instanceof ErrorAjuste ? e.estado : 502 });
  }
}
