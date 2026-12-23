# 🤖 Estudos de IA: Vercel AI SDK + Groq

Repositório de testes e aprendizados sobre IA aplicada com Next.js (App Router), AI SDK v6 e o provedor Groq.

## Como rodar

1. Instale as dependências: `npm install`
2. Crie um arquivo `.env.local` na **raiz do projeto**, ao lado do `package.json`:

   ```env
   GROQ_API_KEY=sua_chave
   ```

   A chave é criada em console.groq.com. Não use o prefixo `NEXT_PUBLIC_`, porque a chave deve ficar só no servidor.
3. Rode `npm run dev` e abra http://localhost:3000
4. Para rodar os testes: `npm test`. Eles não chamam a IA e não precisam da chave.

---

## 🗂️ Projetos

Este é um laboratório de estudo de IA e LLMs, do zero ao avançado. Cada projeto tem a sua pasta, numerada na ordem do estudo:

| # | Projeto | O que pratica | Código | Endereços | Documentação |
| --- | --- | --- | --- | --- | --- |
| 01 | **Fundamentos do AI SDK** | `generateText`, saída estruturada e chat com streaming | [app/(01-fundamentos)](<app/(01-fundamentos)>) | `/api/aula/example`, `/api/aula/forum`, `/api/aula/chat` | [AULA.md](docs/01-fundamentos/AULA.md) |
| 02 | **Assistente do portfólio** | Chat com `useChat`, contexto fixo no `system` e markdown | [app/(02-assistente-portfolio)](<app/(02-assistente-portfolio)>) | `/` e `/api/AssistentePabloCruz` | [Assistente.md](docs/02-assistente-portfolio/Assistente.md) e [Frontend.md](docs/02-assistente-portfolio/Frontend.md) |
| 03 | **Gerador de posts** | Ler perfil e repositórios do GitHub e escrever posts. A tela antiga deu lugar ao assistente, e só o backend ficou | [app/(03-gerador-de-posts)](<app/(03-gerador-de-posts)>) | `/api/github`, `/api/repos`, `/api/posts` | sem documentação |
| 04 | **Mini Agnis** | Fatos no código e texto pela IA, plano B, regra testada e tela | [app/(04-mini-agnis)](<app/(04-mini-agnis)>) e [lib/agnis](lib/agnis) | `/agnis`, `/api/agnis`, `/api/agnis/atrasadas` | [EXPLICACAO.md](docs/04-mini-agnis/EXPLICACAO.md) |

### Como as pastas funcionam

```
app/
├── (01-fundamentos)/
├── (02-assistente-portfolio)/   ← inclui a página inicial (page.tsx)
├── (03-gerador-de-posts)/
├── (04-mini-agnis)/
├── layout.tsx                   ← layout comum a todos
└── globals.css
lib/agnis/                       ← regra e testes da Agnis
docs/                            ← uma pasta de documentação por projeto
```

As pastas entre parênteses são **grupos de rotas** do Next.js. Elas organizam os arquivos, mas **não entram no endereço**: `app/(04-mini-agnis)/api/agnis/route.ts` responde em `/api/agnis`. Por isso, os endereços de todos os projetos continuam os mesmos de antes da reorganização.

---

## 🛠️ Mini Agnis

Uma assistente para o gestor de uma equipe técnica. Ela mostra quais ordens de serviço (OS) precisam de decisão e sugere uma ação. É construída aos poucos, numa trilha de 19 passos em 5 níveis, do iniciante ao avançado.

Três regras valem em todos os níveis:

1. O código encontra os fatos. A IA só escreve. Uma pessoa decide.
2. Nenhum número do texto pode vir da IA. Todos vêm dos dados.
3. Se a IA falhar, o sistema continua funcionando com um texto padrão.

