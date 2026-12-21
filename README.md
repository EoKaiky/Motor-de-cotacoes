# Motor de cotações

Aplicação para registrar negociações de proteção veicular, calcular planos a partir das tabelas fornecidas, gerar propostas e acompanhar o funil comercial.

## Estado atual

As especificações estão em `playbook.md` e os dados operacionais, tabelas, listas de veículos e casos de conferência estão em `dados.json`. O primeiro módulo do motor está em `src/lib/motor-cotacao.ts`.

## Escopo previsto

- Configuração administrativa de regionais, bases, serviços, adicionais, planos e tabelas de preço.
- Fluxo comercial de cadastro do cliente e veículo, cotação, ajustes e geração de proposta.
- Negociações com etapas de funil e histórico.
- Proposta pública, responsiva e válida por sete dias.
- Autenticação para restringir o acesso ao sistema e à configuração.

## Estado atual e publicação

O motor modular, os dez cenários oficiais, o formulário de cotação com consulta FIPE, autenticação Supabase, migrações de persistência, funil, configuração administrativa e página pública de proposta estão implementados. Formatação, lint, TypeScript e build passam localmente.

O projeto está publicado em [Motor de cotações](https://motor-de-cotacoes-sooty.vercel.app). As migrações e a importação do catálogo foram realizadas no Supabase. O login, a gravação de cotações e a leitura pública de propostas foram validados no ambiente publicado. O histórico está disponível no painel autenticado.

## Stack indicada pelo desafio

Next.js, TypeScript e Supabase. Nenhuma credencial deve ser versionada; segredos ficam em variáveis de ambiente.

## Verificação do motor

Com Node.js 24 ou superior, rode `npm run verificar:casos` para comparar o cálculo com os dez casos oficiais em `dados.json`.

## Rodar localmente

1. Instale as dependências com `npm ci`.
2. Execute `npm run dev` e abra `http://localhost:3000`.
3. Use `npm run lint`, `npm run format:check`, `npx tsc --noEmit` e `npm run build` para verificar o projeto.

Sem variáveis Supabase, o ambiente de desenvolvimento calcula usando `dados.json`. A conexão é obrigatória em produção; não publique antes de preencher as variáveis e aplicar a migração.

## Conectar o Supabase

1. Crie `.env.local` a partir de `.env.example`.
2. Preencha `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e `SUPABASE_SECRET_KEY`. A chave secreta é usada no servidor e no script de importação.
3. Aplique os arquivos de `supabase/migrations` em ordem de nome no SQL Editor do projeto.
4. Crie os usuários no Supabase Auth. No SQL Editor, ative os perfis autorizados com `update public.profiles set ativo = true where id = 'UUID_DO_USUARIO';`. Para a primeira conta administradora, ajuste também `papel = 'admin'` na mesma atualização.
5. Rode `npm run importar:catalogo` para carregar as tabelas e listas do desafio.
