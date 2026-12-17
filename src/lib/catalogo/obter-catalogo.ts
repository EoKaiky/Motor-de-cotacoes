import dadosEmArquivo from "../../../dados.json";
import { createClient } from "@/lib/supabase/server";
import type { Catalogo } from "@/lib/motor-cotacao";

export async function obterCatalogo(): Promise<Catalogo> {
  const temConexao = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
  if (!temConexao && process.env.NODE_ENV !== "production") {
    return dadosEmArquivo as unknown as Catalogo;
  }
  if (!temConexao) throw new Error("O catálogo de preços exige uma conexão Supabase em produção.");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("catalogo_motor")
    .select("dados")
    .eq("id", true)
    .single();
  if (error) throw new Error(`Não foi possível carregar o catálogo: ${error.message}`);
  return data.dados as unknown as Catalogo;
}
