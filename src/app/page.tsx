import Link from "next/link";
import dados from "../../dados.json";

export default function Inicio() {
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
            <h1>Vamos cotar?</h1>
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
            <span>Regionais cobertas</span>
            <strong>{dados.regionais.length}</strong>
            <small>configuradas nos dados do teste</small>
          </article>
          <article className="stat-card">
            <span>Bases de vendas</span>
            <strong>{dados.bases.length}</strong>
            <small>disponíveis para cotação</small>
          </article>
          <article className="stat-card">
            <span>Planos comerciais</span>
            <strong>{dados.planos.length}</strong>
            <small>com composição por regional</small>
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
        <p className="workbench-note">
          Esta versão de desenvolvimento calcula cotações com os dados oficiais. A gravação de
          negociações, proposta pública e configuração administrativa entram na próxima etapa.
        </p>
      </section>
    </main>
  );
}
