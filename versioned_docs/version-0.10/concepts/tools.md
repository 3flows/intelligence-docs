---
title: Tools
---

# Tools

A model can't look anything up. It only sees what's in the call. **Tools** let it ask your application for more: "call `lookupOrder` with `{ id: 'A-1042' }`", and your application answers.

This is also what people mean by **agents**: a model that decides, step by step, which tools to use to finish a task.

## The tool loop

```txt
         question + tool descriptions
  you ─────────────────────────────────▶ model
                                            │  "call lookupOrder({ id: 'A-1042' })"
  you ◀─────────────────────────────────────┘
   │  run lookupOrder, send the result
   └──────────────────────────────────▶ model
                                            │  "Your order A-1042 shipped yesterday."
  you ◀─────────────────────────────────────┘
```

The model never runs anything. It **requests** a call; Intelligence runs it, sends the result back, and repeats until the model answers in text, or the round limit is reached (`.maxToolRounds(n)`, default `3`).

## Services are tools

On the platform, your application logic already lives in service handlers, with names, descriptions and input schemas. That's everything a model needs to know about a tool. So a handler becomes a tool with one line:

```ts
await context.inference()
    .chat()
    .service('OrdersService', 'lookupOrder')
    .question('Where is my order A-1042?')
    .answer();
```

```ts
handler('lookupOrder')
    .describe('Look up an order by its number: status, items and shipping date.')
    .input(t.object({ id: t.string().describe('Order number, like A-1042') }))
    .output(Order)
    .reads()
    .do(async ({ id }) => { /* … */ })
```

- The tool's **name** is `<Service>_<method>`, its **description** is the handler's description, its **parameters** are the handler's input schema.
- The call goes through `service(...).method(...).call()`, like any service-to-service call. If the service runs in another process, discovery finds it.
- The input is validated by the handler's schema, like any other call. The model can't bypass it.

## Inline tools

For small helpers that aren't worth a handler, pass a tool directly:

```ts
chat.tools({
    name: 'today',
    description: 'Today’s date in ISO format.',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
    execute: async () => new Date().toISOString().slice(0, 10)
})
```

Prefer services for anything with business logic: they're tested, described and reusable.

## Marked tools: `tool(...)`

A handler that is *meant* for models gets its description where it's defined. `tool(...)` is `handler(...)` with a name and a description written for a model, and a few facts about it:

```ts
tool('searchArticles')
    .describe('Search the help center: returns, shipping, assembly, sizes and care.')
    .input(SearchQuery)
    .output(t.array(Passage))
    .reads()
    .tool({ name: 'search_help_center', tags: ['public'] })
    .do(async ({ query }) => { /* … */ })
```

Marked tools are found by service and tag: `chat().toolsFrom('HelpCenterService', { tags: ['public'] })` in code, and `tools: [{ service: HelpCenterService, tags: [public] }]` in the YAML of a [chatbot](./chatbots.md), a [skill](./skills.md) or an [agent](./agents.md). A handler that isn't marked is never found this way.

## Tools and responsibility

Tools are where an AI feature stops *talking* and starts *acting*. That changes the review:

| Tool kind | Example | Review question |
|---|---|---|
| **Read** | look up an order, search the help center | Can the model reach data this user shouldn't see? |
| **Write, reversible** | add a note, tag a ticket | Is the change visible and easy to undo? |
| **Write, irreversible** | refund, cancel, send an email | Should a model decide this at all? |

Rules that keep this reviewable:

- **Make the tool list explicit.** Per call with `.tools(...)` and `.service(...)`, or by marking handlers with `tool(...)` and selecting them by tag. Never "every handler of a service": discovery only finds handlers that were marked as tools on purpose.
- **Say what a tool does to data.** `readOnly`, `destructive` and `requiresConfirmation` on `tool(...)` let a chatbot's `toolPolicy` or an agent's `policy` keep writing tools out, or ask a person first.
- **Scope tools to the user.** A tool that takes an order id should check that the order belongs to the current customer. The model will pass whatever id the customer typed.
- **Keep irreversible actions out of the loop.** Let the model *propose* ("refund 20 €?") and let a human or a deterministic rule confirm. A [workflow](./workflows.md) that waits for the approval is a good shape for that.
- **Bound the loop.** `maxToolRounds` limits cost and runaway behavior.

## Reviewer's view

Read the `.service(...)` and `.tools(...)` lines of a chain as a permission list. Everything the model can do is on it; nothing else is possible.
