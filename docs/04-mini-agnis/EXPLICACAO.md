# Mini Agnis: como o código funciona

Explicação do código da Agnis, parte por parte. Este arquivo é atualizado a cada passo da trilha, para acompanhar a evolução e estudar.

- Guia de estudo: [.claude/skills/mini-agnis/SKILL.md](../../.claude/skills/mini-agnis/SKILL.md)
- Código explicado aqui:
  - [lib/agnis/osForaDoPrazo.ts](../../lib/agnis/osForaDoPrazo.ts): os dados e a regra de prazo
  - [lib/agnis/osForaDoPrazo.test.ts](../../lib/agnis/osForaDoPrazo.test.ts): os testes da regra
  - [app/(04-mini-agnis)/api/agnis/route.ts](<../../app/(04-mini-agnis)/api/agnis/route.ts>): um cartão para cada OS atrasada
  - [app/(04-mini-agnis)/api/agnis/atrasadas/route.ts](<../../app/(04-mini-agnis)/api/agnis/atrasadas/route.ts>): rota de conferência da regra, sem IA
  - [app/(04-mini-agnis)/agnis/page.tsx](<../../app/(04-mini-agnis)/agnis/page.tsx>): a página `/agnis`, que mostra os cartões
  - [app/(04-mini-agnis)/agnis/botoesDecisao.tsx](<../../app/(04-mini-agnis)/agnis/botoesDecisao.tsx>): os botões "Aprovar" e "Ignorar" de cada cartão

### Onde fica cada arquivo

O repositório reúne 4 projetos de estudo. A Agnis é o quarto e mora em `app/(04-mini-agnis)/`.

Uma pasta entre parênteses é um **grupo de rotas** do Next.js: ela organiza os arquivos, mas **não entra no endereço**. Por isso, `app/(04-mini-agnis)/api/agnis/route.ts` continua respondendo em `/api/agnis`, e `app/(04-mini-agnis)/agnis/page.tsx` responde em `/agnis`.

A regra de prazo fica em `lib/agnis/` porque não é rota nem página: é código comum, que as rotas e os testes importam com `@/lib/agnis/...`.

## Evolução

| Passo | O que mudou | Commit |
| --- | --- | --- |
| 1 | A rota manda um fato fixo para a IA e recebe `titulo` e `explicacao` com `Output.object` | `fd1297b` |
| 2 | Se a IA falhar, o `catch` devolve um cartão montado pelo código (`textoPadrao`) e o campo `origem` diz quem escreveu | `db81278` |
| 3 | O fato fixo sai. Uma lista de 6 OS fictícias passa pela função `osForaDoPrazo`, e a rota gera um cartão para cada OS atrasada | `e998046` |
| 4 | Vitest instalado e 4 testes do `osForaDoPrazo`: atrasada, no prazo, concluída e sem técnico. Nenhum chama a IA | `1cbabc6` |
| — | Reorganização: cada projeto do repositório ganhou a sua pasta, e a Agnis foi para `app/(04-mini-agnis)/`. Os endereços não mudaram | `7887c4f` |
| 5 | Página `/agnis` com um cartão para cada OS atrasada e os estados de carregando, erro e vazio | `50eab86` |
| 6 | Botões "Aprovar" e "Ignorar" em cada cartão. Depois da decisão, os botões somem e o cartão mostra o resultado | este passo |

### O que mudou do passo 2 para o 3

| Antes | Depois |
| --- | --- |
| Um `fato` escrito à mão, com `horasDeAtraso: 26` digitado | O fato é calculado: `abertaHaHoras - PRAZO_EM_HORAS[prioridade]` |
| A rota devolvia **um** cartão | A rota devolve uma **lista** de cartões, um por OS atrasada |
| Tudo no `GET` | Dividido em funções: `montarFato`, `textoPadrao`, `gerarCartao` e `GET` |
| Os dados ficavam na rota | Os dados e a regra foram para `lib/agnis/`, fora da pasta de rotas |

