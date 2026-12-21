import type { EntradaCotacao } from "./tipos.ts";
import { dataIsoValida } from "./utilitarios.ts";

function objeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function texto(valor: unknown, limite: number): valor is string {
  return typeof valor === "string" && valor.trim().length > 0 && valor.length <= limite;
}

function centavos(valor: unknown): valor is number {
  return Number.isSafeInteger(valor) && Number(valor) >= 0 && Number(valor) <= 2_147_483_647;
}

export function ehEntradaCotacao(valor: unknown): valor is EntradaCotacao {
  if (!objeto(valor)) return false;
  const campos = new Set([
    "data",
    "base",
    "uf",
    "tipo",
    "marca",
    "modelo",
    "ano_modelo",
    "valor_fipe_centavos",
    "plano",
    "adicionais",
    "adesoes",
    "cupom_pct",
  ]);
  if (Object.keys(valor).some((chave) => !campos.has(chave))) return false;
  if (typeof valor.data !== "string" || !dataIsoValida(valor.data) || !texto(valor.base, 100))
    return false;
  if (typeof valor.tipo !== "string" || !["carro", "moto", "caminhao"].includes(valor.tipo))
    return false;
  if (!centavos(valor.valor_fipe_centavos)) return false;
  for (const chave of ["uf", "marca", "modelo", "plano"] as const) {
    if (valor[chave] !== undefined && !texto(valor[chave], chave === "modelo" ? 250 : 120))
      return false;
  }
  if (
    valor.ano_modelo !== undefined &&
    (!Number.isSafeInteger(valor.ano_modelo) ||
      Number(valor.ano_modelo) < 1000 ||
      Number(valor.ano_modelo) > 9999)
  )
    return false;
  if (valor.cupom_pct !== undefined && ![5, 10, 15].includes(valor.cupom_pct as number))
    return false;
  if (
    valor.adicionais !== undefined &&
    (!objeto(valor.adicionais) ||
      Object.entries(valor.adicionais).some(
        ([chave, itens]) =>
          !texto(chave, 100) ||
          !Array.isArray(itens) ||
          itens.length > 100 ||
          itens.some((item) => !texto(item, 100)),
      ))
  )
    return false;
  if (
    valor.adesoes !== undefined &&
    (!objeto(valor.adesoes) ||
      Object.entries(valor.adesoes).some(([chave, item]) => !texto(chave, 100) || !centavos(item)))
  )
    return false;
  return true;
}
