"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

type Estado = "pendente" | "aprovado" | "ignorado";

export function BotoesDecisao() {
  const [estado, setEstado] = useState<Estado>("pendente");

  if (estado !== "pendente") {
    return (
      <p className="mt-3 text-sm font-semibold">
        {estado === "aprovado" ? "Aprovado" : "Ignorado"}
      </p>
    );
  }

  return (
    <div className="mt-3 flex gap-2">
      <Button onClick={() => setEstado("aprovado")}>Aprovar</Button>
      <Button variant="outline" onClick={() => setEstado("ignorado")}>
        Ignorar
      </Button>
    </div>
  );
}