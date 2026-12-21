"use client";

import { useState, type FormEvent } from "react";
import type { PerfilEditavel, UsuarioEquipe } from "@/lib/supabase/usuarios";

const vazio: PerfilEditavel = { nome: "", telefone: null, papel: "vendedor", ativo: true };

function CamposPerfil({
  valor,
  alterar,
  proprio = false,
}: {
  valor: PerfilEditavel;
  alterar: (valor: PerfilEditavel) => void;
  proprio?: boolean;
}) {
  return (
    <div className="fields-grid">
      <label>
        Nome
        <input
          required
          minLength={2}
          maxLength={120}
          value={valor.nome}
          onChange={(e) => alterar({ ...valor, nome: e.target.value })}
        />
      </label>
      <label>
        Telefone para WhatsApp
        <input
          type="tel"
          maxLength={30}
          value={valor.telefone ?? ""}
          onChange={(e) => alterar({ ...valor, telefone: e.target.value || null })}
        />
      </label>
      <label>
        Perfil
        <select
          value={valor.papel}
          disabled={proprio}
          onChange={(e) => alterar({ ...valor, papel: e.target.value as PerfilEditavel["papel"] })}
        >
          <option value="vendedor">Vendedor</option>
          <option value="admin">Administrador</option>
        </select>
      </label>
      <label className="config-label">
        Conta ativa
        <input
          type="checkbox"
          checked={valor.ativo}
          disabled={proprio}
          onChange={(e) => alterar({ ...valor, ativo: e.target.checked })}
        />
      </label>
    </div>
  );
}

export default function EditorUsuarios({
  inicial,
  usuarioAtual,
}: {
  inicial: UsuarioEquipe[];
  usuarioAtual: string;
}) {
  const [usuarios, setUsuarios] = useState(inicial);
  const [novo, setNovo] = useState<PerfilEditavel>(vazio);
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function enviar(event: FormEvent, id?: string) {
    event.preventDefault();
    setOcupado(true);
    setMensagem("");
    try {
      const usuario = usuarios.find((u) => u.id === id);
      const resposta = await fetch("/api/usuarios", {
        method: id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(id ? { id, perfil: usuario } : { ...novo, email, senha }),
      });
      const corpo = await resposta.json();
      if (!resposta.ok) throw new Error(corpo.erro ?? "Não foi possível salvar.");
      if (!id) {
        setUsuarios((atuais) => [...atuais, corpo as UsuarioEquipe]);
        setNovo(vazio);
        setEmail("");
        setSenha("");
      }
      setMensagem(id ? "Perfil atualizado." : "Usuário criado.");
    } catch (erro) {
      setMensagem(erro instanceof Error ? erro.message : "Não foi possível salvar.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section className="config-editor">
      {mensagem && (
        <p role="status" className="workbench-note">
          {mensagem}
        </p>
      )}
      <form className="form-card" onSubmit={(e) => void enviar(e)}>
        <h2>Cadastrar usuário</h2>
        <div className="fields-grid">
          <label>
            E-mail
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="off"
            />
          </label>
          <label>
            Senha inicial
            <input
              type="password"
              required
              minLength={12}
              maxLength={128}
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              autoComplete="new-password"
            />
          </label>
        </div>
        <CamposPerfil valor={novo} alterar={setNovo} />
        <button className="primary-button" disabled={ocupado}>
          Criar usuário
        </button>
      </form>
      <h2>Equipe cadastrada</h2>
      {usuarios.map((usuario) => (
        <form className="form-card" key={usuario.id} onSubmit={(e) => void enviar(e, usuario.id)}>
          <h3>
            {usuario.email || usuario.nome}
            {usuario.id === usuarioAtual ? " · sua conta" : ""}
          </h3>
          <CamposPerfil
            valor={usuario}
            proprio={usuario.id === usuarioAtual}
            alterar={(perfil) =>
              setUsuarios((atuais) =>
                atuais.map((u) => (u.id === usuario.id ? { ...u, ...perfil } : u)),
              )
            }
          />
          <button className="secondary-button" disabled={ocupado}>
            Salvar perfil
          </button>
        </form>
      ))}
    </section>
  );
}
