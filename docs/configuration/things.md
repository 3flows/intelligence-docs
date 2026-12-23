---
title: things
---

# `things`

What a process answers about the parts of an application: the domains of each part, the concepts of them it hands
out, and who may have them. A thing has an address below `base` (`https://cell.example.com/id/finance/Invoice/42`),
and a skill or agent asks for it by that address instead of by a database query of its own.

```yaml
things:
  base: https://cell.example.com/id/
  parts:
    - name: finance
      namespace: https://ontology.example.com/finance#
      domains: [Finance]
      concepts:
        Invoice: { permission: financials.received }
        Customer: { fields: [name] }
        Expense: { owner: submittedBy }
```

- A concept that isn't named isn't handed out.
- `permission` is checked against what the asking principal may (`ChatbotPrincipals.grants`); `owner` names the field
  that holds whose the thing is; `fields` limits what is handed out.

<!-- generated:keys:start -->

_Generated from `@3flows/intelligence@0.10.0` by `scripts/generate-reference.mjs`._

#### `ThingsConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `base` |  | `string` |  |
| `parts` |  | `ThingsPart[]` |  |

#### `ThingsPart`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `name` | yes | `string` | The part's name in addresses and the vocabulary: `finance`, `directory`. |
| `namespace` |  | `string` | Its namespace in the vocabulary (`https://ontology.example.com/finance#`). |
| `domains` | yes | `string[]` |  |
| `concepts` | yes | `Record<string, ThingsAccess>` | The concepts it answers about, each with who may have it. What is not named is not handed out. |

#### `ThingsAccess`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `permission` |  | `string` | A permission the asking principal needs (`financials.received`), as the application decides it. |
| `owner` |  | `string` | A field that holds whose the thing is: the subject of the asking principal must be its value. |
| `fields` |  | `string[]` | Only these fields are handed out (a person: only the name). Without, every field. |


<!-- generated:keys:end -->
