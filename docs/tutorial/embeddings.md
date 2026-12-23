---
title: 13. Embeddings
---

# 13. Embeddings

**Where we are:** an assistant that chats, looks up orders and reads attachments.

**What we want:** the help center (forty articles: returns, warranty, brake maintenance, e-bike batteries) searchable by what a question means.

## The obvious way

Search by keyword, or, simpler still, paste every article into every prompt.

## Where it breaks

- *"How do I get my money back?"* doesn't contain the word *refund*. Neither does *"Can I send the helmet back?"*
  Keyword search finds nothing, and synonyms lists never end.
- Forty articles in every prompt: thousands of tokens per turn, slower answers, and the model reads past the one that
  matters.

## The concept: search by meaning

An **embedding** turns text into a vector, a list of numbers, such that texts with similar meaning get similar vectors. Search then means: embed the question, find the nearest passages. See [Retrieval](../concepts/retrieval.md).

This chapter builds the index and the search. The next one uses it in answers.

### An embedding model

Embedding models are separate, small and cheap. Add one next to the chat model:

```yaml title="intelligence.yml"
ais:
  - name: DEFAULT
    provider: openai
    model: gpt-4.1-mini
    # …
  # highlight-start
  - name: embeddings
    provider: openai
    model: text-embedding-3-small
    connection:
      apiKey: ${{ OPENAI_API_KEY }}
  # highlight-end

vectors:
  - name: DEFAULT
    type: memory   # or redis, mongo
```

`embedding()` asks for the `embedding` capability; `text-embedding-3-small` is the only AI that has it, so it answers. No `.model(...)` needed.

### The help center service

```ts title="help-center.ts"
import { Register, t } from '@3flows/platform';
import { IntelligenceServiceContext, IntelligenceService, handler } from '@3flows/intelligence';

export const Article = t.object({ id: t.string(), title: t.string(), body: t.string() });
export type Article = t.infer<typeof Article>;

export const Passage = t.object({ id: t.string(), articleId: t.string(), title: t.string(), text: t.string() });
export type Passage = t.infer<typeof Passage>;

export const SearchQuery = t.object({ query: t.string(), limit: t.number().optional() });

// highlight-start
/** The bridge between Intelligence and the platform's vector store: text in, vector out. */
export const embedder = (context: Pick<IntelligenceServiceContext, 'inference'>) => async (text: string): Promise<number[]> =>
    (await context.inference().embedding().with(text).embed()).vector!;
// highlight-end

/** One passage per paragraph, so every vector means one thing. */
export function passagesOf(article: Article): Passage[] {
    return article.body.split(/\n\s*\n/).map((text, index) => ({
        id: `${article.id}#${index}`,
        articleId: article.id,
        title: article.title,
        text: text.trim()
    }));
}

@Register()
export class HelpCenterService extends IntelligenceService {
    handlers() {
        return [
            handler('importArticles')
                .input(t.object({ articles: t.array(Article) }))
                .output(t.object({ passages: t.number() }))
                .changes()
                .do(async ({ articles }, { context }) => {
                    const passages = articles.flatMap(passagesOf);
                    // highlight-start
                    await context.vector().index('help-center')
                        .documents(passages.map(({ id, articleId, title, text }) => ({
                            id,
                            text: `${title}\n${text}`,
                            metadata: { articleId, title }
                        })))
                        .embedding(embedder(context))
                        .put();
                    // highlight-end
                    return { passages: passages.length };
                }),

            handler('searchArticles')
                .input(SearchQuery)
                .output(t.array(Passage))
                .reads()
                .do(async ({ query, limit = 5 }, { context }) => {
                    // highlight-start
                    const hits = await context.vector().index('help-center')
                        .query(query)
                        .embedding(embedder(context))
                        .limit(limit)
                        .find();
                    // highlight-end
                    return hits.map(toPassage);
                })
        ];
    }
}
```

- **`embedder(context)`** is the only line that touches Intelligence. The platform's `vectors` takes any embedding function; this one delegates to whatever AI has the `embedding` capability. `toPassage` maps a vector hit back to a `Passage`.
- **Passages, not articles.** A vector summarizes its whole text. A paragraph about brake pads and one about warranty in one vector make both harder to find.
- **The title goes into every passage**, so *"How long does it take?"* in the returns article is still about returns.

The help center runs next to the other services, on its own path:

```yaml title="intelligence.yml"
services:
  - name: SupportService
  - name: OrdersService
  - name: HelpCenterService

https:
  - name: api
    port: 3000
    services:
      - name: SupportService
      - name: OrdersService
        basepath: /orders
      - name: HelpCenterService
        basepath: /help-center
```

## Try it

```sh
yarn step:13
curl -X POST localhost:3000/help-center/importArticles -H 'Content-Type: application/json' -d @steps/13-embeddings/articles.json
curl -X POST localhost:3000/help-center/searchArticles -H 'Content-Type: application/json' -d '{"query":"how do I get my money back","limit":2}'
```

```json
[
  { "id": "returns#1", "title": "Returns and refunds", "text": "Refunds are paid to the original payment method within 14 days of us receiving the item." },
  { "id": "returns#0", "title": "Returns and refunds", "text": "You can return any unused item within 30 days …" }
]
```

No keyword in common, found anyway.

## Test it

The scripted provider embeds with letter frequencies: crude, but deterministic. The test searches with a passage's own text and expects it first:

```ts title="step.test.ts"
test('imports the help center and finds passages by their vectors', async () => {
    const { passages } = await post('http://127.0.0.1:3000/help-center/importArticles', { articles });
    assert.equal(passages, 17);

    const refund = 'Returns and refunds\nRefunds are paid to the original payment method within 14 days of us receiving the item.';
    const hits = await post('http://127.0.0.1:3000/help-center/searchArticles', { query: refund, limit: 3 });
    assert.equal(hits[0].id, 'returns#1');
});
```

Whether search finds the right article for *real* questions is an evaluation question; chapter 18 measures it.

## In production: two rules to keep

- **The same embedding model for indexing and search.** Vectors from different models aren't comparable. Changing `model` under `embeddings` means re-importing everything.
- **The index must follow the articles.** When an article changes, its passages must be re-embedded. In production, a [pipeline](https://3flows.github.io/platform-docs/docs/tutorial/pipelines) triggered by the CMS is the right shape.

## What you learned

- **`embedding().with(text).embed()`** returns a vector; `.with([...])` embeds a batch.
- **The platform's `vectors` stores and searches them**; `embed` is the bridge.
- **Chunk into passages** and give each enough context to stand alone.

## Reviewer's view

> Help center articles are split into paragraphs, embedded with `text-embedding-3-small`, and stored in the `help-center` vector index.

Everything in the index can end up in an answer. Only public articles belong here; internal notes don't. And somebody has to own keeping it current.

[Sample: step 13](https://github.com/3flows/intelligence-samples/tree/main/support-desk/steps/13-embeddings) · Next: [Answer from knowledge](./answer-from-knowledge.md)