---

## Código e LLM: quem faz o quê

Desde o passo 3, o `/api/agnis` junta código de verdade e LLM, e cada um faz uma parte diferente.

| Parte | Quem faz | Onde |
| --- | --- | --- |
| Guardar as OS | código | `ordens` em `lib/agnis/osForaDoPrazo.ts` |
| Decidir quais estão atrasadas | código | `osForaDoPrazo` |
| Calcular as horas de atraso | código | `montarFato` (34 − 8 = 26) |
| Escrever o texto do cartão | **LLM** | `gerarCartao`, com `generateText` |
| Conferir o formato do texto | código (Zod) | `cartaoSchema` com `Output.object` |
| Escrever o texto se a LLM falhar | código | `textoPadrao` |
| Aprovar ou ignorar | pessoa | `BotoesDecisao`, na página `/agnis` |

A LLM aparece **uma vez**, no meio do caminho, e só para redigir. Tudo antes dela (os fatos) e tudo em volta dela (formato e plano B) é código.

### Por que dividir assim

- **Código** é bom no que precisa dar sempre o mesmo resultado: comparar prazos, fazer contas, filtrar listas. Ele não erra uma subtração e dá para testar.
- **A LLM** é boa no que é difícil de programar: transformar `{ horasDeAtraso: 26, tecnico: "Carlos" }` numa frase clara para um gestor.

Se a LLM decidisse quais OS estão atrasadas, ela poderia errar, e cada chamada poderia dar uma resposta diferente. Assim, quem acerta os fatos é o código, e a LLM só deixa o texto legível.

### O que ainda não está garantido

A LLM recebe os números certos, mas **escreve** o texto livremente. Ela poderia trocar o 26 por 62, e nada no código perceberia. A frase "não invente números" no `system` é um pedido, não uma trava.

Essa garantia chega em duas etapas:

- **Passo 10 (evals):** um teste confere se cada número do texto existe no fato.
- **Passo 12 (ferramentas):** o caminho se inverte, e a LLM passa a **chamar** o seu código, por exemplo `osForaDoPrazo` como ferramenta, para responder perguntas no chat. Mesmo assim, quem calcula continua sendo o código.

### O padrão por trás

Esse jeito de trabalhar, em que o código busca os fatos e a LLM só escreve a partir deles, é a base de quase todo produto sério com IA. O RAG, do Nível 5, é a mesma ideia: o código busca os documentos e a LLM só escreve a resposta em cima deles.

---

## `lib/agnis/osForaDoPrazo.ts`: os dados e a regra

Este arquivo não sabe nada de IA nem de HTTP. É só TypeScript puro, e por isso dá para testar sem a Groq (passo 4).

Ele fica em `lib/` porque mais de uma rota usa o mesmo código: `/api/agnis` e `/api/agnis/atrasadas`. O `@/` do import é um atalho para a raiz do projeto, configurado no `tsconfig.json`.

### 1. Os tipos

```ts
export type Prioridade = "alta" | "media" | "baixa" | "baixa";

export type OS = {
  numero: number;
  prioridade: Prioridade;
  abertaHaHoras: number;
  concluida: boolean;
  tecnico: string | null;
};
```

- `Prioridade` é uma **união de textos**: só esses três valores são aceitos. Escrever `"urgente"` dá erro no editor, antes de rodar.
- O `"baixa"` aparece duas vezes. Não quebra nada, porque o TypeScript junta valores repetidos, mas pode ser apagado.
- `tecnico: string | null` diz que uma OS pode não ter técnico. O `null` obriga o código a tratar esse caso.

### 2. A tabela de prazos

```ts
export const PRAZO_EM_HORAS: Record<Prioridade, number> = {
  alta: 8,
  media: 24,
  baixa: 72,
};
```

