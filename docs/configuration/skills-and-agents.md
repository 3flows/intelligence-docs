---
title: skills and agents
---

# `skills` and `agents`

Concepts: [Skills](../concepts/skills.md) and [Agents](../concepts/agents.md).

## `skills`

```yaml
skills:
  - name: case-research
    description: Collect the facts of a support case before a person answers it.
    instructions:
      - Read the chat of the ticket first.
    tools:
      - service: SupportService
        tags: [case]
```

| Field | Description |
|---|---|
| `name`, `description` | What the skill is for |
| `instructions` | Text or a list. Added to the instructions of every agent that uses the skill |
| `tools` | Tool references: `service`, narrowed by `tags`, `include`, `exclude` |
| `examples` | `{ input?, approach?, output? }` |
| `policy` | Limits, as on an agent |
| `metadata` | Free-form |

## `agents`

```yaml
agents:
  - name: case-researcher
    model: DEFAULT
    description: Prepares a brief for the person who takes over a ticket.
    instructions:
      - You prepare a brief for a support colleague who takes over a ticket.
    skills:
      - case-research
    policy:
      allowDestructive: false
      maxToolRounds: 4
```

| Field | Description |
|---|---|
| `name` | The agent's name: `trigger.context.agent(name)` |
| `displayName`, `description`, `capabilities`, `tags` | What the agent is and can do. Used for its card, and for the tools other agents get to call it |
| `model` | An AI from [`ais`](./ais.md) |
| `instructions` | Text or a list |
| `skills` | Names of skills |
| `tools` | Tool references of its own, like a skill's |
| `policy` | `allowTags`, `denyTags`, `allowDestructive`, `requireConfirmation`, `maxSteps`, `maxToolRounds`, `timeoutMs` |
| `peers` | Other agents it may ask: `{ agent, as?, description?, tags?, timeoutMs? }` |
| `delegation` | Limits for asking peers: `maxDepth`, `maxChildRuns`, `allowCycles` |
| `workspace` | Working memory: `docs`, `blobs`, `namespace`, `tools`, `maxInlineBytes`, `storeLargeToolResultsAsBlobs` |
| `context` | What of the workspace and of earlier events is given to the model: `strategy`, `memory`, `recent`, `compaction` |
| `http` | Run routes: `path`, `useHttp` |
| `agui` | An AG-UI endpoint: `path`, `useHttp` |
| `mcp` | Tools on a platform MCP server: `expose`, `useMcp`, `toolName`, `description` |
| `a2a` | The agent's card: `discoverable`, `card` |
| `metadata` | Free-form |

## Over MCP

Two things can be offered to assistants outside the application, on a platform MCP server (`mcps`).

**A service's tools.** Of the handlers of a service listed under an MCP server, those marked with `tool(...)` are offered, with the name and description from `tool(...)`:

```yaml
mcps:
  - name: help-center
    port: 3003
    basepath: /mcp
    path: /help-center
    services:
      - name: HelpCenterService
```

**An agent.** With an `mcp` block, an agent becomes a set of tools on the MCP server named in `useMcp`: one to run it (`toolName`, by default `run_<agent>`), and `resume_`, `steer_`, `stop_`, `status_` and `events_<agent>` for its runs:

```yaml
agents:
  - name: desk-assistant
    mcp:
      expose: true
      useMcp: desk-agents
      toolName: run_desk_assistant
      description: Ask the desk assistant about a ticket.

mcps:
  - name: desk-agents
    port: 3004
    basepath: /mcp
    path: /agents
```

## Storage

Runs, steps, events, delegations and workspace items are stored in the `IntelligenceAgent` domain:

```yaml
entities:
  backend: docs
  domains:
    - IntelligenceAgent
```

Workflows have no YAML section: they're defined in code and registered by a service. See [Workflows](../concepts/workflows.md).

## All keys

Every key of the section, read off the published build with its doc comment. Nested objects follow in tables of their own.

<!-- generated:keys:start -->

_Generated from `@3flows/intelligence@0.9.7` by `scripts/generate-reference.mjs`._

#### `SkillConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `name` | yes | `string` |  |
| `use` |  | `string` | The name of a skill a package brought along (`SkillLibrary.define`). This skill is then that one, and whatever it says itself (instructions, tools, policy …) is said instead. |
| `version` |  | `string` | The version of the skill, as its package or its source says: what an agent offers, and records. |
| `description` |  | `string` |  |
| `instructions` |  | `string \| string[]` |  |
| `tools` |  | `InferenceServiceToolDefinition[]` |  |
| `examples` |  | `SkillExampleConfiguration[]` |  |
| `policy` |  | `SkillPolicyConfiguration` |  |
| `when` |  | `ChatbotSkillCondition` | When the skill is offered, as the skill itself says it (`{ permission: financials.bank }`): for a chatbot that offers what its sources give (`skillSources[].offer: all`), and for one that names the skill without a condition of its own. |
| `metadata` |  | `Record<string, unknown>` |  |