- **Guia de estudo:** [.claude/skills/mini-agnis/SKILL.md](.claude/skills/mini-agnis/SKILL.md). Também é uma skill do Claude Code, carregada ao trabalhar na Agnis.
- **Progresso visual:** [Mini Agnis em 19 passos](https://claude.ai/artifact/49rGjvye6eGAii57z2AdYD)
- **Código:** [app/(04-mini-agnis)](<app/(04-mini-agnis)>) e [lib/agnis](lib/agnis)
- **Explicação do código:** [docs/04-mini-agnis/EXPLICACAO.md](docs/04-mini-agnis/EXPLICACAO.md), atualizada a cada passo

### Andamento

| Nível | O que entra | Situação |
| --- | --- | --- |
| 1. Iniciante | Cartão escrito pela IA, com texto padrão se ela falhar | Em andamento |
| 2. Básico | Regra de prazo, testes, tela e botões Aprovar e Ignorar | Em andamento |
| 3. Intermediário | Banco, permissão, fila e evals no CI | A fazer |
| 4. Intermediário+ | LangSmith, chat com ferramentas e limite de uso | A fazer |
| 5. Avançado | RAG com pgvector, Python, LangGraph e nuvem | A fazer |

### Testar a rota

- `GET http://localhost:3000/api/agnis/atrasadas` mostra a lista de 6 OS fictícias e quais estão atrasadas. Não usa IA.
- `GET http://localhost:3000/api/agnis` devolve um cartão para cada OS atrasada:

```json
[
  {
    "fato": { "numeroOS": 48217, "prioridade": "alta", "horasDeAtraso": 26, "tecnico": "Carlos" },
    "cartao": { "titulo": "...", "explicacao": "..." },
    "origem": "ia"
  }
]
```

- `origem: "ia"`: o texto foi escrito pelo modelo, com `generateText` e `Output.object`.
- `origem: "texto-padrao"`: a IA falhou, por exemplo com a chave errada, e o código montou o texto sozinho.

---

## 📝 Teste 01: Geração de texto simples (`generateText`)

**Objetivo:** validar a conexão com a API da Groq e testar a resposta criativa do modelo.

- **Método:** `generateText`
- **Stack:** `@ai-sdk/groq`, Next.js App Router
- **Resultado esperado:** uma string de texto puro com a personalidade definida no `system`.

```typescript
import { createGroq } from "@ai-sdk/groq";
import { generateText } from "ai";
import { NextResponse } from "next/server";

const groq = createGroq({
  apiKey: process.env.GROQ_API_KEY,
});

export async function POST() {
  try {
    const { text } = await generateText({
      model: groq("llama-3.3-70b-versatile"),
      system: "Você é um assistente de IA humorístico",
      prompt: "Quanto que é 2+2",
    });

    return NextResponse.json({ message: text });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Erro na IA" }, { status: 500 });
  }
}
```

## 📊 Teste 02: Saída estruturada (`Output.object`)

**Objetivo:** gerar dados estruturados e tipados (JSON) que a aplicação usa direto, sem tratar a resposta como texto solto.

### ⚙️ Funcionamento

Um schema feito com **Zod** obriga a IA a seguir uma estrutura rigorosa. Se a IA mandar um campo faltando ou com tipo errado, o SDK recusa a resposta.

No AI SDK v6, a saída estruturada é feita com `generateText` e `Output.object`. O `generateObject`, usado nas primeiras versões deste teste, é a forma antiga.

```typescript
import { createGroq } from "@ai-sdk/groq";
import { generateText, Output } from "ai";
import { z } from "zod";

const groq = createGroq({ apiKey: process.env.GROQ_API_KEY });

// 1. Definição da estrutura esperada (schema)
const questionSchema = z.object({
  questions: z.array(
    z.object({
      question: z.string(),
      options: z.array(z.string()),
      answer: z.string(),
    }),
  ),
});

export async function POST() {
  const { output } = await generateText({
    model: groq("openai/gpt-oss-120b"),
    output: Output.object({ schema: questionSchema }),
    system: "Você é um gerador de questões técnico.",
    prompt: "Gere uma questão sobre TypeScript.",
  });

  // O 'output' já vem tipado conforme o questionSchema
  return Response.json(output);
}
```