- `Record<Prioridade, number>` significa "um objeto com uma chave para **cada** prioridade, e cada valor é um número".
- Se você criar uma prioridade nova no tipo e esquecer de colocar o prazo dela aqui, o TypeScript avisa.
- É uma **regra de negócio**: fica no código, em um só lugar. A IA nunca decide o prazo.

### 3. A lista de OS

```ts
export const ordens: OS[] = [
  { numero: 48217, prioridade: "alta",  abertaHaHoras: 34, concluida: false, tecnico: "Carlos" },
  { numero: 48218, prioridade: "media", abertaHaHoras: 30, concluida: false, tecnico: null },
  // ...mais 4
];
```

As 6 OS foram escolhidas para cobrir todos os casos da regra:

| OS | Prioridade | Aberta há | Prazo | Situação |
| --- | --- | --- | --- | --- |
| 48217 | alta | 34 h | 8 h | **atrasada** (26 h) |
| 48218 | média | 30 h | 24 h | **atrasada** (6 h), sem técnico |
| 48219 | média | 24 h | 24 h | no prazo (exatamente no limite) |
| 48220 | baixa | 50 h | 72 h | no prazo |
| 48221 | alta | 40 h | 8 h | passou do prazo, mas está **concluída** |
| 48222 | alta | 3 h | 8 h | no prazo |

A 48219 é o caso de borda: com 24 h e prazo de 24 h, ela **não** está atrasada, porque a comparação usa `>` e não `>=`.

### 4. A regra `osForaDoPrazo`

```ts
export function osForaDoPrazo(lista: OS[]): OS[] {
  return lista.filter((os) => {
    return os.abertaHaHoras > PRAZO_EM_HORAS[os.prioridade] && !os.concluida;
  });
}
```

- `filter` percorre a lista e mantém só as OS em que a função devolve `true`.
- `PRAZO_EM_HORAS[os.prioridade]` busca o prazo certo para cada OS: 8, 24 ou 72.
- Uma OS só está atrasada se as **duas** condições forem verdadeiras:
  1. passou do prazo;
  2. não está concluída (`!os.concluida`).
- É uma **função pura**: com a mesma lista, sempre devolve o mesmo resultado, sem chamar rede nem banco. Por isso é fácil de testar.

---

## `lib/agnis/osForaDoPrazo.test.ts`: os testes da regra

Um **teste unitário** chama uma função com uma entrada conhecida e confere a saída. O `osForaDoPrazo` é uma função pura, sem rede, sem banco e sem IA. Por isso os testes:

- rodam em milissegundos (a última execução levou cerca de 200 ms);
- não gastam tokens e não precisam da chave da Groq;
- dão sempre o mesmo resultado.

Para rodar: `npm test`.

### 1. A instalação do Vitest

O Vitest é o executor de testes. Ele acha os arquivos que terminam em `.test.ts`, roda cada teste e mostra quais passaram.

No `package.json`:

```json
"scripts": {
  "test": "vitest run"
}
```

- `vitest run` roda os testes **uma vez** e termina. Sem o `run`, o Vitest fica observando os arquivos e roda de novo a cada mudança, o que é útil enquanto você escreve.
- O `vitest` entrou nas `devDependencies`, porque só é usado no desenvolvimento e não vai para a aplicação.

**Um problema na instalação:** o `npm install -D vitest` falhou com `ERESOLVE`. O projeto pedia `@types/node` `^20`, e o Vitest 5 exige 22 ou mais. Como a máquina roda o Node 24, o `@types/node` foi atualizado para `^24`, para os tipos baterem com o Node usado de verdade. Usar `--legacy-peer-deps` teria só escondido o conflito.

### 2. Os imports e a OS base

```ts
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
```

- `describe` agrupa os testes, `it` é um teste, e `expect` faz a conferência.
- O teste importa a função direto de `./osForaDoPrazo`. Não passa pela rota nem pelo Next.
- `base` é uma OS válida e completa. Cada teste copia a base com spread (`{ ...base, ... }`) e muda **só o campo que interessa**. Assim, quem lê o teste vê na hora o que está sendo testado.

