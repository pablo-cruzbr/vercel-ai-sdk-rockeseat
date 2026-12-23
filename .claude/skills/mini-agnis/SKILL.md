---
name: mini-agnis
description: Guia de estudo da Mini Agnis, assistente de IA para ordens de serviço. Use sempre que for ajudar em qualquer coisa das pastas app/(04-mini-agnis) e lib/agnis, da página /agnis ou da trilha de 19 passos da Mini Agnis.
---

# Mini Agnis: guia de estudo

Este arquivo orienta o assistente de código (Claude Code, Cursor ou outro) e a mim. Leia inteiro antes de ajudar em qualquer coisa da pasta `agnis`.

Versão visual, com o progresso de cada passo: https://claude.ai/artifact/49rGjvye6eGAii57z2AdYD

## A ideia

A mini Agnis é uma assistente para o gestor de uma equipe técnica. Ela mostra quais ordens de serviço (OS) precisam de decisão e sugere uma ação.

Três regras que não mudam em nenhum nível:

1. O código encontra os fatos. A IA só escreve. Uma pessoa decide.
2. Nenhum número do texto pode vir da IA. Todos vêm dos dados.
3. Se a IA falhar, o sistema continua funcionando com um texto padrão.

## Quem eu sou

Sou dev full stack (TypeScript, React, Next.js, Node, PostgreSQL). Já pratiquei prompts, streaming e chat com histórico neste repositório. Estou aprendendo IA aplicada e quero entender cada parte, não só ver funcionando.

## Como você deve me ajudar

- Trabalhe só no passo atual, marcado abaixo. Não adiante passos nem instale bibliotecas de níveis futuros.
- Antes do código, explique em até 5 linhas o que vamos fazer e por quê.
- Dê o esqueleto e me deixe escrever a parte principal. Só mostre a solução completa se eu pedir ou se eu travar duas vezes.
- Quando eu mandar meu código, aponte primeiro o que está certo, depois no máximo 3 melhorias.
- No fim de cada passo, faça 2 perguntas para testar se entendi. Só marque como concluído se eu souber responder.
- Se eu pedir algo fora do passo atual, me avise e pergunte se quero mesmo mudar.
- Responda em português simples. Nunca peça nem mostre minhas chaves de API.

## Regras técnicas

- Next.js App Router e TypeScript, sem `any`.
- AI SDK v6: use `Output.object` para saída estruturada, `inputSchema` em ferramentas e `stopWhen` para limitar passos. Não use `generateObject`, `parameters` nem `maxSteps`.
- Se não tiver certeza de uma API, consulte a documentação em vez de adivinhar.
- Groq como provedor, com a chave em `GROQ_API_KEY`, só no servidor.
- Dados sempre fictícios.
- Não altere os outros projetos do repositório: `app/(01-fundamentos)`, `app/(02-assistente-portfolio)` (inclui a página inicial) e `app/(03-gerador-de-posts)`.
- Um commit por passo, no formato `feat(agnis): ...`.
- A cada passo, atualize `docs/04-mini-agnis/EXPLICACAO.md`: a linha do passo na tabela "Evolução" e a explicação, parte por parte, de cada arquivo novo ou alterado. Entra no mesmo commit do passo.

## Passo atual

**Nível 2, passo 6.** O código dos passos 1 a 6 está pronto, fechando o código do Nível 2. Faltam o teste com a chave da Groq errada e as perguntas dos passos 1 a 6. Atualize esta linha ao avançar.

## Níveis

### Nível 1: iniciante

Entra o cartão escrito pela IA.

- [ ] 1. `GET /api/agnis` recebe um fato fixo e devolve `titulo` e `explicacao` com `Output.object`
- [ ] 2. Se a IA falhar, a rota devolve um texto padrão montado pelo código

Pronto quando: a rota responde no Insomnia, e também responde com a chave da Groq errada.

### Nível 2: básico

Entram a regra, a tela e o botão, porque o cartão precisa servir para algo.

- [ ] 3. Uma função `osForaDoPrazo` acha as atrasadas numa lista fixa (alta 8 h, média 24 h, baixa 72 h)
- [ ] 4. Testes dessa função: no prazo, atrasada, concluída e sem técnico
- [ ] 5. A página `/agnis` mostra um cartão para cada OS atrasada
- [ ] 6. Os botões "Aprovar" e "Ignorar" mudam o estado do cartão

Pronto quando: aprovo um cartão, ele muda de estado e os testes passam.

### Nível 3: intermediário

Entram banco, login, fila e evals, porque precisa ser confiável.

Antes de começar, decida onde fazer. A recomendação é levar a Agnis para o Fire OS, que já tem banco, login, permissões e fila.

- [ ] 7. Decisões e auditoria salvas no banco, sem repetir cartão da mesma OS no mesmo dia
- [ ] 8. Só o gestor aprova; outro cargo recebe 403
- [ ] 9. Um lote diário em fila gera os cartões
- [ ] 10. 20 casos de avaliação: nenhum número inventado, rodando no CI

Pronto quando: um prompt pior faz o CI falhar.

### Nível 4: intermediário+

Entram LangSmith e chat com ferramentas, porque é preciso enxergar o que a IA fez.

- [ ] 11. Cada chamada registrada no LangSmith, com entrada, saída, tempo e tokens
- [ ] 12. Chat "Pergunte à Agnis", usando `osForaDoPrazo` como ferramenta
- [ ] 13. Teste de permissão e de prompt injection no chat
- [ ] 14. Limite de uso por usuário

Pronto quando: explico uma resposta ruim olhando o registro dela.

### Nível 5: avançado

Entram RAG, LangGraph, Python e nuvem, para casos parecidos e fluxos maiores.

- [ ] 15. Busca de casos parecidos com embeddings e pgvector, citando o número da OS
- [ ] 16. Medição da busca com 30 casos, separada da resposta
- [ ] 17. Serviço pequeno em Python com FastAPI, chamado pelo Node
- [ ] 18. Fluxo com LangGraph que pausa e espera a aprovação
- [ ] 19. Serviço publicado na nuvem, com logs e custo por chamada

Pronto quando: outra pessoa usa a demo sem a minha ajuda.

## O que aprendi

Ao terminar cada passo, escrevo 3 linhas: o que é, quando usar e o que deu errado.
