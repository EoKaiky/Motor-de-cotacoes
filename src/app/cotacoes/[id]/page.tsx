import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ResultadoCotacao } from "@/lib/motor-cotacao";
import CompartilharProposta from "../compartilhar-proposta";

type Retrato = {
  numero: string;
  emitida_em: string;
  cotada_por: { nome: string };
  cliente: { nome: string; celular: string; email: string | null };
  veiculo: { placa: string; marca: string; modelo: string; uf: string };
  resultado: ResultadoCotacao;
};
function moeda(valor: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor / 100);
}

export default async function CotacaoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cotacoes")
    .select("retrato, token_publico, valida_ate")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Não foi possível carregar a cotação.");
  if (!data) notFound();
  const retrato = data.retrato as Retrato;
  const resultado = retrato.resultado;
  const hoje = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(
    new Date(),
  );
  return (
    <main className="page-wrap">
      <header className="topbar">
        <Link className="wordmark" href="/">
          Liga <span>Proteção</span>
        </Link>
        <Link className="quiet-link" href="/cotacoes">
          Voltar ao histórico
        </Link>
      </header>
      <section className="page-heading">
        <p className="eyebrow">COTAÇÃO {retrato.numero}</p>
        <h1>{retrato.cliente.nome}</h1>
        <p>
          {retrato.veiculo.marca} {retrato.veiculo.modelo} · {retrato.veiculo.placa} ·{" "}
          {retrato.veiculo.uf}
        </p>
      </section>
      <section className="result-card">
        <p>Vendedor {retrato.cotada_por.nome}</p>
        <p>Celular {retrato.cliente.celular}</p>
        {retrato.cliente.email && <p>E-mail {retrato.cliente.email}</p>}
        {data.valida_ate && data.valida_ate >= hoje && (
          <CompartilharProposta
            caminho={`/proposta/${data.token_publico}`}
            celular={retrato.cliente.celular}
          />
        )}
      </section>
      {resultado.status === "fora_da_tabela" && (
        <section className="result-card alert-card">
          <h2>Fora da tabela</h2>
          <p>{resultado.mensagem}</p>
        </section>
      )}
      {resultado.status === "ok" && (
        <>
          <section className="result-card summary-card">
            <p>
              {resultado.regional} · {resultado.tabela} · {resultado.categoria}
            </p>
            <p>Participação {moeda(resultado.participacao.valor_centavos)}</p>
          </section>
          <section className="plans-grid">
            {resultado.planos.map((plano) => (
              <article className="plan-card" key={plano.plano}>
                <p className="eyebrow">{plano.selecionado ? "PLANO ESCOLHIDO" : "PLANO"}</p>
                <h2>{plano.nome}</h2>
                <p>Mensalidade {moeda(plano.mensalidade_final_centavos)}</p>
                <p>Adesão {moeda(plano.adesao_final_centavos)}</p>
                <p className="price-note">
                  Tabela {moeda(plano.mensalidade_original_centavos)} · cupom {plano.cupom_pct}%
                </p>
                <ul className="service-list">
                  {plano.adicionais
                    .filter((a) => a.marcado)
                    .map((a) => (
                      <li key={a.id}>
                        {a.nome} · {moeda(a.preco_centavos)}
                      </li>
                    ))}
                </ul>
              </article>
            ))}
          </section>
        </>
      )}
    </main>
  );
}
