"use client";

import { useState, type FormEvent } from "react";
import type { EntradaCotacao, ResultadoCotacao } from "@/lib/motor-cotacao";
import ConsultaFipe from "./consulta-fipe";
import CompartilharProposta from "@/app/cotacoes/compartilhar-proposta";

type Opcao = { id: string; nome: string };

function centavosDoCampo(valor: string): number | undefined {
  const limpo = valor.trim().replace(/\./g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(limpo)) return undefined;
  return Math.round(Number(limpo) * 100);
}

function moeda(centavos: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    centavos / 100,
  );
}

export default function CotadorForm({ bases, ufs }: { bases: Opcao[]; ufs: string[] }) {
  const [resultado, setResultado] = useState<ResultadoCotacao | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [aviso, setAviso] = useState("");
  const [data, setData] = useState(() => new Date().toISOString().slice(0, 10));
  const [base, setBase] = useState(bases[0]?.id ?? "");
  const [uf, setUf] = useState(ufs[0] ?? "");
  const [tipo, setTipo] = useState<EntradaCotacao["tipo"]>("carro");
  const [marca, setMarca] = useState("");
  const [modelo, setModelo] = useState("");
  const [ano, setAno] = useState("");
  const [fipe, setFipe] = useState("");
  const [plano, setPlano] = useState("");
  const [cupom, setCupom] = useState("");
  const [adesoes, setAdesoes] = useState<Record<string, string>>({});
  const [adicionais, setAdicionais] = useState<Record<string, string[]>>({});
  const [clienteNome, setClienteNome] = useState("");
  const [clienteCelular, setClienteCelular] = useState("");
  const [clienteEmail, setClienteEmail] = useState("");
  const [placa, setPlaca] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [registrado, setRegistrado] = useState(false);
  const [linkProposta, setLinkProposta] = useState("");
  const [assinaturaCalculada, setAssinaturaCalculada] = useState("");
  const assinaturaAtual = JSON.stringify({
    data,
    base,
    uf,
    tipo,
    marca,
    modelo,
    ano,
    fipe,
    plano,
    cupom,
    adesoes,
    adicionais,
  });
  const valoresAtualizados = assinaturaCalculada === assinaturaAtual;

  function montarEntrada(): EntradaCotacao | null {
    const valorFipe = centavosDoCampo(fipe);
    if (valorFipe === undefined) {
      setAviso("Informe o valor FIPE em reais, por exemplo 77.829,00.");
      return null;
    }
    const valoresAdesao: Record<string, number> = {};
    for (const [id, valor] of Object.entries(adesoes)) {
      if (!valor.trim()) continue;
      const centavos = centavosDoCampo(valor);
      if (centavos === undefined) {
        setAviso("Informe a adesão combinada em reais, com até duas casas decimais.");
        return null;
      }
      valoresAdesao[id] = centavos;
    }
    return {
      data,
      base,
      uf,
      tipo,
      ...(marca.trim() ? { marca: marca.trim() } : {}),
      ...(modelo.trim() ? { modelo: modelo.trim() } : {}),
      valor_fipe_centavos: valorFipe,
      ...(ano ? { ano_modelo: Number(ano) } : {}),
      ...(plano ? { plano } : {}),
      ...(cupom ? { cupom_pct: Number(cupom) } : {}),
      ...(Object.keys(adicionais).length ? { adicionais } : {}),
      ...(Object.keys(valoresAdesao).length ? { adesoes: valoresAdesao } : {}),
    };
  }

  async function cotar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAviso("");
    setLinkProposta("");
    setRegistrado(false);
    const payload = montarEntrada();
    if (!payload) return;
    setCarregando(true);
    try {
      const resposta = await fetch("/api/cotador", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const corpo = await resposta.json();
      if (!resposta.ok) throw new Error(corpo.erro ?? "Não foi possível calcular a cotação.");
      setResultado(corpo as ResultadoCotacao);
      setAssinaturaCalculada(assinaturaAtual);
    } catch (erro) {
      setAviso(erro instanceof Error ? erro.message : "Ocorreu um erro ao calcular a cotação.");
    } finally {
      setCarregando(false);
    }
  }

  async function gerarProposta() {
    if (!valoresAtualizados) {
      setAviso("Atualize os valores antes de registrar a negociação.");
      return;
    }
    setAviso("");
    setLinkProposta("");
    const entrada = montarEntrada();
    if (!entrada) return;
    if (!clienteNome.trim() || !clienteCelular.trim() || !placa.trim()) {
      setAviso("Informe nome, celular e placa do cliente para gerar a proposta.");
      return;
    }
    setSalvando(true);
    try {
      const resposta = await fetch("/api/negociacoes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cliente: { nome: clienteNome, celular: clienteCelular, email: clienteEmail },
          placa,
          entrada,
        }),
      });
      const corpo = await resposta.json();
      if (!resposta.ok) throw new Error(corpo.erro ?? "Não foi possível gerar a proposta.");
      setLinkProposta(typeof corpo.url === "string" ? corpo.url : "");
      setRegistrado(true);
      setAviso(
        corpo.url
          ? `Proposta ${corpo.numero as string} salva com sucesso.`
          : `Negociação ${corpo.numero as string} registrada sem proposta: veículo fora da tabela.`,
      );
    } catch (erro) {
      setAviso(erro instanceof Error ? erro.message : "Ocorreu um erro ao salvar a proposta.");
    } finally {
      setSalvando(false);
    }
  }

  function marcarAdicional(planoId: string, adicionalId: string, marcado: boolean) {
    setAdicionais((atuais) => {
      const doPlano = new Set(atuais[planoId] ?? []);
      if (marcado) doPlano.add(adicionalId);
      else doPlano.delete(adicionalId);
      return { ...atuais, [planoId]: [...doPlano] };
    });
  }

  return (
    <div className="quote-layout">
      <form className="form-card" onSubmit={cotar}>
        <fieldset>
          <legend>Dados do cliente</legend>
          <div className="fields-grid">
            <label>
              Nome
              <input
                value={clienteNome}
                onChange={(event) => setClienteNome(event.target.value)}
                maxLength={120}
              />
            </label>
            <label>
              Celular
              <input
                type="tel"
                value={clienteCelular}
                onChange={(event) => setClienteCelular(event.target.value)}
                maxLength={30}
              />
            </label>
            <label>
              E-mail (opcional)
              <input
                type="email"
                value={clienteEmail}
                onChange={(event) => setClienteEmail(event.target.value)}
                maxLength={254}
              />
            </label>
            <label>
              Placa
              <input
                value={placa}
                onChange={(event) => setPlaca(event.target.value.toUpperCase())}
                maxLength={10}
              />
            </label>
          </div>
        </fieldset>
        <fieldset>
          <legend>Veículo e circulação</legend>
          <ConsultaFipe
            key={tipo}
            tipo={tipo}
            onAplicar={(dados) => {
              setMarca(dados.marca);
              setModelo(dados.modelo);
              setAno(dados.ano);
              setFipe(dados.valor);
            }}
          />
          <div className="fields-grid">
            <label>
              Tipo
              <select
                value={tipo}
                onChange={(event) => setTipo(event.target.value as EntradaCotacao["tipo"])}
              >
                <option value="carro">Carro</option>
                <option value="moto">Moto</option>
                <option value="caminhao">Caminhão</option>
              </select>
            </label>
            <label>
              Marca
              <input
                value={marca}
                onChange={(event) => setMarca(event.target.value)}
                required={tipo !== "caminhao"}
                placeholder="Ex.: Hyundai"
              />
            </label>
            <label>
              Modelo
              <input
                value={modelo}
                onChange={(event) => setModelo(event.target.value)}
                required={tipo !== "caminhao"}
                placeholder="Como consta na FIPE"
              />
            </label>
            <label>
              Ano modelo
              <input
                type="number"
                min="1900"
                max="2100"
                value={ano}
                onChange={(event) => setAno(event.target.value)}
                placeholder="2018"
              />
            </label>
            <label>
              Valor FIPE (R$)
              <input
                inputMode="decimal"
                value={fipe}
                onChange={(event) => setFipe(event.target.value)}
                required
                placeholder="77.829,00"
              />
            </label>
            <label>
              Estado onde circula
              <select value={uf} onChange={(event) => setUf(event.target.value)} required>
                <option value="">Selecione</option>
                {ufs.map((estado) => (
                  <option key={estado} value={estado}>
                    {estado}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Base de vendas
              <select value={base} onChange={(event) => setBase(event.target.value)} required>
                {bases.map((opcao) => (
                  <option key={opcao.id} value={opcao.id}>
                    {opcao.nome}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Data da cotação
              <input
                type="date"
                value={data}
                onChange={(event) => setData(event.target.value)}
                required
              />
            </label>
          </div>
        </fieldset>
        <button className="primary-button" type="submit" disabled={carregando}>
          {carregando ? "Calculando…" : "Calcular planos"}
        </button>
        {aviso && (
          <p className="form-alert" role="alert">
            {aviso}
          </p>
        )}
      </form>

      <section className="result-column" aria-live="polite">
        {resultado && !valoresAtualizados && (
          <p className="workbench-note">
            Os dados mudaram. Calcule novamente para atualizar a prévia.
          </p>
        )}
        {!resultado && (
          <div className="empty-state">
            <span className="empty-icon">↗</span>
            <h2>Compare as opções</h2>
            <p>Preencha os dados do veículo para ver planos, mensalidade, adesão e participação.</p>
          </div>
        )}
        {resultado?.status === "erro" && (
          <div className="result-card alert-card">
            <p className="eyebrow">NÃO FOI POSSÍVEL COTAR</p>
            <h2>{resultado.mensagem}</h2>
            <p>
              Código: <code>{resultado.codigo}</code>
            </p>
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                setPlano("");
                setCupom("");
                setAdesoes({});
                setAdicionais({});
                setResultado(null);
                setAssinaturaCalculada("");
              }}
            >
              Limpar ajustes e comparar novamente
            </button>
          </div>
        )}
        {resultado?.status === "fora_da_tabela" && (
          <div className="result-card alert-card">
            <p className="eyebrow">FORA DA TABELA</p>
            <h2>{resultado.mensagem}</h2>
            <p>
              Motivo: <code>{resultado.motivo}</code>
            </p>
            {resultado.teto_centavos !== null && (
              <p>Teto desta categoria: {moeda(resultado.teto_centavos)}</p>
            )}
            <button
              className="primary-button"
              type="button"
              onClick={gerarProposta}
              disabled={salvando || registrado || !valoresAtualizados}
            >
              {salvando ? "Registrando…" : "Registrar negociação sem proposta"}
            </button>
          </div>
        )}
        {resultado?.status === "ok" && (
          <>
            <div className="result-card summary-card">
              <div>
                <p className="eyebrow">RESULTADO DO CÁLCULO</p>
                <h2>{resultado.categoria.replaceAll("_", " ")}</h2>
                <p>
                  {resultado.regional} · tabela {resultado.tabela}
                </p>
              </div>
              <div className="summary-amount">
                <span>Participação</span>
                <strong>{moeda(resultado.participacao.valor_centavos)}</strong>
              </div>
            </div>
            <div className="adjustments-card">
              <div className="fields-grid">
                <label>
                  Plano escolhido
                  <select value={plano} onChange={(event) => setPlano(event.target.value)}>
                    <option value="">Comparar todos</option>
                    {resultado.planos.map((item) => (
                      <option key={item.plano} value={item.plano}>
                        {item.nome}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Cupom
                  <select value={cupom} onChange={(event) => setCupom(event.target.value)}>
                    <option value="">Sem cupom</option>
                    <option value="5">5%</option>
                    <option value="10">10%</option>
                    <option value="15">15%</option>
                  </select>
                </label>
                <label>
                  Adesão combinada (R$)
                  <input
                    inputMode="decimal"
                    value={plano ? (adesoes[plano] ?? "") : ""}
                    disabled={!plano}
                    onChange={(event) =>
                      setAdesoes((atuais) => ({ ...atuais, [plano]: event.target.value }))
                    }
                    placeholder={plano ? "Em branco mantém a tabela" : "Escolha um plano"}
                  />
                </label>
              </div>
              <button
                className="secondary-button"
                type="button"
                onClick={(event) => {
                  const form = event.currentTarget.closest(".quote-layout")?.querySelector("form");
                  form?.requestSubmit();
                }}
              >
                Atualizar valores
              </button>
            </div>
            <div className="plans-grid">
              {resultado.planos.map((item) => (
                <article
                  className={`plan-card${item.selecionado ? " selected-plan" : ""}`}
                  key={item.plano}
                >
                  {item.selecionado && <span className="selected-label">ESCOLHIDO</span>}
                  <p className="eyebrow">PLANO</p>
                  <h2>{item.nome}</h2>
                  <p className="plan-description">{item.descricao}</p>
                  <p className="price">
                    {moeda(item.mensalidade_final_centavos)}
                    <span>/mês</span>
                  </p>
                  <p className="price-note">
                    Tabela: {moeda(item.mensalidade_original_centavos)} · Adesão:{" "}
                    {moeda(item.adesao_final_centavos)}
                  </p>
                  <h3>Inclui</h3>
                  <ul className="service-list">
                    {item.servicos.map((servico, index) => (
                      <li key={`${item.plano}-servico-${index}`}>{servico}</li>
                    ))}
                  </ul>
                  {!!item.adicionais.length && (
                    <>
                      <h3>Adicionais</h3>
                      <div className="add-on-list">
                        {item.adicionais.map((adicional) => (
                          <label key={adicional.id}>
                            <input
                              type="checkbox"
                              checked={(adicionais[item.plano] ?? []).includes(adicional.id)}
                              onChange={(event) =>
                                marcarAdicional(item.plano, adicional.id, event.target.checked)
                              }
                            />
                            {adicional.nome}
                            <span>{moeda(adicional.preco_centavos)}</span>
                          </label>
                        ))}
                      </div>
                    </>
                  )}
                </article>
              ))}
            </div>
            <p className="quote-validity">
              Esta simulação vale até{" "}
              {new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "UTC" }).format(
                new Date(`${resultado.valida_ate}T00:00:00Z`),
              )}
              .
            </p>
            <button
              className="primary-button"
              type="button"
              onClick={gerarProposta}
              disabled={salvando || registrado || !valoresAtualizados || !plano}
            >
              {salvando ? "Salvando…" : "Gerar proposta para o cliente"}
            </button>
            {!plano && (
              <p className="quote-validity">
                Escolha um plano e atualize os valores para gerar a proposta.
              </p>
            )}
            {linkProposta && valoresAtualizados && (
              <CompartilharProposta caminho={linkProposta} celular={clienteCelular} />
            )}
          </>
        )}
      </section>
    </div>
  );
}
