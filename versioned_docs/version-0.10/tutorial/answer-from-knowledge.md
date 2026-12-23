---
title: 14. Answer from knowledge
---

# 14. Answer from knowledge

**Where we are:** the help center is searchable by meaning.

**What we want:** answers from the help center, with the article they came from.

## The obvious way

The chat has a search now. Tell the model to stick to the help center:

```ts title="services.ts (the obvious way)"
.instructions('Only answer from the Velo help center.')
```

## Where it breaks

Ada asks *"Can I still return the helmet? I bought it five weeks ago."* The assistant answers confidently,
with a return period it made up. The real one is 30 days, and it's in the help center.

An instruction can't make a model know a text it was never given. Told to answer from the help center, it answers
from what it believes the help center says.

## The concept: retrieval-augmented generation

Before the model answers, we **retrieve** the passages most relevant to the question and send them along. The model then answers from them, not from its imagination. That's RAG, and it's three lines on top of the last chapter:

```ts title="services.ts"
// highlight-start
/** The help center passages most relevant to a question. */
const helpCenter = (context: TriggerContext, query: string) => context.service('HelpCenterService')
    .method('searchArticles')
    .input({ query, limit: 4 })
    .call<Passage[]>();
// highlight-end

export const ChatAnswer = t.object({ answer: t.string(), sources: t.array(t.string()) });

handler('chat')
    .input(ChatMessage)
    .output(ChatAnswer)
    .changes()
    .errors({ NOT_FOUND: 404 })
    .do(async ({ ticketId, message }, { context, fail }) => {
        const ticket = await context.doc().collection('tickets').by(ticketId).get<StoredTicket>();
        if (!ticket) return fail('NOT_FOUND', `Ticket ${ticketId} not found`);

        // Retrieve first, then answer from what was retrieved.
        // highlight-next-line
        const articles = await helpCenter(context, message);

        const history = await chatOf(context, ticketId);
        const answer = await assistant(context, ticket, history)
            .tools(ordersOf(ticket, context))
            // highlight-next-line
            .with({ articles })
            .question(message)
            .answer();

        await remember(context, ticketId, message, answer.text ?? '');
        return { answer: answer.text ?? '', sources: articles.map((article) => article.id) };
    })
```

The assistant calls the help center like any other service. The passages go in with `with(...)`: they're context for this turn, not history. The streaming route does the same: `assistant(context, ticket, history).with({ articles }).question(message).stream()`.

The part that makes it trustworthy is in the prompt:

```yaml title="intelligence.yml"
prompts:
  - name: support.chat
    version: v3
    template: |
      You are the support assistant of {{ shop }}, a bike shop, chatting with a customer about their ticket.
      You get the ticket and relevant help center articles as context.

      # highlight-start
      - Answer questions about policies (returns, warranty, shipping) only from the articles.
        If they don't answer the question, say that a colleague will get back to the customer.
      - Mention the title of the article you used.
      # highlight-end
      - If the customer asks about an order, look it up. Never guess an order's status.
      - Never promise refunds, discounts or delivery dates; say that the team will confirm.
      - Keep answers short.
```

## Try it

```sh
yarn step:14
curl -X POST localhost:3000/help-center/importArticles -H 'Content-Type: application/json' -d @steps/14-rag/articles.json
curl -X POST localhost:3000/chat -H 'Content-Type: application/json' \
  -d '{"ticketId":"5f0c…","message":"Can I still return the helmet? I bought it five weeks ago."}'
```

```json
{
  "answer": "Unfortunately not: according to “Returns and refunds”, unused items can be returned within 30 days, and five weeks is past that. If the helmet is defective, our warranty may still apply; a colleague will check.",
  "sources": ["returns#0", "returns#1", "warranty#0", "shipping#2"]
}
```

`sources` goes back to the chat page, which can link the articles. A reader can check the answer against them.

## Test it

```ts title="step.test.ts"
test('retrieves passages, sends them as context, and returns them as sources', async () => {
    ScriptedAI.reset(() => 'According to “Returns and refunds”, you can return unused items within 30 days.');

    const { sources } = await post('http://127.0.0.1:3000/chat', { ticketId: id, message: question });

    const context = ScriptedAI.requests[0].inputs?.find((i) => i.type === 'json' && 'articles' in (i.value as object)) as any;
    assert.deepEqual(context.value.articles.map((a: any) => a.id), sources);
});
```

## Retrieval or tools?

The order lookup and the help center both give the model facts. They differ in who decides to fetch:

| | Help center (retrieval) | Orders (tool) |
|---|---|---|
| Fetched by | our code, before every turn | the model, when it needs it |
| Found by | meaning | exact number |
| Good for | policies, how-tos | the customer's own records |

Retrieval runs on every turn, even for *"thanks!"*. That's four passages of tokens. For a small help center, fine. For a large one, make the search a tool too, and let the model decide when to search.

## What you learned

- **RAG is search plus context**: retrieve passages, pass them with `with(...)`, answer.
- **The prompt restricts answers to the passages** and asks for a citation. That's what turns plausible into verifiable.
- **Return the sources**, so humans can check.

## Reviewer's view

> Every chat turn retrieves four help center passages and instructs the model to answer policy questions only from them.

Check two things: the prompt's rule for *"the articles don't answer it"* (here: hand over to a colleague, never guess), and the test that asserts the passages actually reach the model. A RAG feature whose retrieval silently returns nothing looks exactly like one that works, until it makes something up. Whether the answers are actually *grounded* is measured in [chapter 18](./judge-the-answers.md).

[Sample: step 14](https://github.com/3flows/intelligence-samples/tree/main/support-desk/steps/14-rag) · Next: [Rerank](./rerank.md)
