"use client";

import { useEffect, useState } from "react";
import { BotoesDecisao } from "./botoesDecisao";

type Item = {
  fato: { numeroOS: number; horasDeAtraso: number };
  cartao: { titulo: string; explicacao: string };
  origem: "ia" | "texto-padrao";
};

export default function AgnisPage() {
  // null = ainda carregando
  const [itens, setItens] = useState<Item[] | null>(null);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    async function carregar() {
      try {
        const resposta = await fetch("/api/agnis");
        if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
        setItens(await resposta.json());
      } catch (error) {
        console.error(error);
        setErro(true);
      }
    }
    carregar();
  }, []);

  if (erro) {
    return <p className="p-8">Não foi possível carregar os avisos. Tente de novo.</p>;
  }

  if (itens === null) {
    return <p className="p-8">A Agnis está escrevendo os avisos...</p>;
  }

  return (
    <main className="mx-auto w-full max-w-2xl space-y-4 p-8">
      <h1 className="text-2xl font-bold">Agnis</h1>

      {itens.length === 0 && <p>Nenhuma OS atrasada. Tudo no prazo.</p>}

      {itens.map((item) => (
        <article key={item.fato.numeroOS} className="rounded-lg border p-4">
          <h2 className="font-semibold">{item.cartao.titulo}</h2>
          <p className="mt-1 text-sm">{item.cartao.explicacao}</p>
          <p className="mt-3 text-xs text-muted-foreground">
            OS {item.fato.numeroOS} · {item.fato.horasDeAtraso} h de atraso ·{" "}
            {item.origem === "ia" ? "escrito pela IA" : "texto padrão"}
          </p>
          <BotoesDecisao />
        </article>
      ))}
    </main>
  );
}
