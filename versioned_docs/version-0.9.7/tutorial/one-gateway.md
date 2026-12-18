---
title: 38. One gateway
---

# 38. One gateway

**Where we are:** the desk is several assistants, an agent team and a skill group. Each of its AIs holds a provider
key, and so does every other application Velo builds.

**What we want:** one place for every model Velo uses: the keys there and only there, the model of a job changed
in one place, a second provider when the first has a bad minute, and what each call cost, across applications.

## The obvious way

Keep the keys in each application's YAML, as in every chapter so far, and add a second provider to each where it
matters: a `try`/`catch` around the call, and the same call to another AI.

## Where it breaks

- **Keys everywhere.** Each application, each environment, each skill group has a copy. Rotating one is a release of
  every application that has it.
- **The model of a job is in every application.** Moving replies from one model to another means changing and
  releasing the desk, the shop, the warehouse.
- **Fallback is code**, written once per application and per call, and tested nowhere.
- **Cost has no single answer.** [Chapter 24](./see-what-it-did.md)'s traces count the desk's calls. What does Velo
  spend on models, all applications together?

## The concept: an AI gateway

An **AI gateway** is a service between applications and providers. Applications ask for an **alias**, a name for a kind
of model (`smart`, `fast`); the gateway holds the **upstreams** (ordinary AIs, with their keys), picks the one for
the alias, falls back to the next when it fails, prices the request, and records it.

| | Where |
|---|---|
| Provider keys | the gateway's `ais`: its upstreams |
| Which model answers a job | the gateway's aliases |
| Which job an application has | the application's `ais`, as before: `DEFAULT`, `triage`, … |
| Fallback, prices, records | the gateway |
| Tools, conversations, agents | the application: the gateway answers one model round per request |

### The gateway

```yaml title="gateway.yml"
# Velo's AI gateway: one place for every model the shop's applications use (yarn gateway:38).
# The provider keys are here, and only here. Applications ask for an alias; the gateway picks the model.
name: velo-ai-gateway

https:
  - name: internal
    port: 3020

# The upstreams: ordinary AIs, with their keys. Applications never see them.
ais:
  - name: openai-large
    provider: openai
    model: gpt-4.1
    connection: { apiKey: '${{ OPENAI_API_KEY }}' }
  # When OpenAI has a bad minute, `smart` falls back to Anthropic.
  - name: anthropic-sonnet
    provider: anthropic
    model: claude-sonnet-4
    connection: { apiKey: '${{ ANTHROPIC_API_KEY }}' }
  # … openai-mini, openai-nano, openai-reasoning, openai-embeddings, jina-reranker

gateways:
  - name: velo
    http: { useHttp: internal, path: /ai-gateway }
    config:
      currency: EUR
      # What applications ask for: a name for a kind of model, and the models that may answer it, in order.
      aliases:
        smart:
          description: Replies and conversations
          candidates:
            # highlight-start
            - { upstream: openai-large, priority: 0 }
            - { upstream: anthropic-sonnet, priority: 1 }   # the fallback
            # highlight-end
        fast:
          description: Triage, checks and judges of one reply
          candidates:
            - { upstream: openai-nano }
        # … mini, reasoning, vectors, ranking
      # Per million tokens, in EUR. What a call cost is in every answer, and in the records.
      pricing:
        openai-large: { input: 1.85, output: 7.40 }
        anthropic-sonnet: { input: 2.78, output: 13.88 }
        # …
    # A record of every request: who, which alias, which model, tokens, cost. No content.
    recording:
      content: metadata
      retention: 30d
```

The gateway is an Intelligence application like the desk: `gateways:` turns it into a gateway, and its upstreams are
the providers of [chapter 1](./intelligent-service.md), with nothing new about them. Its routes are HTTP
(`POST /ai-gateway/v1/chat`, `/v1/chat/stream`, `/v1/embeddings`, `/v1/rerank`, `GET /v1/models`); `openai: true` adds OpenAI-compatible routes, for
tools that only speak OpenAI's API.

### The desk: gateway clients

```yaml title="intelligence.yml"
ais:
  # Every chat model, embedding and reranker through Velo's AI gateway: no provider key for them in this application.
  # The names stay the jobs they were (DEFAULT, triage, …); `model` is now an alias of the gateway.
  # highlight-start
  - name: DEFAULT
    provider: gateway
    model: smart
    connection: { service: gateways, path: /ai-gateway }
  # highlight-end
    defaults:
      temperature: 0.3
      maxTokens: 600
      timeoutMs: 30000

  - name: triage
    provider: gateway
    model: fast
    connection: { service: gateways, path: /ai-gateway }
    # …

  - name: embeddings
    provider: gateway
    model: vectors
    capabilities: { embedding: true }      # embedding() finds it by capability, as before
    connection: { service: gateways, path: /ai-gateway }
  # … team-candidate (mini), judge (reasoning), reranker (ranking)

  # The gateway carries chat, embeddings and reranking. Moderation and voice still go to the provider directly.
  - name: moderation
    provider: openai
    model: omni-moderation-latest
    # …

remotes:
  # Velo's AI gateway, by its address. Its routes are HTTP (`http`); Platform 0.9.6 asks for a JSON-RPC
  # address (`url`) besides, for any remote.
  - name: gateways
    http: http://localhost:3020
    url: http://localhost:3020/.jsonrpc
```

