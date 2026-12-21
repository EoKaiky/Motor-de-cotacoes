import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { obterCatalogo } from "@/lib/catalogo/obter-catalogo";
import { calcularCotacao, type EntradaCotacao } from "@/lib/motor-cotacao";
import { ehEntradaCotacao } from "@/lib/cotacao/validar-entrada";
import { createClient } from "@/lib/supabase/server";

type Payload = {
  cliente?: { nome?: string; celular?: string; email?: string };
  placa?: string;
  entrada?: EntradaCotacao;
};

function texto(valor: unknown, maximo: number): string | null {
  if (typeof valor !== "string") return null;
  const limpo = valor.trim();
  return limpo && limpo.length <= maximo ? limpo : null;
}

export async function POST(request: Request) {
  let payload: Payload;
  try {
    const corpo: unknown = await request.json();
    if (!corpo || typeof corpo !== "object" || Array.isArray(corpo)) {
      return NextResponse.json({ erro: "Corpo da requisição inválido." }, { status: 400 });
    }
    payload = corpo as Payload;
  } catch {
    return NextResponse.json({ erro: "Corpo da requisição inválido." }, { status: 400 });
  }

  const nome = texto(payload.cliente?.nome, 120);
  const celular = texto(payload.cliente?.celular, 30);
  const email = payload.cliente?.email ? texto(payload.cliente.email, 254) : null;
  const placa = texto(payload.placa, 10)
    ?.toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  if (
    !nome ||
    !celular ||
    (payload.cliente?.email && !email) ||
    !placa ||
    !ehEntradaCotacao(payload.entrada)
  ) {
    return NextResponse.json(
      { erro: "Confira nome, celular, placa e dados da cotação." },
      { status: 400 },
    );
  }
  const celularDigitos = celular.replace(/\D/g, "");
  const celularValido =
    [10, 11].includes(celularDigitos.length) ||
    ([12, 13].includes(celularDigitos.length) && celularDigitos.startsWith("55"));
  if (
    !/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(placa) ||
    !celularValido ||
    (email !== null && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) ||
    !payload.entrada.uf ||
    !/^[a-zA-Z]{2}$/.test(payload.entrada.uf.trim())
  ) {
    return NextResponse.json(
      { erro: "Confira a placa, o celular com DDD, o e-mail e o estado de circulação." },
      { status: 400 },
    );
  }

  try {
    const session = await createClient();
    const { data: claimsData, error: authError } = await session.auth.getClaims();
    const usuarioId = claimsData?.claims?.sub;
    if (authError || typeof usuarioId !== "string") {
      return NextResponse.json({ erro: "Entre novamente para salvar a cotação." }, { status: 401 });
    }

    const catalogo = await obterCatalogo();
    const resultado = calcularCotacao(catalogo, payload.entrada);
    if (resultado.status === "erro") {
      return NextResponse.json({ erro: resultado.mensagem }, { status: 422 });
    }
    if (resultado.status === "ok" && !resultado.plano_escolhido) {
      return NextResponse.json(
        { erro: "Escolha um plano antes de gerar a proposta." },
        { status: 422 },
      );
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const secret = process.env.SUPABASE_SECRET_KEY;
    if (!url || !secret) {
      return NextResponse.json(
        { erro: "A gravação depende da configuração do Supabase." },
        { status: 503 },
      );
    }
    const admin = createSupabaseClient(url, secret, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: perfil, error: perfilErro } = await session
      .from("profiles")
      .select("nome, telefone")
      .eq("id", usuarioId)
      .single();
    if (perfilErro) throw perfilErro;

    const dadosVeiculo =
      resultado.status === "ok"
        ? resultado.veiculo
        : {
            tipo: payload.entrada.tipo,
            marca: payload.entrada.marca ?? "",
            modelo: payload.entrada.modelo ?? "",
            ano_modelo: payload.entrada.ano_modelo,
            valor_fipe_centavos: payload.entrada.valor_fipe_centavos,
            uf: payload.entrada.uf ?? "",
          };
    const veiculo = {
      placa,
      tipo: dadosVeiculo.tipo,
      marca: dadosVeiculo.marca,
      modelo: dadosVeiculo.modelo,
      ano_modelo: dadosVeiculo.ano_modelo ?? null,
      valor_fipe_centavos: dadosVeiculo.valor_fipe_centavos,
      uf: dadosVeiculo.uf,
      base: payload.entrada.base,
    };
    const propostaPublica =
      resultado.status === "ok"
        ? {
            cliente_nome: nome,
            veiculo,
            resultado,
            vendedor: { nome: perfil.nome, telefone: perfil.telefone },
          }
        : null;
    const { data, error } = await admin.rpc("emitir_negociacao", {
      p_usuario_id: usuarioId,
      p_cliente: { nome, celular, email },
      p_veiculo: veiculo,
      p_entrada: payload.entrada,
      p_resultado: resultado,
      p_proposta_publica: propostaPublica,
    });
    if (error) throw error;
    const registro = Array.isArray(data) ? data[0] : null;
    if (!registro?.token_publico)
      throw new Error("A cotação foi gravada sem retornar o link público.");
    return NextResponse.json(
      {
        numero: String(registro.numero).padStart(6, "0"),
        url: resultado.status === "ok" ? `/proposta/${registro.token_publico}` : null,
      },
      { status: 201 },
    );
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "Não foi possível salvar a cotação.";
    return NextResponse.json({ erro: mensagem }, { status: 503 });
  }
}
