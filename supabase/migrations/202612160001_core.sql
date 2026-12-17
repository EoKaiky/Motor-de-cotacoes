create sequence if not exists public.quote_number_seq;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null default '',
  telefone text,
  papel text not null default 'vendedor' check (papel in ('admin', 'vendedor')),
  created_at timestamptz not null default now()
);

create table public.catalogo_motor (
  id boolean primary key default true check (id),
  versao text not null,
  dados jsonb not null,
  atualizado_por uuid references public.profiles (id),
  atualizado_em timestamptz not null default now()
);

create table public.negociacoes (
  id uuid primary key default gen_random_uuid(),
  responsavel_id uuid not null references public.profiles (id),
  etapa text not null default 'novo_lead'
    check (etapa in ('novo_lead', 'cotacao', 'em_negociacao', 'venda', 'perdida')),
  cliente_nome text not null,
  cliente_celular text not null,
  cliente_email text,
  veiculo_placa text not null,
  veiculo_tipo text not null check (veiculo_tipo in ('carro', 'moto', 'caminhao')),
  veiculo_marca text,
  veiculo_modelo text,
  veiculo_ano_modelo integer,
  veiculo_valor_fipe_centavos integer not null check (veiculo_valor_fipe_centavos >= 0),
  veiculo_uf text not null check (char_length(veiculo_uf) = 2),
  base_id text not null,
  criada_em timestamptz not null default now(),
  atualizada_em timestamptz not null default now()
);

create table public.cotacoes (
  id uuid primary key default gen_random_uuid(),
  numero bigint not null unique default nextval('public.quote_number_seq'),
  negociacao_id uuid not null references public.negociacoes (id),
  token_publico uuid not null unique default gen_random_uuid(),
  retrato jsonb not null,
  proposta_publica jsonb,
  valida_ate date,
  emitida_por uuid not null references public.profiles (id),
  emitida_em timestamptz not null default now()
);

create index negociacoes_responsavel_criada_idx
  on public.negociacoes (responsavel_id, criada_em desc);
create index negociacoes_etapa_idx on public.negociacoes (etapa);
create index cotacoes_negociacao_emitida_idx
  on public.cotacoes (negociacao_id, emitida_em desc);

create or replace function public.eh_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and papel = 'admin'
  );
$$;

revoke all on function public.eh_admin() from public, anon;
grant execute on function public.eh_admin() to authenticated;

create or replace function public.criar_perfil_novo_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, nome)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'full_name', '')
  );
  return new;
end;
$$;

revoke all on function public.criar_perfil_novo_usuario() from public, anon, authenticated;

create trigger criar_perfil_apos_signup
  after insert on auth.users
  for each row execute procedure public.criar_perfil_novo_usuario();

create or replace function public.bloquear_alteracao_cotacao()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Cotações emitidas são imutáveis.' using errcode = '55000';
end;
$$;

revoke all on function public.bloquear_alteracao_cotacao() from public, anon, authenticated;

create trigger cotacoes_sao_imutaveis
  before update or delete on public.cotacoes
  for each row execute procedure public.bloquear_alteracao_cotacao();

create or replace function public.obter_proposta_publica(p_token uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select c.proposta_publica
  from public.cotacoes as c
  where c.token_publico = p_token
    and c.valida_ate >= (now() at time zone 'utc')::date;
$$;

revoke all on function public.obter_proposta_publica(uuid) from public;
grant execute on function public.obter_proposta_publica(uuid) to anon, authenticated;

alter table public.profiles enable row level security;
alter table public.catalogo_motor enable row level security;
alter table public.negociacoes enable row level security;
alter table public.cotacoes enable row level security;

revoke all on table public.profiles, public.catalogo_motor, public.negociacoes, public.cotacoes
  from anon, authenticated;

grant select on table public.profiles to authenticated;
grant update (nome, telefone) on table public.profiles to authenticated;
grant select on table public.catalogo_motor to authenticated;
grant insert, update on table public.catalogo_motor to authenticated;
grant select, insert, update on table public.negociacoes to authenticated;
grant select, insert on table public.cotacoes to authenticated;
grant usage, select on sequence public.quote_number_seq to authenticated;

create policy "Pessoa usuária lê o próprio perfil ou admin lê perfis"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.eh_admin()));

create policy "Pessoa usuária atualiza o próprio perfil"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "Usuários autenticados consultam o catálogo"
  on public.catalogo_motor for select to authenticated
  using (true);

create policy "Somente admin insere o catálogo"
  on public.catalogo_motor for insert to authenticated
  with check ((select public.eh_admin()));

create policy "Somente admin atualiza o catálogo"
  on public.catalogo_motor for update to authenticated
  using ((select public.eh_admin()))
  with check ((select public.eh_admin()));

