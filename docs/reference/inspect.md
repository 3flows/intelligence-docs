---
title: Inspect
---

# Inspect

`Intelligence.inspect()` says what the running application is, as Intelligence sees it:

```ts
const inspection = Intelligence.inspect();
```

| Field | |
|---|---|
| `version` | The installed `@3flows/intelligence` version |
| `ais` | Every AI with its provider, model, capabilities, labels and description |
| `prompts` | The prompt catalog: name, version, description |
| `chatbots` | The chatbots and how they're configured |
| `policyViolations` | What inference policy (`intelligence.inference`) refused or warned about |
| `configurationIssues` | The [validation](./validation.md) issues of the last start, with their `path` |

Platform's own inspection (services, providers, policies, artifacts, policy bundles) is
`Platform.control().inspect()`; see the Platform docs.
