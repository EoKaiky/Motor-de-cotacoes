import Link from "next/link";
import { QuadroNegociacoes, type NegociacaoQuadro } from "@/app/funil/quadro-negociacoes";
import { createClient } from "@/lib/supabase/server";

export default async function Inicio() {
  let negociacoes: NegociacaoQuadro[] = [];
  let erroCarregamento = false;
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("negociacoes")
        .select(
          "id, etapa, cliente_nome, cliente_celular, veiculo_placa, veiculo_marca, veiculo_modelo, veiculo_ano_modelo, veiculo_uf, atualizada_em, cotacoes(numero, token_publico, valida_ate, emitida_em)",
        )
        .order("atualizada_em", { ascending: false })
        .limit(100);
      if (error) throw error;
      negociacoes = (data ?? []) as unknown as NegociacaoQuadro[];
    } catch {
      erroCarregamento = true;
    }
  }
  const abertas = negociacoes.filter((item) => !["venda", "perdida"].includes(item.etapa)).length;
  const propostas = negociacoes.reduce(
    (total, item) => total + item.cotacoes.filter((cotacao) => cotacao.valida_ate !== null).length,
    0,
  );
  const vendas = negociacoes.filter((item) => item.etapa === "venda").length;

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
        <div className="sidebar-footer">
          Painel comercial
          <br />
          <span>Ambiente de desenvolvimento</span>
        </div>
      </aside>
      <section className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <p className="eyebrow">PAINEL COMERCIAL</p>
            <h1>Visão geral</h1>
          </div>
          <div className="dashboard-actions">
            <form action="/auth/sair" method="post">
              <button className="quiet-button" type="submit">
                Sair
              </button>
            </form>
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
            <small>nas negociações recentes</small>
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
