import type {
  Catalogo,
  Categoria,
  EntradaCotacao,
  Faixa,
  ForaDaTabela,
  Tabela,
  VeiculoLista,
} from "./tipos.ts";
import { normalizar } from "./utilitarios.ts";

type Classificacao = { categoria: Categoria; veiculo?: VeiculoLista };
type ResultadoClassificacao =
  Classificacao | { fora: ForaDaTabela["motivo"]; categoria?: Categoria; cobreDesde?: number };
type ResultadoVeiculo = { categoria: Categoria; faixa: Faixa } | { fora: ForaDaTabela };

function foraDaTabela(
  tabela: Tabela,
  categoria: Categoria | undefined,
  motivo: ForaDaTabela["motivo"],
  cobreDesde?: number,
): ForaDaTabela {
  const mensagens: Record<ForaDaTabela["motivo"], string> = {
    nao_coberto: "Sem plano disponível para esse veículo.",
    ano_nao_coberto: `A cobertura para esse veículo começa no ano ${cobreDesde}.`,
    sem_faixa: "Não há faixa de preço para essa categoria ou valor FIPE.",
    acima_do_teto: `O valor FIPE está acima do teto de ${categoria ? tabela.teto_centavos[categoria.id] : 0} centavos.`,
  };
  return {
    status: "fora_da_tabela",
    regional: tabela.regional,
    tabela: tabela.id,
    categoria: categoria?.id ?? null,
    motivo,
    mensagem: mensagens[motivo],
    teto_centavos: categoria ? (tabela.teto_centavos[categoria.id] ?? null) : null,
    cobre_desde: cobreDesde ?? null,
  };
}

function classificarVeiculo(
  catalogo: Catalogo,
  tabela: Tabela,
  entrada: EntradaCotacao,
): ResultadoClassificacao {
  if (entrada.tipo === "caminhao") {
    const categoria = catalogo.categorias.find((item) => item.id === "caminhao");
    return categoria ? { categoria } : { fora: "nao_coberto" };
  }
  if (!entrada.marca?.trim() || !entrada.modelo?.trim()) return { fora: "nao_coberto" };

  const categoriasPermitidas =
    entrada.tipo === "moto" ? ["moto"] : ["carro", "importado", "caminhonete_especial", "van"];
  const listas = catalogo.listas_de_veiculos[tabela.lista_de_veiculos];
  const marcaNormalizada = normalizar(entrada.marca);
  const modeloNormalizado = normalizar(entrada.modelo);
  const candidatos: {
    categoria: Categoria;
    veiculo: VeiculoLista;
    tipo: "versao" | "familia";
    tamanho: number;
  }[] = [];

  for (const categoriaId of categoriasPermitidas) {
    const categoria = catalogo.categorias.find((item) => item.id === categoriaId);
    const registro = (listas?.[categoriaId] ?? []).find(
      (item) => normalizar(item.marca) === marcaNormalizada,
    );
    if (!categoria || !registro) continue;
    if (registro.versoes.some((versao) => normalizar(versao) === modeloNormalizado)) {
      candidatos.push({ categoria, veiculo: registro, tipo: "versao", tamanho: 0 });
      continue;
    }
    for (const familia of registro.familias) {
      const familiaNormalizada = normalizar(familia);
      if (modeloNormalizado.startsWith(familiaNormalizada)) {
        candidatos.push({
          categoria,
          veiculo: registro,
          tipo: "familia",
          tamanho: familiaNormalizada.length,
        });
      }
    }
  }

  const versoes = candidatos.filter((item) => item.tipo === "versao");
  const familias = candidatos
    .filter((item) => item.tipo === "familia")
    .sort((a, b) => b.tamanho - a.tamanho);
  const encontrados = versoes.length ? versoes : familias;
  encontrados.sort((a, b) => a.categoria.desempate - b.categoria.desempate);
  const encontrado = encontrados[0];
  if (!encontrado) return { fora: "nao_coberto" };
  if (
    entrada.ano_modelo !== undefined &&
    encontrado.veiculo.ano_minimo !== null &&
    entrada.ano_modelo < encontrado.veiculo.ano_minimo
  ) {
    return {
      fora: "ano_nao_coberto",
      categoria: encontrado.categoria,
      cobreDesde: encontrado.veiculo.ano_minimo,
    };
  }
  return { categoria: encontrado.categoria, veiculo: encontrado.veiculo };
}

export function resolverVeiculoEFaixa(
  catalogo: Catalogo,
  tabela: Tabela,
  entrada: EntradaCotacao,
): ResultadoVeiculo {
  const classificacao = classificarVeiculo(catalogo, tabela, entrada);
  if ("fora" in classificacao) {
    return {
      fora: foraDaTabela(
        tabela,
        classificacao.categoria,
        classificacao.fora,
        classificacao.cobreDesde,
      ),
    };
  }
  const { categoria } = classificacao;
  const teto = tabela.teto_centavos[categoria.id];
  if (
    entrada.tipo !== "caminhao" &&
    teto === undefined &&
    !tabela.faixas.some((item) => item.categoria === categoria.id)
  ) {
    return { fora: foraDaTabela(tabela, categoria, "sem_faixa") };
  }
  if (teto !== undefined && entrada.valor_fipe_centavos > teto) {
    return { fora: foraDaTabela(tabela, categoria, "acima_do_teto") };
  }
  const faixa = tabela.faixas.find(
    (item) =>
      item.categoria === categoria.id &&
      item.fipe_de_centavos <= entrada.valor_fipe_centavos &&
      entrada.valor_fipe_centavos <= item.fipe_ate_centavos,
  );
  if (!faixa) return { fora: foraDaTabela(tabela, categoria, "sem_faixa") };
  return { categoria, faixa };
}
