import { createClient } from "@/lib/supabase/server";
import type { CotacaoCalculada } from "@/lib/motor-cotacao";

type Proposta = {
  numero: string;
  valida_ate: string;
  cliente_nome: string;
  veiculo: {
    placa: string;
    tipo: string;
    marca: string;
    modelo: string;
    ano_modelo: number | null;
  };
  resultado: CotacaoCalculada;
  vendedor: { nome: string; telefone: string | null };
};

function moeda(centavos: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    centavos / 100,
  );
}

export default async function PropostaPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let proposta: Proposta | null = null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.rpc("obter_proposta_publica", { p_token: token });
    proposta = (data as Proposta | null) ?? null;
  } catch {
    proposta = null;
  }

  if (!proposta) {
    return (
      <main className="proposal-page">
        <section className="result-card alert-card">
          <p className="eyebrow">PROPOSTA INDISPONÍVEL</p>
          <h1>Este link não está disponível</h1>
          <p>Ele pode ter expirado ou estar incorreto. Peça ao vendedor uma nova cotação.</p>
        </section>
      </main>
    );
  }

  const telefoneLimpo = proposta.vendedor.telefone?.replace(/\D/g, "");
  const telefone =
    telefoneLimpo && [10, 11].includes(telefoneLimpo.length) ? `55${telefoneLimpo}` : telefoneLimpo;
  return (
    <main className="proposal-page">
      <header className="proposal-heading">
        <p className="eyebrow">LIGA PROTEÇÃO · PROPOSTA {proposta.numero}</p>
        <h1>Olá, {proposta.cliente_nome}</h1>
        <p>
          {proposta.veiculo.marca} {proposta.veiculo.modelo} {proposta.veiculo.ano_modelo ?? ""} ·
          placa {proposta.veiculo.placa}
        </p>
      </header>
      <section className="plans-grid">
        {proposta.resultado.planos.map((plano) => (
          <article
            className={`plan-card${plano.plano === proposta.resultado.plano_escolhido ? " selected-plan" : ""}`}
            key={plano.plano}
          >
            {plano.plano === proposta.resultado.plano_escolhido && (
              <span className="selected-label">PLANO ESCOLHIDO</span>
            )}
            <p className="eyebrow">{plano.nome}</p>
            <p className="price">
              {moeda(plano.mensalidade_final_centavos)}
              <span>/mês</span>
            </p>
            <p className="price-note">Adesão: {moeda(plano.adesao_final_centavos)}</p>
            {plano.adicionais.some((item) => item.marcado) && (
              <>
                <h3>Adicionais contratados</h3>
                <ul className="service-list">
                  {plano.adicionais
                    .filter((item) => item.marcado)
                    .map((item) => (
                      <li key={item.id}>
                        {item.nome} · {moeda(item.preco_centavos)}
                      </li>
                    ))}
                </ul>
              </>
            )}
            {plano.cupom_pct > 0 && (
              <p className="price-note">
                Mensalidade de tabela {moeda(plano.mensalidade_original_centavos)} · desconto de{" "}
                {plano.cupom_pct}% sobre a mensalidade com adicionais.
              </p>
            )}
            <h3>Serviços incluídos</h3>
            <ul className="service-list">
              {plano.servicos.map((servico, index) => (
                <li key={`${plano.plano}-${index}`}>{servico}</li>
              ))}
            </ul>
          </article>
        ))}
      </section>
      <section className="result-card summary-card">
        <div>
          <p className="eyebrow">PARTICIPAÇÃO</p>
          <h2>{moeda(proposta.resultado.participacao.valor_centavos)}</h2>
        </div>
        <div>
          <p className="eyebrow">VÁLIDA ATÉ</p>
          <h2>
            {new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "UTC" }).format(
              new Date(`${proposta.valida_ate}T00:00:00Z`),
            )}
          </h2>
        </div>
      </section>
      {proposta.resultado.cobra_rastreador && (
        <p className="workbench-note">Esta cotação exige rastreador.</p>
      )}
      <footer className="proposal-footer">
        <p>Atendimento com {proposta.vendedor.nome}</p>
        {telefone && (
          <a
            className="primary-button"
            href={`https://wa.me/${telefone}`}
            target="_blank"
            rel="noreferrer"
          >
            Falar com o vendedor
          </a>
        )}
        <p>Liga Proteção</p>
      </footer>
    </main>
  );
}
