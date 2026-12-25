---
title: What's new in 0.10
---

# What's new in 0.10

## 0.10.1

On `@3flows/platform` 0.10.1, a security fix: a service's `auths` now hold at its root too (a route `GET /` under a
basepath answered without a token, where `auths` had no `includes`). Pin both at 0.10.1:
`"@3flows/intelligence": "0.10.1"`, `"@3flows/platform": "0.10.1"`.

0.10 is Intelligence on `@3flows/platform` 0.10, Platform's breaking release: one handler chain for everything a
service offers, error codes instead of status codes, and **tenants** in every configuration. Pin both, exactly:

```json title="package.json"
"@3flows/intelligence": "0.10.0",
"@3flows/platform": "0.10.0"
```

Platform's codemod migrates most of an application, Intelligence's tools included:
[Migrating from 0.9.8 to 0.10](./migration-0.9.8-to-0.10.md). What changed on Platform's side is in
[Platform's What's new in 0.10](https://3flows.github.io/platform-docs/docs/release/whats-new-0.10).

## A tool is a handler chain

`tool(name)` and `handler(name)` are Platform's chain. The answer is returned, and what a tool does is a step:

```ts
// 0.9.8
tool(
  "lookupOrder",
  LookupInput,
  Order,
  async ({ number }, trigger) => {
    await trigger.ok(await orders(trigger.context).by(number).get());
  },
  { description: "Looks up an order by its number", readOnly: true },
);

// 0.10
tool("lookupOrder")
  .describe("Looks up an order by its number")
  .input(LookupInput)
  .output(Order)
  .reads()
  .do(
    async ({ number }, { context }) => await orders(context).by(number).get(),
  );
```

| 0.9.8                                                      | 0.10                                                                                        |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `tool(method, input, output, fn, options)`                 | `tool(method).input(…).output(…).do(fn)`                                                    |
| `description`                                              | `.describe(…)`                                                                              |
| `readOnly: true`                                           | `.reads()`; one that changes something: `.changes()` (without a step it counts as changing) |
| `destructive: true`                                        | `.destroys()`                                                                               |
| `retry: 'safe'`                                            | `.idempotent()`                                                                             |
| `tags`, `grounded`, `requiresConfirmation`, another `name` | `.tool({ … })`                                                                              |
| `IntelligenceTrigger`, `trigger.context`                   | `IntelligenceCall`, `call.context`                                                          |
| `await trigger.ok(answer)`                                 | `return answer`                                                                             |

A tool still runs in its turn and, with an effect, once per call. `handler(name)` is the same chain without the tool;
its call's `context` is Intelligence's (`inference()`, `agent(…)`, `workflow(…)`).

## Chatbots and the gateway take a caller

- `message()`, `file()` and `agui()` take **`.from(call)`**: a handler's call, or `{ context: { identity } }`. The
  `.trigger(trigger)` of 0.9.8 is gone.
- AG-UI answers from a handler with **`.stream('text/event-stream')`**, which returns
  `(await chain.stream()).toReadable({ format: 'sse' })`. `agui().httpTrigger(…)` and `.respond()` are gone.
- `file(id).download()` returns the file (`{ stream, name, type, size }`), what a handler with `.file()` answers.
- The AI gateway takes a `GatewayCaller` (`{ context, signal }`); its SSE, NDJSON and JWS routes are `.stream(type)`
  handlers.

## Streaming from a handler

A handler can answer with a stream: `.stream(type)`, returning a `Readable`. Over HTTP it is sent as it comes; a
call that isn't HTTP is refused with `OPERATION_UNSUPPORTED`. See
[Results and streams](../api/results-and-streams.md#streaming-over-http).

## Tenants

Every configuration names its `tenants` (Platform 0.10). Intelligence keeps what it stores as the tenant's of the call:
a chatbot's conversations, files, facts and runs, an agent's workspace, a gateway's recordings, ledger, outbox and
journal. Another tenant doesn't see them.

What serves every tenant is the cell's: a gateway control plane's records (`publishing.doc`) and the shared circuit
breakers (`breakers.kv`), on entries with `shared: true`, written in `system()`. Background work runs for every active
tenant, each in its context: the gateway's sweep and usage report, the chatbot judge. See
[gateways: Tenants](../configuration/gateways.md#tenants).

A runtime of one customer names that tenant, and the code knows nothing of it:

```yaml title="intelligence.yml"
schema: 1
tenants:
  type: memory
  level: P1
  app: supportdesk
  tenants:
    - { id: 01a2a3a3-6d0f-7579-b4ab-c68b0d7d0817, name: "support-desk" }
name: support-desk
```

## Smaller changes

- `Tracer.initialize` (was `initialise`), as Platform's services.
- A success no longer writes to the shared breakers where there is nothing to reset.
- From Platform: a handler gets its input **with Zod's defaults applied**; an answer that doesn't match `.output(…)` is
  refused (`INVALID_OUTPUT`, `500`), `undefined` included; a `500` tells the caller `INTERNAL_ERROR` and a trace id, and the
  reason only to the log.
