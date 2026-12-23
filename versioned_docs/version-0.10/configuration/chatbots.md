---
title: chatbots
---

# `chatbots`

Configured assistants with their own sessions. Concepts: [Chatbots](../concepts/chatbots.md).

```yaml
chatbots:
  - name: shop
    type: conversation
    model: DEFAULT
    greeting: Hi, I'm the Velo assistant.
    prompts:
      - name: shop.assistant
        version: v1
    history:
      maxMessages: 20
    tools:
      - service: HelpCenterService
        tags: [public]
    toolPolicy:
      allowDestructive: false
    http:
      useHttp: public
      path: /shop
```

| Field | Description |
|---|---|
| `name` | The chatbot's name: `Intelligence.chatbots().chatbot(name)` |
| `type` | `conversation` (default), `retrieval` or `structured` |
| `displayName` | A name for people |
| `model` | An AI from [`ais`](./ais.md) |
| `instructions` | Instructions, as text or a list |
| `prompts` | Instructions from the [prompt catalog](./prompts.md): `{ name, version }` |
| `greeting` | The first message of every session |
| `initialRecommendations` | Suggested first questions, returned when a session starts |
| `disclaimer` | Text returned with every answer |
| `history` | What the model sees of a session: `maxMessages`, `maxTokens` |
| `tools` | Tool references: `service`, narrowed by `tags`, `include`, `exclude`. Only handlers marked with `tool(...)` are found |
| `toolPolicy` | `allowTags`, `denyTags`, `allowDestructive`, `requireConfirmation` |
| `retrieval` | For `type: retrieval`: `sources`, `topK`, `cite`. A source is a collection of documents: `docs` (the collection), and optionally `doc` (the docs provider, default `DEFAULT`), `query` (a filter), `textField`, `titleField`, `idField` |
| `responseSchema` | For `type: structured`: `{ name?, schema }`, a JSON schema |
| `inputValidation`, `outputValidation` | Reject messages or answers that fail the built-in text checks |
| `allowedMimeTypes`, `secureFileUpload`, `useAV` | Rules for uploaded files |
| `customizable` | Allow a session to override the prompt and model settings when it starts |
| `observabilityTag`, `metadata` | Passed to traces and records |
| `http` | Serve the chatbot over HTTP: `path`, and `useHttp` (the name of a server in `https`, default `DEFAULT`) |
| `agui` | Serve it as an AG-UI endpoint: `path`, `useHttp` |

A chatbot is added to the HTTP server named in `useHttp` as a service of its own. Give it a server where no other service is mounted at the root path, or a server of its own.

## Storage

Sessions, messages, files and reactions are stored in the `IntelligenceChatbot` domain:

```yaml
entities:
  backend: docs
  domains:
    - IntelligenceChatbot
```

The startup validation warns when chatbots are configured without it, when a chatbot's history is unbounded, and when it refers to an AI or a prompt that doesn't exist.

## All keys

Every key of the section, read off the published build with its doc comment. Nested objects follow in tables of their own.

<!-- generated:keys:start -->

_Generated from `@3flows/intelligence@0.10.0` by `scripts/generate-reference.mjs`._

