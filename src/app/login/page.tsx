import Link from "next/link";
import LoginForm from "./login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; erro?: string }>;
}) {
  const { next, erro } = await searchParams;
  const destino =
    next?.startsWith("/") && !next.startsWith("//") && !next.includes("\\") ? next : "/";
  return (
    <main className="login-page">
      <Link className="wordmark" href="/">
        Liga <span>Proteção</span>
      </Link>
      <section className="login-card">
        <p className="eyebrow">ÁREA COMERCIAL</p>
        <h1>Acesse sua conta</h1>
        <p className="login-description">
          Entre para criar cotações e acompanhar suas negociações.
        </p>
        {erro === "acesso" && (
          <p className="form-alert" role="alert">
            A conta ainda não foi ativada para acesso comercial. Fale com o administrador.
          </p>
        )}
        <LoginForm destino={destino} />
      </section>
      <p className="login-footer">Acesso restrito à equipe autorizada.</p>
    </main>
  );
}
