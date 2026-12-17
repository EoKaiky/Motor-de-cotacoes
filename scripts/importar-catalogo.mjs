import { createRequire } from "node:module";
import { createClient } from "@supabase/supabase-js";

const require = createRequire(import.meta.url);
const catalogo = require("../dados.json");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chaveSecreta = process.env.SUPABASE_SECRET_KEY;

if (!url || !chaveSecreta) {
  throw new Error("Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY no .env.local.");
}

const supabase = createClient(url, chaveSecreta, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const { error } = await supabase.from("catalogo_motor").upsert({
  id: true,
  versao: catalogo.versao,
  dados: catalogo,
  atualizado_em: new Date().toISOString(),
});

if (error) throw error;
console.log(`Catálogo ${catalogo.versao} carregado (${catalogo.tabelas.length} tabelas).`);