### 3. Os 4 testes

```ts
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
```

| Teste | Entrada | Esperado | O que garante |
| --- | --- | --- | --- |
| atrasada | alta, 10 h | `[os]` | Passou de 8 h, então aparece. |
| no prazo | alta, **8 h** | `[]` | Exatamente no prazo **não** é atraso, porque a regra usa `>`. É o caso de borda, o que mais pega erro. |
| concluída | alta, 40 h, concluída | `[]` | Bem além do prazo, mas concluída. Fica claro que é o `concluida` que tira a OS da lista. |
| sem técnico | alta, 10 h, `tecnico: null` | `[os]` | A função não olha o técnico. A OS sem responsável é a que mais precisa de decisão, então tem de aparecer. |

- `toEqual` compara o **conteúdo** das listas, item por item. `toBe` compararia se é o mesmo objeto na memória, o que não serve aqui.
- O teste "sem técnico" protege contra uma mudança futura. Se alguém escrever `os.tecnico &&` no filtro achando que está protegendo o código, este teste falha e avisa.

### 4. A prova de que os testes funcionam

Um teste que nunca falha não protege nada. Por isso, o prazo da `alta` foi trocado de propósito para `100`:

- **2 testes falharam**: "devolve a OS atrasada" e "devolve a OS atrasada sem técnico". Com 10 h e prazo de 100 h, as duas deixam de estar atrasadas.
- Com o prazo de volta em `8`, os 4 passaram de novo.

Isso mostra que os testes dependem de verdade da regra.

---

## `app/(04-mini-agnis)/api/agnis/atrasadas/route.ts`: conferir a regra

```ts
import { ordens, osForaDoPrazo } from "@/lib/agnis/osForaDoPrazo";

export async function GET() {
  return Response.json({ ordens, atrasadas: osForaDoPrazo(ordens) });
}
```

- Responde a `GET /api/agnis/atrasadas`, porque a pasta é `agnis/atrasadas/`.
- Devolve a lista completa e as atrasadas, lado a lado, para comparar com os olhos.
- **Não chama a IA.** Serve para conferir que a regra está certa antes de gastar tokens.
- Resposta atual: `atrasadas` traz só a 48217 e a 48218.

---

## `app/(04-mini-agnis)/api/agnis/route.ts`, parte por parte

### 1. Imports

```ts
import { createGroq } from "@ai-sdk/groq";
import { generateText, Output } from "ai";
import { z } from "zod";
import { ordens, osForaDoPrazo, PRAZO_EM_HORAS, type OS } from "@/lib/agnis/osForaDoPrazo";
```

- **`createGroq`**: cria a ligação com a Groq, a empresa que roda o modelo de IA.
- **`generateText`**: manda o pedido para o modelo e espera a resposta inteira.
- **`Output`**: diz em que formato a resposta deve vir. Sem ele, a resposta seria só um texto solto.
- **`z`**: o Zod, que descreve o formato de um objeto.
- **A linha nova** traz os dados e a regra de `lib/agnis`. O `type OS` importa só o tipo: ele some depois da compilação e não vira código JavaScript.

### 2. Conexão com a Groq

```ts
const groq = createGroq({ apiKey: process.env.GROQ_API_KEY });
```

- Lê a chave do `.env.local` e guarda em `groq` uma função que cria modelos: `groq("nome-do-modelo")`.
- **`process.env` só existe no servidor.** A chave nunca chega ao navegador.
- O `.env.local` precisa ficar na **raiz do projeto**, ao lado do `package.json`. Um arquivo dentro de `app/` é ignorado pelo Next.
- Se a chave estiver vazia, nada quebra nesta linha. O erro só aparece quando a chamada acontece, dentro de `gerarCartao`.

### 3. Schema e tipo do cartão

```ts
const cartaoSchema = z.object({
  titulo: z.string(),
  explicacao: z.string(),
});

type Cartao = z.infer<typeof cartaoSchema>;
```

