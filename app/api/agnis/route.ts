import { createGroq } from "@ai-sdk/groq";
import { generateText, Output } from "ai";
import { z } from "zod";
import { ordens, osForaDoPrazo, PRAZO_EM_HORAS, type OS } from "@/lib/agnis/osForaDoPrazo";

const groq = createGroq({ apiKey: process.env.GROQ_API_KEY });

const cartaoSchema = z.object({
  titulo: z.string(),
  explicacao: z.string(),
});

type Cartao = z.infer<typeof cartaoSchema>;

// 1. O código calcula os fatos
function montarFato(os: OS) {
  return {
    numeroOS: os.numero,
    prioridade: os.prioridade,
    horasDeAtraso: os.abertaHaHoras - PRAZO_EM_HORAS[os.prioridade],
    tecnico: os.tecnico ?? "sem técnico",
  };
}

type Fato = ReturnType<typeof montarFato>;

// Plano B: cartão sem IA
function textoPadrao(fato: Fato): Cartao {
  return {
    titulo: `OS ${fato.numeroOS} está ${fato.horasDeAtraso} h atrasada`,
    explicacao: `Prioridade ${fato.prioridade}. Técnico: ${fato.tecnico}.`,
  };
}

// 2. A IA escreve um cartão
async function gerarCartao(fato: Fato) {
  try {
    const { output } = await generateText({
      model: groq("openai/gpt-oss-120b"),
      output: Output.object({ schema: cartaoSchema }),
      system:
        "Você escreve avisos curtos para o gestor de uma equipe técnica. " +
        "Use só os dados recebidos e não invente números.",
      prompt: JSON.stringify(fato),
    });
    return { fato, cartao: output, origem: "ia" };
  } catch (error) {
    console.error(error);
    return { fato, cartao: textoPadrao(fato), origem: "texto-padrao" };
  }
}

// 3. Um cartão para cada OS atrasada
export async function GET() {
  const fatos = osForaDoPrazo(ordens).map(montarFato);
  const cartoes = await Promise.all(fatos.map(gerarCartao));
  return Response.json(cartoes);
}