---
title: gateways
---

# `gateways`

The `gateways` section runs an [AI gateway](../concepts/ai-gateway.md): a **data plane** (the default role) that
answers requests, or a **control plane** that publishes what the data planes run. Since `@3flows/intelligence`
0.9.7, on `@3flows/platform` 0.9.6.

## Tenants

A request's recording, budget ledger, usage outbox and journal are its tenant's (Platform 0.10, `tenants`). What
serves every tenant is the cell's: a control plane's cells, templates, data planes, alerts and usage events
(`publishing.doc`) and the breakers every instance shares (`breakers.kv`). Give those an entry with `shared: true`;
the gateway writes them in `system()` itself (Intelligence marks its `gateways` service `system: true` where a gateway
has `role: control-plane` or `breakers.kv`). A control plane in a runtime of its own, of one tenant, needs neither.
The sweep and the usage report run for every active tenant, each in its context.

```yaml
docs:
  - { name: DEFAULT, type: mongo, … } # the tenants'
  - { name: cell, type: mongo, shared: true, … } # the cell's
kvs:
  - { name: breakers, type: redis, shared: true, … }
gateways:
  - name: control
    role: control-plane
    publishing: { doc: cell, … }
  - name: cell
    breakers: { kv: breakers }
```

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

**Files.** A file input (`AIInputs.file(…)`, a chatbot's attachment, a PDF a skill reads) travels within the request
as a `data:` URL, with its name, type and size, and reaches the upstream as it is: the upstream's provider decides
whether it takes it (`openai`, `openai-compatible`, `azureai` with `api: responses` take PDFs and images). The server
the gateway is on must take the request's size (`https[].security.limitJsonBody`: base64 is a third larger than the
file; 16 kB by default). A recording keeps a file by its name, type, size and SHA-256, never its contents.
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

## The content of a configuration

What `config:` holds inline and what a signed artifact (`intelligence-gateway-config`) carries, as its JSON Schema:

<!-- generated:content:start -->

_Generated from `@3flows/intelligence@0.10.0` by `scripts/generate-reference.mjs`._

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "properties": {
    "currency": {
      "type": "string",
      "minLength": 3,
      "maxLength": 3
    },
    "aliases": {
      "type": "object",
      "propertyNames": {
        "type": "string"
      },
      "additionalProperties": {
        "type": "object",
        "properties": {
          "description": {
            "type": "string"
          },
          "candidates": {
            "minItems": 1,
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "upstream": {
                  "type": "string",
                  "minLength": 1
                },
                "weight": {
                  "type": "number",
                  "exclusiveMinimum": 0
                },
                "priority": {
                  "type": "integer",
                  "minimum": -9007199254740991,
                  "maximum": 9007199254740991
                },
                "region": {
                  "type": "string"
                }
              },
              "required": [
                "upstream"
              ],
              "additionalProperties": false
            }
          }
        },
        "required": [
          "candidates"
        ],
        "additionalProperties": false
      }
    },
    "pricing": {
      "type": "object",
      "propertyNames": {
        "type": "string"
      },
      "additionalProperties": {
        "type": "object",
        "properties": {
          "input": {
            "type": "number",
            "minimum": 0
          },
          "output": {
            "type": "number",
            "minimum": 0
          },
          "reasoning": {
            "type": "number",
            "minimum": 0
          }
        },
        "required": [
          "input",
          "output"
        ],
        "additionalProperties": false
      }
    },
    "budgets": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "name": {
            "type": "string",
            "minLength": 1
          },
          "per": {
            "type": "array",
            "items": {
              "type": "string",
              "enum": [
                "tenant",
                "cell",
                "principal",
                "actor",
                "session",
                "run",
                "alias",
                "upstream"
              ]
            }
          },
          "period": {
            "type": "string",
            "enum": [
              "day",
              "month"
            ]
          },
          "limit": {
            "type": "number",
            "minimum": 0
          },
          "aliases": {
            "type": "array",
            "items": {
              "type": "string"
            }
          },
          "onExceeded": {
            "type": "string",
            "enum": [
              "deny",
              "downgrade"
            ]
          },
          "downgradeTo": {
            "type": "string"
          },
          "shared": {
            "type": "boolean"
          },
          "reconciled": {
            "type": "object",
            "properties": {
              "period": {
                "type": "string"
              },
              "otherMicros": {
                "type": "integer",
                "minimum": 0,
                "maximum": 9007199254740991
              },
              "at": {
                "type": "string"
              }
            },
            "required": [
              "period",
              "otherMicros"
            ],
            "additionalProperties": false
          }
        },
        "required": [
          "name",
          "limit"
        ],
        "additionalProperties": false
      }
    },
    "health": {
      "type": "object",
      "properties": {
        "failureThreshold": {
          "type": "integer",
          "exclusiveMinimum": 0,
          "maximum": 9007199254740991
        },
        "cooldown": {
          "anyOf": [
            {
              "type": "string"
            },
            {
              "type": "number",
              "minimum": 0
            }
          ]
        }
      },
      "additionalProperties": false
    }
  },
  "required": [
    "aliases"
  ],
  "additionalProperties": false
}
```

<!-- generated:content:end -->

## All keys

<!-- generated:keys:start -->

_Generated from `@3flows/intelligence@0.10.0` by `scripts/generate-reference.mjs`._

#### `GatewayConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `name` | yes | `string` |  |
| `role` |  | `"data-plane" \| "control-plane"` | A data plane (the default) answers requests; a control plane publishes what the cells' data planes run. |
| `description` |  | `string` |  |
| `http` |  | `GatewayHttpConfiguration` |  |
| `policy` |  | `string` | The policy (`policies[].name`) asked before every request. Without one, aliases are permitted. |
| `config` |  | `{ aliases: Record<string, { candidates: { upstream: string; weight?: number \| undefine…` | The configuration, inline. |
| `artifact` |  | `string` | Or: the source of signed configuration artifacts (`artifacts[].name`). |
| `recording` |  | `GatewayRecordingConfiguration` |  |
| `openai` |  | `GatewayOpenAIConfiguration` | The OpenAI-compatible routes (`{root}/openai/v1/chat/completions`, `/embeddings`, `/models`), or their path. |
| `controlPlane` |  | `GatewayControlPlaneLink` | Where this data plane reports to: heartbeats, usage, and when to refresh what the control plane published. |
| `publishing` |  | `GatewayControlPlaneConfiguration` | For a control plane: how it signs, and where it keeps the cells, the data planes and their usage. |
| `breakers` |  | `{ kv: string; }` | Where the circuit breakers are kept for every instance of this gateway (`kvs[].name`). Without it, per process. |
| `ledger` |  | `{ kv?: string \| undefined; }` | Where budgets are counted: a KV (`kvs[].name`, `DEFAULT` without it). Hard across instances only on a shared one. |