O schema é o **contrato** da resposta e tem dois usos:

1. **Instrução para o modelo.** O AI SDK transforma o schema em JSON Schema e o envia junto com o pedido.
2. **Fiscal da resposta.** Quando a resposta chega, o AI SDK confere se ela segue o schema.

O `z.infer` gera o tipo TypeScript `{ titulo: string; explicacao: string }` a partir do schema. Se o schema mudar, o tipo muda junto.

### 4. `montarFato`: o código calcula os fatos

```ts
function montarFato(os: OS) {
  return {
    numeroOS: os.numero,
    prioridade: os.prioridade,
    horasDeAtraso: os.abertaHaHoras - PRAZO_EM_HORAS[os.prioridade],
    tecnico: os.tecnico ?? "sem técnico",
  };
}

type Fato = ReturnType<typeof montarFato>;
```

- Transforma uma `OS` crua no **fato** que a IA vai receber. Só vai para a IA o que ela precisa para escrever.
- **`horasDeAtraso` é calculado pelo código**: 34 − 8 = 26. No passo 1 esse número era digitado à mão. Agora vem da conta, e é a regra 2 da Agnis aplicada: nenhum número vem da IA.
- `os.tecnico ?? "sem técnico"`: o `??` usa o texto da direita quando o valor da esquerda é `null` ou `undefined`.
- `ReturnType<typeof montarFato>` cria o tipo `Fato` a partir do que a função devolve. Não é preciso escrever o tipo à mão.

### 5. `textoPadrao`: o plano B

```ts
function textoPadrao(fato: Fato): Cartao {
  return {
    titulo: `OS ${fato.numeroOS} está ${fato.horasDeAtraso} h atrasada`,
    explicacao: `Prioridade ${fato.prioridade}. Técnico: ${fato.tecnico}.`,
  };
}
```

- Monta o cartão **só com código**, usando template strings.
- Agora recebe um `Fato` como parâmetro, e não a constante fixa do passo 2. Funciona para qualquer OS.
- O retorno é do tipo `Cartao`, o mesmo formato da resposta da IA. Quem consome a rota não precisa tratar os dois casos de forma diferente.
- **Regras 2 e 3 da Agnis:** este texto nunca erra um número e garante que o sistema funciona sem a IA.

### 6. `gerarCartao`: a IA escreve um cartão

```ts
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
```

No passo 2, este código ficava dentro do `GET`. Agora é uma função que cuida de **um** fato. A grande diferença é que ela devolve um objeto comum, e não um `Response`, porque quem monta a resposta HTTP passou a ser o `GET`.

O que vai dentro de `generateText`:

| Campo | O que faz |
| --- | --- |
| `model` | Escolhe o modelo que a Groq vai rodar. |
| `output: Output.object({ schema })` | Pede uma resposta em JSON no formato do schema. |
| `system` | Instruções fixas: o papel da IA e as regras dela. Valem em toda chamada. |
| `prompt: JSON.stringify(fato)` | O conteúdo desta chamada: o fato em texto JSON, porque o modelo só lê texto. |

O `try/catch` fica **em cada cartão**. Se a chamada de uma OS falhar, só aquele cartão cai no plano B, e os outros continuam vindo da IA.

**Um ponto fraco que ainda existe:** "não invente números" no `system` é um **pedido**, não uma garantia. Nada no código confere os números do texto. Isso fica para o passo 10, com os evals.

### 7. `GET`: um cartão para cada OS atrasada

```ts
export async function GET() {
  const fatos = osForaDoPrazo(ordens).map(montarFato);
  const cartoes = await Promise.all(fatos.map(gerarCartao));
  return Response.json(cartoes);
}
```

Três linhas, uma para cada papel da regra 1 da Agnis:

1. **O código encontra os fatos:** `osForaDoPrazo` escolhe as OS atrasadas, e `.map(montarFato)` transforma cada uma em fato.
2. **A IA escreve:** `fatos.map(gerarCartao)` cria uma chamada para cada fato.
3. **A rota responde** com a lista de cartões. A pessoa decide depois, nos botões "Aprovar" e "Ignorar" da página.

