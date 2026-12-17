import { erro } from "./erros.ts";
import { calcularPlanos } from "./planos.ts";
import { resolverRegionalETabela } from "./regiao-tabela.ts";
import { resolverVeiculoEFaixa } from "./veiculo.ts";
import type { Catalogo, CotacaoCalculada, EntradaCotacao, ResultadoCotacao } from "./tipos.ts";
import { adicionarDias, arredondarDivisaoMeioAcima, dataIsoValida } from "./utilitarios.ts";

export function calcularCotacao(catalogo: Catalogo, entrada: EntradaCotacao): ResultadoCotacao {
  if (
    !dataIsoValida(entrada.data) ||
    !Number.isInteger(entrada.valor_fipe_centavos) ||
    entrada.valor_fipe_centavos < 0
  ) {
    return erro("entrada_invalida", "Informe uma data válida e o valor FIPE em centavos inteiros.");
  }
  if (entrada.cupom_pct !== undefined && ![5, 10, 15].includes(entrada.cupom_pct)) {
    return erro("entrada_invalida", "O cupom deve ser de 5%, 10% ou 15%.");
  }
  if (Object.values(entrada.adesoes ?? {}).some((valor) => !Number.isInteger(valor) || valor < 0)) {
    return erro(
      "entrada_invalida",
      "A adesão combinada deve ser um valor em centavos igual ou maior que zero.",
    );
  }

  const contexto = resolverRegionalETabela(catalogo, entrada);
  if ("status" in contexto) return contexto;
  const { regional, tabela } = contexto;

  const resolucao = resolverVeiculoEFaixa(catalogo, tabela, entrada);
  if ("fora" in resolucao) return resolucao.fora;

  const resultadoPlanos = calcularPlanos(catalogo, entrada, regional, tabela, resolucao.faixa);
  if ("status" in resultadoPlanos) return resultadoPlanos;
  const planos = resultadoPlanos.planos;

  const participacaoBps =
    resolucao.faixa.participacao.tipo === "percentual"
      ? (resolucao.faixa.participacao.bps ?? 0)
      : null;
  const participacaoCentavos =
    resolucao.faixa.participacao.tipo === "fixa"
      ? (resolucao.faixa.participacao.centavos ?? 0)
      : arredondarDivisaoMeioAcima(entrada.valor_fipe_centavos * (participacaoBps ?? 0), 10_000);
  const escolhido = planos.find((plano) => plano.selecionado);
  const adesaoPadrao = resolucao.faixa.adesao_centavos ?? tabela.adesao_padrao_centavos;

  const resultado: CotacaoCalculada = {
    status: "ok",
    data: entrada.data,
    valida_ate: adicionarDias(entrada.data, 7),
    regional: regional.id,
    tabela: tabela.id,
    faixa: [resolucao.faixa.fipe_de_centavos, resolucao.faixa.fipe_ate_centavos],
    categoria: resolucao.categoria.id,
    veiculo: {
      tipo: entrada.tipo,
      marca: entrada.marca ?? "",
      modelo: entrada.modelo ?? "",
      ...(entrada.ano_modelo !== undefined ? { ano_modelo: entrada.ano_modelo } : {}),
      uf: entrada.uf?.trim().toUpperCase() ?? "",
      valor_fipe_centavos: entrada.valor_fipe_centavos,
    },
    participacao: {
      tipo: resolucao.faixa.participacao.tipo,
      bps: participacaoBps,
      valor_centavos: participacaoCentavos,
    },
    cobra_rastreador: resolucao.faixa.cobra_rastreador,
    plano_escolhido: entrada.plano ?? null,
    adesao_original_centavos: escolhido?.adesao_original_centavos ?? adesaoPadrao,
    adesao_final_centavos: escolhido?.adesao_final_centavos ?? adesaoPadrao,
    cupom_pct: entrada.cupom_pct ?? 0,
    planos,
  };
  return resultado;
}
