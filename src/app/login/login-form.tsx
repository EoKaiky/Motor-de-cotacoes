"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginForm({ destino }: { destino: string }) {
  const router = useRouter();
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function entrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro("");
    setCarregando(true);
    const form = new FormData(event.currentTarget);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: String(form.get("email") ?? ""),
        password: String(form.get("senha") ?? ""),
      });
      if (error) throw error;
      router.replace(destino);
      router.refresh();
    } catch (cause) {
      setErro(cause instanceof Error ? cause.message : "Não foi possível entrar.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <form className="login-form" onSubmit={entrar}>
      <label>
        E-mail
        <input type="email" name="email" autoComplete="email" required />
      </label>
      <label>
        Senha
        <input type="password" name="senha" autoComplete="current-password" required />
      </label>
      <button className="primary-button" type="submit" disabled={carregando}>
        {carregando ? "Entrando…" : "Entrar"}
      </button>
      {erro && (
        <p className="form-alert" role="alert">
          {erro}
        </p>
      )}
    </form>
  );
}