Sobre o `Promise.all`:

- `fatos.map(gerarCartao)` devolve uma lista de **promessas**, uma por OS. As chamadas para a Groq começam todas juntas.
- `Promise.all` espera **todas** terminarem e devolve os resultados na mesma ordem dos fatos.
- Com 2 OS, as chamadas rodam **em paralelo**: a rota leva o tempo da chamada mais lenta, e não a soma das duas.
- O `Promise.all` falharia inteiro se uma promessa desse erro. Aqui isso não acontece, porque cada `gerarCartao` tem o próprio `try/catch` e sempre devolve um cartão.

---

## `app/(04-mini-agnis)/agnis/page.tsx`: a tela dos cartões

A página só **mostra** o que a rota devolve. Ela não calcula atraso nem chama a IA: pede os cartões para `/api/agnis` e desenha cada um. Assim, a regra e a chave da Groq continuam no servidor.

### Onde a página fica

O arquivo fica em `app/(04-mini-agnis)/agnis/page.tsx` e responde em `/agnis`.

No começo, ele foi criado em `app/api/agnis/page.tsx`, ao lado do `route.ts`. **Isso não funciona:** o Next não deixa um `page` e um `route` na mesma pasta, porque os dois disputariam o mesmo endereço. Uma regra prática:

- pastas com `api/` guardam rotas que devolvem dados (`route.ts`);
- as outras guardam páginas (`page.tsx`).

### 1. `"use client"` e o tipo `Item`

```tsx
"use client";

import { useEffect, useState } from "react";

type Item = {
  fato: { numeroOS: number; horasDeAtraso: number };
  cartao: { titulo: string; explicacao: string };
  origem: "ia" | "texto-padrao";
};
```

- No App Router, os componentes rodam **no servidor** por padrão. `"use client"` faz este componente rodar **no navegador**, o que é necessário para usar `useState` e `useEffect`.
- `Item` descreve um elemento da lista que a rota devolve. Ele só declara os campos que a tela usa: o fato tem mais campos, mas a página não precisa deles.
- `origem: "ia" | "texto-padrao"` diz à tela que só existem esses dois valores.

### 2. Os estados

```tsx
// null = ainda carregando
const [itens, setItens] = useState<Item[] | null>(null);
const [erro, setErro] = useState(false);
```

A tela tem 4 situações, e cada uma aparece de um jeito:

| Situação | Como o código sabe | O que a pessoa vê |
| --- | --- | --- |
| Carregando | `itens === null` | "A Agnis está escrevendo os avisos..." |
| Erro | `erro === true` | "Não foi possível carregar os avisos. Tente de novo." |
| Vazio | `itens.length === 0` | "Nenhuma OS atrasada. Tudo no prazo." |
| Com cartões | `itens.length > 0` | um cartão para cada OS |

O `null` separa **"ainda não chegou"** de **"chegou vazio"**. Se o valor inicial fosse `[]`, a página mostraria "Nenhuma OS atrasada" durante o carregamento, o que seria mentira.

### 3. Buscar os cartões

```tsx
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
```

- `useEffect` com `[]` no final roda **uma vez**, logo depois que a página aparece.
- A função `carregar` é criada lá dentro porque a função passada ao `useEffect` não pode ser `async`.
- **`if (!resposta.ok)` é importante:** o `fetch` só dá erro quando a rede falha. Se a rota devolver um 500, o `fetch` considera que deu certo. Essa linha transforma qualquer status fora de 2xx em erro, e o `catch` cuida dele.
- O `console.error` fica no console do **navegador**, e não no terminal do `npm run dev`, porque este código roda no navegador.

### 4. Os retornos antecipados

```tsx
if (erro) {
  return <p className="p-8">Não foi possível carregar os avisos. Tente de novo.</p>;
}

if (itens === null) {
  return <p className="p-8">A Agnis está escrevendo os avisos...</p>;
}
```

