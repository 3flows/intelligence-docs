---
title: The AI gateway
---

# The AI gateway

An application that calls one or two providers names them in [`ais`](../configuration/ais.md) and is done. When
many applications, or many cells of one, use the same providers, the same questions come back everywhere: where
the provider keys live, which model "the good one" is this month, who may use what, what it costs and when to stop.
The **AI gateway** answers them in one place.

- Applications call **aliases** (`smart`, `reasoning`, `vectors`) through a gateway client, an AI like any other:
  `ais[].provider: gateway`. Fluent stays as it is.
- A **data plane** (`gateways:`) routes each alias to upstreams, which are ordinary `ais[]` entries with their keys,
  and asks a Platform **policy** before every request: Cedar or Rego, as any Platform policy.
- A **control plane** (`role: control-plane`) publishes what every cell's data plane runs, as signed artifacts and
  policy bundles. The data planes never ask it during a request.

The gateway does **one model round per request**. Tools, confirmations and agent loops stay with the chatbot, agent
or workflow that called it.

## What happens to a request

1. **Who asks.** The caller's identity from the transport (a workload's token, the person it acts for), never from
   the body. Inside a chatbot turn or an agent run, the client calls on behalf of the turn's or run's person.
2. **May they.** The policy decides on action `ai.chat` (`ai.embed`, `ai.rerank`) and the alias. A permit can carry
   **constraints** (allowed and denied providers, a region, the highest reasoning effort, the reasoning output,
   prompt and output tokens, tools) and **obligations** (`audit`, `record-content`, `redact`). Anything but a permit
   is a refusal, and so is an obligation the gateway can't fulfil.
3. **Where to.** The alias's candidates that the constraints leave, by `priority` and `weight`, the conversation's
   upstream first where it still qualifies (so thinking blocks keep going to the provider that made them).
4. **Can it afford it.** Each budget the request counts against reserves the request's estimate on a Platform KV;
   a request that doesn't fit is refused (`429`, `Retry-After`) or goes to a cheaper alias.
5. **Shaped.** Reasoning lowered, output tokens capped, personal data redacted, provider artifacts of other providers
   removed, all as the permit says.
6. **Answered.** One round on the upstream; where it is overloaded or failing, the next candidate (a stream only
   before its first event). Circuit breakers leave out an upstream that keeps failing.
7. **Accounted.** Priced in micro-units, the reservation settled with what it cost, recorded (with retention, or
   into a tamper-evident journal), counted, and reported to the control plane.

## When not to use it

For one application with one provider, `ais[]` is enough. The gateway adds a service, a policy and a place to
operate; it pays off when keys, models, policy and money must be the same across applications or cells.

## OpenAI clients

A data plane with `openai: true` also answers `POST /openai/v1/chat/completions`, `/embeddings` and `GET /models`
the way OpenAI clients call them, with the same gateway behind.

## Where next

- Configuration: [`gateways`](../configuration/gateways.md).
- The design, every route and decision: `GATEWAY.md` in the `intelligence` repository.
