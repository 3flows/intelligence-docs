---
title: Validation codes
---

# Validation codes

`Intelligence.run(...)` checks the configuration before anything starts. A **warning** is logged and the
application starts; an **error** stops it, with every error in one message. With `intelligence: { strict: true }`
every warning is an error, which is what a production deployment should run with.

The issues of the last start are in `Intelligence.inspect().configurationIssues` (see [Inspect](./inspect.md)),
with their `path` in the configuration.

<!-- generated:codes:start -->

_Generated from `@3flows/intelligence@0.10.0` by `scripts/generate-reference.mjs`._

| Code | Level | Message (… is filled in) |
|---|---|---|
| `agent-context-unsupported` | warning | Agent … context.budgetTokens is currently ignored<br/>Agent … context.strategy … is not implemented yet<br/>Agent … context.recent.events is currently ignored<br/>Agent … context.recent.toolResults is currently ignored<br/>Agent … context.compaction.summarizeToolResults is currently ignored<br/>Agent … context.compaction.summarizeOlderEvents is currently ignored |
| `agent-memory-unsupported` | warning | Agent … memory.eventWindow is currently ignored<br/>Agent … memory.summarizeAfter is currently ignored |
| `agent-model-missing` | warning | Agent … references missing AI … |
| `agent-name-duplicate` | error | Agent … is defined more than once |
| `agent-name-missing` | error | Agent at index … has no name |
| `agent-peer-missing` | error | Agent … references missing peer agent … |
| `agent-peer-missing-agent` | error | Agent … peer at index … has no agent |
| `agent-prompt-missing` | warning | Agent … references missing prompt … |
| `agent-response-schema-invalid` | error | Agent … has an invalid responseSchema |
| `agent-skill-missing` | error | Agent … references missing skill … |
| `ai-defaults-missing` | warning | AI … has no defaults |
| `ai-timeout-missing` | warning | AI … has no default timeoutMs |
| `chatbot-channel-adapter-missing` | error | Chatbot … connector channel … has no adapter |
| `chatbot-channel-adapter-unknown` | warning | Chatbot … connector channel … references unregistered adapter … |
| `chatbot-channel-connector-missing` | error | Chatbot … connector channel … has no connector |
| `chatbot-channel-connector-unknown` | warning | Chatbot … connector channel … references missing connector … |
| `chatbot-channel-duplicate` | error | Chatbot … has duplicate channel … |
| `chatbot-channel-type-unsupported` | error | Chatbot … channel … has unsupported type … |
| `chatbot-history-unbounded` | warning | Chatbot … has unbounded history |
| `chatbot-model-missing` | warning | Chatbot … references missing AI … |
| `chatbot-prompt-missing` | warning | Chatbot … references missing prompt … |
| `chatbot-response-schema-invalid` | error | Chatbot … has an invalid responseSchema |
| `chatbot-retrieval-sources-missing` | warning | Retrieval chatbot … has no retrieval sources |
| `chatbot-skill-condition-unknown` | error | Chatbot … skill …: no condition … (permission, roles, place, verified) |
| `chatbot-skill-missing` | error | Chatbot … has a skill with a condition but without its name (skill)<br/>Chatbot … references missing skill … |
| `chatbot-skill-policy-unsupported` | warning | Chatbot … skill … policy.maxSteps is currently ignored<br/>Chatbot … skill … policy.timeoutMs is currently ignored |
| `chatbot-speech-format-unknown` | error | Chatbot … ….format is …; it is mp3, opus, aac, flac or wav |
| `chatbot-speech-model-unknown` | warning | Chatbot … speech references missing AI … |
| `chatbot-speech-text-unknown` | error | Chatbot … ….text is …; it is always or when-needed |
| `chatbot-speech-when-unknown` | error | Chatbot … ….when is …; it is voice or always |
| `chatbot-tool-policy-invalid` | error | Chatbot … toolPolicy.maxToolRounds must be a non-negative integer |
| `chatbot-transcription-model-unknown` | warning | Chatbot … transcription references missing AI … |
| `domain-missing` | warning | Chatbots are configured but entities.domains does not include IntelligenceChatbot<br/>AIs are configured but entities.domains does not include IntelligenceTrace |
| `gateway-artifact-type` | error | Artifact source … of gateway … has type …, not … |
| `gateway-artifact-unknown` | error | Gateway … names artifact source …, which is not defined |
| `gateway-breakers-kv-unknown` | error | Gateway … keeps its breakers in KV …, which is not defined |
| `gateway-budget-alias-unknown` | error | Budget … of gateway … names alias …, which is not defined |
| `gateway-budget-downgrade-unknown` | error | Budget … of gateway … downgrades to …, which is no alias |
| `gateway-budget-duplicate` | error | Gateway … has budget … twice |
| `gateway-budget-shared-per` | error | Gateway …: … |
| `gateway-budget-unpriced` | warning | Gateway … has budgets, but … have no prices: their requests are not counted |
| `gateway-config-ambiguous` | error | Gateway … has both config and artifact |
| `gateway-config-invalid` | error | Gateway … config is invalid: … |
| `gateway-config-missing` | error | Gateway … has neither config nor artifact |
| `gateway-control-config` | error | Gateway control plane … has config or artifact: it publishes, it does not route |
| `gateway-control-doc-unknown` | error | Gateway control plane … keeps its cells in docs …, which is not defined |
| `gateway-control-plane-service-missing` | error | Gateway … reports to a control plane without a service |
| `gateway-control-policy-missing` | warning | Gateway control plane … has no policy: whoever reaches it may define and publish cells |
| `gateway-control-signing-missing` | error | Gateway control plane … has no publishing.signing.key |
| `gateway-duplicate` | error | Gateway … is defined twice |
| `gateway-http-missing` | warning | Gateway … has no http: nothing can reach it |
| `gateway-journal-unknown` | error | Gateway … writes to journal …, which is not defined |
| `gateway-ledger-missing` | error | Gateway … has budgets but its ledger KV … is not defined |
| `gateway-name-missing` | error | Gateway … has no name |
| `gateway-policy-missing` | warning | Gateway … has no policy: every alias is permitted to every caller |
| `gateway-policy-unknown` | error | Gateway … names policy …, which is not defined |
| `gateway-pricing-unknown` | warning | Gateway … prices …, which is no ais[] |
| `gateway-recording-doc-unknown` | error | Gateway … records to docs …, which is not defined |
| `gateway-recording-invalid` | error | Gateway … recording.content … is not off, metadata, redacted or full<br/>Gateway … recording.retention … is no duration |
| `gateway-role-unsupported` | error | Gateway … has role … |
| `gateway-upstream-gateway` | error | Gateway … alias … routes to the gateway client … |
| `gateway-upstream-unknown` | error | Gateway … alias … routes to …, which is no ais[] |
| `literal-api-key` | warning | AI … appears to contain a literal API key |
| `prompt-body-missing` | error | Prompt … has no template or source |
| `prompt-version-missing` | warning | Prompt … has no version |
| `skill-name-duplicate` | error | Skill … is defined more than once |
| `skill-name-missing` | error | Skill at index … has no name |
| `skill-use-missing` | error | Skill … uses …, which no imported package defines |

<!-- generated:codes:end -->