#### `GatewayHttpConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `useHttp` |  | `string` | The HTTP server (`https[].name`) the gateway is served on. Defaults to `DEFAULT`. |
| `path` |  | `string` | The root of the gateway's routes: `/ai-gateway` serves `/ai-gateway/v1/chat`. |

#### `GatewayRecordingConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `content` |  | `GatewayRecordingContent` | What is recorded of every request: nothing, its metadata, its messages and answer redacted, or as they are. |
| `retention` |  | `string \| number` | How long a record is kept: `30d`, `12h`, `90m`, or milliseconds. Defaults to 30 days. |
| `doc` |  | `string` | The docs provider (`docs[].name`) the records go to. Defaults to `DEFAULT`. |
| `collection` |  | `string` | The collection of the records. Defaults to `gateway-requests`. |
| `journal` |  | `string` | A Platform journal (`journals[].name`) every request is also written to, without content: append-only and tamper-evident. Where a permit asks `audit`, the request goes upstream only once its intent is written. |

#### `GatewayControlPlaneLink`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `service` | yes | `string` | The Platform service the control plane runs in: `remotes[]` or discovery (or this runtime's). |
| `path` |  | `string` | The control plane's root on that service (`gateways[].http.path` of the control plane). |
| `cell` |  | `string` | The cell this data plane is. Defaults to `instance.labels.cell`, else the gateway's name. |
| `heartbeat` |  | `string \| number` | How often it says it is there: `30s` (the default). |
| `flush` |  | `string \| number` | How often the usage of its requests is sent: `15s` (the default). |
| `policyBundle` |  | `string` | The policy bundle source (`policyBundles[].name`) refreshed when the control plane has published a newer one. |
| `advertise` |  | `string` | The address the control plane may push publications to: this gateway's `{root}/v1/control/push` as the control plane reaches it. Without it, publications arrive with the next heartbeat or refresh. |

#### `GatewayControlPlaneConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `signing` | yes | `{ key: string; }` | The private key (PEM) the cells' artifacts and policy bundles are signed with. Use a `$vault` reference. |
| `validity` |  | `string \| number` | How long a published artifact holds (`7d`), and how long after it still decides with a warning (`1d`). |
| `grace` |  | `string \| number` |  |
| `doc` |  | `string` | The docs provider (`docs[].name`) its definitions, registry and usage are kept in. Defaults to `DEFAULT`. |
| `stale` |  | `string \| number` | After how long without a heartbeat a data plane is said to be gone (`2m`). |
| `reconcile` |  | `string \| number` | How often the cells with shared budgets are published again with what the other cells spent (`5m`). Without it, only when they are published. |
| `push` |  | `boolean` | Whether a publication is pushed to the data planes that advertise where (`controlPlane.advertise`). |
| `usageRetention` |  | `string \| number` | How long usage events are kept (`400d`, the default): older ones are removed. |
| `forget` |  | `string \| number` | After how long without a heartbeat a data plane is taken out of the registry (`7d`, the default). |
| `alerts` |  | `{ thresholds?: number[] \| undefined; mq?: string \| undefined; topic?: string \| undef…` | When it says that something needs a look: budgets that come near their limit, data planes that went away. |


<!-- generated:keys:end -->