Cada `if` encerra a função com uma tela diferente. Depois deles, o TypeScript sabe que `itens` é uma lista, e não `null`. Por isso o `itens.map` abaixo não precisa de verificação extra.

### 5. Os cartões

```tsx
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
```

- `itens.map` transforma cada item em um `<article>`, que é o cartão.
- `<BotoesDecisao />`, no fim de cada cartão, é o componente dos botões, explicado na próxima seção. Ele é importado no topo com `import { BotoesDecisao } from "./botoesDecisao";`.
- `key={item.fato.numeroOS}` dá a cada cartão um identificador estável. O React usa isso para saber qual cartão é qual quando a lista muda. O índice da lista não serviria, porque muda quando um item sai.
- A linha pequena no rodapé mostra **os números vindos do fato**, e não do texto da IA. Mesmo que a IA escrevesse um número errado na explicação, o número certo estaria logo abaixo. É a regra 2 aparecendo na tela.
- "escrito pela IA" ou "texto padrão" deixa o gestor saber quem escreveu o aviso.
- As classes são do Tailwind. `text-muted-foreground` é uma cor do tema do projeto, definida em `app/globals.css`.

### O que a pessoa vê, em ordem

```
abre /agnis
   ↓
"A Agnis está escrevendo os avisos..."   (itens === null)
   ↓
fetch("/api/agnis") → o servidor chama a Groq para cada OS atrasada
   ↓
 chegou com status 2xx? ── não → mensagem de erro
     │ sim
     ↓
 lista vazia? ── sim → "Nenhuma OS atrasada. Tudo no prazo."
     │ não
     ↓
um cartão para a 48217 e outro para a 48218
```

### Testes manuais dos estados de erro e vazio

Os dois estados foram testados mudando o código por um instante e lendo a página no Chrome sem janela (`--headless --dump-dom`), que mostra a tela **depois** que o JavaScript roda. As mudanças foram desfeitas em seguida.

| Teste | Mudança temporária | O que a rota devolveu | O que a página mostrou |
| --- | --- | --- | --- |
| Erro | `fetch("/api/agnis-errado")` na página | HTTP 404 | "Não foi possível carregar os avisos. Tente de novo." |
| Vazio | `osForaDoPrazo([])` na rota | HTTP 200 com `[]` | "Nenhuma OS atrasada. Tudo no prazo." |

- No teste de erro, quem transformou o 404 em erro foi o `if (!resposta.ok)`. Sem essa linha, a página tentaria ler a resposta do 404 como lista de cartões.
- No teste de vazio, a rota **não** falhou: respondeu 200 com uma lista vazia. A página separou "chegou vazio" de "ainda carregando" graças ao `null` inicial.

---

## `app/(04-mini-agnis)/agnis/botoesDecisao.tsx`: a pessoa decide

É aqui que entra a terceira parte da regra 1: **uma pessoa decide**. A IA só escreveu o aviso. Quem aprova ou ignora é o gestor.

```tsx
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
```

### 1. O tipo `Estado`

```tsx
type Estado = "pendente" | "aprovado" | "ignorado";
```

Os três momentos possíveis de um cartão. Com a união de textos, o TypeScript recusa qualquer outro valor: `setEstado("aprovad")`, com erro de digitação, dá erro no editor.

### 2. O estado começa em `"pendente"`

```tsx
const [estado, setEstado] = useState<Estado>("pendente");
```

- Todo cartão nasce sem decisão.
- **Cada `<BotoesDecisao />` tem o próprio `useState`.** A página desenha um componente por cartão, então cada um guarda a sua decisão. Aprovar a 48217 não muda a 48218.
- É por isso que a `key={item.fato.numeroOS}` do cartão importa: ela garante que o React ligue cada decisão à OS certa, mesmo se a lista mudar de ordem.

### 3. Depois da decisão, os botões somem

