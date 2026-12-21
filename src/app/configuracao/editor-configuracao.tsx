"use client";

import { useState } from "react";
import {
  secoesEditaveis,
  type ConfiguracaoCatalogo,
  type SecaoCatalogo,
} from "@/lib/catalogo/validar-configuracao";

type Json = string | number | boolean | null | Json[] | { [chave: string]: Json };
type Objeto = { [chave: string]: Json };
const nomes: Record<string, string> = {
  regionais: "Regionais",
  bases: "Bases",
  servicos: "Serviços",
  adicionais: "Adicionais",
  planos: "Planos",
  tabelas: "Tabelas de preços",
  id: "Identificador",
  nome: "Nome",
  ufs: "Estados",
  regional: "Regional",
  descricao: "Descrição",
  ordem: "Ordem",
  composicao: "Composição por regional",
  faixas: "Faixas",
  categoria: "Categoria",
  fipe_de_centavos: "FIPE inicial em centavos",
  fipe_ate_centavos: "FIPE final em centavos",
  preco_centavos: "Preço em centavos",
  mensalidades: "Mensalidades por plano em centavos",
  participacao: "Participação",
  centavos: "Valor em centavos",
  bps: "Percentual em pontos base",
  adesao_centavos: "Adesão em centavos",
  adesao_padrao_centavos: "Adesão padrão em centavos",
  teto_centavos: "Tetos por categoria em centavos",
  vigente_de: "Vigente desde",
  vigente_ate: "Vigente até",
  lista_de_veiculos: "Lista de veículos",
  cobra_rastreador: "Exige rastreador",
  servico: "Serviço",
  adicional: "Adicional",
  detalhe: "Detalhe",
  tipo: "Tipo",
  conflita_com: "Conflita com",
  regionais_atendidas: "Regionais atendidas",
};
const modelos: Record<string, Json> = {
  regionais: { id: "nova", nome: "Nova regional", ufs: ["SP"] },
  bases: { id: "nova", nome: "Nova base", regionais: [] },
  servicos: { id: "novo", nome: "Novo serviço" },
  adicionais: { id: "novo", nome: "Novo adicional", preco_centavos: 0, conflita_com: [] },
  planos: {
    id: "novo",
    nome: "Novo plano",
    descricao: "Descrição",
    ordem: 0,
    regionais: [],
    composicao: {},
  },
  tabelas: {
    id: "nova",
    nome: "Nova tabela",
    regional: "",
    vigente_de: "",
    vigente_ate: null,
    adesao_padrao_centavos: 0,
    lista_de_veiculos: "",
    teto_centavos: {},
    faixas: [],
  },
  faixas: {
    categoria: "",
    fipe_de_centavos: 0,
    fipe_ate_centavos: 0,
    adesao_centavos: null,
    participacao: { tipo: "fixa", centavos: 0 },
    cobra_rastreador: false,
    mensalidades: {},
  },
  servicos_plano: { servico: "" },
  adicionais_plano: { adicional: "", preco_centavos: 0 },
  composicao: { servicos: [], adicionais: [] },
};
const mapas = new Set(["composicao", "mensalidades", "teto_centavos"]);

function titulo(campo: string) {
  return nomes[campo] ?? campo.replaceAll("_", " ");
}

