# Mini Agnis: como o código funciona

Explicação do código da Agnis, parte por parte. Este arquivo é atualizado a cada passo da trilha, para acompanhar a evolução e estudar.

- Guia de estudo: [.claude/skills/mini-agnis/SKILL.md](../../../.claude/skills/mini-agnis/SKILL.md)
- Código explicado aqui: [route.ts](route.ts)

## Evolução

| Passo | O que mudou | Commit |
| --- | --- | --- |
| 1 | A rota manda um fato fixo para a IA e recebe `titulo` e `explicacao` com `Output.object` | `fd1297b` |
| 2 | Se a IA falhar, o `catch` devolve um cartão montado pelo código (`textoPadrao`) e o campo `origem` diz quem escreveu | `db81278` |

---

## `route.ts`, parte por parte

### 1. Imports

```ts
import { createGroq } from "@ai-sdk/groq";
import { generateText, Output } from "ai";
import { z } from "zod";
```

Cada import traz uma ferramenta:

- **`createGroq`**: cria a ligação com a Groq, a empresa que roda o modelo de IA. Vem do pacote `@ai-sdk/groq`.
- **`generateText`**: a função do AI SDK que manda o pedido para o modelo e espera a resposta inteira.
- **`Output`**: diz ao `generateText` em que formato a resposta deve vir. Sem ele, a resposta seria só um texto solto.
- **`z`**: o Zod, a biblioteca que descreve o formato de um objeto, por exemplo "tem `titulo` e é texto".

O AI SDK funciona igual com vários provedores. Só a linha do `createGroq` é específica da Groq. Para trocar de provedor, você troca essa linha e o nome do modelo.

### 2. Conexão com a Groq

```ts
const groq = createGroq({ apiKey: process.env.GROQ_API_KEY });
```

- Lê a chave do `.env.local` e guarda em `groq` uma função que cria modelos: `groq("nome-do-modelo")`.
- **`process.env` só existe no servidor.** Este arquivo é uma rota de API e roda no servidor, então a chave nunca chega ao navegador.
- O `.env.local` precisa ficar na **raiz do projeto**, ao lado do `package.json`. Um arquivo dentro de `app/` é ignorado pelo Next.
- Se a chave estiver vazia, nada quebra nesta linha. O erro (`Groq API key is missing`) só aparece quando a chamada para a Groq acontece, na parte 5.

### 3. O fato

```ts
const fato = {
  numeroOS: 48217,
  horasDeAtraso: 26,
  tecnicoAtual: { nome: "Carlos", osAbertas: 9 },
  tecnicoSugerido: { nome: "Ana", osAbertas: 2 },
};
```

- É a **verdade** sobre a situação: a OS 48217 está 26 horas atrasada, Carlos tem 9 OS abertas e Ana tem 2.
- Por enquanto os valores estão escritos à mão e são fictícios. No Nível 2, a função `osForaDoPrazo` vai calcular isso a partir de uma lista de OS. No Nível 3, os dados virão do banco.
- **Regra 1 da Agnis:** quem descobre o fato é o código, e a IA nunca decide se uma OS está atrasada. Ela só recebe o fato pronto.

### 4. Schema, tipo e plano B

#### O schema

```ts
const cartaoSchema = z.object({
  titulo: z.string(),
  explicacao: z.string(),
});
```

É o **contrato** da resposta: um objeto com `titulo` e `explicacao`, os dois de texto. O schema tem dois usos:

1. **Instrução para o modelo.** O AI SDK transforma o schema em JSON Schema e o envia junto com o pedido, então o modelo sabe que formato deve devolver.
2. **Fiscal da resposta.** Quando a resposta chega, o AI SDK confere se ela segue o schema.

#### O tipo

```ts
type Cartao = z.infer<typeof cartaoSchema>;
```

O `z.infer` gera um tipo TypeScript a partir do schema. É o mesmo que escrever `{ titulo: string; explicacao: string }` à mão, com uma vantagem: se você acrescentar um campo no schema, o tipo muda junto. Uma única fonte de verdade.

#### O plano B

```ts
function textoPadrao(dados: typeof fato): Cartao {
  const { tecnicoAtual, tecnicoSugerido } = dados;
  return {
    titulo: `OS ${dados.numeroOS} está ${dados.horasDeAtraso} h atrasada`,
    explicacao: `${tecnicoAtual.nome} tem ${tecnicoAtual.osAbertas} OS abertas. ${tecnicoSugerido.nome} tem ${tecnicoSugerido.osAbertas}.`,
  };
}
```

