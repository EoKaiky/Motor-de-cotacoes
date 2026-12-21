import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { calcularCotacao } from "../src/lib/motor-cotacao.ts";

const require = createRequire(import.meta.url);
const dados = require("../dados.json");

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
  assert.equal(resultado.status, "fora_da_tabela");
  assert.equal(resultado.categoria, "carro");
});

test("uma categoria com ano mínimo exige o ano do modelo", () => {
  const { catalogo, entrada } = prepararLista({
    carro: [{ marca: "Marca Teste", familias: ["Modelo"], versoes: [], ano_minimo: 2020 }],
  });
  const resultado = calcularCotacao(catalogo, entrada);
  assert.equal(resultado.status, "fora_da_tabela");
  assert.equal(resultado.motivo, "ano_nao_coberto");
  assert.equal(resultado.cobre_desde, 2020);
});
