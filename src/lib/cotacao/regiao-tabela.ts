import { erro } from "./erros.ts";
import type { Catalogo, EntradaCotacao, Erro, Regional, Tabela } from "./tipos.ts";

export type ContextoTabela = { regional: Regional; tabela: Tabela };

export function resolverRegionalETabela(
  catalogo: Catalogo,
  entrada: EntradaCotacao,
): ContextoTabela | Erro {
  const base = catalogo.bases.find((item) => item.id === entrada.base);
  if (!base) return erro("base_inexistente", "A base informada não existe.");

  let regional: Regional | undefined;
  if (entrada.uf?.trim()) {
    const uf = entrada.uf.trim().toUpperCase();
    regional = catalogo.regionais.find((item) =>
      item.ufs.some((sigla) => sigla.toUpperCase() === uf),
    );
    if (!regional)
      return erro("uf_sem_regional", "O estado informado não pertence a uma regional atendida.");
  } else {
    const regionaisDaBase = [...new Set(base.regionais)];
    if (regionaisDaBase.length !== 1)
      return erro("uf_obrigatoria", "Escolha o estado de circulação do veículo.");
    regional = catalogo.regionais.find((item) => item.id === regionaisDaBase[0]);
  }
  if (!regional || !base.regionais.includes(regional.id)) {
    return erro("regional_fora_da_base", "A base selecionada não atende a regional do veículo.");
  }

  const tabela = catalogo.tabelas
    .filter(
      (item) =>
        item.regional === regional!.id &&
        item.vigente_de <= entrada.data &&
        (!item.vigente_ate || entrada.data <= item.vigente_ate),
    )
    .sort((a, b) => b.vigente_de.localeCompare(a.vigente_de))[0];
  if (!tabela)
    return erro("sem_tabela_vigente", "Não há tabela vigente para a regional na data informada.");
  return { regional, tabela };
}
