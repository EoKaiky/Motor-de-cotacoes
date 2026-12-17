import type { EntradaCotacao, ResultadoCotacao } from "./tipos.ts";

export type MetadadosGravacao = { numero: string; emitida_em: string; cotada_por: string };

function congelarRecursivamente<T>(valor: T): T {
  if (valor && typeof valor === "object" && !Object.isFrozen(valor)) {
    Object.freeze(valor);
    Object.values(valor as Record<string, unknown>).forEach(congelarRecursivamente);
  }
  return valor;
}

/** Produces an immutable payload to persist; the caller supplies sequence and identity. */
export function criarRetratoCotacao(
  entrada: EntradaCotacao,
  resultado: ResultadoCotacao,
  metadados: MetadadosGravacao,
) {
  return congelarRecursivamente({
    ...metadados,
    ...entrada,
    resultado: structuredClone(resultado),
  });
}
