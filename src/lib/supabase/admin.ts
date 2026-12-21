import { createClient } from "./server";
import { createClient as createServiceClient } from "@supabase/supabase-js";

export function criarClienteServico() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SECRET_KEY;
  if (!url || !chave) throw new Error("Supabase não configurado.");
  return createServiceClient(url, chave, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function obterAdministrador() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (error || typeof id !== "string") return null;
  const { data: perfil, error: perfilErro } = await supabase
    .from("profiles")
    .select("papel, ativo")
    .eq("id", id)
    .maybeSingle();
  if (perfilErro || !perfil?.ativo || perfil.papel !== "admin") return null;
  return { supabase, id };
}
