export type Prioridade = "alta" | "media" | "baixa" | "baixa"

export type OS = {
    numero: number;
    prioridade: Prioridade;
    abertaHaHoras: number;
    concluida: boolean;
    tecnico: string | null;
};

export const PRAZO_EM_HORAS: Record<Prioridade, number> = {
  alta: 8,
  media: 24,
  baixa: 72,
};


export const ordens: OS[] = [
  { numero: 48217, prioridade: "alta", abertaHaHoras: 34, concluida: false, tecnico: "Carlos" },
  { numero: 48218, prioridade: "media", abertaHaHoras: 30, concluida: false, tecnico: null },
  { numero: 48219, prioridade: "media", abertaHaHoras: 24, concluida: false, tecnico: "Ana" },
  { numero: 48220, prioridade: "baixa", abertaHaHoras: 50, concluida: false, tecnico: "Carlos" },
  { numero: 48221, prioridade: "alta", abertaHaHoras: 40, concluida: true, tecnico: "Ana" },
  { numero: 48222, prioridade: "alta", abertaHaHoras: 3, concluida: false, tecnico: "Carlos" },
];

export function osForaDoPrazo(lista: OS[]): OS[] {
  return lista.filter((os) => {
    // SUA VEZ: devolva true só se a OS estiver atrasada
    return os.abertaHaHoras > PRAZO_EM_HORAS[os.prioridade] && !os.concluida;
  });
}