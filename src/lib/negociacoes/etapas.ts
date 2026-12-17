export const etapasNegociacao = [
  { valor: "novo_lead", rotulo: "Novo lead" },
  { valor: "cotacao", rotulo: "Cotação" },
  { valor: "em_negociacao", rotulo: "Em negociação" },
  { valor: "venda", rotulo: "Venda" },
  { valor: "perdida", rotulo: "Perdida" },
] as const;

export type EtapaNegociacao = (typeof etapasNegociacao)[number]["valor"];

export function ehEtapaNegociacao(valor: unknown): valor is EtapaNegociacao {
  return etapasNegociacao.some((etapa) => etapa.valor === valor);
}
