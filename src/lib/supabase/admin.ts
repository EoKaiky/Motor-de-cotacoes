import { createClient } from "./server";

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
