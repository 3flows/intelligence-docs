---
title: Migrating from 0.9.8 to 0.10
---

# Migrating from 0.9.8 to 0.10

0.10 breaks the API: Intelligence's `tool(…)` and `handler(…)` are Platform's handler chain, and every configuration
names its `tenants`. Nothing is kept for compatibility. Most of it is done by **Platform's codemod**, which knows
Intelligence too. What follows is the order that works, the way the
[samples](https://github.com/3flows/intelligence-samples) were migrated: 203 files, 601 handlers, then a handful of
changes by hand. (The samples for 0.9.8 are on the branch
[`0.9`](https://github.com/3flows/intelligence-samples/tree/0.9).)

## 1. Run the codemod, with 0.9.8 still installed

The codemod reads the old types, so it runs **before** the upgrade, from the registry:

```sh
yarn dlx -p @3flows/platform@0.10.0 platform-codemod 0.10
```

It rewrites handlers and tools into chains, renames what was renamed, adds `schema: 1` and a `tenants` section to
your configuration files, and leaves a note (`// platform-0.10: …`) where it can't decide. It uses your project's
`typescript`, migrates `.ts`, `.js`, `.mjs` and `.cjs`, and leaves CI workflows, compose files and Helm values alone.
A second run changes nothing.

## 2. Resolve the notes

```sh
grep -rn "platform-0.10:" --include=*.ts .
```

The most frequent one: `reads()?`. A handler named like a read (`getTicket`, `lookupOrder`, `searchArticles`) gets
`.changes()`, the safe assumption, and a note. Where it only reads, write `.reads()`: a suspended tenant may still
read, and agents see it as read-only.

## 3. Pin both releases, exactly

```json title="package.json"
"@3flows/intelligence": "0.10.0",
"@3flows/platform": "0.10.0"
```

Intelligence names the exact Platform it is built on. Connectors need a release for Platform 0.10
(`@3flows/connectors-*` `0.2.0-next.14` or later): an older one fails at start with *does not provide an export named
'attachHandlerMetadata'*.

## 4. Build, and fix what the codemod can't reach

`tsc` shows the rest. In the samples, two things:

**`IntelligenceTrigger` is `IntelligenceCall`.** A helper typed with it gets the new name. A route keeps its
trigger: `trigger.context as IntelligenceCall['context']`. A helper that called `trigger.ok(…)` returns the answer.

**An answer must match its `.output(…)`, `undefined` included.** Before, a lookup that found nothing answered
nothing. Now a `get()` that may be `undefined` doesn't compile against `.output(StoredTicket)`, and at runtime would
be `INVALID_OUTPUT`. Say what it means instead:

```ts
handler('getTicket')
    .input(t.object({ id: t.string() }))
    .output(StoredTicket)
    .reads()
    .errors({ NOT_FOUND: 404 })
    .do(async ({ id }, { context, fail }) => {
        const ticket = await context.doc().collection('tickets').by(id).get<StoredTicket>();
        return ticket ?? fail('NOT_FOUND', `Ticket ${id} not found`);
    })
```

## 5. Chatbots, AG-UI and the gateway

If you use them:

| 0.9.8 | 0.10 |
|---|---|
| `chatbot.message(…).trigger(trigger)` | `.from(call)`, or `.from({ context: { identity } })` |
| `agui().httpTrigger(…)`, `.respond()` | a handler with `.stream('text/event-stream')` returning `(await chain.stream()).toReadable({ format: 'sse' })` |
| `file(id).download()` writes into a trigger | returns `{ stream, name, type, size }`; answer it from a handler with `.file()` |
| a gateway given a trigger | given a caller, `{ context, signal }` (a handler's call) |
| `Tracer.initialise` | `Tracer.initialize` |

## 6. Tenants

The codemod gives every configuration a `tenants` section of one tenant (`level: P1`), so an application runs as
before. Its data is then that tenant's. A gateway with a control plane or shared breakers needs its cell's stores
marked `shared: true`: see [gateways: Tenants](../configuration/gateways.md#tenants).

## 7. Run the tests

The samples' 181 tests ran unchanged. What a caller sees differs in two places, both on purpose:

- A `500` says `INTERNAL_ERROR` and a trace id. The reason (*HTTP 401 … You didn't provide an API key*) is in the log,
  under that trace, not in the answer.
- A JSON-RPC error carries its status: `"data":{"status":401}`.

And a workaround can go: a handler gets its input with **Zod's defaults applied**.

See also [What's new in 0.10](./whats-new-0.10.md) and Platform's
[migration to 0.10](https://3flows.github.io/platform-docs/docs/release/whats-new-0.10).
