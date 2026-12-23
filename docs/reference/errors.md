---
title: Errors
---

# Errors

Intelligence fails with Platform's `PlatformError`: a message, a `code` and an HTTP `status`. Over HTTP, a route
answers with a problem (RFC 9457, `application/problem+json`): `code` is the error's code, `title` the reason phrase of
the status, `detail` the message, and invalid input carries `errors` (paths and messages, never values).

```json
{
  "type": "about:blank",
  "title": "Forbidden",
  "status": 403,
  "detail": "The policy of gateway cell does not permit secret: not-applicable",
  "instance": "/ai-gateway/v1/chat",
  "code": "GATEWAY_POLICY_DENIED"
}
```

In code, read `error.code` and `error.status`; a remote call through `service(name)` rejects with the same code.

## Chatbots and agents

| Code | Status | When |
|---|---|---|
| `NOT_FOUND` | 404 | A session, run, file or turn that doesn't exist (or isn't the caller's) |
| `FORBIDDEN` | 403 | A session of someone else; a caller the agent API (`turns.allow`) doesn't name |
| `UNAUTHORIZED` | 401 | A skill group's tool called without a valid turn envelope (`turns.required`) |
| `INVALID_INPUT` | 400 | A request that doesn't fit the route's schema (with `errors`) |

## The AI gateway

Every refusal and failure of a gateway, as its client and an HTTP caller get them. The OpenAI-compatible routes
answer with the same status, as `{ error: { message, type, code } }`.

<!-- generated:gateway:start -->

_Generated from `@3flows/intelligence@0.10.0` by `scripts/generate-reference.mjs`._

| Code | Status |
|---|---|
| `GATEWAY_REQUEST_INVALID` | 400 |
| `GATEWAY_POLICY_DENIED` | 403 |
| `GATEWAY_TOOLS_NOT_ALLOWED` | 403 |
| `GATEWAY_ALIAS_UNKNOWN` | 404 |
| `GATEWAY_PROMPT_TOO_LARGE` | 413 |
| `GATEWAY_BUDGET_EXCEEDED` | 429 |
| `GATEWAY_UPSTREAM_FAILED` | 502 |
| `GATEWAY_NO_ROUTE` | 503 |
| `GATEWAY_NOT_READY` | 503 |

<!-- generated:gateway:end -->

`GATEWAY_BUDGET_EXCEEDED` carries `Retry-After` (the next day or month of the budget, UTC), and so does
`GATEWAY_UPSTREAM_FAILED` where every upstream rests behind its circuit breaker.
