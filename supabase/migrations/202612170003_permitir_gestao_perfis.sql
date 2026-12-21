-- A API administrativa altera apenas os campos de gestão de perfis.
grant update (nome, telefone, papel, ativo) on public.profiles to service_role;
