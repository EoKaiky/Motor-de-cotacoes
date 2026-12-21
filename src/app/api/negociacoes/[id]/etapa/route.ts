import { NextResponse } from "next/server";
import { ehEtapaNegociacao } from "@/lib/negociacoes/etapas";
import { createClient } from "@/lib/supabase/server";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let etapa: unknown;
  try {
    ({ etapa } = (await request.json()) as { etapa?: unknown });
  } catch {
    return NextResponse.json({ erro: "Corpo da requisição inválido." }, { status: 400 });
  }
  if (!ehEtapaNegociacao(etapa)) {
    return NextResponse.json({ erro: "Escolha uma etapa válida." }, { status: 400 });
  }

  try {
    const session = await createClient();
    const { data: claimsData, error: authError } = await session.auth.getClaims();
    if (authError || typeof claimsData?.claims?.sub !== "string") {
      return NextResponse.json(
        { erro: "Entre novamente para atualizar a negociação." },
        { status: 401 },
      );
    }

    const { id } = await params;
    const { data, error } = await session
      .from("negociacoes")
      .update({ etapa, atualizada_em: new Date().toISOString() })
      .eq("id", id)
      .select("id, etapa, atualizada_em")
      .maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ erro: "Negociação não encontrada." }, { status: 404 });
    return NextResponse.json({ id: data.id, etapa: data.etapa, atualizada_em: data.atualizada_em });
  } catch {
    return NextResponse.json({ erro: "Não foi possível atualizar a negociação." }, { status: 503 });
  }
}