#### `ChatbotConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `name` | yes | `string` |  |
| `type` |  | `ChatbotType` |  |
| `displayName` |  | `string` |  |
| `model` |  | `string` |  |
| `instructions` |  | `string \| string[]` |  |
| `prompts` |  | `PromptReference[]` |  |
| `history` |  | `ChatbotHistoryConfiguration` |  |
| `greeting` |  | `string` |  |
| `initialRecommendations` |  | `{ id: string; title: string; type: "ACTION" \| "HIGHLIGHT" \| "QUESTION"; prompt: strin…` |  |
| `disclaimer` |  | `string` |  |
| `customizable` |  | `boolean` |  |
| `inputValidation` |  | `boolean` |  |
| `outputValidation` |  | `boolean` |  |
| `observabilityTag` |  | `string` |  |
| `metadata` |  | `Record<string, unknown>` |  |
| `retention` |  | `ChatbotRetentionConfiguration` |  |
| `allowedMimeTypes` |  | `string[]` |  |
| `secureFileUpload` |  | `boolean` |  |
| `useAV` |  | `string` |  |
| `uploadSecurity` |  | `ChatbotUploadSecurityConfiguration` |  |
| `transcription` |  | `ChatbotTranscriptionConfiguration` | Transcribes recordings attached to a user message. The transcript becomes part of the text of that message, so the chatbot answers a voice message like a typed one. Without it, a recording is a file the model cannot read. |
| `speech` |  | `ChatbotSpeechConfiguration` | Speaks answers: the answer to a voice message (or every answer) comes with a recording of it, a file handed to the person with the answer, which every channel that carries files sends (a voice note in WhatsApp, a player in the web chat). The text is there as well. |
| `live` |  | `{ reasoningEffort?: AIReasoningEffort \| undefined; }` | A live conversation (an AG-UI run with `forwardedProps.spoken: 'live'`): how the model works in one. Its first words are heard as soon as they are written, so a turn of it may think less (`reasoningEffort: low`). |
| `clock` |  | `{ timeZone?: string \| undefined; }` | Tells the chatbot what time it is, on every turn: the day, the date and the time of day in this time zone. Without it, a chatbot does not know the date, and "tomorrow" is a guess. |
| `tasks` |  | `ChatbotTasksConfiguration` | How its tasks work, where it has the skill `tasks`: work it does on its own for the person, in a session of its own, reporting back to the conversation (`ChatbotTasks`). |
| `facts` |  | `{ enabled?: boolean \| undefined; claims?: string[] \| undefined; corrections?: string[…` | The facts of its turns (`ChatbotTurnFact`, `chatbot.facts()`): kept unless `enabled: false`. `claims`: patterns of words that claim an action ("habe ich (gesendet\|eingetragen)"), counted where no tool that acts ran in the turn. `corrections`: patterns of a message that corrects the answer before it ("^(nein\|falsch)\\b"). |
| `evaluation` |  | `ChatbotEvaluationConfiguration` | The judge of its conversations (`ChatbotEvaluations`): when one is quiet, a model reads it in its cell and says how it went. The model, quiet after how many minutes, the share of those without a signal, the application's rules, at most how many per run. Without, none is judged. |
| `skillprompts` |  | `ChatbotStructuredPromptOverrideConfiguration[]` |  |
| `qualityprompts` |  | `ChatbotStructuredPromptOverrideConfiguration[]` |  |
| `skills` |  | `(string \| ChatbotSkillReference)[]` | The skills of the chatbot: by name, or with a condition (`{ skill, when: { permission, roles, place, verified } }`), offered only in a turn whose principal it holds for (`ChatbotPrincipals`). A skill with a condition is offered per turn to whom it holds for; one without to everyone. Their instructions come with every turn. |
| `skillSources` |  | `{ service: string; discover?: boolean \| undefined; offer?: "listed" \| "all" \| undefi…` | Where skills come from besides the packages of this process: services that describe theirs (`IntelligenceSkillsService`, `skills.describe`), in this process or another (CR-SKILL-GROUPS.md). Taken again when the last look is older than `refreshSeconds` (60); `prefer: remote` calls them, and their tools, over JSON-RPC even where they are here. |
| `events` |  | `{ files?: { queue: string; mq?: string \| undefined; } \| undefined; }` | What the chatbot says on the application's queue: `files`, a file came into a session. |
| `tools` |  | `InferenceServiceToolDefinition[]` |  |
| `toolPolicy` |  | `ChatbotToolPolicyConfiguration` |  |
| `retrieval` |  | `ChatbotRetrievalConfiguration` |  |
| `responseSchema` |  | `ChatbotResponseSchemaConfiguration` |  |
| `reasoning` |  | `AIReasoningConfiguration` |  |
| `http` |  | `ChatbotHttpConfiguration` |  |
| `agui` |  | `ChatbotAguiConfiguration` |  |
| `channels` |  | `ChatbotChannelConfiguration[]` |  |

#### `PromptReference`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `name` | yes | `string` |  |
| `variables` |  | `Record<string, unknown>` |  |
| `version` |  | `string` |  |

#### `ChatbotHistoryConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `maxMessages` |  | `number` |  |
| `maxTokens` |  | `number` |  |
| `attachments` |  | `ChatbotHistoryAttachmentsConfiguration` | Files attached to earlier user messages stay visible to the model on later turns: images as vision content of the message that carried them, PDFs as file inputs. |

#### `ChatbotRetentionConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `conversationTimeToLiveInMinutes` |  | `number` |  |
| `conversationTimeToLiveField` |  | `string` |  |
| `housekeepingCron` |  | `string` |  |

#### `ChatbotUploadSecurityConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `allowedMimeTypes` |  | `string[]` |  |
| `secureFileUpload` |  | `boolean` |  |
| `useAV` |  | `string` |  |

