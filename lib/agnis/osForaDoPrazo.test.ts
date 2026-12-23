import { describe, expect, it } from "vitest";
import { osForaDoPrazo, type OS } from "./osForaDoPrazo";

// Uma OS de exemplo. Cada teste muda só o que interessa.
const base: OS = {
  numero: 1,
  prioridade: "alta", // prazo de 8 h
  abertaHaHoras: 10,
  concluida: false,
  tecnico: "Carlos",
};

describe("osForaDoPrazo", () => {
  it("devolve a OS atrasada", () => {
    const os = { ...base, abertaHaHoras: 10 };
    expect(osForaDoPrazo([os])).toEqual([os]);
  });

  it("ignora a OS no prazo", () => {
    const os = { ...base, abertaHaHoras: 8 };
    expect(osForaDoPrazo([os])).toEqual([]);
  });

  it("ignora a OS concluída, mesmo com muitas horas", () => {
    const os = { ...base, abertaHaHoras: 40, concluida: true };
    expect(osForaDoPrazo([os])).toEqual([]);
  });

  it("devolve a OS atrasada sem técnico", () => {
    const os = { ...base, abertaHaHoras: 10, tecnico: null };
    expect(osForaDoPrazo([os])).toEqual([os]);
  });
});
