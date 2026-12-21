import { NextResponse, type NextRequest } from "next/server";

const tipos = { carro: "cars", moto: "motorcycles", caminhao: "trucks" } as const;

export async function GET(request: NextRequest) {
  const parametros = request.nextUrl.searchParams;
  const tipo = parametros.get("tipo");
  const marca = parametros.get("marca");
  const modelo = parametros.get("modelo");
  const ano = parametros.get("ano");
  if (
    !tipo ||
    !Object.hasOwn(tipos, tipo) ||
    (marca !== null && !/^\d{1,8}$/.test(marca)) ||
    (modelo !== null && !/^\d{1,10}$/.test(modelo)) ||
    (ano !== null && !/^\d{4,5}-\d{1,2}$/.test(ano)) ||
    (modelo && !marca) ||
    (ano && !modelo)
  ) {
    return NextResponse.json({ erro: "Consulta FIPE inválida." }, { status: 400 });
  }
  const segmento = tipos[tipo as keyof typeof tipos];
  const caminho = [
    segmento,
    "brands",
    marca,
    modelo ? "models" : null,
    modelo,
    ano ? "years" : null,
    ano,
    ...(!marca ? [] : !modelo ? ["models"] : !ano ? ["years"] : []),
  ]
    .filter(Boolean)
    .join("/");
  try {
    const resposta = await fetch(`https://fipe.parallelum.com.br/api/v2/${caminho}`, {
      signal: AbortSignal.timeout(12000),
      next: { revalidate: 3600 },
    });
    if (!resposta.ok) {
      return NextResponse.json(
        {
          erro:
            resposta.status === 429
              ? "Limite de consultas FIPE atingido. Informe os dados manualmente."
              : "Consulta FIPE indisponível. Informe os dados manualmente.",
        },
        { status: resposta.status === 429 ? 429 : 503 },
      );
    }
    return NextResponse.json(await resposta.json());
  } catch {
    return NextResponse.json(
      { erro: "Consulta FIPE indisponível. Informe os dados manualmente." },
      { status: 503 },
    );
  }
}
