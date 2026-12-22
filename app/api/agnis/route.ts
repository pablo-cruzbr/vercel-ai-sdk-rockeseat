import { createGroq } from "@ai-sdk/groq";
import { generateText, Output } from "ai";
import { z } from "zod";

const groq = createGroq({ apiKey: process.env.GROQ_API_KEY });

// O fato: por enquanto fixo. Depois virá do banco.
const fato = {
  numeroOS: 48217,
  horasDeAtraso: 26,
  tecnicoAtual: { nome: "Carlos", osAbertas: 9 },
  tecnicoSugerido: { nome: "Ana", osAbertas: 2 },
};

// O formato que a IA é obrigada a devolver.
const cartaoSchema = z.object({
  titulo: z.string(),
  explicacao: z.string(),
});

export async function GET() {
  const { output } = await generateText({
    model: groq("openai/gpt-oss-120b"),
    output: Output.object({ schema: cartaoSchema }),
    system:
      "Você escreve avisos curtos para o gestor de uma equipe técnica. " +
      "Use só os dados recebidos e não invente números.",
    prompt: JSON.stringify(fato),
  });

  return Response.json({ fato, cartao: output });
}