create policy "Vendedor lê as próprias negociações e admin lê todas"
  on public.negociacoes for select to authenticated
  using (responsavel_id = (select auth.uid()) or (select public.eh_admin()));

create policy "Vendedor cria negociação para si ou admin cria para equipe"
  on public.negociacoes for insert to authenticated
  with check (responsavel_id = (select auth.uid()) or (select public.eh_admin()));

create policy "Vendedor atualiza as próprias negociações e admin atualiza todas"
  on public.negociacoes for update to authenticated
  using (responsavel_id = (select auth.uid()) or (select public.eh_admin()))
  with check (responsavel_id = (select auth.uid()) or (select public.eh_admin()));

create policy "Vendedor lê cotações das próprias negociações e admin lê todas"
  on public.cotacoes for select to authenticated
  using (
    exists (
      select 1 from public.negociacoes as n
      where n.id = negociacao_id
        and (n.responsavel_id = (select auth.uid()) or (select public.eh_admin()))
    )
  );

create policy "Vendedor cria cotações nas próprias negociações ou admin cria todas"
  on public.cotacoes for insert to authenticated
  with check (
    emitida_por = (select auth.uid())
    and exists (
      select 1 from public.negociacoes as n
      where n.id = negociacao_id
        and (n.responsavel_id = (select auth.uid()) or (select public.eh_admin()))
    )
  );

create or replace function public.emitir_negociacao(
  p_usuario_id uuid,
  p_cliente jsonb,
  p_veiculo jsonb,
  p_entrada jsonb,
  p_resultado jsonb,
  p_proposta_publica jsonb
)
returns table (negociacao_id uuid, cotacao_id uuid, numero bigint, token_publico uuid)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_negociacao_id uuid := gen_random_uuid();
  v_cotacao_id uuid := gen_random_uuid();
  v_numero bigint;
  v_token uuid := gen_random_uuid();
  v_emitida_em timestamptz := now();
  v_valida_ate date;
  v_nome_vendedor text;
  v_retrato jsonb;
  v_proposta jsonb;
begin
  select p.nome into v_nome_vendedor
  from public.profiles as p
  where p.id = p_usuario_id;

  if not found then
    raise exception 'Perfil do vendedor não encontrado.' using errcode = '42501';
  end if;

  if p_resultado ->> 'status' not in ('ok', 'fora_da_tabela') then
    raise exception 'Resultado de cotação inválido.' using errcode = '22023';
  end if;

  insert into public.negociacoes (
    id, responsavel_id, etapa, cliente_nome, cliente_celular, cliente_email,
    veiculo_placa, veiculo_tipo, veiculo_marca, veiculo_modelo,
    veiculo_ano_modelo, veiculo_valor_fipe_centavos, veiculo_uf, base_id
  ) values (
    v_negociacao_id, p_usuario_id, 'cotacao',
    p_cliente ->> 'nome', p_cliente ->> 'celular', nullif(p_cliente ->> 'email', ''),
    p_veiculo ->> 'placa', p_veiculo ->> 'tipo', nullif(p_veiculo ->> 'marca', ''),
    nullif(p_veiculo ->> 'modelo', ''), nullif(p_veiculo ->> 'ano_modelo', '')::integer,
    (p_veiculo ->> 'valor_fipe_centavos')::integer, upper(p_veiculo ->> 'uf'),
    p_veiculo ->> 'base'
  );

  v_numero := nextval('public.quote_number_seq');
  if p_resultado ->> 'status' = 'ok' then
    v_valida_ate := (p_resultado ->> 'valida_ate')::date;
    v_proposta := p_proposta_publica || jsonb_build_object(
      'numero', lpad(v_numero::text, 6, '0'),
      'valida_ate', to_char(v_valida_ate, 'YYYY-MM-DD')
    );
  else
    v_valida_ate := null;
    v_proposta := null;
  end if;

  v_retrato := jsonb_build_object(
    'numero', lpad(v_numero::text, 6, '0'),
    'emitida_em', v_emitida_em,
    'cotada_por', jsonb_build_object('id', p_usuario_id, 'nome', v_nome_vendedor),
    'cliente', p_cliente,
    'veiculo', p_veiculo,
    'entrada', p_entrada,
    'resultado', p_resultado
  );

  insert into public.cotacoes (
    id, numero, negociacao_id, token_publico, retrato, proposta_publica,
    valida_ate, emitida_por, emitida_em
  ) values (
    v_cotacao_id, v_numero, v_negociacao_id, v_token, v_retrato, v_proposta,
    v_valida_ate, p_usuario_id, v_emitida_em
  );

  return query select v_negociacao_id, v_cotacao_id, v_numero, v_token;
end;
$$;

revoke all on function public.emitir_negociacao(uuid, jsonb, jsonb, jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.emitir_negociacao(uuid, jsonb, jsonb, jsonb, jsonb, jsonb) to service_role;
