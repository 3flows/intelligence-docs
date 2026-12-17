---
title: What's new in 0.9.7
---

# What's new in 0.9.7

**Built on `@3flows/platform` 0.9.6.** Pin both, exactly:

```json
"@3flows/intelligence": "0.9.7",
"@3flows/platform": "0.9.6"
```

An application with Cedar policies also installs `@cedar-policy/cedar-wasm`, a peer dependency of Platform.

## New: the AI gateway

One place through which applications and cells reach every model provider: aliases instead of provider models,
a Platform policy before every request, budgets, fallback, circuit breakers, redaction, recording, and a control
plane that publishes what every cell runs. See [The AI gateway](./concepts/ai-gateway.md) and
[`gateways`](./configuration/gateways.md).

- **A gateway client** is an AI: `ais[].provider: gateway`, `model` the alias. Chatbots, agents and workflows use it
  as any other AI.
- **On whose behalf**: inside a chatbot turn or an agent run the client calls for that turn's or run's person
  (`ChatbotTurn.onBehalfOf`); elsewhere `runAsAICaller(caller, work)`. With `userDelegation: exchange` the
  gateway's policy and budgets see the person.
- **OpenAI-compatible routes** with `openai: true`.

## Changed

- **Error codes over HTTP.** Platform 0.9.6 puts an error's code into the problem it answers with (`code`), and the
  validation issues of invalid input (`errors`); `title` is the reason phrase. Read the code from `code`.
- **`ScriptedAI` embeds and reranks** where an AI is configured with those capabilities, and `runOffline` keeps
  gateway clients as they are.

Everything else of the release is in the `CHANGELOG.md` of the `intelligence` repository.
