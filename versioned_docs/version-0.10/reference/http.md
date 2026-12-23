---
title: HTTP surfaces
---

# HTTP surfaces

What Intelligence serves over HTTP, on the server a section names (`useHttp`, `DEFAULT` without it), below its
`path`. Authentication is the server's (`https[].services[].auths`); errors are problems with a `code`
([Errors](./errors.md)).

## A chatbot (`chatbots[].http`)

| Route | |
|---|---|
| `POST {path}/conversation` | Start a session |
| `GET {path}/conversation` | The caller's sessions, the last used first, with `title`, `last`, `unread` |
| `GET {path}/conversation/:id` | A session with its messages |
| `POST {path}/conversation/:id` | A message; the answer |
| `POST {path}/conversation/:id/stream` | A message; the answer as Server-Sent Events |
| `POST {path}/conversation/:id/file` | Upload a file (multipart) |
| `GET {path}/conversation/:id/file`, `…/file/:fileid` | The session's files, a file |
| `POST {path}/conversation/:id/:messageid/reaction` | React to an answer |
| `GET {path}/conversation/:id/reactions` | The session's reactions |
| `POST {path}/conversation/:id/read` | Mark read up to a moment |
| `POST {path}/conversation/:id/title` | Rename the session |
| `DELETE {path}/conversation/:id` | Delete the session with its messages and files |

A session belongs to who started it, on a server that asks for an identity.

## AG-UI (`chatbots[].agui`, `agents[].agui`)

`POST {path}` takes an AG-UI `RunAgentInput` and answers with AG-UI events as Server-Sent Events. A run that waits for
a confirmation ends with `outcome: { type: 'interrupt' }`; `resume: [{ interruptId, status }]` continues it. See
[AG-UI and UI tools](../concepts/ag-ui-and-ui-tools.md).

## An agent (`agents[].http`)

| Route | |
|---|---|
| `GET {path}/card` | The agent's card |
| `POST {path}/runs` | Start a run; its result |
| `POST {path}/runs/stream` | Start a run; its events as Server-Sent Events |
| `GET {path}/runs/:runId` | A run's status |
| `GET {path}/runs/:runId/events` | Every event of a run |
| `POST {path}/runs/:runId/resume` | Continue a waiting run |
| `POST {path}/runs/:runId/steer` | Add to a running run |
| `POST {path}/runs/:runId/stop` | Stop a run |

## An AI gateway (`gateways[].http`)

The data plane's routes (`/v1/chat`, `/v1/chat/stream`, `/v1/embeddings`, `/v1/rerank`, `/v1/models`, `/v1/health`,
`/v1/control/push`, and with `openai` the OpenAI-compatible ones) and the control plane's are in
[`gateways`](../configuration/gateways.md).

## Skill groups

`IntelligenceSkillsService` and `IntelligenceAgentService` are JSON-RPC services: a skill group's tools, and the
agent API a skill group asks (the files of a turn, `speak`, `reachOut`). They take calls with a turn envelope
([`turns`](../configuration/turns.md)).
