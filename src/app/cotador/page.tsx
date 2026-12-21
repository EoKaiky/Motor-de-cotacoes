import Link from "next/link";
import { obterCatalogo } from "@/lib/catalogo/obter-catalogo";
import CotadorForm from "./cotador-form";

export const dynamic = "force-dynamic";

export default async function CotadorPage() {
  const catalogo = await obterCatalogo();
  const bases = catalogo.bases.map(({ id, nome }) => ({ id, nome }));
  const ufs = [...new Set(catalogo.regionais.flatMap((regional) => regional.ufs))].sort();
  return (
    <main className="page-wrap">
      <header className="topbar">
        <Link className="wordmark" href="/">
          Liga <span>Proteção</span>
        </Link>
        <Link className="quiet-link" href="/">
          Voltar ao início
        </Link>
      </header>
      <section className="page-heading">
        <p className="eyebrow">COMERCIAL / COTAÇÃO</p>
        <h1>Nova cotação</h1>
        <p>
          Informe o veículo, o estado de circulação e a base para calcular os planos aplicáveis.
        </p>
      </section>
      <CotadorForm bases={bases} ufs={ufs} />
      {!process.env.NEXT_PUBLIC_SUPABASE_URL && (
        <p className="workbench-note">
          Configure o Supabase para salvar negociações e gerar propostas. A simulação local usa o
          catálogo do desafio.
        </p>
      )}
    </main>
  );
}
