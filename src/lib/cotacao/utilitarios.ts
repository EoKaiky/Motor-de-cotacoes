import type { Catalogo } from "./tipos.ts";

export function arredondarDivisaoMeioAcima(numerador: number, denominador: number): number {
  return Math.floor(numerador / denominador + 0.5);
}

export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

export function dataIsoValida(data: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return false;
  const valor = new Date(`${data}T00:00:00.000Z`);
  return !Number.isNaN(valor.valueOf()) && valor.toISOString().slice(0, 10) === data;
}

export function adicionarDias(data: string, dias: number): string {
  const resultado = new Date(`${data}T00:00:00.000Z`);
  resultado.setUTCDate(resultado.getUTCDate() + dias);
  return resultado.toISOString().slice(0, 10);
}

export function nomeServico(
  catalogo: Catalogo,
  item: { servico: string; detalhe?: string },
): string {
  const nome =
    catalogo.servicos.find((servico) => servico.id === item.servico)?.nome ?? item.servico;
  return item.detalhe ? `${nome} — ${item.detalhe}` : nome;
}
