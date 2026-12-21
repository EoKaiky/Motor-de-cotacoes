import { obterCatalogo } from "@/lib/catalogo/obter-catalogo";
import { calcularCotacao } from "@/lib/motor-cotacao";
import { ehEntradaCotacao } from "@/lib/cotacao/validar-entrada";

export async function POST(request: Request) {
  let entrada: unknown;
  try {
    entrada = await request.json();
  } catch {
    return Response.json({ erro: "Corpo da requisição inválido." }, { status: 400 });
  }
  if (!ehEntradaCotacao(entrada)) {
    return Response.json({ erro: "Informe os dados da cotação." }, { status: 400 });
  }

  try {
    const catalogo = await obterCatalogo();
    const resultado = calcularCotacao(catalogo, entrada);
    return Response.json(resultado);
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "O catálogo não pôde ser carregado.";
    return Response.json({ erro: mensagem }, { status: 503 });
  }
}
