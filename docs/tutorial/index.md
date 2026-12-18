---
title: Tutorial overview
sidebar_label: Overview
slug: /tutorial
---

# Build an AI support desk

In this tutorial you build the support desk of Velo, a small bike shop. Customers write in. The desk drafts replies, routes and prioritizes tickets, chats with customers, looks up their orders and answers from the help center. Then you measure how good it is, improve it with evidence, put guardrails around it, run it in production, and govern its models.

The tutorial has ten parts. The app only grows; each part ends with something that works:

| Part | Story | Result |
|---|---|---|
| **1. Build it** | Your first intelligent service | A service that drafts replies, runs on any model, and is tested offline |
| **2. Understand it** | Language becomes data the code acts on | Every ticket triaged into typed data |
| **3. Talk and act** | It holds a conversation and does things | A chat assistant that looks up orders |
| **4. Know things** | It knows what we know | Grounded answers with sources |
| **5. Prove it** | Quality becomes a number | An evaluation set, evidence for every change, a judge for free text |
| **6. Guard it** | Nothing uncertain or harmful goes out alone | Checks before and after the model, and a person for what's uncertain |
| **7. Run it** | Production: cost, failure, observability | Cheap, resilient, observable, live |
| **8. Give it a role** | From one call to an assistant with a job | A public help chat, signed-in and in Slack, tasks, rehearsals, an agent that prepares cases, and the intake as a process |
| **9. Grow it** | More than one agent, people in the loop, other teams' skills, a frontend, a batch | Two agents, an approval, a skill group, a console for the team, and a batch job |
| **10. Govern it** | One gateway for every model | Keys, models, rules, budgets and records in one place |

