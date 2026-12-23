---
title: 15. Rerank
---

# 15. Rerank

**Where we are:** every chat turn retrieves four help center passages.

**What we want:** the passage that answers the question among those the model gets.

## The obvious way

Retrieve more: `limit: 10` instead of 4, so the right passage is surely among them.

## Where it breaks

*"My e-bike battery drains fast in winter"* retrieves two passages about charging, one about the warranty, and,
in fifth place, the one that answers it: *"Batteries lose up to 30% of range below 5 °C."* With four it's missing.

With ten it's there, along with six that aren't: more tokens per turn, and an answer that mixes charging advice into
a question about cold. Vector search finds what's similar; it doesn't know what answers.

## The concept: `reranker()`

Vector search compares two vectors, computed separately. A **reranker** is a model that reads the question and each candidate *together*, and scores how well the candidate answers the question. It's slower, so it doesn't search; it sorts a short list:

1. vector search for the **top 12** candidates, fast and approximate,
2. rerank them, and keep the **top 4**.

```ts title="help-center.ts"
handler('searchArticles')
    .input(SearchQuery)
    .output(t.array(Passage))
    .reads()
    .do(async ({ query, limit = 5 }, { context }) => {
        // Retrieve many, fast and approximate ...
        const candidates = await context.vector().index('help-center')
            .query(query)
            .embedding(embedder(context))
            // highlight-next-line
            .limit(limit * 3)
            .find();
        if (!candidates.length) return [];   // nothing to rank: the reranker rejects an empty list

        // highlight-start
        const ranked = await context.inference()
            .reranker()
            .query(query)
            .with(candidates, { text: (candidate) => candidate.text, id: (candidate) => candidate.id })
            .topK(limit)
            .rerank();
        // highlight-end

        return ranked.results.map(({ index }) => toPassage(candidates[index]));
    })
```

The empty-list check isn't cosmetic: before the first import, or for a new tenant, the index is empty, and the reranker would fail the whole chat turn. The tests found that one. `SearchQuery` is the input schema from before, `{ query, limit }`, and `toPassage` is the mapping from a vector hit to a `Passage` that `searchArticles` already had, moved into a function.

`with(items, mapper)` takes any objects and a mapper to their text. `results` come best first; `index` points back into `candidates`.

A reranker is its own kind of model, with the `reranking` capability. Any service with a Cohere- or Jina-style `/rerank` endpoint works through `openai-compatible`:

```yaml title="intelligence.yml"
ais:
  # … DEFAULT and embeddings as before
  # highlight-start
  - name: reranker
    provider: openai-compatible
    model: jina-reranker-v2-base-multilingual
    connection:
      baseUrl: https://api.jina.ai/v1
      apiKey: ${{ JINA_API_KEY }}
  # highlight-end
```

The model name contains `rerank`, so Intelligence infers the capability. The chat handler doesn't change at all: it still asks the help center for four passages.

## Try it

```sh
export JINA_API_KEY=<your key>
yarn step:15
curl -X POST localhost:3000/help-center/importArticles -H 'Content-Type: application/json' -d @steps/15-rerank/articles.json
curl -X POST localhost:3000/help-center/searchArticles -H 'Content-Type: application/json' \
  -d '{"query":"my e-bike battery drains fast in winter","limit":2}'
```

```json
[
  { "id": "battery#3", "title": "E-bike batteries", "text": "Batteries lose up to 30% of range below 5 °C. Store and charge them indoors …" },
  { "id": "battery#1", "title": "E-bike batteries", "text": "…" }
]
```

## Test it

The scripted reranker ranks by shared words, which makes the order predictable:

```ts title="step.test.ts"
test('the reranker decides the order of the candidates', async () => {
    const hits = await post('http://127.0.0.1:3000/help-center/searchArticles', {
        query: 'battery range below 5 °C in winter: store and charge indoors',
        limit: 2
    });

    assert.equal(hits[0].id, 'battery#2');
});
```

## In production: is it worth it?

A reranker adds a call, some latency and some cost per turn. Add it when you can see the problem: the right passage is usually among the candidates, but not at the top. The evaluation in [chapter 18](./judge-the-answers.md) measures retrieval; if vector search already finds the right article, skip the reranker.

## What you learned

- **Retrieve many, rerank, keep few.** `reranker().query(q).with(candidates, mapper).topK(n).rerank()`.
- **A reranker is a separate model** with the `reranking` capability, configured like any other AI.
- The change is inside `searchArticles`; its callers didn't notice.

## Reviewer's view

> Help center search takes 3 × `limit` candidates from the vector index and keeps the best `limit` by a Jina reranker.

A third provider now receives customer questions: Jina. That's a data-processing question for the reviewer, visible in one YAML entry.

[Sample: step 15](https://github.com/3flows/intelligence-samples/tree/main/support-desk/steps/15-rerank) · Next: [Measure before you improve](./measure.md)
