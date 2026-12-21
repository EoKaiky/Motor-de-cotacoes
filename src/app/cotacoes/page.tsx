import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

type Linha = {
  id: string;
  numero: number;
  emitida_em: string;
  valida_ate: string | null;
  negociacoes: { cliente_nome: string; veiculo_placa: string } | null;
};
const porPagina = 20;

export default async function HistoricoPage({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string }>;
}) {
  const { pagina } = await searchParams;
  const numeroPagina = Math.max(1, Math.min(100_000, Number.parseInt(pagina ?? "1", 10) || 1));
  const inicio = (numeroPagina - 1) * porPagina;
  const supabase = await createClient();
  const { data, error, count } = await supabase
    .from("cotacoes")
    .select("id, numero, emitida_em, valida_ate, negociacoes(cliente_nome, veiculo_placa)", {
      count: "exact",
    })
    .order("emitida_em", { ascending: false })
    .range(inicio, inicio + porPagina - 1);
  if (error) throw new Error("Não foi possível carregar o histórico.");
  const linhas = (data ?? []) as unknown as Linha[];
  const dataHora = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeZone: "America/Sao_Paulo",
  });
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
        <p className="eyebrow">COMERCIAL</p>
        <h1>Histórico de cotações</h1>
        <p>Consulte os registros imutáveis das suas negociações.</p>
      </section>
      <section className="config-editor">
        {linhas.length === 0 && <p>Nenhuma cotação nesta página.</p>}
        {linhas.map((linha) => (
          <article className="result-card" key={linha.id}>
            <p className="eyebrow">COTAÇÃO {String(linha.numero).padStart(6, "0")}</p>
            <h2>{linha.negociacoes?.cliente_nome ?? "Negociação"}</h2>
            <p>
              {linha.negociacoes?.veiculo_placa} · {dataHora.format(new Date(linha.emitida_em))} ·{" "}
              {linha.valida_ate ? "Com proposta" : "Fora da tabela"}
            </p>
            <Link className="quiet-link" href={`/cotacoes/${linha.id}`}>
              Consultar registro →
            </Link>
          </article>
        ))}
        <nav className="dashboard-actions" aria-label="Paginação do histórico">
          {numeroPagina > 1 && (
            <Link className="secondary-button" href={`/cotacoes?pagina=${numeroPagina - 1}`}>
              Anterior
            </Link>
          )}
          <span>Página {numeroPagina}</span>
          {inicio + porPagina < (count ?? 0) && (
            <Link className="secondary-button" href={`/cotacoes?pagina=${numeroPagina + 1}`}>
              Próxima
            </Link>
          )}
        </nav>
      </section>
    </main>
  );
}
