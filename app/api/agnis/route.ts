import { createGroq } from "@ai-sdk/groq";
import { generateText, Output } from "ai";
import { z } from "zod";

const groq = createGroq({ apiKey: process.env.GROQ_API_KEY });

const fato = {
  numeroOS: 48217,
  horasDeAtraso: 26,
  tecnicoAtual: { nome: "Carlos", osAbertas: 9 },
  tecnicoSugerido: { nome: "Ana", osAbertas: 2 },
};

const cartaoSchema = z.object({
  titulo: z.string(),
  explicacao: z.string(),
});

type Cartao = z.infer<typeof cartaoSchema>;

// Plano B: o código monta o cartão sozinho, sem IA.
function textoPadrao(dados: typeof fato): Cartao {
  const { tecnicoAtual, tecnicoSugerido } = dados;
  return {
    titulo: `OS ${dados.numeroOS} está ${dados.horasDeAtraso} h atrasada`,
    explicacao: `${tecnicoAtual.nome} tem ${tecnicoAtual.osAbertas} OS abertas. ${tecnicoSugerido.nome} tem ${tecnicoSugerido.osAbertas}.`,
  };
}

export async function GET() {
  try {
    const { output } = await generateText({
      model: groq("openai/gpt-oss-120b"),
      output: Output.object({ schema: cartaoSchema }),
      system:
        "Você escreve avisos curtos para o gestor de uma equipe técnica. " +
        "Use só os dados recebidos e não invente números.",
      prompt: JSON.stringify(fato),
    });

    return Response.json({ fato, cartao: output, origem: "ia" });
  } catch (error) {
    console.error(error);
    return Response.json({ fato, cartao: textoPadrao(fato), origem: "texto-padrao" });
  }
}