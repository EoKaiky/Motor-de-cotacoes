import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { calcularCotacao } from "../src/lib/motor-cotacao.ts";

const require = createRequire(import.meta.url);
const dados = require("../dados.json");
const falhas = [];

function resumir(resultado) {
  if (resultado.status === "erro") {
    return { status: resultado.status };
  }
  if (resultado.status === "fora_da_tabela") {
    return {
      status: resultado.status,
      regional: resultado.regional,
      tabela: resultado.tabela,
      categoria: resultado.categoria,
      motivo: resultado.motivo,
      teto_centavos: resultado.teto_centavos,
      cobre_desde: resultado.cobre_desde,
    };
  }

  return {
    status: resultado.status,
    regional: resultado.regional,
    tabela: resultado.tabela,
    categoria: resultado.categoria,
    faixa: resultado.faixa,
    participacao: resultado.participacao,
    cobra_rastreador: resultado.cobra_rastreador,
    adesao_final_centavos: resultado.adesao_final_centavos,
    planos: resultado.planos.map((plano) => ({
      plano: plano.plano,
      selecionado: plano.selecionado,
      qtd_servicos: plano.servicos.length,
      adicionais_marcados: plano.adicionais_marcados,
      mensalidade_original_centavos: plano.mensalidade_original_centavos,
      adicionais_centavos: plano.adicionais_centavos,
      mensalidade_final_centavos: plano.mensalidade_final_centavos,
      adesao_original_centavos: plano.adesao_original_centavos,
      adesao_final_centavos: plano.adesao_final_centavos,
    })),
    valida_ate: resultado.valida_ate,
  };
}

for (const caso of dados.casos_de_conferencia.casos) {
  try {
    const resultado = calcularCotacao(dados, caso.entrada);
    assert.deepStrictEqual(resumir(resultado), caso.esperado);
    console.log(`PASS ${caso.id} ${caso.titulo}`);
  } catch (erro) {
    falhas.push({ id: caso.id, titulo: caso.titulo, erro });
    console.error(`FAIL ${caso.id} ${caso.titulo}`);
    console.error(erro);
  }
}

if (falhas.length > 0) {
  console.error(`\n${falhas.length} de ${dados.casos_de_conferencia.casos.length} casos falharam.`);
  process.exitCode = 1;
} else {
  console.log(`\nTodos os ${dados.casos_de_conferencia.casos.length} casos oficiais passaram.`);
}
