---
title: Metrics
---

# Metrics

Intelligence registers its metrics in Platform's Prometheus registry: they are served where Platform serves its own
(`/metrics` of the admin or HTTP server it is configured on). A model call counts once per call, with the AI's name
as `model`; the gateway's metrics count per gateway, alias and upstream.

<!-- generated:metrics:start -->

_Generated from `@3flows/intelligence@0.10.0` by `scripts/generate-reference.mjs`._

| Metric | Kind | Labels | What it counts |
|---|---|---|---|
| `intelligence_llm_requests_total` | counter | `model` | Total number of LLM requests |
| `intelligence_llm_prompt_tokens_total` | counter | `model` | Total number of LLM prompt tokens |
| `intelligence_llm_completion_tokens_total` | counter | `model` | Total number of LLM completion tokens |
| `intelligence_llm_tokens_total` | counter | `model` | Total number of LLM tokens |
| `intelligence_llm_duration_seconds` | histogram | `model` | LLM duration in seconds |
| `intelligence_embedding_requests_total` | counter | `model` | Total number of Embedding requests |
| `intelligence_embedding_prompt_tokens_total` | counter | `model` | Total number of Embedding prompt tokens |
| `intelligence_embedding_tokens_total` | counter | `model` | Total number of Embedding completion tokens |
| `intelligence_embedding_duration_seconds` | histogram | `model` | Embedding duration in seconds |
| `intelligence_inference_policy_violations_total` | counter | `code`, `level` | Total number of inference policy violations |
| `intelligence_gateway_requests_total` | counter | `gateway`, `alias`, `upstream`, `outcome` | Requests of the AI gateway, by gateway, alias, upstream and outcome |
| `intelligence_gateway_denied_total` | counter | `gateway`, `code` | Requests the AI gateway refused, by gateway and code |
| `intelligence_gateway_duration_seconds` | histogram | `gateway`, `alias`, `upstream` | Duration of AI gateway requests in seconds, upstream call included |
| `intelligence_gateway_tokens_total` | counter | `gateway`, `upstream`, `kind` | Tokens of AI gateway requests, by gateway, upstream and kind (prompt, completion, reasoning) |
| `intelligence_gateway_cost_micros_total` | counter | `gateway`, `upstream`, `currency` | Estimated cost of AI gateway requests in micro-units of the gateway currency |
| `intelligence_gateway_budget_total` | counter | `gateway`, `budget`, `outcome` | Requests of the AI gateway a budget did not fit, by gateway, budget and outcome (exceeded, downgraded) |
| `intelligence_gateway_fallbacks_total` | counter | `gateway`, `from`, `to` | Requests of the AI gateway that went to another upstream after one failed, by gateway, from and to |
| `intelligence_gateway_upstream_open` | gauge | `gateway`, `upstream` | Whether the circuit breaker of an AI gateway upstream is open (1) or closed (0), in this process |
| `intelligence_gateway_alerts_total` | counter | `control_plane`, `kind` | Alerts of an AI gateway control plane, by control plane and kind (budget, stale) |

<!-- generated:metrics:end -->