#### `ChatbotTranscriptionConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `model` |  | `string` | The AI that transcribes: an entry of `ais` with the `transcription` capability. Empty switches transcription off, which lets a variable of the environment decide: `model: ${{ TRANSCRIBER }}`. |
| `mimeTypes` |  | `string[]` | MIME types that are transcribed. Defaults to `audio/*`. |
| `language` |  | `string` | Language of the recordings as an ISO 639-1 code, when it is known. The model detects it otherwise. |
| `prompt` |  | `string` | A hint for the transcription model: names and words it should expect. |
| `maxBytes` |  | `number` | Larger recordings are not transcribed. Defaults to 25 MB, which is what the usual models accept. |

#### `ChatbotSpeechConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `model` |  | `string` | The AI that speaks: an entry of `ais` with the `speech` capability. Empty switches spoken answers off, which lets a variable of the environment decide: `model: ${{ SPEAKER }}`. |
| `when` |  | `"voice" \| "always"` | Which answers are spoken: `voice` (the default) those to a message that was a voice message, `always` every answer. |
| `voice` |  | `string` | The voice, as the model names it (`alloy`, `nova`, `onyx` …). Defaults to the model's. |
| `format` |  | `"mp3" \| "opus" \| "aac" \| "flac" \| "wav"` | The format of the audio. Defaults to `mp3`, which every channel plays. |
| `speed` |  | `number` | How fast, from 0.25 to 4. Defaults to 1. |
| `instructions` |  | `string` | How to speak, for models that take it (`gpt-4o-mini-tts`): "calm, friendly, a little slow". |
| `maxCharacters` |  | `number` | Longer answers are spoken up to the last sentence that fits. Defaults to 4000 characters, about four minutes, and just below what the usual models take. |
| `fileName` |  | `string` | The name of the audio file, without its extension. Defaults to `answer`. |
| `text` |  | `"always" \| "when-needed"` | Whether the text goes out with the spoken answer, in a channel whose adapter can send a voice alone (WhatsApp). `always` (the default) sends both; `when-needed` the voice alone, and the text too only when the answer has what cannot be heard: a link or an address, code, a picture, a table, or more than is spoken. Channels that cannot send a voice alone always send the text. |

#### `ChatbotTasksConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `maxToolRounds` |  | `number` | Tool rounds of one turn of a task. Default 40. |
| `timeoutMs` |  | `number` | How long one turn of a task may take, in milliseconds. Default 15 minutes. |
| `maxOpen` |  | `number` | Tasks of one person running or waiting at once. Default 3. |
| `language` |  | `"en" \| "de"` | The language of a task's card in a channel that shows one (Slack): `en` (default) or `de`. |
| `act` |  | `boolean` | Whether a task may act (decision 0052, step 3): a tool that changes something is then shown to the person to confirm, the task waits, and only the call they confirmed runs, in the task's next turn. Without, a task only reads. |
| `watchMs` |  | `number` | How often a running task is looked at, for a stop or a pause from another instance: milliseconds (5000). |

#### `ChatbotEvaluationConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `model` | yes | `string` | The model that judges, by its name under `ais:`: another than the one that answers. |
| `quietMinutes` |  | `number` | How long a conversation is quiet before it is judged, in minutes. Default 120. |
| `sample` |  | `number` | The share of conversations without a signal that is judged, 0 to 1. Default 0.1. |
| `rules` |  | `string[]` | The rules the answers are to follow, besides the rubric's ("plain, traditional German"). |
| `maxPerRun` |  | `number` | Conversations judged in one run, at most. Default 20. |

#### `ChatbotStructuredPromptOverrideConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `name` | yes | `string` |  |
| `structuredOutputName` | yes | `string` |  |
| `prompt` | yes | `string` |  |

#### `ChatbotSkillReference`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `skill` | yes | `string` |  |
| `when` |  | `ChatbotSkillCondition` |  |

#### `ChatbotToolPolicyConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `maxToolRounds` |  | `number` |  |
| `allowTags` |  | `string[]` |  |
| `denyTags` |  | `string[]` |  |
| `allowDestructive` |  | `boolean` |  |
| `requireConfirmation` |  | `boolean` |  |

#### `ChatbotRetrievalConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `sources` | yes | `ChatbotRetrievalDocsSourceConfiguration[]` |  |
| `topK` |  | `number` |  |
| `cite` |  | `boolean` |  |

#### `ChatbotResponseSchemaConfiguration`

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