```tsx
if (estado !== "pendente") {
  return <p ...>{estado === "aprovado" ? "Aprovado" : "Ignorado"}</p>;
}
```

- `!==` quer dizer "diferente de". Se o estado não é `"pendente"`, só pode ser `"aprovado"` ou `"ignorado"`: a pessoa já decidiu.
- Daria para escrever `estado === "aprovado" || estado === "ignorado"`, mas `!== "pendente"` é mais curto e continua certo se um dia surgir outro estado de decisão.
- Como os botões **somem**, não dá para clicar duas vezes. É o critério do passo 6: o cartão não aceita um segundo clique.

### 4. Os botões

```tsx
<Button onClick={() => setEstado("aprovado")}>Aprovar</Button>
<Button variant="outline" onClick={() => setEstado("ignorado")}>Ignorar</Button>
```

- `Button` é o botão do projeto, em `components/ui/button.tsx`, gerado pelo shadcn.
- `onClick={() => setEstado(...)}` passa uma **função** que o React chama no clique. Escrever `onClick={setEstado("aprovado")}`, sem a seta, chamaria o `setEstado` na hora de desenhar, e não no clique.
- `variant="outline"` deixa o Ignorar só com a borda. O Aprovar continua sendo o destaque.

### O ciclo de um clique

```
estado = "pendente"  →  mostra [Aprovar] [Ignorar]
        ↓ clique em Aprovar
setEstado("aprovado")  →  o React desenha o componente de novo
        ↓
estado !== "pendente" é verdadeiro  →  mostra "Aprovado"
```

### O que ainda falta

A decisão vive **só na memória do navegador**. Ao recarregar a página, todos os cartões voltam para "pendente", e ninguém fica sabendo quem aprovou o quê. Isso é resolvido no Nível 3:

- **Passo 7:** salvar a decisão e a auditoria no banco.
- **Passo 8:** só o gestor pode aprovar, conferido no servidor. Esconder o botão na tela não basta.

---

## O caminho completo de uma chamada

```
Insomnia → GET /api/agnis
   ↓
ordens (6 OS fictícias)
   ↓
osForaDoPrazo → 48217 e 48218        (código: regra de prazo)
   ↓
montarFato → horasDeAtraso 26 e 6    (código: faz a conta)
   ↓
Promise.all: gerarCartao para cada fato, em paralelo
   ├── 48217 → Groq → JSON conferido pelo schema → origem "ia"
   └── 48218 → Groq → falhou? → textoPadrao → origem "texto-padrao"
   ↓
[ cartão da 48217, cartão da 48218 ]
```

## Exemplo de resposta

`GET /api/agnis`:

```json
[
  {
    "fato": { "numeroOS": 48217, "prioridade": "alta", "horasDeAtraso": 26, "tecnico": "Carlos" },
    "cartao": {
      "titulo": "OS 48217 - Atraso de 26h",
      "explicacao": "Prioridade alta. Técnico Carlos com 26 horas de atraso."
    },
    "origem": "ia"
  },
  {
    "fato": { "numeroOS": 48218, "prioridade": "media", "horasDeAtraso": 6, "tecnico": "sem técnico" },
    "cartao": {
      "titulo": "OS 48218 atrasada",
      "explicacao": "A ordem de serviço 48218 está com prioridade média, apresenta 6 horas de atraso e ainda não possui técnico designado."
    },
    "origem": "ia"
  }
]
```

## Melhorias anotadas para depois

- `abortSignal: AbortSignal.timeout(8000)` no `generateText`, para não esperar a Groq para sempre.
- `maxRetries: 0` ou `1`, para o plano B responder mais rápido quando a chave está errada.
- `.describe()` nos campos do schema, para orientar melhor o modelo.
- O texto padrão mostra os fatos, mas ainda não sugere uma ação.
- `origem` sai com o tipo `string`. Com `origem: "ia" as const`, a tela do passo 5 saberia que só existem dois valores possíveis.
