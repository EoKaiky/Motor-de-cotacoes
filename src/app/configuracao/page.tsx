import Link from "next/link";
import { notFound } from "next/navigation";
import { obterAdministrador } from "@/lib/supabase/admin";
import { secoesEditaveis, type ConfiguracaoCatalogo } from "@/lib/catalogo/validar-configuracao";
import type { Catalogo } from "@/lib/motor-cotacao";
import EditorConfiguracao from "./editor-configuracao";

export const dynamic = "force-dynamic";

export default async function ConfiguracaoPage() {
  const admin = await obterAdministrador();
  if (!admin) notFound();
  const { data, error } = await admin.supabase
    .from("catalogo_motor")
    .select("dados, atualizado_em")
    .eq("id", true)
    .single();
  if (error) throw new Error("Não foi possível carregar o catálogo.");
  const catalogo = data.dados as Catalogo;
  const configuracao = Object.fromEntries(
    secoesEditaveis.map((secao) => [secao, catalogo[secao]]),
  ) as ConfiguracaoCatalogo;
  return (
    <main className="page-wrap">
      <header className="topbar">
        <Link className="wordmark" href="/">
          Liga <span>Proteção</span>
        </Link>
        <Link className="quiet-link" href="/">
          Voltar ao início
        </Link>
      </header>
      <section className="page-heading">
        <p className="eyebrow">ADMINISTRAÇÃO</p>
        <h1>Configuração do catálogo</h1>
        <p>Edite regionais, bases, serviços, adicionais, planos e tabelas de preços.</p>
      </section>
      <p>
        <Link className="secondary-button" href="/configuracao/usuarios">
          Gerenciar usuários
        </Link>
      </p>
      <EditorConfiguracao inicial={configuracao} atualizadoEm={data.atualizado_em} />
    </main>
  );
}
