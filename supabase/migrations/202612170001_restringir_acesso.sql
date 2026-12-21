-- Novos usuários precisam ser ativados por um administrador no banco.
alter table public.profiles add column ativo boolean not null default false;

create or replace function public.usuario_ativo()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and ativo
  );
$$;

create or replace function public.eh_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and papel = 'admin' and ativo
  );
$$;

revoke all on function public.usuario_ativo() from public, anon;
grant execute on function public.usuario_ativo() to authenticated;

alter policy "Usuários autenticados consultam o catálogo" on public.catalogo_motor
  using ((select public.usuario_ativo()));

alter policy "Vendedor lê as próprias negociações e admin lê todas" on public.negociacoes
  using ((select public.usuario_ativo()) and
    (responsavel_id = (select auth.uid()) or (select public.eh_admin())));

alter policy "Vendedor atualiza as próprias negociações e admin atualiza todas" on public.negociacoes
  using ((select public.usuario_ativo()) and
    (responsavel_id = (select auth.uid()) or (select public.eh_admin())))
  with check ((select public.usuario_ativo()) and
    (responsavel_id = (select auth.uid()) or (select public.eh_admin())));

drop policy "Vendedor cria negociação para si ou admin cria para equipe" on public.negociacoes;
drop policy "Vendedor cria cotações nas próprias negociações ou admin cria todas" on public.cotacoes;
revoke insert, update on table public.negociacoes from authenticated;
grant update (etapa, atualizada_em) on table public.negociacoes to authenticated;
revoke insert on table public.cotacoes from authenticated;
revoke usage, select on sequence public.quote_number_seq from authenticated;

create or replace function public.exigir_responsavel_ativo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.profiles where id = new.responsavel_id and ativo) then
    raise exception 'O responsável precisa estar ativo.' using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke all on function public.exigir_responsavel_ativo() from public, anon, authenticated;
create trigger negociacoes_exigem_responsavel_ativo
  before insert on public.negociacoes
  for each row execute procedure public.exigir_responsavel_ativo();
