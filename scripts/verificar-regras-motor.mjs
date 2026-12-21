import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { calcularCotacao } from "../src/lib/motor-cotacao.ts";
import { ehEntradaCotacao } from "../src/lib/cotacao/validar-entrada.ts";

const require = createRequire(import.meta.url);
const dados = require("../dados.json");

test("a API aceita os casos oficiais e rejeita estruturas inválidas", () => {
  for (const caso of dados.casos_de_conferencia.casos) assert.ok(ehEntradaCotacao(caso.entrada));
  const entrada = dados.casos_de_conferencia.casos[0].entrada;
  for (const alteracao of [
    { tipo: "avião" },
    { valor_fipe_centavos: 1.5 },
    { adicionais: { principal: "seguro" } },
    { adesoes: { principal: -1 } },
    { cupom_pct: 100 },
    { data: "2026-02-30" },
  ])
    assert.equal(ehEntradaCotacao({ ...entrada, ...alteracao }), false);
  assert.equal(ehEntradaCotacao(null), false);
});

function prepararLista(categorias) {
  const catalogo = structuredClone(dados);
  const entrada = {
    ...dados.casos_de_conferencia.casos[0].entrada,
    marca: "Marca Teste",
    modelo: "Modelo Especial Plus",
    ano_modelo: undefined,
  };
  const tabela = catalogo.tabelas.find((item) => item.regional === "sudeste" && !item.vigente_ate);
  assert.ok(tabela);
  catalogo.listas_de_veiculos[tabela.lista_de_veiculos] = categorias;
  return { catalogo, entrada };
}

test("a família mais longa vence antes do desempate por categoria", () => {
  const { catalogo, entrada } = prepararLista({
    carro: [{ marca: "Marca Teste", familias: ["Modelo Especial"], versoes: [], ano_minimo: 2000 }],
    caminhonete_especial: [
      { marca: "Marca Teste", familias: ["Modelo"], versoes: [], ano_minimo: 2000 },
    ],
  });
  const resultado = calcularCotacao(catalogo, entrada);
  assert.equal(resultado.status, "ok");
  assert.equal(resultado.categoria, "carro");
});

test("o ano mínimo é conferido quando o ano do modelo é informado", () => {
  const { catalogo, entrada } = prepararLista({
    carro: [{ marca: "Marca Teste", familias: ["Modelo"], versoes: [], ano_minimo: 2020 }],
  });
  const resultado = calcularCotacao(catalogo, { ...entrada, ano_modelo: 2019 });
  assert.equal(resultado.status, "fora_da_tabela");
  assert.equal(resultado.motivo, "ano_nao_coberto");
  assert.equal(resultado.cobre_desde, 2020);
  assert.equal(calcularCotacao(catalogo, entrada).status, "ok");
});