- Monta o cartão **só com código**, usando template strings: `OS 48217 está 26 h atrasada`.
- O retorno é do tipo `Cartao`, então o plano B tem exatamente o mesmo formato da resposta da IA. Quem consome a rota, como a futura tela, não precisa tratar os dois casos de forma diferente.
- `typeof fato` usa o formato da constante `fato` como tipo do parâmetro. Funciona agora, enquanto o fato é fixo. Quando os fatos vierem de uma lista, vale criar um `type Fato` próprio.
- **Regras 2 e 3 da Agnis:** este texto nunca erra um número, porque cada número sai direto dos dados. E ele garante que o sistema funciona sem a IA.

### 5. A chamada para a IA

```ts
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
```

#### `export async function GET()`

No App Router do Next.js, o nome da função exportada define o método HTTP. Este arquivo fica em `app/api/agnis/route.ts`, então a função responde a `GET /api/agnis`. É `async` porque espera a resposta da Groq, que chega pela rede.

#### O que vai dentro de `generateText`

| Campo | O que faz |
| --- | --- |
| `model: groq("openai/gpt-oss-120b")` | Escolhe o modelo que a Groq vai rodar. |
| `output: Output.object({ schema })` | Pede uma resposta em JSON no formato do schema, e não um texto livre. |
| `system` | Instruções fixas: o papel da IA e as regras dela. Funciona como o "regulamento" que vale em toda chamada. |
| `prompt: JSON.stringify(fato)` | O conteúdo desta chamada: o fato transformado em texto JSON, porque o modelo só lê texto. |

#### O que volta

- `generateText` devolve um objeto com várias informações, como `text`, `usage` (tokens gastos) e `output`. A desestruturação `{ output }` pega só o objeto já conferido pelo schema.
- `output` já tem o tipo `{ titulo: string; explicacao: string }`, sem precisar de `any` nem de conversão.
- A resposta da rota leva três campos:
  - `fato`: para comparar o texto com os dados.
  - `cartao`: o texto escrito.
  - `origem: "ia"`: diz que quem escreveu foi o modelo.

#### Um ponto fraco que ainda existe

A frase "não invente números" no `system` é um **pedido**, não uma garantia. O modelo pode obedecer ou não, e nada no código confere os números do texto. Isso fica para o passo 10, com os evals.

### 6. O `catch`

```ts
  } catch (error) {
    console.error(error);
    return Response.json({ fato, cartao: textoPadrao(fato), origem: "texto-padrao" });
  }
}
```

- Se **qualquer coisa** dentro do `try` falhar, o código pula para cá.
- `console.error(error)`: o erro aparece no terminal do `npm run dev`, para você, e não para o usuário.
- A rota devolve o cartão do plano B com `origem: "texto-padrao"`. Para quem chama, a resposta tem o mesmo formato. Só o campo `origem` mostra o que aconteceu.
- Não há `status` na resposta, então ela sai com **HTTP 200**: para o usuário, o sistema funcionou.

---

## O caminho completo de uma chamada

```
Insomnia → GET /api/agnis
   ↓
monta o fato (código)
   ↓
generateText → Groq → modelo escreve o JSON
   ↓
AI SDK confere o JSON com o cartaoSchema
   ↓
 deu certo? ── sim → { fato, cartao da IA, origem: "ia" }
     │
     não (sem chave, rede, modelo fora do ar, JSON fora do formato)
     ↓
catch → { fato, cartao do textoPadrao, origem: "texto-padrao" }
```

## Exemplo de resposta

```json
{
  "fato": {
    "numeroOS": 48217,
    "horasDeAtraso": 26,
    "tecnicoAtual": { "nome": "Carlos", "osAbertas": 9 },
    "tecnicoSugerido": { "nome": "Ana", "osAbertas": 2 }
  },
  "cartao": {
    "titulo": "Reatribuição da OS 48217",
    "explicacao": "OS 48217 possui 26h de atraso. O técnico atual, Carlos, tem 9 OS abertas; recomenda-se transferir para Ana, que tem apenas 2 OS abertas."
  },
  "origem": "ia"
}
```

## Melhorias anotadas para depois

- `abortSignal: AbortSignal.timeout(8000)` no `generateText`, para não esperar a Groq para sempre.
- `maxRetries: 0` ou `1`, para o plano B responder mais rápido quando a chave está errada.
- `.describe()` nos campos do schema, para orientar melhor o modelo.
- O texto padrão mostra os fatos, mas ainda não sugere uma ação.
