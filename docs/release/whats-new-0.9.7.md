---
title: What's new in 0.9.7
---

# What's new in 0.9.7

This page compares `@3flows/intelligence@0.9.7` with `0.9.0`. Every change, with its details, is in the
`CHANGELOG.md` of the `intelligence` repository. To move an application, see the
[migration guide](./migration-0.9-to-0.9.7.md).

**Built on `@3flows/platform` 0.9.6.** Pin both, exactly:

```json
"@3flows/intelligence": "0.9.7",
"@3flows/platform": "0.9.6"
```

An application with Cedar policies also installs `@cedar-policy/cedar-wasm`, a peer dependency of Platform.

## At a glance

| Area | New since 0.9.0 |
|---|---|
| **AI gateway** | One place for every model provider: aliases, policy, budgets, fallback, redaction, recording, a control plane, OpenAI-compatible routes |
| **Who a turn is for** | A principal with roles in every turn; skills that follow the person; what a person may (`grants`); sessions owned by who started them |
| **Chatbots in channels** | Connector channels with UI, interactions, voice, their own prompts and senders; a chatbot that writes first and reaches out |
| **Tools in a turn** | `currentChatbotTurn()`: the files of the conversation, components shown by tools, what the person pressed; grounded inputs |
| **Tasks** | Work a chatbot does on its own for a person, with progress, and confirmation before it acts |
| **Quality** | The facts of every turn, a judge that reads conversations, rehearsals of cases before a release, requests for what the chatbot couldn't do |
| **Skills elsewhere** | Skill groups and skill images: tools in other processes with signed turn envelopes, `runSkill`, skills from sources and discovery |
| **Things** | `things:`: addresses of the application's records, and who may have them |
| **Reasoning** | `reasoning` on chains, chatbots and agents, summaries in streams, reasoning tokens in usage |
| **Post-quantum** | ML-DSA for turn envelopes and skill tokens; every HTTP request through Platform's `HttpClient` |

## The AI gateway

Applications call **aliases** through a gateway client (`ais[].provider: gateway`); a **data plane** (`gateways:`)
routes them to providers under a Platform policy, with budgets on a KV, fallback and circuit breakers, redaction and
records; a **control plane** publishes what every cell runs as signed artifacts and policy bundles. With
`openai: true` it also serves OpenAI clients. See [The AI gateway](../concepts/ai-gateway.md) and
[`gateways`](../configuration/gateways.md). Inside a chatbot turn or an agent run the client calls on behalf of the
turn's or run's person (`runAsAICaller` elsewhere).

## Who a turn is for

- Every turn has a **principal**: the person, how certain (`token`, `confirmed`, `unconfirmed`), and their roles
  (`currentChatbotTurn().principal`). A web chat turn over AG-UI knows who is logged in.
- **Skills that follow the person**: `skills: [{ skill, when: { permission, roles, place, verified } }]`; a skill is
  offered only where its condition holds for the turn.
- **What a person may**: `ChatbotPrincipals.grants`; carried to skills elsewhere in the turn's envelope.
- **Sessions have an owner** over HTTP and AG-UI; `GET /conversation` lists the caller's sessions with titles,
  unread answers and the last message.

## Chatbots in channels

- **Connector channels** (Slack and others, through Platform connectors) show UI tools the adapter can render, take
  interactions (`inbound.interaction`), have their own `prompts`, an allow and deny list of senders, and start a new
  session after a silence (`session.idleTimeoutMinutes`).
- **Voice**: `transcription` turns recordings into text before the chatbot runs; `speech` answers with a voice
  (`channels[].speech`, `text: when-needed`).
- **Writing first**: `chatbot.speak(…)` writes into a conversation it was written to before (offered only tools that
  read); `chatbot.reachOut(…)` starts one; `speakAs` and `reachOutAs` do it for a chatbot in another process.
- **A clock**: `clock: { timeZone }` tells the chatbot the day and time on every turn.

## Tools in a turn

`currentChatbotTurn()` tells a tool which turn it is part of: chatbot, session, channel, principal, place,
interaction. Through it a tool reads the **files** of its conversation and attaches files to the answer
(`files.list()`, `files.read(id)`, `files.attach(…)`), and **shows a component** itself (`ui.show(tool, spec)`).
More UI tools (`show_group`, `show_checklist`, `show_file_list`, `show_code`, …). A tool can name inputs that must
not be made up (`grounded: ['url']`). A connector's operations can be tools.

## Tasks

A chatbot with the skill `tasks` takes on work for the person of a conversation: `start_task`, progress reports,
one card per task in a channel that edits messages, and, with `tasks.act`, tools that change something, each shown
to the person to confirm before it runs.

## Quality

- **The facts of a turn**: every answered turn keeps a `ChatbotTurnFact` without content: tools offered and called,
  how each ended, models, the release, claimed actions, corrections, reactions.
- **The judge**: `chatbots[].evaluation` has a model read a conversation when it went quiet and say whether it was
  done right, by a rubric.
- **Rehearsals**: `chatbot.rehearsals().rehearse(cases, { model, judge })` runs scripted conversations against the
  chatbot before a release; acting tools are recorded, not carried out.
- **Requests**: the skill `requests` lets the model record what the person needed and it couldn't do.

## Skills in another process

Tools of a skill group run in their own process: a call carries its turn as a signed envelope
(`X-Intelligence-Turn`; `turns:` holds the keys), the group's model calls are recorded under the turn's trace, and
`skillSources` take skills from services in this process, elsewhere, or every instance discovery knows. A skill can
ship as an image: `runSkill` asks the agent for its settings and house rules, reads its secrets from its own vault,
and answers health probes. See [`turns`](../configuration/turns.md).

## Things

`things:` names the parts of the application a process answers about, the concepts of their domains, and who may
have each: everyone, a permission, the owner, some fields. See [`things`](../configuration/things.md).

## Reasoning

`.reasoning({ effort, budgetTokens, output })` on any chain, `reasoning` on chatbots and agents and in `ais[].defaults`.
OpenAI, Azure and Anthropic translate it; summaries stream as `reasoning.delta`, AG-UI shows them as a message of
their own, and usage counts `reasoningTokens`. `reasoningEffort` still works.

## Post-quantum

Turn envelopes and a skill's own tokens are signed with the algorithm of their key: Ed25519, or ML-DSA (post-quantum).
`crypto.signatures: require` takes ML-DSA only. Every HTTP request, including the providers', goes through
Platform's `HttpClient` and gets its `crypto.postQuantum`.

## Fixed since 0.9.0

- An answer is no longer empty when the tool rounds are used up.
- Structured output with optional fields works with OpenAI and Azure.
- Streamed tool calls over the OpenAI Responses API are no longer doubled.
- The `intelligence:` section is accepted.
- Chatbots, agents and trace records work on MongoDB.

## Testing

`ScriptedAI` transcribes, embeds and reranks where an AI is configured with those capabilities
(`ScriptedAI.transcribe`, `ScriptedAI.embedding`); `runOffline` keeps gateway clients. See the
[testing kit](../reference/testing-kit.md).
