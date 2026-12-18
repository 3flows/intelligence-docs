---
title: 40. A record of every call
---

# 40. A record of every call

**Where we are:** every model call of the desk goes through Velo's AI gateway, under a policy and budgets.

**What we want:** what customers write reaches a model without their email address, phone number, IBAN or card
number; every request is on record, and the record can be trusted; and nothing is kept longer than needed.

## The obvious way

Strip personal data in each application before it calls a model, log the requests, and delete the logs now and then.

## Where it breaks

- **Every application, every call.** One forgotten `.with(ticket)` sends the customer's address to the provider.
- **A log proves nothing.** Whoever can write it can change it, and an entry that was removed leaves no gap.
- **Logs keep everything** for as long as nobody deletes them: the content of every conversation, in a place
  [chapter 25](./going-live.md)'s retention never covered.

## The concept: obligations, records and a journal

A permit of the gateway's policy can carry **obligations**: what the gateway has to do for the request to go ahead.
If it can't, the request is refused.

| Obligation | The gateway |
|---|---|
| `redact` | replaces email addresses, phone numbers, IBANs, card numbers and secrets in what goes upstream with `[redacted:<kind>]` |
| `audit` | writes the request's intent to the journal first; it goes upstream only once that's written |
| `record-content` | keeps the request's content in its records |

The gateway keeps two things of every request:

- **Records**, in a docs collection (`gateway-requests`): who, which alias, which model, tokens, cost, what the policy
  did, and as much content as `recording.content` says (`off`, `metadata`, `redacted`, `full`). Each one is removed
  after `retention`.
- **The journal**, a platform [journal](https://3flows.github.io/platform-docs/docs/configuration/journals): an
  entry per request, without content. Append-only and tamper-evident: entries are chained, checkpoints are signed, and
  an entry changed or removed is found.

### Velo's obligations

```text title="policies/gateway.cedar"
// Replies and conversations: tools allowed (the assistants use them), answers of a reasonable length.
// What customers write goes to the model without their addresses, phone numbers, IBANs and card numbers.
@id("smart")
@constraint_maxOutputTokens("500")
// highlight-next-line
@obligation_redact("")
permit (principal, action == Gateway::Action::"ai.chat", resource == Gateway::ModelAlias::"smart");

// The judge thinks, but not for long, and nobody sees what it thought. It reads whole conversations:
// each request goes upstream only once the journal has it.
@id("reasoning")
// highlight-next-line
@obligation_audit("")
@constraint_maxReasoningEffort("low")
// …
```

```yaml title="gateway.yml"
gateways:
  - name: velo
    # …
    # A record of every request: who, which alias, which model, tokens, cost, what the policy did.
    # highlight-start
    recording:
      content: redacted          # off | metadata | redacted | full: here the messages, redacted
      retention: 30d             # then the record is removed
      journal: gateway-audit     # and every request in the journal, without content
    # highlight-end

# Append-only and tamper-evident: an entry can't be changed or removed without it being found.
journals:
  - name: gateway-audit
    store: { type: memory }      # production: mongo, with a store user that may insert and find only
    checkpoint:
      every: 60s
      signers:
        - { type: key, key: '${{ JOURNAL_CHECKPOINT_KEY }}' }
    producers: { require: false } # production: the gateway signs what it writes
```

The desk still doesn't change. Redaction happens in the gateway, on whatever the desk sends: its messages, and what
Fluent sends as inputs (`.with(ticket)`, `.question(...)`).

## Try it

```sh
JOURNAL_CHECKPOINT_KEY="$(openssl ecparam -name secp384r1 -genkey -noout | openssl pkcs8 -topk8 -nocrypt)" \
OPENAI_API_KEY=… ANTHROPIC_API_KEY=… JINA_API_KEY=… yarn gateway:40
OPENAI_API_KEY=… yarn step:40
```

Create a ticket and chat on it with *"Write to ada.lovelace@example.com or call +49 30 1234 5678"*: the model gets
*"Write to [redacted:email] or call [redacted:phone]"*.

## Test it

```ts title="step.test.ts"
test('what customers write reaches the model without their address and phone number', async () => {
    await post(`${API}/chat`, { ticketId, message: 'Write to ada.lovelace@example.com or call +49 30 1234 5678.' });

    // What the model got: the ticket and the question travel as inputs.
    const sent = JSON.stringify(ScriptedAI.requests.filter((request) => request.ai === 'openai-large').at(-1)!);
    // highlight-next-line
    assert.match(sent, /Write to \[redacted:email\] or call \[redacted:phone\]/);
    assert.doesNotMatch(sent, /ada\.lovelace@example\.com|1234 5678/);
});

test('every request is in the journal, without content', async () => {
    const entries = await Platform.runtime().get<Gateways>('gateways').journal('gateway-audit').read();

    assert.ok(entries.filter((read) => read.entry.type === 'gateway.request').length >= 6);   // triage, and the reply
    assert.doesNotMatch(JSON.stringify(entries), /redacted:email|Write to|refund my order/);
});

test('the judge’s requests go upstream only once their intent is in the journal', async () => {
    await judge.chat().message({ role: 'user', content: 'Was the customer helped?' }).ask();

    // highlight-next-line
    assert.ok((await journal()).map((read) => read.entry.type).includes('gateway.request.audited'));
});

test('the record keeps the request redacted, and goes after 30 days', async () => { /* … */ });
```

:::note
In 0.9.7 a record with `content: redacted` keeps a request's instructions, messages and tools, but not its inputs:
the question Fluent sends is redacted on its way upstream, and missing from the record. From 0.9.8 the record keeps
the inputs too, redacted.
:::

## In production

- **The journal on a store that can't be changed.** `store: { type: mongo }`, with a database user that may insert and
  find only; checkpoint keys from the vault or an HSM, two of different algorithms for a hybrid signature.
  `production` refuses a store that isn't tamper-proof.
- **What the records hold.** `redacted` keeps conversations without the kinds of data the gateway finds, which is not
  every kind of personal data: a name, an address on a street. For conversations that must not be kept at all,
  `metadata`.
- **Retention is per gateway**, not per application: it must be at least as strict as the strictest application
  behind it. Records are removed after `retention`; the journal keeps its entries (without content) for good.
- **Redaction has a cost**: a model that never sees an email can't write to it. Tools that need one look it up
  themselves, as in [chapter 11](./act.md).
- **Exports.** A control plane exports usage as NDJSON for the finance team, and sends alerts when a budget reaches a
  share of its limit. See [AI gateway](../concepts/ai-gateway.md).

## What you learned

- **Obligations** of a permit make the gateway act: `redact` before the model, `audit` before the request, or refuse.
- **Records** keep every request, with as much content as configured, for `retention`.
- **The journal** keeps every request without content, append-only and tamper-evident.
- **One place for all applications**: redaction, records and retention are the gateway's, so no application can
  forget them.

## Reviewer's view

> The gateway redacts personal data from replies and conversations before the model, keeps a redacted record of
> every request for 30 days, and every request in a signed, append-only journal.

Check which aliases redact: every one that customer text can reach. Check `recording.content` against what may be
kept, and `retention` against the strictest application. And check where the journal's keys and store are.

[Sample: step 40](https://github.com/3flows/intelligence-samples/tree/main/support-desk/steps/40-a-record-of-every-call) · Next: [What's next](./whats-next.md)
