---
title: 3. Prompts as configuration
---

# 3. Prompts as configuration

**Where we are:** `draftReply` drafts replies with two lines of instructions.

**What we want:** the support lead owns the wording of the replies, and we can tell which wording produced which
reply.

## The obvious way

That's the code from the last chapter: the instructions are string literals in `services.ts`. When they grow, they
move into a constant at the top of the file, or a `prompts.ts`.

## Where it breaks

The support lead wants a stricter tone and a rule about languages:

```sh
grep -n "Velo, a bike shop" steps/02-anatomy-of-a-call/services.ts
```

- **Every wording change is a code change**: a developer, a pull request, a build, a deployment, for a sentence.
- **Nobody can tell afterwards which wording produced a reply.** A week later a customer complains about a draft.
  Was it written under the old rules or the new ones? The record of the call says which model answered, not which
  instructions it had.
- **Policy is spread over the code.** The rules for replies are wherever someone happened to write them.

## The concept: `prompts`

A prompt is instructions with a name, a version and variables, kept in YAML next to the models:

```yaml title="intelligence.yml"
prompts:
  - name: support.reply
    version: v1
    description: Drafts replies to customer tickets, for agents to review
    template: |
      You draft replies for the support team of {{ shop }}, a bike shop.

      Rules:
      - Be brief: three short paragraphs at most.
      - Use the facts you are given. If a fact is missing, ask the customer for it.
      - Never promise refunds, discounts or delivery dates. Say that the team will confirm.
      - Answer in the language of the ticket.

      Tone: friendly, concrete, no marketing language.
```

The chain refers to it by name, with variables:

```ts title="services.ts"
const answer = await inference()
    .chat()
    // highlight-next-line
    .prompt('support.reply', { shop: 'Velo' })
    .with(ticket)
    .question('Draft a reply to this ticket.')
    .answer();
```

Input and question are unchanged. Only the policy moved.

`{{ shop }}` is replaced by the variable. Dot paths like `{{ customer.name }}` work too; objects are inserted as JSON.
Keep variables few: a variable that changes half the prompt should be a second prompt.

- **A prompt change is a reviewed change.** It has its own diff in YAML, and a reviewer reads it like a policy change.
- **Every answer knows its prompt.** The prompt's name and version are recorded with each model call: a reply came
  from `support.reply@v1` or from `@v2`. In Part 5, evaluation reports list them; chapter 24 shows them per ticket.
- Bump the `version` on every change.

## Try it

```sh
yarn step:03
curl -X POST localhost:3000/draftReply -H 'Content-Type: application/json' -d '{
  "email": "ada@example.com",
  "subject": "Bremsen quietschen",
  "body": "Hallo, die Bremsen meines neuen Velo City 3 quietschen. Ist das normal?"
}'
```

```json
{ "reply": "Hallo Ada,\n\ndanke für deine Nachricht! Bei neuen Bremsen ist leichtes Quietschen normal …" }
```

*Answer in the language of the ticket* at work. Change a rule in the YAML, bump the version, start again: the code
didn't change.

## Test it

```ts title="step.test.ts"
test('renders the support.reply prompt with its variables into the instructions', async () => {
    await post('http://127.0.0.1:3000/draftReply', ticket);

    const [instructions] = ScriptedAI.requests[0].instructions as string[];
    assert.match(instructions, /^You draft replies for the support team of Velo, a bike shop\./);
    assert.doesNotMatch(instructions, /\{\{/);   // no variable left unrendered
});

test('records which prompt and version were used', async () => {
    await post('http://127.0.0.1:3000/draftReply', ticket);

    assert.deepEqual(ScriptedAI.requests[0].options?.metadata?.prompts, [{ name: 'support.reply', version: 'v1' }]);
});
```

## In production

When a prompt grows, or the support lead maintains it without a deployment, point at a file in `blobs` instead:

```yaml
prompts:
  - name: support.reply
    version: v7
    source:
      type: blob
      container: prompts
      path: support/reply.md
```

The version is still in YAML: the file is what it says, and the record of every call names it.

## What you learned

- **Prompts are configuration**: named, versioned, reviewed in YAML.
- `.prompt(name, variables)` renders a prompt into the call's instructions. `.instructions(...)` still works for
  code-specific additions.
- The version travels with every call.

## Reviewer's view

> `support.reply@v1` defines how replies are drafted.

The four rules are what to review. They're short, testable and complete enough that an agent reading a draft knows
what to expect. The code change is one line.

[Sample: step 03](https://github.com/3flows/intelligence-samples/tree/main/support-desk/steps/03-prompts-as-configuration) · Next: [Swap the model, test without one](./swap-and-test.md)
