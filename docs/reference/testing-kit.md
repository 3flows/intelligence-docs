---
title: Testing kit
---

# Testing kit

`@3flows/intelligence/testing` runs an application's real YAML offline: no key, no network. How to use it in a
test suite: [Testing](../guides/testing.md).

```ts
import { runOffline, ScriptedAI, expectPrompt, collectStream } from '@3flows/intelligence/testing';
```

## `runOffline(source, options?)`

Starts the application as `Intelligence.run` does, with every AI of `ais` replaced by `ScriptedAI` under its own
name (keeping its `capabilities` and `defaults`, with one attempt unless `retry` says otherwise). AIs of provider
`gateway` stay as they are: they reach the (offline) gateway in the same runtime.

| Option | |
|---|---|
| `overrides` | Merged into the configuration (deeply): ports, keys, an `artifacts` or `journals` entry with a test key |
| `retry` | `true`: keep the configured retries; an object: use it |
| `platform` | Platform's run options |

## `ScriptedAI`

| Method | |
|---|---|
| `respond(handler, ai?)` | Answers of one AI (by name), or of `DEFAULT` |
| `queue(responses, ai?)` | The next answers of one AI, one each, before its handler |
| `default(handler)`, `defaultQueue(responses)` | Answers of every AI without one of its own |
| `requests(ai?)` | What was asked: `{ ai, operation: 'chat' \| 'stream', request, timestamp }` |
| `clear()`, `clearRequests()` | Forget the handlers and queues, or only the requests |
| `transcribe(handler)`, `transcriptions(ai?)` | Transcriptions, for AIs with `transcription` |
| `speech(handler)`, `speeches(ai?)` | Speech, for AIs with `speech` |
| `embedding(fn)`, `failEmbeddings(errors, ai)` | Embeddings, for AIs configured with `embedding` (a vector per text by default) |

Reranking is by the words a document shares with the query, for AIs configured with `reranking`.

An answer is a string, or `{ text, parsed, toolCalls, usage, model, chunks, error, aborted, delayMs }`: `chunks` are
the text deltas of a stream, `error` is thrown, `aborted` ends a stream as aborted, `delayMs` waits (and honours the
request's signal).

## Assertions

| Function | |
|---|---|
| `expectPrompt(records, expected)` | Asserts that what the model got (instructions and messages) contains a text or matches a pattern |
| `collectStream(stream)` | Every event of a stream, as an array |
