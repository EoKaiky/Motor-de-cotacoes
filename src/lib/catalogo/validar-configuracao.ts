import { z } from "zod";
import type { Catalogo } from "@/lib/motor-cotacao";
import { dataIsoValida } from "../cotacao/utilitarios.ts";

const id = z.string().min(1).max(120);
const texto = z.string().min(1).max(500);
const inteiro = z.number().int().min(0).max(2_147_483_647);
const data = z.string().refine(dataIsoValida, "Data inválida.");
const objeto = <T extends z.ZodRawShape>(shape: T) => z.object(shape).passthrough();
const faixa = objeto({
  categoria: id,
  fipe_de_centavos: inteiro,
  fipe_ate_centavos: inteiro,
  adesao_centavos: inteiro.nullable(),
  participacao: objeto({
    tipo: z.enum(["fixa", "percentual"]),
    centavos: inteiro.optional(),
    bps: inteiro.optional(),
  }),
  cobra_rastreador: z.boolean(),
  mensalidades: z.record(id, inteiro),
});
const esquema = z.object({
  regionais: z
    .array(objeto({ id, nome: texto, ufs: z.array(z.string().regex(/^[A-Z]{2}$/)).min(1) }))
    .min(1),
  bases: z.array(objeto({ id, nome: texto, regionais: z.array(id).min(1) })).min(1),
  servicos: z.array(objeto({ id, nome: texto })).min(1),
  adicionais: z.array(
    objeto({ id, nome: texto, preco_centavos: inteiro, conflita_com: z.array(id) }),
  ),
  planos: z
    .array(
      objeto({
        id,
        nome: texto,
        descricao: texto,
        ordem: inteiro,
        regionais: z.array(id).min(1),
        composicao: z.record(
          id,
          objeto({
            servicos: z.array(objeto({ servico: id, detalhe: z.string().optional() })),
            adicionais: z.array(objeto({ adicional: id, preco_centavos: inteiro })),
          }),
        ),
      }),
    )
    .min(1),
  tabelas: z
    .array(
      objeto({
        id,
        regional: id,
        vigente_de: data,
        vigente_ate: data.nullable(),
        adesao_padrao_centavos: inteiro,
        lista_de_veiculos: id,
        teto_centavos: z.record(id, inteiro),
        faixas: z.array(faixa).min(1),
      }),
    )
    .min(1),
});

export const secoesEditaveis = [
  "regionais",
  "bases",
  "servicos",
  "adicionais",
  "planos",
  "tabelas",
] as const;
export type SecaoCatalogo = (typeof secoesEditaveis)[number];
export type ConfiguracaoCatalogo = Pick<Catalogo, SecaoCatalogo>;

export function validarConfiguracao(valor: unknown, atual: Catalogo): string | null {
  const parsed = esquema.safeParse(valor);
  if (!parsed.success) return "Há campos inválidos ou incompletos na configuração.";
  const c = parsed.data;
  for (const secao of secoesEditaveis) {
    const ids = c[secao].map((item) => item.id);
    if (new Set(ids).size !== ids.length) return `Há identificadores repetidos em ${secao}.`;
  }
  const ids = (itens: { id: string }[]) => new Set(itens.map((item) => item.id));
  const regionais = ids(c.regionais),
    servicos = ids(c.servicos),
    adicionais = ids(c.adicionais),
    planos = ids(c.planos);
  const ufs = c.regionais.flatMap((regional) => regional.ufs);
  if (new Set(ufs).size !== ufs.length) return "Um estado não pode pertencer a duas regionais.";
  if (c.bases.some((base) => base.regionais.some((id) => !regionais.has(id))))
    return "Uma base referencia regional inexistente.";
  if (
    c.adicionais.some((item) =>
      item.conflita_com.some((id) => !adicionais.has(id) || id === item.id),
    )
  )
    return "Há conflito com adicional inexistente ou com ele mesmo.";
  for (const plano of c.planos) {
    if (plano.regionais.some((id) => !regionais.has(id)))
      return "Um plano referencia regional inexistente.";
    for (const [regional, composicao] of Object.entries(plano.composicao)) {
      if (
        !plano.regionais.includes(regional) ||
        composicao.servicos.some((s) => !servicos.has(s.servico)) ||
        composicao.adicionais.some((a) => !adicionais.has(a.adicional))
      )
        return "Há referência inválida na composição de um plano.";
    }
  }
  const categorias = ids(atual.categorias);
  for (const tabela of c.tabelas) {
    if (
      !regionais.has(tabela.regional) ||
      !atual.listas_de_veiculos[tabela.lista_de_veiculos] ||
      (tabela.vigente_ate && tabela.vigente_ate < tabela.vigente_de)
    )
      return "Há regional, lista ou vigência inválida em uma tabela.";
    const anteriores = new Map<string, number>();
    for (const f of [...tabela.faixas].sort((a, b) => a.fipe_de_centavos - b.fipe_de_centavos)) {
      if (
        !categorias.has(f.categoria) ||
        f.fipe_de_centavos > f.fipe_ate_centavos ||
        (anteriores.get(f.categoria) ?? -1) >= f.fipe_de_centavos ||
        Object.keys(f.mensalidades).some((id) => !planos.has(id)) ||
        (f.participacao.tipo === "fixa" && f.participacao.centavos === undefined) ||
        (f.participacao.tipo === "percentual" && f.participacao.bps === undefined)
      )
        return "Há faixa inválida, sobreposta ou com referência incorreta.";
      anteriores.set(f.categoria, f.fipe_ate_centavos);
    }
    if (Object.keys(tabela.teto_centavos).some((id) => !categorias.has(id)))
      return "Há teto para categoria inexistente.";
    for (const [categoria, teto] of Object.entries(tabela.teto_centavos)) {
      const limites = tabela.faixas
        .filter((faixa) => faixa.categoria === categoria)
        .map((faixa) => faixa.fipe_ate_centavos);
      if (limites.length && Math.max(...limites) !== teto)
        return "O teto de cada categoria deve corresponder ao fim da última faixa.";
    }
    if (tabela.faixas.some((faixa) => tabela.teto_centavos[faixa.categoria] === undefined))
      return "Toda categoria com faixas precisa ter um teto.";
  }
  return null;
}