This tutorial builds on the [3flows Platform](https://3flows.github.io/platform-docs/). Services, handlers, `docs`, `blobs`, `mq` and `vectors` are used as they are. If you're new to language models, read [Models for application developers](../concepts/models-for-developers.md) first; it takes ten minutes.

## How every chapter works

You won't be handed a concept and told to use it. Every chapter follows the path a developer would actually take:

1. **The obvious way.** You need something new, and you build it the way you'd build it anywhere: a vendor SDK, a
   template string, a constant, a test against the real model.
2. **Where it breaks.** You do one more thing (run the tests without a key, send a ticket with ideas of its own,
   change a rule) and watch it break. Where it can be seen, the chapter gives you the commands.
3. **The concept.** One Intelligence concept that fixes exactly that problem, and the smallest change that introduces
   it.
4. **Try it** with a real model, and **test it** without one.
5. **In production**, where it matters: what changes when it's live.
6. **Reviewer's view.** What a human needs to understand to approve the change, in a few lines.

## The journey

### Part 1: Build it

A model call is part of a service, reached through the trigger context like every other platform primitive.

| Chapter | Problem | Concept |
|---|---|---|
| [Set up a project](./setup.md) | Where do I start? | `package.json`, `.yarnrc.yml`, `intelligence.yml` |
| [1. An intelligent service](./intelligent-service.md) | How little does it take? | `IntelligenceService`, `trigger.context.inference()`, `ais` |
| [2. Anatomy of a call](./anatomy-of-a-call.md) | The answers are generic | Instructions, input, question; immutable chains |
| [3. Prompts as configuration](./prompts-as-configuration.md) | Policy is hidden in code | `prompts`, versions, variables |
| [4. Swap the model, test without one](./swap-and-test.md) | Is the model a choice in YAML, and how do we test? | Providers, the scripted provider |

### Part 2: Understand it

Decisions your code can act on. From here, the ticket keeps one shape, and each chapter changes one file: `triage.ts`.

| Chapter | Problem | Concept |
|---|---|---|
| [5. Choose](./choose.md) | Every ticket lands in one inbox | `choice().oneOf()`, `.manyOf()` |
| [6. Judge](./judge.md) | Urgent tickets and angry customers wait like any other | `check()`, `score()` |
| [7. Extract](./extract.md) | Agents copy order numbers by hand | `extract().schema()` |
| [8. The model decides meaning, the code decides action](./meaning-and-action.md) | Where do business rules go? | Rules in code, fed by decisions |

### Part 3: Talk and act

| Chapter | Problem | Concept |
|---|---|---|
| [9. Remember](./remember.md) | The assistant forgets the last message | `chat().messages()`, `History.window` |
| [10. Stream](./stream.md) | Customers stare at a spinner | `stream()`, `InferenceStream` |
| [11. Act](./act.md) | "Where's my order?" can't be answered | Tools, scoped to the customer |

### Part 4: Know things

| Chapter | Problem | Concept |
|---|---|---|
| [12. Documents as context](./documents-as-context.md) | The answer is in the attached file | `withBlob()` |
| [13. Embeddings](./embeddings.md) | The help center can't be searched by meaning | `embedding()`, `vectors` |
| [14. Answer from knowledge](./answer-from-knowledge.md) | The model makes up return policies | Retrieval-augmented generation |
| [15. Rerank](./rerank.md) | The best article is third | `reranker()` |

### Part 5: Prove it

Quality stops being a feeling. It becomes a number you can change.

| Chapter | Problem | Concept |
|---|---|---|
| [16. Measure before you improve](./measure.md) | How good is the triage, really? | An evaluation set, `yarn eval` |
| [17. Improve with evidence](./improve-with-evidence.md) | What do we change, and did it help? | Targeted changes, compared runs |
| [18. Judge the answers](./judge-the-answers.md) | Free-text answers can't be compared with an expected value | The model as judge |

### Part 6: Guard it

What must not reach the model, and what must not reach the customer, is checked; what the model is unsure of goes to a person.

| Chapter | Problem | Concept |
|---|---|---|
| [19. Guard the input](./guard-the-input.md) | Some messages must not reach the model | `moderation()`, policy checks |
| [20. Guard the output](./guard-the-output.md) | Some replies must not reach the customer | Review before sending |
| [21. Humans in the loop](./humans-in-the-loop.md) | The model is unsure, or wrong | Confidence gates, corrections as evaluation cases |

### Part 7: Run it

| Chapter | Problem | Concept |
|---|---|---|
| [22. The right model for each job](./the-right-model-for-each-job.md) | One big model for everything is slow and expensive | Several `ais`, `.model()`, reasoning where a job needs it, an evaluation decides |
| [23. Don't block, expect failure](./dont-block.md) | Creating a ticket takes five seconds, and fails when the provider does | `mq`, retries, failure as a state |
| [24. See what it did](./see-what-it-did.md) | Why did it say that? What did it cost? | The `IntelligenceTrace` domain, metadata, traces |
| [25. Going live](./going-live.md) | Memory providers don't survive a restart | Production YAML, strict validation, parity, retention, post-quantum |

### Part 8: Give it a role

Up to here, every feature is a call: we decide what the model gets, and it answers. Part 8 adds the building blocks for what a single call can't do, and who they act for.

| Chapter | Problem | Concept |
|---|---|---|
| [26. A chatbot](./a-chatbot.md) | The website needs a help chat, and there's no ticket to attach it to | `chatbots`, `tool(...)` |
| [27. Who a turn is for](./who-a-turn-is-for.md) | Signed-in visitors want their own orders, and nobody else's | The principal of a turn, conditional skills, `currentChatbotTurn()` |
| [28. In Slack and by voice](./in-slack-and-by-voice.md) | The team wants the assistant in Slack, where there's no token and others read along | Connector channels, principals from a channel, the place of a turn, transcription and speech |
| [29. Tasks](./tasks.md) | A long lookup blocks the conversation, and nobody sees how far it is | The skill `tasks`, progress, results said back |
| [30. Rehearse before release](./rehearse-before-release.md) | A cheaper model might break what matters, and trying it in Slack acts | Cases, rehearsals, the judge, turn facts, `ChatbotRehearsals.compare` |
| [31. Skills and agents](./skills-and-agents.md) | Whoever takes over a ticket starts with the same research | `skills`, `agents`, runs |
| [32. Workflows](./workflows.md) | The intake of a ticket is a process hidden in a handler | `workflow(...)`, steps, reports |

### Part 9: Grow it

| Chapter | Problem | Concept |
|---|---|---|
| [33. Agents that work together](./agents-together.md) | One agent does two jobs | `peers`, delegation, agent cards |
| [34. Confirm before acting](./confirm-before-acting.md) | Some things a model must not decide alone | `requiresConfirmation`, waiting runs, `resume` |
| [35. Skills in their own process](./skills-in-their-own-process.md) | Another team wants to ship a skill on its own, and know who's asking | Skill groups, `skillSources`, the signed turn envelope |
| [36. A console for the team](./a-console.md) | The team wants to see the assistant work, and see an order, not a paragraph | AG-UI, UI tools, MCP |
| [37. Many at once](./many-at-once.md) | A policy changed, and hundreds of tickets must be triaged again | `collection(...)` |

### Part 10: Govern it

Velo's applications share one AI gateway: the provider keys, the models, the rules and the records in one place.

| Chapter | Problem | Concept |
|---|---|---|
| [38. One gateway](./one-gateway.md) | Keys and models in every application, fallback in code, cost nowhere | An AI gateway, aliases, gateway clients, fallback, prices |
| [39. Budgets and policy](./budgets-and-policy.md) | Settings are wishes, spending shows a month late | A Cedar policy, constraints, budgets that downgrade or refuse |
| [40. A record of every call](./a-record-of-every-call.md) | Personal data reaches models, logs prove nothing and keep everything | Obligations (`redact`, `audit`), records with retention, the journal |

## The samples

Every chapter has a complete project in the [intelligence-samples](https://github.com/3flows/intelligence-samples/tree/main/support-desk) repository.

- **Tests need no model and no key.** `yarn test` runs every step against a scripted model; chapter 4 explains how.
- **Running a step** talks to a real model: OpenAI by default, or a [local model](../guides/local-models.md).
- **Evaluations** (Part 5) need a real model too. The numbers in Part 5 come from runs against a local model in LM Studio. They were measured on an earlier 0.9 preview and haven't been re-run since: treat them as an illustration of the method, and expect your own numbers to differ.

Requirements: access to the 3flows repositories, a GitHub token with `read:packages`, and Node.js 24+ with Corepack. The [setup page](./setup.md) explains all three.

```sh
corepack enable
export NPM_REPOSITORY_GH_TOKEN=<a GitHub token with read:packages>
git clone https://github.com/3flows/intelligence-samples.git
cd intelligence-samples/support-desk
yarn install
yarn test                          # every step, offline
export OPENAI_API_KEY=<your key>
yarn step:01                       # a single step, with a real model
```

:::note Versions
The tutorial and its samples run on `@3flows/intelligence@0.9.8`, on `@3flows/platform@0.9.6` (written for 0.9.0; what's new since: [0.9.7](../release/whats-new-0.9.7.md), [0.9.8](../release/whats-new-0.9.8.md)). Both are pinned in the samples' `package.json`. Coming from 0.8? See [What's new in 0.9](../release/whats-new-0.9.md) and the [migration guide](../release/migration-0.8-to-0.9.md).
:::

Ready? To follow along in your own project, [set one up](./setup.md) first. Otherwise, start with [An intelligent service](./intelligent-service.md).
