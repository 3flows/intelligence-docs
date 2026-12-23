---
title: tracers
---

# `tracers`

Where traces of model calls go. Guide: [Observability](../guides/observability.md).

```yaml
tracers:
  - name: DEFAULT
    enabled: true
    provider: mlflow
    parameters:
      trackingUri: ${{ MLFLOW_TRACKING_URI }}
      experimentId: ${{ MLFLOW_EXPERIMENT_ID }}
```

## Fields

| Field | Required | Description |
|---|---:|---|
| `name` | no | Defaults to `DEFAULT` |
| `enabled` | yes | Only one tracer may be enabled |
| `provider` | no | `mlflow` (default), or a class registered as `@Register('x', 'tracer')` |
| `parameters` | no | Provider settings |

## MLflow parameters

| Field | Default | Description |
|---|---|---|
| `trackingUri` | `http://localhost:5000` | MLflow server |
| `experimentId` | `0` | Experiment to log into |
| `trackingServerToken` | | Bearer token |
| `trackingServerUsername`, `trackingServerPassword` | | Basic authentication |

Without an enabled tracer, spans are not recorded, and calls run without tracing overhead.

## All keys

Every key of the section, read off the published build with its doc comment. Nested objects follow in tables of their own.

<!-- generated:keys:start -->

_Generated from `@3flows/intelligence@0.10.0` by `scripts/generate-reference.mjs`._

#### `Configuration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `name` | yes | `string` |  |
| `enabled` | yes | `boolean` |  |
| `provider` | yes | `Provider` |  |


<!-- generated:keys:end -->
