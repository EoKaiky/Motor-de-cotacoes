"use client";

import { useEffect, useRef, useState } from "react";
import type { EntradaCotacao } from "@/lib/motor-cotacao";

type Opcao = { code: string; name: string };
type Detalhe = { brand: string; model: string; modelYear: number; price: string };
type DadosFipe = { marca: string; modelo: string; ano: string; valor: string };

export default function ConsultaFipe({
  tipo,
  onAplicar,
}: {
  tipo: EntradaCotacao["tipo"];
  onAplicar: (dados: DadosFipe) => void;
}) {
  const [marcas, setMarcas] = useState<Opcao[]>([]);
  const [modelos, setModelos] = useState<Opcao[]>([]);
  const [anos, setAnos] = useState<Opcao[]>([]);
  const [marca, setMarca] = useState("");
  const [modelo, setModelo] = useState("");
  const [ano, setAno] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const requisicao = useRef<AbortController | null>(null);

  useEffect(() => () => requisicao.current?.abort(), []);

  async function consultar(parametros: Record<string, string>): Promise<unknown> {
    requisicao.current?.abort();
    const controller = new AbortController();
    requisicao.current = controller;
    setCarregando(true);
    setErro("");
    try {
      const query = new URLSearchParams({ tipo, ...parametros });
      const resposta = await fetch(`/api/fipe?${query}`, { signal: controller.signal });
      const corpo = await resposta.json();
      if (!resposta.ok) throw new Error(corpo.erro ?? "Consulta FIPE indisponível.");
      return corpo as unknown;
    } catch (falha) {
      if (!controller.signal.aborted) {
        setErro(falha instanceof Error ? falha.message : "Consulta FIPE indisponível.");
      }
      return null;
    } finally {
      if (requisicao.current === controller) setCarregando(false);
    }
  }

  async function buscarMarcas() {
    const dados = await consultar({});
    if (Array.isArray(dados)) setMarcas(dados as Opcao[]);
  }

  async function escolherMarca(valor: string) {
    setMarca(valor);
    setModelo("");
    setAno("");
    setModelos([]);
    setAnos([]);
    if (!valor) return;
    const dados = await consultar({ marca: valor });
    if (Array.isArray(dados)) setModelos(dados as Opcao[]);
  }

  async function escolherModelo(valor: string) {
    setModelo(valor);
    setAno("");
    setAnos([]);
    if (!valor) return;
    const dados = await consultar({ marca, modelo: valor });
    if (Array.isArray(dados)) setAnos(dados as Opcao[]);
  }

  async function aplicar() {
    const dados = await consultar({ marca, modelo, ano });
    if (!dados || typeof dados !== "object") return;
    const detalhe = dados as Detalhe;
    if (!detalhe.brand || !detalhe.model || !/^R\$\s*[\d.]+,\d{2}$/.test(detalhe.price)) {
      setErro("A FIPE retornou dados incompletos. Informe os valores manualmente.");
      return;
    }
    onAplicar({
      marca: detalhe.brand,
      modelo: detalhe.model,
      ano: detalhe.modelYear >= 1900 && detalhe.modelYear <= 2100 ? String(detalhe.modelYear) : "",
      valor: detalhe.price.replace(/^R\$\s*/, ""),
    });
  }

  return (
    <div className="fipe-consulta">
      <p>Consulte a FIPE ou preencha os campos do veículo manualmente.</p>
      {!marcas.length ? (
        <button
          className="secondary-button"
          type="button"
          disabled={carregando}
          onClick={() => void buscarMarcas()}
        >
          {carregando ? "Consultando…" : "Buscar marcas na FIPE"}
        </button>
      ) : (
        <div className="fields-grid">
          <label>
            Marca FIPE
            <select
              value={marca}
              disabled={carregando}
              onChange={(event) => void escolherMarca(event.target.value)}
            >
              <option value="">Selecione</option>
              {marcas.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Modelo FIPE
            <select
              value={modelo}
              disabled={!marca || carregando}
              onChange={(event) => void escolherModelo(event.target.value)}
            >
              <option value="">Selecione</option>
              {modelos.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Ano FIPE
            <select
              value={ano}
              disabled={!modelo || carregando}
              onChange={(event) => setAno(event.target.value)}
            >
              <option value="">Selecione</option>
              {anos.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <button
            className="secondary-button"
            type="button"
            disabled={!ano || carregando}
            onClick={() => void aplicar()}
          >
            {carregando ? "Consultando…" : "Usar dados FIPE"}
          </button>
        </div>
      )}
      {erro && (
        <p className="form-alert" role="alert">
          {erro}
        </p>
      )}
    </div>
  );
}
