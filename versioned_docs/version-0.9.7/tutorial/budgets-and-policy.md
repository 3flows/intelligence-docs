---
title: 39. Budgets and policy
---

# 39. Budgets and policy

**Where we are:** every model call of the desk goes through Velo's AI gateway, which picks the model of an alias,
falls back and records what it cost.

**What we want:** rules for models in one place. Replies of a reasonable length, triage without tools, a judge that
doesn't think for long, no model anyone just names, and a limit on what is spent: a cheaper model once a day's
budget for the best one is used up, and nothing at all beyond the month's.

## The obvious way

Set `maxTokens` in each application's YAML, tell each team which models they may use, and look at the provider's
invoice at the end of the month.

## Where it breaks

- **Settings are requests, not rules.** An application that sends `maxTokens: 4000`, or a model by name, gets it.
- **Spending shows a month late**, on an invoice per provider, without the application or the job that spent it.
- **A runaway loop** (an agent, a task, a batch of [chapter 37](./many-at-once.md)) spends until somebody notices.

## The concept: a policy, and budgets

The gateway asks a **policy** before every request, and counts every request against its **budgets**.

**The policy** is the platform's: [Cedar](https://www.cedarpolicy.com/), the same engine that guards the platform's
own services. Its decision is not only *permit* or *deny*: a permit can carry **constraints** that shape the request,
and **obligations** the gateway has to fulfil. Anything not permitted is denied: an alias nobody permitted, a model
asked for by name (`ai.pin-model`), a request a permit doesn't allow, an obligation the gateway can't fulfil.

| Constraint | Does |
|---|---|
| `maxOutputTokens` | lowers `maxTokens` to it |
| `maxPromptTokens` | refuses a longer prompt (413) |
| `allowTools` | `false`: refuses a request with tools |
| `maxReasoningEffort`, `allowedReasoningOutputs` | lowers the effort; only these outputs (`hidden`, `summary`, `full`) |
| `allowedProviders`, `deniedProviders`, `requiredRegion` | leaves out the upstreams that don't fit |

**Budgets** are limits in the gateway's currency, for a period (a UTC day or month), on some aliases or all, per
nothing, per tenant, per session or per principal. A request reserves its estimate before it goes upstream and
settles what it cost; the next one that wouldn't fit is **downgraded** to another alias, or **refused** (429, with
`Retry-After`).

### Velo's rules

```text title="policies/gateway.cedar"
// Velo's rules for models. What isn't permitted here is denied: an alias nobody permitted,
// a model asked for by name (ai.pin-model), a request a permit doesn't allow.

// Replies and conversations: tools allowed (the assistants use them), answers of a reasonable length.
@id("smart")
@constraint_maxOutputTokens("500")
permit (principal, action == Gateway::Action::"ai.chat", resource == Gateway::ModelAlias::"smart");

// Triage, checks and judges of one reply: short, structured answers, never tools.
@id("fast")
@constraint_maxOutputTokens("300")
@constraint_allowTools("false")
permit (principal, action == Gateway::Action::"ai.chat", resource == Gateway::ModelAlias::"fast");

// The judge thinks, but not for long, and nobody sees what it thought.
@id("reasoning")
@constraint_maxReasoningEffort("low")
@constraint_allowedReasoningOutputs("[\"hidden\"]")
@constraint_allowTools("false")
permit (principal, action == Gateway::Action::"ai.chat", resource == Gateway::ModelAlias::"reasoning");

@id("vectors")
permit (principal, action == Gateway::Action::"ai.embed", resource == Gateway::ModelAlias::"vectors");
// … mini, ranking
```

```yaml title="gateway.yml"
# The gateway's policy: Cedar, asked before every request.
policies:
  - name: ai-gateway
    type: cedar
    path: ./steps/39-budgets-and-policy/policies/gateway.cedar
    schema: ./steps/39-budgets-and-policy/policies/gateway.cedarschema
    namespace: Gateway
    types:
      anonymous: Gateway::Caller
      service: Gateway::Service
      user: Gateway::User
      model-alias: Gateway::ModelAlias
      upstream: Gateway::Upstream

gateways:
  - name: velo
    http: { useHttp: internal, path: /ai-gateway }
    # highlight-next-line
    policy: ai-gateway
    config:
      # …
      # What may be spent, in EUR. A budget counts every request it applies to.
      # highlight-start
      budgets:
        # The best model for replies, up to a limit a day; after it, replies come from `mini` until midnight (UTC).
        - name: smart-day
          period: day
          limit: 20
          aliases: [smart]
          onExceeded: downgrade
          downgradeTo: mini
        # Everything together, a month: beyond it, requests are refused (429, with Retry-After).
        - name: velo-month
          period: month
          limit: 600
      # highlight-end
```

- The **schema** says what a policy may talk about: who calls (`Caller`, `Service`, `User`), the aliases and the
  upstreams. Cedar checks every policy against it when the gateway starts.
- `types` maps the gateway's principals to Cedar's entity types. Here the desk calls without an identity
  (`anonymous`); in production with its workload identity (`service`), and on behalf of a person (`user`), so a rule
  can say *the desk may use `smart`*, or *only the support team may use `reasoning`*.
