import Link from "next/link";
import { QuadroNegociacoes, type NegociacaoQuadro } from "@/app/funil/quadro-negociacoes";
import { createClient } from "@/lib/supabase/server";
import { obterAdministrador } from "@/lib/supabase/admin";

export default async function Inicio() {
  let negociacoes: NegociacaoQuadro[] = [];
  let erroCarregamento = false;
  let abertas = 0;
  let propostas = 0;
  let vendas = 0;
  let administrador = false;
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    try {
      administrador = Boolean(await obterAdministrador());
      const supabase = await createClient();
      const [quadro, totalAbertas, totalPropostas, totalVendas] = await Promise.all([
        supabase
          .from("negociacoes")
          .select(
            "id, etapa, cliente_nome, cliente_celular, veiculo_placa, veiculo_marca, veiculo_modelo, veiculo_ano_modelo, veiculo_uf, atualizada_em, cotacoes(numero, token_publico, valida_ate, emitida_em)",
          )
          .order("atualizada_em", { ascending: false })
          .limit(100),
        supabase
          .from("negociacoes")
          .select("id", { count: "exact", head: true })
          .in("etapa", ["novo_lead", "cotacao", "em_negociacao"]),
        supabase
          .from("cotacoes")
          .select("id", { count: "exact", head: true })
          .not("valida_ate", "is", null),
        supabase
          .from("negociacoes")
          .select("id", { count: "exact", head: true })
          .eq("etapa", "venda"),
      ]);
      const erro = quadro.error ?? totalAbertas.error ?? totalPropostas.error ?? totalVendas.error;
      if (erro) throw erro;
      negociacoes = (quadro.data ?? []) as unknown as NegociacaoQuadro[];
      abertas = totalAbertas.count ?? 0;
      propostas = totalPropostas.count ?? 0;
      vendas = totalVendas.count ?? 0;
    } catch {
      erroCarregamento = true;
    }
  }

  return (
    <main className="dashboard-wrap">
      <aside className="sidebar">
        <Link className="wordmark" href="/">
          Liga <span>Proteção</span>
        </Link>
        <p className="nav-label">OPERAÇÃO</p>
        <Link className="nav-item active" href="/">
          Visão geral
        </Link>
        <Link className="nav-item" href="#pipeline-title">
          Funil
        </Link>
        <Link className="nav-item" href="/cotador">
          Nova cotação
        </Link>
        <Link className="nav-item" href="/cotacoes">
          Histórico de cotações
        </Link>
        {administrador && (
          <Link className="nav-item" href="/configuracao">
            Configuração
          </Link>
        )}
        <div className="sidebar-footer">
          Painel comercial
          <br />
          <span>
            {process.env.NEXT_PUBLIC_SUPABASE_URL
              ? "Acesso autenticado"
              : "Ambiente de desenvolvimento"}
          </span>
        </div>
      </aside>
      <section className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <p className="eyebrow">PAINEL COMERCIAL</p>
            <h1>Visão geral</h1>
          </div>
          <div className="dashboard-actions">
            {process.env.NEXT_PUBLIC_SUPABASE_URL && (
              <form action="/auth/sair" method="post">
                <button className="quiet-button" type="submit">
                  Sair
                </button>
              </form>
            )}
            <Link className="primary-link" href="/cotador">
              + Nova cotação
            </Link>
          </div>
        </header>
        <div className="stats-grid">
          <article className="stat-card">
            <span>Negociações abertas</span>
            <strong>{abertas}</strong>
            <small>em atendimento no funil</small>
          </article>
          <article className="stat-card">
            <span>Propostas emitidas</span>
            <strong>{propostas}</strong>
            <small>no histórico disponível</small>
          </article>
          <article className="stat-card">
            <span>Vendas</span>
            <strong>{vendas}</strong>
            <small>marcadas como concluídas</small>
          </article>
        </div>
        <section className="start-card">
          <div>
            <p className="eyebrow">COTAÇÃO DE PROTEÇÃO VEICULAR</p>
            <h2>Comece pelo cliente e pelo veículo.</h2>
            <p>
              O motor escolhe a tabela pela data e pela regional, identifica a categoria e calcula
              os planos disponíveis com os valores oficiais.
            </p>
            <Link className="primary-link" href="/cotador">
              Abrir cotador <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="start-illustration" aria-hidden="true">
            <span>R$</span>
            <i>✓</i>
          </div>
        </section>
        {erroCarregamento && (
          <p className="form-alert" role="alert">
            Não foi possível carregar as negociações. Confira a conexão e as permissões do Supabase.
          </p>
        )}
        {!process.env.NEXT_PUBLIC_SUPABASE_URL && (
          <p className="workbench-note">
            Configure o Supabase para acompanhar negociações salvas no funil.
          </p>
        )}
        <QuadroNegociacoes negociacoesIniciais={negociacoes} />
      </section>
    </main>
  );
}
