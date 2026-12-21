import { NextResponse } from "next/server";
import { obterAdministrador } from "@/lib/supabase/admin";
import { secoesEditaveis, validarConfiguracao } from "@/lib/catalogo/validar-configuracao";
import type { Catalogo } from "@/lib/motor-cotacao";

export async function PATCH(request: Request) {
  try {
    const admin = await obterAdministrador();
    if (!admin)
      return NextResponse.json({ erro: "Acesso restrito a administradores." }, { status: 403 });
    const corpo: unknown = await request.json();
    if (
      !corpo ||
      typeof corpo !== "object" ||
      !("configuracao" in corpo) ||
      !("atualizado_em" in corpo) ||
      typeof corpo.atualizado_em !== "string" ||
      !corpo.configuracao ||
      typeof corpo.configuracao !== "object"
    ) {
      return NextResponse.json({ erro: "Configuração inválida." }, { status: 400 });
    }
    const { data: registro, error } = await admin.supabase
      .from("catalogo_motor")
      .select("dados, atualizado_em")
      .eq("id", true)
      .single();
    if (error) throw error;
    if (registro.atualizado_em !== corpo.atualizado_em) {
      return NextResponse.json(
        { erro: "A configuração mudou. Recarregue a página antes de salvar." },
        { status: 409 },
      );
    }
    const atual = registro.dados as Catalogo;
    const entrada = corpo.configuracao as Record<string, unknown>;
    const editavel = Object.fromEntries(secoesEditaveis.map((secao) => [secao, entrada[secao]]));
    const erro = validarConfiguracao(editavel, atual);
    if (erro) return NextResponse.json({ erro }, { status: 422 });
    const atualizadoEm = new Date().toISOString();
    const { data: salvo, error: salvarErro } = await admin.supabase
      .from("catalogo_motor")
      .update({
        dados: { ...atual, ...editavel },
        atualizado_por: admin.id,
        atualizado_em: atualizadoEm,
      })
      .eq("id", true)
      .eq("atualizado_em", corpo.atualizado_em)
      .select("atualizado_em")
      .maybeSingle();
    if (salvarErro) throw salvarErro;
    if (!salvo)
      return NextResponse.json(
        { erro: "A configuração mudou. Recarregue a página." },
        { status: 409 },
      );
    return NextResponse.json({ atualizado_em: salvo.atualizado_em });
  } catch (erro) {
    if (erro instanceof SyntaxError)
      return NextResponse.json({ erro: "JSON inválido." }, { status: 400 });
    return NextResponse.json({ erro: "Não foi possível salvar a configuração." }, { status: 503 });
  }
}
