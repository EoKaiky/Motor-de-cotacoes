import Link from "next/link";
import { notFound } from "next/navigation";
import { obterAdministrador } from "@/lib/supabase/admin";
import { listarUsuarios } from "@/lib/supabase/usuarios";
import EditorUsuarios from "./editor-usuarios";

export const dynamic = "force-dynamic";
export default async function UsuariosPage() {
  const admin = await obterAdministrador();
  if (!admin) notFound();
  const usuarios = await listarUsuarios();
  return (
    <main className="page-wrap">
      <header className="topbar">
        <Link className="wordmark" href="/">
          Liga <span>Proteção</span>
        </Link>
        <Link className="quiet-link" href="/configuracao">
          Voltar à configuração
        </Link>
      </header>
      <section className="page-heading">
        <p className="eyebrow">ADMINISTRAÇÃO</p>
        <h1>Usuários</h1>
        <p>Cadastre a equipe e gerencie os perfis de acesso.</p>
      </section>
      <EditorUsuarios inicial={usuarios} usuarioAtual={admin.id} />
    </main>
  );
}
