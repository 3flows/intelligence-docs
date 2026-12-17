---
title: gateways
---

# `gateways`

The `gateways` section runs an [AI gateway](../concepts/ai-gateway.md): a **data plane** (the default role) that
answers requests, or a **control plane** that publishes what the data planes run. Since `@3flows/intelligence`
0.9.7, on `@3flows/platform` 0.9.6.

## The client

An application reaches a gateway through an AI of provider `gateway`:

```yaml
ais:
  - name: assistant
    provider: gateway
    model: smart                 # the alias
    connection:
      service: gateways          # a Platform service: this runtime's, remotes[] or discovery
      path: /ai-gateway          # the gateway's http.path
    capabilities: { embedding: true }   # only where it should embed (or rerank) through the gateway
    defaults:
      timeoutMs: 120000

remotes:
  - name: gateways
    http: https://gw.cell.internal
    identity: { audience: ai-gateway }
```

`providerOptions.model` asks another alias for one call, or an upstream by name (where the policy permits
`ai.pin-model`). The answer's `raw.gateway` has the route, what the policy changed, the cost and the configuration
version.

## A data plane

```yaml
gateways:
  - name: cell
    http: { useHttp: internal, path: /ai-gateway }
    policy: ai-gateway
    config:
      currency: EUR
      aliases:
        smart:
          description: Balanced quality
          candidates:
            - { upstream: azure-eu, region: eu, weight: 80 }
            - { upstream: claude-eu, region: eu, weight: 20 }
            - { upstream: claude-us, priority: 1 }     # tried where the others fail
      pricing:
        azure-eu: { input: 2.0, output: 8.0 }        # per million tokens
        claude-eu: { input: 3.0, output: 15.0, reasoning: 15.0 }
      budgets:
        - { name: tenant-month, per: [tenant], limit: 500 }
        - { name: premium-session, per: [session], limit: 2, aliases: [premium], onExceeded: downgrade, downgradeTo: smart }
      health: { failureThreshold: 5, cooldown: 30s }
    ledger: { kv: shared }
    breakers: { kv: shared }
    recording:
      content: metadata          # off | metadata | redacted | full
      retention: 30d
      doc: DEFAULT
      journal: gateway-audit
    openai: true
```

| Key | Meaning |
|---|---|
| `http` | `useHttp` (an `https[].name`, `DEFAULT` without it) and `path`, the root of the routes |
| `policy` | A Platform policy (`policies[].name`) asked before every request. Without one, every alias is permitted (a validation warning) and pinned upstreams are not |
| `config` | The aliases, prices, budgets and breaker settings, inline |
| `artifact` | Or: a source of signed configuration (`artifacts[].name`, type `intelligence-gateway-config`); the gateway answers `503` until one is active |
| `ledger.kv` | Where budgets are counted. Exact across instances only on a KV that is atomic across them (Redis) |
| `breakers.kv` | Circuit breakers shared by every instance. Without it, per process |
| `recording` | What is kept of each request, for how long, where; `journal` also writes every request to a Platform journal |
| `openai` | `true` or `{ path }` (`/openai/v1` by default): the OpenAI-compatible routes |
| `controlPlane` | Where the data plane reports: `service`, `path`, `cell`, `policyBundle`, `advertise`, `heartbeat`, `flush` |

Candidates: `upstream` (an `ais[].name`, never a gateway client), `weight`, `priority` (lower first), `region`.
Budgets: `name`, `limit` (in the currency), `per` (`tenant`, `cell`, `principal`, `actor`, `session`, `run`,
`alias`, `upstream`), `period` (`month`, `day`; UTC), `aliases`, `onExceeded` (`deny`, `downgrade` with
`downgradeTo`), `shared` (one budget across cells, `per: []` or `[tenant]`).

### Policy

The permit's constraints, as Cedar annotations (`@constraint_maxOutputTokens("500")`) or Rego decision objects:
`allowedProviders`, `deniedProviders`, `requiredRegion`, `maxReasoningEffort`, `allowedReasoningOutputs`,
`maxPromptTokens`, `maxOutputTokens`, `allowTools`. Obligations the gateway fulfils: `redact`; `audit` with a
recording store or journal; `record-content` with a store. Actions: `ai.chat`, `ai.embed`, `ai.rerank`,
`ai.pin-model`; resources `model-alias` and `upstream`. Cedar needs `@cedar-policy/cedar-wasm` installed.

### Routes

| Route | |
|---|---|
| `POST {path}/v1/chat`, `/v1/chat/stream` | One model round, JSON or Server-Sent Events |
| `POST {path}/v1/embeddings`, `/v1/rerank` | Embeddings, reranking |
| `GET {path}/v1/models` | The aliases the caller may use |
| `GET {path}/v1/health` | The upstreams and their breakers |
| `POST {path}/v1/control/push` | Publications of the control plane, checked as if pulled |
| `{path}/openai/v1/…` | `chat/completions`, `embeddings`, `models`, with `openai` |

Errors carry the gateway's `code`: `GATEWAY_REQUEST_INVALID` (400), `GATEWAY_POLICY_DENIED`, `GATEWAY_TOOLS_NOT_ALLOWED`
(403), `GATEWAY_ALIAS_UNKNOWN` (404), `GATEWAY_PROMPT_TOO_LARGE` (413), `GATEWAY_BUDGET_EXCEEDED` (429),
`GATEWAY_UPSTREAM_FAILED` (502), `GATEWAY_NO_ROUTE`, `GATEWAY_NOT_READY` (503).

## A control plane

```yaml
gateways:
  - name: control
    role: control-plane
    http: { useHttp: admin, path: /control }
    policy: control-access       # gateway.control.read | .write | .report, resource cell
    publishing:
      signing: { key: $vault://gateway/signing-key }
      validity: 7d
      grace: 1d
      reconcile: 5m
      push: true
      usageRetention: 400d
      forget: 7d
      alerts: { thresholds: [0.8, 1], mq: DEFAULT, topic: gateway-alerts, every: 1m }
```

| Route | |
|---|---|
| `PUT {path}/v1/templates/:template`, `GET …/templates` | What cells start from |
| `PUT {path}/v1/cells/:cell`, `GET …/cells`, `GET …/cells/:cell` | A cell's definition: `tenant`, `gateway`, `template`, `content`, `policies` |
| `POST {path}/v1/cells/:cell/publish` | Checked, signed (artifact and policy bundle, scope tenant and cell), pushed with `push` |
| `GET {path}/v1/cells/:cell/config`, `…/policy` | The signed documents the data planes pull |
| `POST {path}/v1/heartbeat`, `GET …/data-planes` | The data planes, `stale` where late |
| `POST {path}/v1/usage`, `GET …/usage`, `GET …/usage/events` | Usage in, totals, export (NDJSON) |
| `GET {path}/v1/alerts`, `POST …/alerts/evaluate` | Budgets at a threshold, data planes that went away |
| `POST {path}/v1/reconcile` | Cells with shared budgets published again as the others spend |

A data plane pulls with an artifact source and a policy bundle source on the control plane's URLs:

```yaml
artifacts:
  - name: gateway-config
    type: intelligence-gateway-config
    source: { url: https://control.example/control/v1/cells/cell-1/config }
    keys: $vault://gateway/public-keys
    refresh: 5m
    requireScope: [cell]
policyBundles:
  - name: gateway-policy
    source: { url: https://control.example/control/v1/cells/cell-1/policy }
    keys: $vault://gateway/public-keys
policies:
  - { name: ai-gateway, type: cedar, bundle: gateway-policy }
```
