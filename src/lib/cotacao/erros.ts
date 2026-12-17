import type { Erro, ErroCodigo } from "./tipos.ts";

export function erro(codigo: ErroCodigo, mensagem: string): Erro {
  return { status: "erro", codigo, mensagem };
}