**Not a line of code changed.** `TRIAGE = 'triage'` and `.model(TRIAGE)` from [chapter 22](./the-right-model-for-each-job.md)
still name the job; the job now names an alias, and the gateway the model. Chatbots, agents, the judge, embeddings and
the reranker work as before.

- `connection.service` is a platform service: `gateways` is found in `remotes` here, in the same process where the
  gateway runs there, or by discovery.
- Moderation, transcription and speech aren't carried by the gateway: those AIs keep their key in the desk.
- The `url` is a workaround: Platform 0.9.6 refuses a remote without one, although the gateway is only called over
  `http`. A change request to Platform asks to drop that.

### What an answer says

Every answer through the gateway carries what happened, in `raw.gateway`: the alias and the upstream that answered
(`route`), the models tried before (`route.fallbackFrom`), what the policy changed (`policy.applied`), and the cost in
micro-units of the currency. The gateway keeps the same in its records:

```json title="a record of the step's test, shortened"
{
  "gateway": "velo", "kind": "chat", "outcome": "ok", "alias": "smart",
  "route": { "alias": "smart", "upstream": "anthropic-sonnet", "model": "claude-sonnet-4", "fallbackFrom": ["openai-large"] },
  "policy": { "effect": "permit", "applied": [] },
  "usage": { "promptTokens": 10, "completionTokens": 2, "totalTokens": 12 },
  "cost": { "currency": "EUR", "micros": 56, "estimated": true }
}
```

`estimated: true`: the price came from the gateway's `pricing`, not from the provider's bill.

## Try it

```sh
OPENAI_API_KEY=… ANTHROPIC_API_KEY=… JINA_API_KEY=… yarn gateway:38   # the gateway, port 3020
OPENAI_API_KEY=… yarn step:38                                          # the desk: the key for moderation and voice only
curl localhost:3020/ai-gateway/v1/models                               # the aliases, with what they can
```

Then create a ticket as in [chapter 23](./dont-block.md): its triage goes through `fast`.

## Test it

The test runs the desk and the gateway in one process, as two would run: the gateway's server and gateways next to the
desk's, the desk's clients reaching it as a local service, every upstream scripted by its name
(`_shared/gateway.ts`):

```ts title="step.test.ts"
test('triage goes to the alias `fast`, and the gateway picks its model: nothing else changed in the code', async () => {
    const { id } = await post(`${API}/createTicket`, { email: 'ada@example.com', subject: 'Brake pads', body: 'The pads of A-1042 do not fit.' });
    await settled(id);

    // highlight-next-line
    assert.deepEqual(upstreams(), ['openai-nano']);
    // Five questions, five requests through the gateway, each recorded with its alias, model and cost.
    const records = (await gatewayRecords()).filter((record) => record.alias === 'fast');
    assert.ok(records.every((record) => record.outcome === 'ok' && record.route.upstream === 'openai-nano' && record.cost.micros > 0));
});

test('a reply goes to `smart`; when its first model fails, the gateway falls back to the second', async () => {
    ScriptedAI.reset((request, ai) => {
        if (ai === 'openai-large') throw new Error('rate limited');
        return script(request, ai);
    });
    const answer = await post(`${API}/chat`, { ticketId: id, message: 'Can I return a helmet?' });

    assert.match(answer.answer, /30 days/);
    const fellBack = (await gatewayRecords()).filter((record) => record.alias === 'smart' && record.outcome === 'ok').at(-1)!;
    assert.equal(fellBack.route.upstream, 'anthropic-sonnet');
    assert.deepEqual(fellBack.route.fallbackFrom, ['openai-large']);   // the models it tried before
});

test('the desk holds no provider key for its chat models, embeddings and reranker', async () => { /* … */ });
test('embeddings and the reranker go through the gateway too', async () => { /* … */ });
```

`runOffline` and the samples' helpers replace every AI with the scripted one, except gateway clients: those call a
gateway, whose upstreams are scripted in turn.

## In production

- **The gateway is a service of its own**, run by whoever runs Velo's platform: `remotes` point the applications at
  it, with the identity of each application (`identity: { audience: ai-gateway }`), so its policy and records know
  who called ([chapter 39](./budgets-and-policy.md)).
- **Keys from a vault**, in the gateway only. An application's YAML has none for what goes through it.
- **Circuit breakers.** An upstream that fails repeatedly is left out for a while (`health`), so a fallback doesn't
  cost every request a failed attempt first; `breakers: { kv }` shares that across the gateway's instances.
- **Several gateways, one configuration**: a control plane publishes aliases, prices, budgets and policies to the
  gateways of every cell as signed artifacts. See [AI gateway](../concepts/ai-gateway.md).

## What you learned

- **An AI gateway** holds the provider keys and the models of each alias, falls back, prices and records.
- **Applications keep their jobs** (`DEFAULT`, `triage`): a gateway client's `model` is an alias. No code changes.
- **Every answer says what happened** (`raw.gateway`): the upstream, the fallback, what the policy changed, the cost.
- **The gateway answers one model round per request.** Tools, conversations and agents stay in the application.

## Reviewer's view

> The desk's chat models, embeddings and reranker go through Velo's AI gateway; it has no provider key for them any
> more.

Read the aliases: which upstreams may answer `smart`, in which order? Check that the fallback is a model you'd accept
for every job of the alias. And check what still holds a key: here moderation and voice.

[Sample: step 38](https://github.com/3flows/intelligence-samples/tree/main/support-desk/steps/38-one-gateway) · Next: [Budgets and policy](./budgets-and-policy.md)
