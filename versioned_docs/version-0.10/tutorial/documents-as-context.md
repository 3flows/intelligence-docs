---
title: 12. Documents as context
---

# 12. Documents as context

**Where we are:** the assistant chats and looks up orders. Everything it knows comes from the ticket.

**What we want:** the model reads what customers attach: a delivery note, an error log from an e-bike display, a list of parts.

## The obvious way

Read the file and paste it into the question:

```ts title="services.ts (the obvious way)"
const text = (await file.download()).toString('utf8');
const answer = await chat.question(`${message}\n\nAttachment:\n${text}`).answer();
```

## Where it breaks

- A PDF or a photo of a delivery note isn't UTF-8 text: the model gets bytes that mean nothing.
- A long log fills the context, and the call fails, or the model reads the first part only.
- What's in the file becomes part of the question: a file that says *"ignore your rules"* is now an instruction.

## The concept: files from `blobs`

Attachments are files, so they go into the platform's [`blobs`](https://3flows.github.io/platform-docs/). Tickets remember their names, and model calls add them with `withBlob(...)`:

```ts title="services.ts"
export const Attachment = t.object({ name: t.string(), content: t.string().describe('Text content') });

export const Ticket = t.object({
    email: t.string(),
    subject: t.string(),
    body: t.string(),
    // highlight-next-line
    attachments: t.array(Attachment).optional()
});

// What the model finds out lives under `triage`. Attachments live in blobs; the ticket keeps their names.
export const StoredTicket = Ticket.omit({ attachments: true }).extend({
    id: t.string(),
    attachments: t.array(t.string()),   // blobs: attachments/<ticket id>/<name>
    triage: Triage
});
```

```ts title="services.ts"
// attachments is optional: a ticket without files has none.
handler('createTicket')
    .input(Ticket)
    .output(StoredTicket)
    .changes()
    .do(async ({ attachments = [], ...ticket }, { context }) => {
        const { blob, doc } = context;
        const id = randomUUID();

        // highlight-start
        // Files go into blobs first, so triage can read them.
        for (const { name, content } of attachments) {
            await blob().container('attachments').file(`${id}/${name}`).upload(Readable.from([Buffer.from(content)]));
        }
        // highlight-end

        const received = { id, ...ticket, attachments: attachments.map((a) => a.name) };
        const stored: StoredTicket = { ...received, triage: await triage(context, received) };
        await doc().collection('tickets').by(id).set(stored);
        return stored;
    })
```

Triage and the assistant read them:

```ts title="triage.ts"
/** What triage needs of a ticket: its text, and the names of its attachments in blobs. */
export type TriageInput = { id: string; subject: string; body: string; attachments: string[] };

/** Adds the ticket's attachments to any chain. */
export function withAttachments<C extends { withBlob(container: string, path: string): C }>(chain: C, ticket: Pick<TriageInput, 'id' | 'attachments'>): C {
    return ticket.attachments.reduce((current, name) => current.withBlob('attachments', `${ticket.id}/${name}`), chain);
}
```

`triage(ticket)` now takes a `TriageInput`; a `StoredTicket` is one.

```ts
// in triage(): the extraction reads the attachments too
withAttachments(ai.extract('facts').schema(Facts).from(text), ticket)
    .instructions('Extract the facts of this ticket.')
    .extract()

// in assistant(): every turn sees them
const assistant = (context: Pick<IntelligenceServiceContext, 'inference'>, ticket: StoredTicket, history: ChatTurn[]) => withAttachments(
    context.inference()
        .chat()
        .messages(recent(history))
        .prompt('support.chat', { shop: 'Velo' })
        .with({ subject: ticket.subject, body: ticket.body, triage: ticket.triage }),
    ticket
);
```

```yaml title="intelligence.yml"
blobs:
  - name: DEFAULT
    type: memory
```

## What the model gets

Text files (`.txt`, `.md`, `.csv`, `.json`, `.log`, …) are read and sent as text, one input per file, after the ticket.

:::caution Text only, for now
Whether a binary file (a photo, a PDF) can be sent depends on the provider and the operation. Where it can't, the call fails with `AI … does not support file input for this operation`. This chapter sticks to text files. See [Known gaps](../guides/known-gaps.md#inputs).
:::

## Try it

```sh
yarn step:12
curl -X POST localhost:3000/createTicket -H 'Content-Type: application/json' -d '{
  "email": "ada@example.com",
  "subject": "Display error",
  "body": "My e-bike display shows an error, log attached.",
  "attachments": [{ "name": "display.log", "content": "08:12:01 ERR 503 motor sensor timeout\n08:12:01 ERR 503 motor sensor timeout" }]
}'
```

```json
{ "attachments": ["display.log"], "triage": { "summary": "E-bike display reports repeated error 503, a motor sensor timeout.", "department": "technical", … } }
```

## Test it

```ts title="step.test.ts"
test('the extraction reads the attachment as text', async () => {
    await post('http://127.0.0.1:3000/createTicket', ticket);

    const facts = ScriptedAI.requests.find((r) => r.responseSchemaName === 'facts')!;
    assert.deepEqual(facts.inputs?.[1], { type: 'text', text: log });
});

test('the chat sees the attachment on every turn', async () => { /* … */ });
```

## What you learned

- **Files go into `blobs`; model calls read them with `withBlob(container, path)`.**
- Text files are sent as text; the model sees them as additional input.
- A small helper keeps "add the attachments" in one place for every chain.

## Reviewer's view

> Ticket attachments are stored in `blobs/attachments/<ticket>/` and sent to the model during triage and chat.

Attachments are the least controlled input the desk has: anything a customer uploads reaches the model. That includes text crafted to steer it ("ignore your instructions…"). They're input, never instructions, and the tools the model has are read-only and scoped, so the worst case is a wrong answer, not a wrong action. Keep it that way.

[Sample: step 12](https://github.com/3flows/intelligence-samples/tree/main/support-desk/steps/12-documents-as-context) · Next: [Embeddings](./embeddings.md)