- Cedar runs in WebAssembly: the gateway needs `@cedar-policy/cedar-wasm` installed.

The desk doesn't change. Its `maxTokens: 600` for replies is now a wish: the policy lowers it to 500, and the answer
says so in `policy.applied` (`max-tokens:500`).

## Try it

```sh
OPENAI_API_KEY=… ANTHROPIC_API_KEY=… JINA_API_KEY=… yarn gateway:39
curl -s -X POST localhost:3020/ai-gateway/v1/chat -H 'Content-Type: application/json' \
  -d '{"model":"gpt-5-ultra","messages":[{"role":"user","content":"Hi"}]}'
```

```json
{ "status": 404, "code": "GATEWAY_ALIAS_UNKNOWN", … }
```

## Test it

```ts title="step.test.ts"
before(async () => {
    await runWithGateway(`${step}/intelligence.yml`, `${step}/gateway.yml`, (yaml) => {
        const velo = yaml.gateways.find((gateway: any) => gateway.name === 'velo');
        // For the test: a day of `smart` is one cent. A request reserves its estimate first (its prompt, and 500
        // tokens of answer: about 0.4 cents), and settles what it cost.
        velo.config.budgets.find((budget: any) => budget.name === 'smart-day').limit = 0.01;
        // An alias nobody permitted, and a client that asks for it.
        velo.config.aliases.premium = { candidates: [{ upstream: 'anthropic-sonnet' }] };
        yaml.ais.push({ name: 'premium', provider: 'gateway', model: 'premium', connection: { service: 'gateways', path: '/ai-gateway' } });
    });
    // …
});

test('the policy shapes what it permits: a reply asks for 600 tokens, the model is asked for 500', async () => {
    await post(`${API}/chat`, { ticketId, message: 'Can I return a helmet?' });

    const [reply] = ScriptedAI.requests.filter((request) => request.ai === 'openai-large');
    // highlight-next-line
    assert.equal(reply.options?.maxTokens, 500);
    assert.ok((await lastSmart()).policy.applied.includes('max-tokens:500'));
});

test('the day of `smart` is spent: the next reply comes from `mini`, and says so', async () => {
    // A long reply: 2,000 tokens in, 1,000 out cost 1.1 cents, more than is left of the day.
    ScriptedAI.usage = { promptTokens: 2000, completionTokens: 1000, totalTokens: 3000 };
    await post(`${API}/chat`, { ticketId, message: 'Tell me everything about returns.' });
    // …
    await post(`${API}/chat`, { ticketId, message: 'And a bell?' });
    const record = await lastSmart();
    assert.equal(record.route.upstream, 'openai-mini');
    // highlight-next-line
    assert.ok(record.policy.applied.includes('budget-downgrade:smart-day'));
});

test('what nobody permitted is denied, and recorded as denied', async () => {
    await assert.rejects(ask('premium'), (error: any) => error.code === 'GATEWAY_POLICY_DENIED' && error.status === 403);
    // … the record says `denied`, and nothing went upstream
});

test('triage under its permit: no tools, at most 300 tokens', async () => { /* … */ });
test('an alias that does not exist is refused, too', async () => { /* GATEWAY_ALIAS_UNKNOWN */ });
```

A refused call is a `PlatformError` with the gateway's code, like any provider error: [chapter 23](./dont-block.md)'s
*failure is a state* holds, and a ticket whose triage was refused is `triage-failed`, not lost.

## In production

- **Budgets need a shared KV** to be hard across the gateway's instances: `ledger: { kv: shared }` on Redis. On a
  memory KV each instance counts on its own (the gateway warns at start).
- **Who called.** With the applications' workload identities, and `propagation.userDelegation: exchange` for the person
  of a turn, budgets can be `per: [principal]` or `per: [tenant]`, and the policy can tell the desk from the shop.
- **Policies as bundles.** The platform's policy bundles carry the policy, signed, from wherever it is reviewed to the
  gateways; a control plane publishes them with the gateway's configuration.
- **Codes to watch.** `GATEWAY_BUDGET_EXCEEDED` (429) and `GATEWAY_POLICY_DENIED` (403) in the desk's logs are rules
  working; a rise of them is a rule or an application to look at.

## What you learned

- **The gateway's policy is Cedar**, asked before every request. A permit's **constraints** shape the request;
  anything not permitted is denied.
- **Budgets** are limits per period, on aliases, per nothing, tenant, session or principal. Exceeded, a request is
  **downgraded** to a cheaper alias or **refused** with `Retry-After`.
- **Applications don't change**: their settings are wishes the policy can lower, and every answer says what it did.

## Reviewer's view

> The gateway's rules: replies at most 500 tokens, triage and the judge without tools, the judge's reasoning low and
> hidden, everything else denied. Replies downgrade to `mini` beyond 20 € a day; nothing beyond 600 € a month.

Read the Cedar file: every permit is something applications may do, and nothing else is. Check the budgets against
what a bad day would cost, and that the downgrade's alias is good enough for its jobs. In production, check the KV of
the ledger.

[Sample: step 39](https://github.com/3flows/intelligence-samples/tree/main/support-desk/steps/39-budgets-and-policy) · Next: [A record of every call](./a-record-of-every-call.md)