#### `ChatbotHttpConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `prompts` |  | `PromptReference[]` |  |
| `uiTools` |  | `string[]` | The UI tools the chatbot is offered for turns through this channel, by tool name (`show_chart` …). An empty list offers none: for a channel whose frontend shows no UI. Without it, an AG-UI or HTTP channel is offered every UI tool, and a connector channel those its adapter can show; with it, a connector channel is offered what is in both. |
| `type` |  | `"conversation"` |  |
| `path` | yes | `string` |  |
| `useHttp` |  | `string` |  |

#### `ChatbotAguiConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `prompts` |  | `PromptReference[]` |  |
| `uiTools` |  | `string[]` | The UI tools the chatbot is offered for turns through this channel, by tool name (`show_chart` …). An empty list offers none: for a channel whose frontend shows no UI. Without it, an AG-UI or HTTP channel is offered every UI tool, and a connector channel those its adapter can show; with it, a connector channel is offered what is in both. |
| `path` | yes | `string` |  |
| `useHttp` |  | `string` |  |
| `interactions` |  | `ChatbotAguiInteractionConfiguration` |  |

#### `ChatbotHttpChannelConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `prompts` |  | `PromptReference[]` |  |
| `uiTools` |  | `string[]` | The UI tools the chatbot is offered for turns through this channel, by tool name (`show_chart` …). An empty list offers none: for a channel whose frontend shows no UI. Without it, an AG-UI or HTTP channel is offered every UI tool, and a connector channel those its adapter can show; with it, a connector channel is offered what is in both. |
| `name` |  | `string` |  |
| `type` | yes | `"http"` |  |
| `path` | yes | `string` |  |
| `useHttp` |  | `string` |  |

#### `ChatbotAguiChannelConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `prompts` |  | `PromptReference[]` |  |
| `uiTools` |  | `string[]` | The UI tools the chatbot is offered for turns through this channel, by tool name (`show_chart` …). An empty list offers none: for a channel whose frontend shows no UI. Without it, an AG-UI or HTTP channel is offered every UI tool, and a connector channel those its adapter can show; with it, a connector channel is offered what is in both. |
| `name` |  | `string` |  |
| `type` | yes | `"agui"` |  |
| `path` | yes | `string` |  |
| `useHttp` |  | `string` |  |
| `interactions` |  | `ChatbotAguiInteractionConfiguration` |  |

#### `ChatbotConnectorChannelConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `prompts` |  | `PromptReference[]` |  |
| `uiTools` |  | `string[]` | The UI tools the chatbot is offered for turns through this channel, by tool name (`show_chart` …). An empty list offers none: for a channel whose frontend shows no UI. Without it, an AG-UI or HTTP channel is offered every UI tool, and a connector channel those its adapter can show; with it, a connector channel is offered what is in both. |
| `name` | yes | `string` |  |
| `type` | yes | `"connector"` |  |
| `connector` | yes | `string` |  |
| `adapter` |  | `string` |  |
| `speech` |  | `Omit<ChatbotSpeechConfiguration, "model">` | How answers are spoken in this channel, over the chatbot's `speech`: for WhatsApp `{ format: opus, text: when-needed }`, a voice message instead of a text and a file. The model stays the chatbot's. |
| `actor` |  | `string \| Record<string, unknown>` | Connector-specific delegated channel actor. Adapters may use this as both inbound and outbound identity. |
| `events` |  | `{ start?: string[] \| undefined; continue?: string[] \| undefined; }` |  |
| `session` |  | `{ strategy?: ChatbotConnectorSessionStrategy \| undefined; continueKnownOnly?: boolean …` |  |
| `inbound` |  | `{ stripBotMention?: boolean \| undefined; ignoreBotMessages?: boolean \| undefined; ign…` |  |
| `outbound` |  | `{ mode?: ChatbotConnectorOutboundMode \| undefined; timeoutMs?: number \| undefined; ac…` |  |
| `metadata` |  | `Record<string, unknown>` |  |

#### `ChatbotHistoryAttachmentsConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `enabled` |  | `boolean` | Replay files of earlier user messages to the model. Defaults to true. |
| `maxFiles` |  | `number` | Most files replayed per request, newest first. Defaults to 4. |
| `maxBytes` |  | `number` | Most bytes replayed per request, summed over the replayed files. Defaults to 10 MiB. |

#### `ChatbotRetrievalDocsSourceConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `docs` | yes | `string` |  |
| `doc` |  | `string` |  |
| `query` |  | `Record<string, unknown>` |  |
| `textField` |  | `string` |  |
| `titleField` |  | `string` |  |
| `idField` |  | `string` |  |

#### `ChatbotAguiInteractionConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `enabled` |  | `boolean` |  |


<!-- generated:keys:end -->
