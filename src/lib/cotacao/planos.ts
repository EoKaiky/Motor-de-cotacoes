import { erro } from "./erros.ts";
import type {
  Catalogo,
  EntradaCotacao,
  Erro,
  Faixa,
  PlanoCotado,
  Regional,
  Tabela,
} from "./tipos.ts";
import { arredondarDivisaoMeioAcima, nomeServico } from "./utilitarios.ts";

type ResultadoPlanos = { planos: PlanoCotado[] } | Erro;

export function calcularPlanos(
  catalogo: Catalogo,
  entrada: EntradaCotacao,
  regional: Regional,
  tabela: Tabela,
  faixa: Faixa,
): ResultadoPlanos {
  const planos = catalogo.planos
    .filter(
      (plano) =>
        plano.regionais.includes(regional.id) &&
        faixa.mensalidades[plano.id] !== undefined &&
        plano.composicao[regional.id],
    )
    .sort((a, b) => a.ordem - b.ordem);
  if (!planos.length)
    return erro("sem_plano_na_faixa", "Nenhum plano tem preço disponível nesta faixa.");
  if (entrada.plano && !planos.some((plano) => plano.id === entrada.plano)) {
    return erro(
      "plano_indisponivel",
      "O plano escolhido não está disponível para este veículo e regional.",
    );
  }

  const cotados: PlanoCotado[] = [];
  for (const plano of planos) {
    const composicao = plano.composicao[regional.id];
    const idsOferecidos = new Set(composicao.adicionais.map((item) => item.adicional));
    const idsMarcados = [...new Set(entrada.adicionais?.[plano.id] ?? [])].filter((id) =>
      idsOferecidos.has(id),
    );
    const selecionados = new Set(idsMarcados);
    const possuiConflito = idsMarcados.some((id) => {
      const adicional = catalogo.adicionais.find((item) => item.id === id);
      return (adicional?.conflita_com ?? []).some((conflito) => selecionados.has(conflito));
    });
    if (possuiConflito) {
      return erro(
        "adicionais_conflitantes",
        "Foram marcados adicionais que não podem ser combinados no mesmo plano.",
      );
    }

    const adicionais = composicao.adicionais.map((item) => ({
      id: item.adicional,
      nome:
        catalogo.adicionais.find((adicional) => adicional.id === item.adicional)?.nome ??
        item.adicional,
      preco_centavos: item.preco_centavos,
      marcado: selecionados.has(item.adicional),
    }));
    const adicionaisCentavos = adicionais.reduce(
      (soma, item) => soma + (item.marcado ? item.preco_centavos : 0),
      0,
    );
    const mensalidadeOriginal = faixa.mensalidades[plano.id];
    const cupomPct = entrada.cupom_pct ?? 0;
    const mensalidadeFinal = arredondarDivisaoMeioAcima(
      (mensalidadeOriginal + adicionaisCentavos) * (100 - cupomPct),
      100,
    );
    const adesaoOriginal = faixa.adesao_centavos ?? tabela.adesao_padrao_centavos;

    cotados.push({
      plano: plano.id,
      nome: plano.nome,
      descricao: plano.descricao,
      selecionado: entrada.plano === plano.id,
      servicos: composicao.servicos.map((item) => nomeServico(catalogo, item)),
      adicionais,
      adicionais_marcados: idsMarcados.sort(),
      mensalidade_original_centavos: mensalidadeOriginal,
      adicionais_centavos: adicionaisCentavos,
      cupom_pct: cupomPct,
      mensalidade_final_centavos: mensalidadeFinal,
      adesao_original_centavos: adesaoOriginal,
      adesao_final_centavos: entrada.adesoes?.[plano.id] ?? adesaoOriginal,
    });
  }
  return { planos: cotados };
}
