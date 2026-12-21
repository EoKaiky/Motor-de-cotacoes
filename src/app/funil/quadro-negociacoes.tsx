"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { etapasNegociacao, type EtapaNegociacao } from "@/lib/negociacoes/etapas";

export type NegociacaoQuadro = {
  id: string;
  etapa: EtapaNegociacao;
  cliente_nome: string;
  cliente_celular: string;
  veiculo_placa: string;
  veiculo_marca: string | null;
  veiculo_modelo: string | null;
  veiculo_ano_modelo: number | null;
  veiculo_uf: string;
  atualizada_em: string;
  cotacoes: {
    numero: number;
    token_publico: string;
    valida_ate: string | null;
    emitida_em: string;
  }[];
};

const dataHora = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" });

export function QuadroNegociacoes({
  negociacoesIniciais,
}: {
  negociacoesIniciais: NegociacaoQuadro[];
}) {
  const router = useRouter();
  const [negociacoes, setNegociacoes] = useState(negociacoesIniciais);
  const [atualizando, setAtualizando] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  async function mover(id: string, etapa: EtapaNegociacao) {
    setAtualizando(id);
    setErro(null);
    try {
      const resposta = await fetch(`/api/negociacoes/${id}/etapa`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ etapa }),
      });
      const corpo = (await resposta.json()) as { erro?: string; atualizada_em?: string };
      if (!resposta.ok) throw new Error(corpo.erro ?? "Não foi possível mover a negociação.");
      setNegociacoes((atuais) =>
        atuais.map((item) =>
          item.id === id
            ? { ...item, etapa, atualizada_em: corpo.atualizada_em ?? item.atualizada_em }
            : item,
        ),
      );
      router.refresh();
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível mover a negociação.");
    } finally {
      setAtualizando(null);
    }
  }

  return (
    <section className="pipeline-section" aria-labelledby="pipeline-title">
      <div className="pipeline-heading">
        <div>
          <p className="eyebrow">ACOMPANHAMENTO COMERCIAL</p>
          <h2 id="pipeline-title">Funil de negociações</h2>
          <p>Atualize a etapa conforme a conversa com o cliente avança.</p>
        </div>
      </div>
      {erro && (
        <p className="form-alert" role="alert">
          {erro}
        </p>
      )}
      {negociacoes.length === 0 ? (
        <div className="pipeline-empty">
          <strong>Seu funil começa com a primeira negociação.</strong>
          <span>Emita uma cotação para registrar o cliente e acompanhar os próximos passos.</span>
          <Link className="primary-link" href="/cotador">
            Nova cotação
          </Link>
        </div>
      ) : (
        <div className="pipeline-board">
          {etapasNegociacao.map((etapa) => {
            const itens = negociacoes.filter((item) => item.etapa === etapa.valor);
            return (
              <section className="pipeline-column" key={etapa.valor} aria-label={etapa.rotulo}>
                <header>
                  <h3>{etapa.rotulo}</h3>
                  <span>{itens.length}</span>
                </header>
                <div className="pipeline-cards">
                  {itens.map((item) => {
                    const cotacao = [...item.cotacoes].sort(
                      (a, b) => Date.parse(b.emitida_em) - Date.parse(a.emitida_em),
                    )[0];
                    const propostaAtiva =
                      cotacao?.valida_ate &&
                      cotacao.valida_ate >= new Date().toISOString().slice(0, 10);
                    const veiculo = [
                      item.veiculo_marca,
                      item.veiculo_modelo,
                      item.veiculo_ano_modelo,
                    ]
                      .filter(Boolean)
                      .join(" ");
                    return (
                      <article className="pipeline-card" key={item.id}>
                        <strong>{item.cliente_nome}</strong>
                        <span>{veiculo || "Veículo não identificado"}</span>
                        <small>
                          {item.veiculo_placa} · {item.veiculo_uf}
                        </small>
                        <small>Celular: {item.cliente_celular}</small>
                        {cotacao && propostaAtiva && (
                          <Link
                            className="quote-reference"
                            href={`/proposta/${cotacao.token_publico}`}
                          >
                            Proposta {String(cotacao.numero).padStart(6, "0")} · abrir →
                          </Link>
                        )}
                        {cotacao && !propostaAtiva && (
                          <small>
                            {cotacao.valida_ate
                              ? "Proposta expirada"
                              : "Cotação sem proposta pública"}
                          </small>
                        )}
                        <label>
                          <span>Mover para</span>
                          <select
                            aria-label={`Etapa de ${item.cliente_nome}`}
                            value={item.etapa}
                            disabled={atualizando === item.id}
                            onChange={(event) =>
                              void mover(item.id, event.target.value as EtapaNegociacao)
                            }
                          >
                            {etapasNegociacao.map((opcao) => (
                              <option key={opcao.valor} value={opcao.valor}>
                                {opcao.rotulo}
                              </option>
                            ))}
                          </select>
                        </label>
                        <small className="pipeline-date">
                          Atualizada em {dataHora.format(new Date(item.atualizada_em))}
                        </small>
                      </article>
                    );
                  })}
                  {itens.length === 0 && <p className="pipeline-vazio">Nenhuma negociação</p>}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </section>
  );
}
