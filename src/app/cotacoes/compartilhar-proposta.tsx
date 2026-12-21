"use client";

import { useState } from "react";

export default function CompartilharProposta({
  caminho,
  celular,
}: {
  caminho: string;
  celular: string;
}) {
  const [mensagem, setMensagem] = useState("");
  const digitos = celular.replace(/\D/g, "");
  const telefone = [10, 11].includes(digitos.length)
    ? `55${digitos}`
    : /^55\d{10,11}$/.test(digitos)
      ? digitos
      : "";

  function endereco() {
    return new URL(caminho, window.location.origin).href;
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(endereco());
      setMensagem("Link copiado.");
    } catch {
      setMensagem("Não foi possível copiar. Abra a proposta e copie o endereço do navegador.");
    }
  }

  function whatsapp() {
    const texto = encodeURIComponent(
      `Olá! Sua proposta Liga Proteção está disponível em ${endereco()}`,
    );
    window.open(`https://wa.me/${telefone}?text=${texto}`, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="share-proposal">
      <div className="dashboard-actions">
        <a className="secondary-button" href={caminho} target="_blank" rel="noreferrer">
          Abrir proposta
        </a>
        <button className="secondary-button" type="button" onClick={() => void copiar()}>
          Copiar link
        </button>
        {telefone && (
          <button className="primary-button" type="button" onClick={whatsapp}>
            Enviar ao cliente pelo WhatsApp
          </button>
        )}
      </div>
      {mensagem && <p role="status">{mensagem}</p>}
    </div>
  );
}