function EditorNo({
  valor,
  campo,
  alterar,
  raiz = false,
}: {
  valor: Json;
  campo: string;
  alterar: (valor: Json) => void;
  raiz?: boolean;
}) {
  const [aberto, setAberto] = useState(false);
  const [novaChave, setNovaChave] = useState("");
  if (Array.isArray(valor)) {
    const chaveModelo = raiz
      ? campo
      : campo === "servicos"
        ? "servicos_plano"
        : campo === "adicionais"
          ? "adicionais_plano"
          : campo === "regionais"
            ? ""
            : campo;
    function adicionar() {
      const modelo = modelos[chaveModelo];
      const novo = modelo !== undefined ? structuredClone(modelo) : "";
      if (novo && typeof novo === "object" && !Array.isArray(novo) && "id" in novo)
        novo.id = `novo_${Date.now()}`;
      alterar([...(valor as Json[]), novo]);
    }
    return (
      <details className="config-grupo" onToggle={(event) => setAberto(event.currentTarget.open)}>
        <summary>
          {titulo(campo)} · {valor.length}
        </summary>
        {aberto && (
          <div className="config-conteudo">
            {valor.map((item, indice) => (
              <div className="config-item" key={indice}>
                {item !== null && typeof item === "object" && !Array.isArray(item) && (
                  <strong>
                    {String(item.nome ?? item.id ?? item.categoria ?? `Item ${indice + 1}`)}
                  </strong>
                )}
                <EditorNo
                  valor={item}
                  campo={String(indice + 1)}
                  alterar={(novo) => alterar(valor.map((v, i) => (i === indice ? novo : v)))}
                />
                <button
                  className="quiet-button"
                  type="button"
                  onClick={() => alterar(valor.filter((_, i) => i !== indice))}
                >
                  Remover item
                </button>
              </div>
            ))}
            <button className="secondary-button" type="button" onClick={adicionar}>
              Adicionar item
            </button>
          </div>
        )}
      </details>
    );
  }
  if (valor !== null && typeof valor === "object") {
    const objeto = valor as Objeto;
    if (campo === "participacao") {
      const percentual = objeto.tipo === "percentual";
      const campoValor = percentual ? "bps" : "centavos";
      return (
        <fieldset className="config-item">
          <legend>Participação</legend>
          <label className="config-label">
            Tipo
            <select
              value={percentual ? "percentual" : "fixa"}
              onChange={(event) =>
                alterar(
                  event.target.value === "percentual"
                    ? { tipo: "percentual", bps: Number(objeto.bps ?? 0) }
                    : { tipo: "fixa", centavos: Number(objeto.centavos ?? 0) },
                )
              }
            >
              <option value="fixa">Fixa</option>
              <option value="percentual">Percentual</option>
            </select>
          </label>
          <label className="config-label">
            {percentual ? "Pontos base (100 = 1%)" : "Valor em centavos"}
            <input
              type="number"
              min="0"
              step="1"
              value={Number(objeto[campoValor] ?? 0)}
              onChange={(event) => alterar({ ...objeto, [campoValor]: Number(event.target.value) })}
            />
          </label>
        </fieldset>
      );
    }
    const dinamico = mapas.has(campo);
    function adicionarChave() {
      const chave = novaChave.trim();
      if (!/^[a-zA-Z0-9_-]+$/.test(chave) || chave in objeto) return;
      alterar({
        ...objeto,
        [chave]: campo === "composicao" ? structuredClone(modelos.composicao) : 0,
      });
      setNovaChave("");
    }
    return (
      <details className="config-grupo" onToggle={(event) => setAberto(event.currentTarget.open)}>
        <summary>{titulo(campo)}</summary>
        {aberto && (
          <div className="config-conteudo">
            {Object.entries(objeto).map(([chave, item]) => (
              <div className="config-campo" key={chave}>
                <EditorNo
                  valor={item}
                  campo={chave}
                  alterar={(novo) => alterar({ ...objeto, [chave]: novo })}
                />
                {dinamico && (
                  <button
                    className="quiet-button"
                    type="button"
                    onClick={() => {
                      const copia = { ...objeto };
                      delete copia[chave];
                      alterar(copia);
                    }}
                  >
                    Remover referência
                  </button>
                )}
              </div>
            ))}
            {dinamico && (
              <div className="config-chave">
                <input
                  aria-label="Identificador da referência"
                  placeholder="Identificador da referência"
                  value={novaChave}
                  onChange={(event) => setNovaChave(event.target.value)}
                />
                <button
                  className="secondary-button"
                  type="button"
                  onClick={adicionarChave}
                  disabled={
                    !/^[a-zA-Z0-9_-]+$/.test(novaChave.trim()) || novaChave.trim() in objeto
                  }
                >
                  Adicionar referência
                </button>
              </div>
            )}
          </div>
        )}
      </details>
    );
  }
  if (typeof valor === "boolean")
    return (
      <label className="config-label">
        {titulo(campo)}{" "}
        <input
          type="checkbox"
          checked={valor}
          onChange={(event) => alterar(event.target.checked)}
        />
      </label>
    );
  if (valor === null)
    return (
      <label className="config-label">
        {titulo(campo)} · sem valor
        <button
          type="button"
          className="quiet-button"
          onClick={() => alterar(campo.includes("centavos") ? 0 : "")}
        >
          Definir valor
        </button>
      </label>
    );
  return (
    <label className="config-label">
      {titulo(campo)}
      <input
        type={typeof valor === "number" ? "number" : campo.startsWith("vigente_") ? "date" : "text"}
        value={valor}
        onChange={(event) =>
          alterar(typeof valor === "number" ? Number(event.target.value) : event.target.value)
        }
      />
      {(campo === "vigente_ate" || campo === "adesao_centavos") && (
        <button type="button" className="quiet-button" onClick={() => alterar(null)}>
          Deixar sem valor
        </button>
      )}
    </label>
  );
}

export default function EditorConfiguracao({
  inicial,
  atualizadoEm,
}: {
  inicial: ConfiguracaoCatalogo;
  atualizadoEm: string;
}) {
  const [config, setConfig] = useState<Json>(() => JSON.parse(JSON.stringify(inicial)) as Json);
  const [secao, setSecao] = useState<SecaoCatalogo>("regionais");
  const [versao, setVersao] = useState(atualizadoEm);
  const [mensagem, setMensagem] = useState("");
  const [salvando, setSalvando] = useState(false);
  const objeto = config as Objeto;
  async function salvar() {
    setMensagem("");
    setSalvando(true);
    try {
      const resposta = await fetch("/api/configuracao", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ configuracao: config, atualizado_em: versao }),
      });
      const corpo = await resposta.json();
      if (!resposta.ok) throw new Error(corpo.erro ?? "Não foi possível salvar.");
      setVersao(corpo.atualizado_em as string);
      setMensagem("Configuração salva.");
    } catch (erro) {
      setMensagem(erro instanceof Error ? erro.message : "Não foi possível salvar.");
    } finally {
      setSalvando(false);
    }
  }
  return (
    <section className="config-editor">
      <label className="config-label">
        Seção
        <select value={secao} onChange={(event) => setSecao(event.target.value as SecaoCatalogo)}>
          {secoesEditaveis.map((item) => (
            <option key={item} value={item}>
              {titulo(item)}
            </option>
          ))}
        </select>
      </label>
      <EditorNo
        key={secao}
        raiz
        valor={objeto[secao]}
        campo={secao}
        alterar={(novo) => setConfig({ ...objeto, [secao]: novo })}
      />
      <button
        className="primary-button"
        type="button"
        disabled={salvando}
        onClick={() => void salvar()}
      >
        {salvando ? "Salvando…" : "Salvar configuração"}
      </button>
      {mensagem && <p role="status">{mensagem}</p>}
    </section>
  );
}