#### `SkillExampleConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `input` |  | `unknown` |  |
| `approach` |  | `string` |  |
| `output` |  | `unknown` |  |

#### `SkillPolicyConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `maxSteps` |  | `number` |  |
| `maxToolRounds` |  | `number` |  |
| `timeoutMs` |  | `number` |  |
| `allowTags` |  | `string[]` |  |
| `denyTags` |  | `string[]` |  |
| `allowDestructive` |  | `boolean` |  |
| `requireConfirmation` |  | `boolean` |  |

#### `AgentConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `name` | yes | `string` |  |
| `displayName` |  | `string` |  |
| `description` |  | `string` |  |
| `capabilities` |  | `string[]` |  |
| `tags` |  | `string[]` |  |
| `model` |  | `string` |  |
| `instructions` |  | `string \| string[]` |  |
| `prompts` |  | `PromptReference[]` |  |
| `skills` |  | `string[]` |  |
| `tools` |  | `InferenceServiceToolDefinition[]` |  |
| `responseSchema` |  | `AgentResponseSchemaConfiguration` |  |
| `reasoning` |  | `AIReasoningConfiguration` |  |
| `peers` |  | `AgentPeerConfiguration[]` |  |
| `delegation` |  | `AgentDelegationConfiguration` |  |
| `policy` |  | `SkillPolicyConfiguration` |  |
| `memory` |  | `AgentMemoryConfiguration` |  |
| `workspace` |  | `AgentWorkspaceConfiguration` |  |
| `context` |  | `AgentContextConfiguration` |  |
| `loop` |  | `AgentLoopConfiguration` |  |
| `http` |  | `AgentHttpConfiguration` |  |
| `agui` |  | `AgentAguiConfiguration` |  |
| `mcp` |  | `AgentMcpConfiguration` |  |
| `a2a` |  | `AgentA2AConfiguration` |  |
| `metadata` |  | `Record<string, unknown>` |  |

#### `PromptReference`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `name` | yes | `string` |  |
| `variables` |  | `Record<string, unknown>` |  |
| `version` |  | `string` |  |

#### `AgentResponseSchemaConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `name` |  | `string` |  |
| `schema` | yes | `Record<string, unknown>` |  |

#### `AIReasoningConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `effort` |  | `AIReasoningEffort` |  |
| `budgetTokens` |  | `number` |  |
| `output` |  | `"hidden" \| "summary" \| "full"` |  |

#### `AgentPeerConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `agent` | yes | `string` |  |
| `as` |  | `string` |  |
| `description` |  | `string` |  |
| `tags` |  | `string[]` |  |
| `timeoutMs` |  | `number` |  |

#### `AgentDelegationConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `maxDepth` |  | `number` |  |
| `maxChildRuns` |  | `number` |  |
| `allowCycles` |  | `boolean` |  |

#### `SkillPolicyConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `maxSteps` |  | `number` |  |
| `maxToolRounds` |  | `number` |  |
| `timeoutMs` |  | `number` |  |
| `allowTags` |  | `string[]` |  |
| `denyTags` |  | `string[]` |  |
| `allowDestructive` |  | `boolean` |  |
| `requireConfirmation` |  | `boolean` |  |

#### `AgentMemoryConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `eventWindow` |  | `number` |  |
| `summarizeAfter` |  | `number` |  |

#### `AgentWorkspaceConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `docs` |  | `string` |  |
| `collection` |  | `string` |  |
| `blobs` |  | `string` |  |
| `container` |  | `string` |  |
| `namespace` |  | `string` |  |
| `tools` |  | `boolean` |  |
| `maxInlineBytes` |  | `number` |  |
| `storeLargeToolResultsAsBlobs` |  | `boolean` |  |

#### `AgentContextConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `strategy` |  | `"none" \| "summary" \| "retrieval" \| "recent" \| "workspace" \| "hybrid"` |  |
| `budgetTokens` |  | `number` |  |
| `recent` |  | `{ events?: number \| undefined; toolResults?: number \| undefined; }` |  |
| `compaction` |  | `{ maxToolResultChars?: number \| undefined; summarizeToolResults?: boolean \| undefined…` |  |
| `memory` |  | `{ includeWorkspaceItems?: boolean \| undefined; retrieveRelevantItems?: boolean \| unde…` |  |

#### `AgentLoopConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `maxSteps` |  | `number` |  |
| `maxToolRounds` |  | `number` |  |
| `timeoutMs` |  | `number` |  |

#### `AgentHttpConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `path` | yes | `string` |  |
| `useHttp` |  | `string` |  |

#### `AgentAguiConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `path` | yes | `string` |  |
| `useHttp` |  | `string` |  |

#### `AgentMcpConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `expose` |  | `boolean` |  |
| `useMcp` |  | `string` |  |
| `toolName` |  | `string` |  |
| `description` |  | `string` |  |

#### `AgentA2AConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `discoverable` |  | `boolean` |  |
| `card` |  | `Partial<AgentCard>` |  |


<!-- generated:keys:end -->
