-- Projetos novos podem não conceder privilégios de tabelas automaticamente.
-- O servidor usa service_role para importar o catálogo e emitir cotações.
grant usage on schema public to service_role;
grant select on table public.profiles, public.catalogo_motor, public.negociacoes, public.cotacoes
  to service_role;
grant insert, update on table public.catalogo_motor to service_role;
grant execute on function public.emitir_negociacao(uuid, jsonb, jsonb, jsonb, jsonb, jsonb)
  to service_role;
