export type TipoVeiculo = "carro" | "moto" | "caminhao";

export type EntradaCotacao = {
  data: string;
  base: string;
  uf?: string;
  tipo: TipoVeiculo;
  marca?: string;
  modelo?: string;
  ano_modelo?: number;
  valor_fipe_centavos: number;
  plano?: string;
  adicionais?: Record<string, string[]>;
  adesoes?: Record<string, number>;
  cupom_pct?: number;
};

export type Regional = { id: string; nome: string; ufs: string[] };
export type Base = { id: string; nome: string; regionais: string[] };
export type Categoria = { id: string; desempate: number };
export type Faixa = {
  categoria: string;
  fipe_de_centavos: number;
  fipe_ate_centavos: number;
  adesao_centavos: number | null;
  participacao: { tipo: "fixa" | "percentual"; centavos?: number; bps?: number };
  cobra_rastreador: boolean;
  mensalidades: Record<string, number>;
};
export type Tabela = {
  id: string;
  regional: string;
  vigente_de: string;
  vigente_ate: string | null;
  adesao_padrao_centavos: number;
  lista_de_veiculos: string;
  teto_centavos: Record<string, number>;
  faixas: Faixa[];
};
export type VeiculoLista = {
  marca: string;
  ano_minimo: number | null;
  familias: string[];
  versoes: string[];
};
export type Composicao = {
  servicos: { servico: string; detalhe?: string }[];
  adicionais: { adicional: string; preco_centavos: number }[];
};
export type Plano = {
  id: string;
  nome: string;
  descricao: string;
  ordem: number;
  regionais: string[];
  composicao: Record<string, Composicao>;
};
export type Catalogo = {
  regionais: Regional[];
  bases: Base[];
  categorias: Categoria[];
  servicos: { id: string; nome: string }[];
  adicionais: { id: string; nome: string; preco_centavos: number; conflita_com: string[] }[];
  planos: Plano[];
  tabelas: Tabela[];
  listas_de_veiculos: Record<string, Record<string, VeiculoLista[]>>;
};

export type ErroCodigo =
  | "entrada_invalida"
  | "base_inexistente"
  | "uf_obrigatoria"
  | "uf_sem_regional"
  | "regional_fora_da_base"
  | "sem_tabela_vigente"
  | "plano_indisponivel"
  | "sem_plano_na_faixa"
  | "adicionais_conflitantes";
export type Erro = { status: "erro"; codigo: ErroCodigo; mensagem: string };
export type ForaDaTabela = {
  status: "fora_da_tabela";
  regional: string;
  tabela: string;
  categoria: string | null;
  motivo: "nao_coberto" | "ano_nao_coberto" | "sem_faixa" | "acima_do_teto";
  mensagem: string;
  teto_centavos: number | null;
  cobre_desde: number | null;
};
export type PlanoCotado = {
  plano: string;
  nome: string;
  descricao: string;
  selecionado: boolean;
  servicos: string[];
  adicionais: { id: string; nome: string; preco_centavos: number; marcado: boolean }[];
  adicionais_marcados: string[];
  mensalidade_original_centavos: number;
  adicionais_centavos: number;
  cupom_pct: number;
  mensalidade_final_centavos: number;
  adesao_original_centavos: number;
  adesao_final_centavos: number;
};
export type CotacaoCalculada = {
  status: "ok";
  data: string;
  valida_ate: string;
  regional: string;
  tabela: string;
  faixa: [number, number];
  categoria: string;
  veiculo: {
    tipo: TipoVeiculo;
    marca: string;
    modelo: string;
    ano_modelo?: number;
    uf: string;
    valor_fipe_centavos: number;
  };
  participacao: { tipo: "fixa" | "percentual"; bps: number | null; valor_centavos: number };
  cobra_rastreador: boolean;
  plano_escolhido: string | null;
  adesao_original_centavos: number;
  adesao_final_centavos: number;
  cupom_pct: number;
  planos: PlanoCotado[];
};
export type ResultadoCotacao = Erro | ForaDaTabela | CotacaoCalculada;
