import { z } from "zod";
import { criarClienteServico } from "./admin";

export const perfilEditavel = z.object({
  nome: z.string().trim().min(2).max(120),
  telefone: z.string().trim().max(30).nullable(),
  papel: z.enum(["admin", "vendedor"]),
  ativo: z.boolean(),
});
export const novoUsuario = perfilEditavel.extend({
  email: z.email().max(254),
  senha: z.string().min(12).max(128),
});
export type PerfilEditavel = z.infer<typeof perfilEditavel>;
export type UsuarioEquipe = PerfilEditavel & { id: string; email: string };

export async function listarUsuarios(): Promise<UsuarioEquipe[]> {
  const servico = criarClienteServico();
  const { data: perfis, error } = await servico
    .from("profiles")
    .select("id, nome, telefone, papel, ativo")
    .order("nome");
  if (error) throw error;
  const emails = new Map<string, string>();
  for (let page = 1; ; page++) {
    const { data, error: authErro } = await servico.auth.admin.listUsers({ page, perPage: 100 });
    if (authErro) throw authErro;
    for (const usuario of data.users) emails.set(usuario.id, usuario.email ?? "");
    if (data.users.length < 100) break;
  }
  return (perfis ?? []).map((perfil) => ({
    ...perfil,
    email: emails.get(perfil.id) ?? "",
  })) as UsuarioEquipe[];
}
