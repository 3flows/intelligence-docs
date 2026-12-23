---
title: 1. An intelligent service
---

# 1. An intelligent service

**Where we are:** an empty project that starts the platform, from [Set up a project](./setup.md). Or the samples, if
you just want to run the steps.

**What we want:** a model behind an API: a question goes in, an answer comes out.

## The obvious way

Install the vendor's SDK and call it from a handler:

```ts title="services.ts (the obvious way)"
import OpenAI from 'openai';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

handler('ask')
    .input(t.object({ question: t.string() }))
    .output(t.object({ answer: t.string() }))
    .changes()
    .do(async ({ question }) => {
        const completion = await openai.chat.completions.create({
            model: 'gpt-4.1-mini',
            messages: [{ role: 'user', content: question }]
        });
        return { answer: completion.choices[0].message.content ?? '' };
    });
```

It's ten lines, and it works.

## Where it breaks

Not on the first request. On the next things anyone does with it:

- **Run the tests.** Every test calls OpenAI: it needs a key in CI, costs money, takes seconds, and fails when the
  answer changes, which it does every time.
- **Try another model.** Claude, Azure or a local model has another SDK, another request shape, another response
  shape. The handler is rewritten, and every other handler that calls a model with it.
- **Ask what it sent.** Nothing records which model answered, with which instructions, for how many tokens. The
  first time someone asks *why did it say that?*, there's no answer.
- **Review it.** The model, the key and the vendor are in code, scattered over the services that call one.

The SDK isn't the problem. The problem is that **the vendor is in the code**, and so is everything around the call.

## The concept: an intelligent service

On the platform, a service reaches everything it uses through its call's context: `doc()` for documents, `mq()`
for queues, `service()` for other services. An **intelligent service** adds the Intelligence entry points to that
context. The first one, and the one most of this tutorial is about, is `inference()`.

```ts title="services.ts"
import { Register, t } from '@3flows/platform';
import { IntelligenceService, handler } from '@3flows/intelligence';

@Register()
export class SupportService extends IntelligenceService {
    handlers() {
        return [
            handler('ask')
                .input(t.object({ question: t.string() }))
                .output(t.object({ answer: t.string() }))
                .changes()
                .do(async ({ question }, { context }) => {
                    // highlight-start
                    const { inference } = context;
                    const answer = await inference().chat().question(question).answer();
                    // highlight-end
                    return { answer: answer.text ?? '' };
                })
        ];
    }
}
```

- **`extends IntelligenceService`** makes the service intelligent. Everything else about it is a platform service:
  `@Register()`, handlers (`handler(name)…do(fn)`, returning the answer), schemas.
- **`inference()`** is the entry point for every model capability. `chat()` is the simplest one: text in, text out.
- **`question(...)`** is what we ask, and **`answer()`** sends the call. `text` can be `undefined` when a model
  answers with something else, like a tool call; we'll get there in chapter 11.

The model is in YAML, next to the services:

```yaml title="intelligence.yml"
schema: 1
tenants:
  type: memory
  level: P1
  app: supportdesk
  tenants:
    - { id: 01a2a3a3-6d0f-7579-b4ab-c68b0d7d0817, name: "support-desk" }
name: support-desk

services:
  - name: SupportService

https:
  - name: api
    port: 3000
    services:
      - name: SupportService

ais:
  - name: DEFAULT
    provider: openai
    model: gpt-4.1-mini
    connection:
      apiKey: ${{ OPENAI_API_KEY }}
```

`schema: 1` is the format of the file, and `tenants` says whose data this runtime keeps: here one customer (a
*tenant*), so every call is theirs and the code knows nothing of it. Conversations, traces and records are then
that tenant's; a runtime for several is configuration ([Platform's tenants](https://3flows.github.io/platform-docs/docs/configuration/tenants)).

One entry in `ais` is one **AI**: a name, a provider, a model, and how to connect. The handler doesn't name it. It
asks for `chat`, and Intelligence picks the AI that can do it, here the only one: **code asks for a capability, YAML
decides who delivers it.** More in [Capabilities and providers](../concepts/capabilities-and-providers.md).

`Intelligence.run` starts it, instead of `Platform.run`, so that the Intelligence sections are read and checked:

```ts title="main.ts"
import { Intelligence } from '@3flows/intelligence';
import './services.js';

await Intelligence.run('./steps/01-intelligent-service/intelligence.yml');
```

That's the path in the samples, where every step has its own folder. In your own project it's `./intelligence.yml`.

## Try it

```sh
export OPENAI_API_KEY=<your key>
yarn step:01
curl -X POST localhost:3000/ask -H 'Content-Type: application/json' \
  -d '{"question":"My new bike squeaks when I brake. What can I do?"}'
```

```json
{ "answer": "Squeaky brakes are common on new bikes. Usually the pads need to bed in: …" }
```

The answer will be different for you, and different each time you ask. That's normal for a model; see
[Models for application developers](../concepts/models-for-developers.md#2-its-non-deterministic).

## Test it

The step's test sends a question and checks what reached the model, without calling one:

```ts title="step.test.ts"
test('sends the question as it is, to the DEFAULT AI', async () => {
    await post('http://127.0.0.1:3000/ask', { question: 'My new bike squeaks when I brake.' });

    const [request] = ScriptedAI.requests;
    assert.equal(request.ai, 'DEFAULT');
    assert.deepEqual(request.inputs, [{ type: 'text', text: 'My new bike squeaks when I brake.' }]);
});
```

How that works, with no model and no key, is chapter 4. Until then, `yarn test` already runs it.

## In production

Every call is already counted in the metrics, and with the `IntelligenceTrace` domain configured it's recorded:
which AI, which model, how long, how many tokens ([chapter 24](./see-what-it-did.md)). What's missing for production
is a bound: a timeout and retries in the AI's `defaults`, and a server that not
everyone can reach. [Going live](./going-live.md) adds both.

## What you learned

- **An intelligent service reaches the model through its call's context**, like everything else:
  `context.inference()` (the call's context).
- **`ais` in YAML decides which model answers.** The code asks for a capability, not a vendor.
- The answer is in `answer.text`; `answer.usage` counts the tokens.

## Reviewer's view

> `ask` forwards a question to the `DEFAULT` AI: `gpt-4.1-mini` at OpenAI.

Two things to see: questions leave our system to OpenAI, and anyone who can reach the API can spend tokens. For a
demo that's fine. There's no SDK, no key and no vendor in the code: those are in YAML, where they're reviewed.

[Sample: step 01](https://github.com/3flows/intelligence-samples/tree/main/support-desk/steps/01-intelligent-service) · Next: [Anatomy of a call](./anatomy-of-a-call.md)
