import { NextResponse } from "next/server";
import { criarClienteServico, obterAdministrador } from "@/lib/supabase/admin";
import { novoUsuario, perfilEditavel } from "@/lib/supabase/usuarios";

export async function POST(request: Request) {
  if (!(await obterAdministrador()))
    return NextResponse.json({ erro: "Acesso restrito." }, { status: 403 });
  const corpo = novoUsuario.safeParse(await request.json().catch(() => null));
  if (!corpo.success)
    return NextResponse.json(
      { erro: "Confira os dados e use uma senha de pelo menos 12 caracteres." },
      { status: 400 },
    );
  const { email, senha, ...perfil } = corpo.data;
  try {
    const servico = criarClienteServico();
    const { data, error } = await servico.auth.admin.createUser({
      email,
      password: senha,
      email_confirm: true,
      user_metadata: { name: perfil.nome },
    });
    if (error || !data.user)
      return NextResponse.json(
        { erro: "Não foi possível criar a conta. Verifique se o e-mail já está cadastrado." },
        { status: 409 },
      );
    const { error: perfilErro } = await servico
      .from("profiles")
      .update(perfil)
      .eq("id", data.user.id);
    if (perfilErro) {
      await servico.auth.admin.deleteUser(data.user.id);
      throw perfilErro;
    }
    return NextResponse.json({ id: data.user.id, email, ...perfil }, { status: 201 });
  } catch {
    return NextResponse.json({ erro: "Não foi possível criar a conta." }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  const admin = await obterAdministrador();
  if (!admin) return NextResponse.json({ erro: "Acesso restrito." }, { status: 403 });
  const corpo = await request.json().catch(() => null);
  const perfil = perfilEditavel.safeParse(corpo?.perfil);
  if (
    !perfil.success ||
    typeof corpo?.id !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(corpo.id)
  )
    return NextResponse.json({ erro: "Perfil inválido." }, { status: 400 });
  if (corpo.id === admin.id && (!perfil.data.ativo || perfil.data.papel !== "admin"))
    return NextResponse.json(
      { erro: "Você não pode desativar ou alterar o próprio papel de administrador." },
      { status: 400 },
    );
  try {
    const { data, error } = await criarClienteServico()
      .from("profiles")
      .update(perfil.data)
      .eq("id", corpo.id)
      .select("id")
      .maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ erro: "Usuário não encontrado." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ erro: "Não foi possível atualizar o perfil." }, { status: 503 });
  }
}
