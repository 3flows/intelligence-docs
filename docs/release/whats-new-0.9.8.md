---
title: What's new in 0.9.8
---

# What's new in 0.9.8

0.9.8 is a release of fixes, on `@3flows/platform` 0.9.6 as 0.9.7. Nothing to change in an application: pin
`"@3flows/intelligence": "0.9.8"` beside `"@3flows/platform": "0.9.6"`.

## Fixed

| What | Before | Now |
|---|---|---|
| **An image as a file input over the Responses API** (`openai`, `openai-compatible`, `azureai` with `api: responses`) | Sent as `input_file`, which the API refuses for an image: a PNG or JPEG failed, a PDF worked | An `image/*` file (by its MIME type, or its `data:` URL) goes as `input_image`; anything else as `input_file` |
| **The AI gateway's records** with `content: redacted` or `full` | Kept a request's instructions, messages and tools, not its `inputs`: the question Fluent sends with `.with()` and `.question()` was missing | The inputs are recorded too, redacted as the messages are. (On its way upstream the question was always redacted.) |
| **A chatbot session that isn't the caller's**, was deleted, or doesn't exist | `500` | `404`, code `CHATBOT_SESSION_NOT_FOUND`, the same for all three; a request without a session id: `400`, `CHATBOT_SESSION_REQUIRED` |

What you no longer need to work around:

- Images for the Responses API as message content (`{ type: 'image', url }`): a file input works now.
- Treating a `500` of a chatbot's session routes as "not yours": it's a `404` with a code.

## Known with Platform 0.9.6

A `remotes[]` entry needs a `url`, even where only `http` is called, as for the AI gateway's client. Add one; it's
never called. A [change request](https://github.com/3flows/platform) asks Platform to drop the check.

## In the tutorial

The tutorial has ten parts now. New since 0.9.7: [who a turn is for](../tutorial/who-a-turn-is-for.md),
[Slack and voice](../tutorial/in-slack-and-by-voice.md), [tasks](../tutorial/tasks.md),
[rehearsals](../tutorial/rehearse-before-release.md), [skills in their own process](../tutorial/skills-in-their-own-process.md),
and Part 10 on the AI gateway: [one gateway](../tutorial/one-gateway.md), [budgets and policy](../tutorial/budgets-and-policy.md),
[a record of every call](../tutorial/a-record-of-every-call.md).
