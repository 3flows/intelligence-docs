---
title: 28. In Slack and by voice
---

# 28. In Slack and by voice

**Where we are:** the shop's chatbot serves visitors on the website, and signed-in visitors their own orders.

**What we want:** the support team asks the assistant where it already is, in Slack: *"@Velo how long is the return
window?"* in the team channel, *"Status of A-1043?"* in a direct message, or a voice clip from the warehouse floor.

## The obvious way

A Slack bot of our own: the Slack SDK in a service, an endpoint for its events, a handler that calls `chat()` with the
message, and `chat.postMessage` with the answer. For the orders, the same tool as the ticket assistant.

## Where it breaks

- **Everything the chatbot already does, again**: sessions per thread, history, tools, retries when Slack delivers an
  event twice, files. And Slack's own rules: three seconds to acknowledge, loops when the bot reads its own messages.
- **Who is asking?** Slack sends no token. Without one, step 27's condition (`verified: [token]`) offers nothing, and
  dropping the condition offers order data to anyone in the workspace, guests included.
- **Where are they asking?** A channel is read by everyone in it. *"Status of A-1043?"* answered there puts a
  customer's order in front of the whole channel.

## The concept: a connector channel

A chatbot can have **connector channels**: the same chatbot, reached through a [platform
connector](https://3flows.github.io/platform-docs/docs/configuration/connectors) such as Slack. The connector
does Slack's side (credentials, events, Socket Mode, sending); an **adapter** turns Slack's events into turns and the
answers back into messages. Both come with `@3flows/connectors-slack`:

```ts title="main.ts"
import { Intelligence } from '@3flows/intelligence';
// highlight-start
// The Slack connector, and its adapter for chatbot channels.
import '@3flows/connectors-slack/register';
import '@3flows/connectors-slack/intelligence';
// highlight-end
```

The team gets a chatbot of its own, `team`, with the help center for everyone, and a channel in Slack:

```yaml title="intelligence.yml"
chatbots:
  - name: team
    type: conversation
    model: DEFAULT
    prompts:
      - name: team.assistant
        version: v1
    history:
      maxMessages: 20
    tools:
      - service: HelpCenterService
        tags: [public]
    # highlight-start
    channels:
      - name: slack
        type: connector
        connector: teamSlack
        adapter: slack            # mentions start a thread; a direct message starts a conversation
    # highlight-end

# The team's Slack workspace. Here in memory, with what the workspace knows of its members;
# intelligence.production.yml has the real one.
connectors:
  - name: teamSlack
    type: slack-memory
    parameters:
      botUser: BVELO
      members:
        - { id: UMIA, realName: Mia Weber, email: mia@velo.example }       # support
        - { id: UOTTO, realName: Otto Brandt, email: otto@velo.example }   # warehouse
        - { id: UGUEST, realName: Sam Guest, email: sam@partner.example }  # a guest of the workspace
```

The adapter's defaults are Slack's conventions: a mention of the app starts a session in its thread, and the answer
goes into that thread; in a direct message, every message is part of one conversation. It strips the mention from the
text, ignores bot messages (no loops), and handles an event Slack delivers twice once. In production the connector is
`type: slack` with the app's tokens:

```yaml title="intelligence.production.yml"
connectors:
  - name: teamSlack
    type: slack
    parameters:
      botToken: ${{ SLACK_BOT_TOKEN }}
      appToken: ${{ SLACK_APP_TOKEN }}
      socketMode: true            # no public URL needed: the app connects to Slack
```

### Who it's for: the application decides

A Slack event carries what the workspace says: a member id, and with the scope `users:read.email` the address the
workspace has for them. That isn't a token. Whether it's enough is the application's decision, and
`ChatbotPrincipals.resolve` is where it makes it:

```ts title="team.ts"
/**
 * Who a turn is for. Over HTTP the token decides, as in step 27. In Slack there is no token: the workspace says who
 * wrote, by the address it has for them. Velo's workspace is the company's own, and only colleagues are in it, so the
 * desk trusts that address (`confirmed`) and gives the support team its role.
 */
ChatbotPrincipals.resolve(({ channel, actor, fromToken }) => {
    // highlight-next-line
    if (channel?.type !== 'connector') return fromToken;
    const email = actor?.email?.toLowerCase();
    if (!actor?.externalId || !email?.endsWith(TEAM_DOMAIN)) return undefined;   // a guest, or no address: nobody
    return {
        subject: `slack:${actor.externalId}`,
        email,
        ...(actor.displayName ? { name: actor.displayName } : {}),
        roles: SUPPORT_TEAM.has(email) ? ['support'] : [],
        verified: 'confirmed'
    };
});
```

- It's called for every turn of every chatbot, so it hands HTTP turns back to the token (`fromToken`): step 27 stays
  as it was.
- A guest of the workspace has an address outside the company's domain, and gets no principal: nothing that needs
  one is offered to them.
- `confirmed` says *the application vouches for this identity*, which is weaker than a token. Here that's a judgement
  about Velo's workspace; in a workspace shared with customers, it would be wrong.
- `SUPPORT_TEAM` is a list so that the step runs on its own. In production, roles come from your directory.

### Where it's asked: the place

Every turn has a **place**. The Slack adapter says which: a direct message is `private`, a channel's thread is
`shared`. Orders are a skill for the support team, and only where nobody reads along:

```yaml title="intelligence.yml"
chatbots:
  - name: team
    # …
    # highlight-start
    # Orders: only for the support team, and only where nobody reads along (a direct message).
    skills:
      - skill: order-desk
        when: { roles: [support], place: private }
    # highlight-end

skills:
  - name: order-desk
    description: Any customer order, for the support team
    instructions:
      - You may look up any order by its number. Give the customer's name or email only if the colleague asks for it.
    tools:
      - service: TeamService
        tags: [team]
```

And the tool checks again, as in step 27:

```ts title="team.ts"
tool('lookupAnyOrder')
    .describe('Look up any customer order by its number: …')
    .input(t.object({ number: t.string().describe('Order number like A-1042') }))
    .output(Order.nullable())
    .reads()
    .tool({ name: 'look_up_order', tags: ['team'] })
    .do(async ({ number }, { context }) => {
        // The skill's condition is the first lock; this is the second. The turn, not the model, says who asks, and where.
        // highlight-start
        const turn = currentChatbotTurn();
        if (!turn?.principal?.roles.includes('support') || turn.place !== 'private') return null;
        // highlight-end
        return (await context.doc().collection('orders').by(number).get<Order>()) ?? null;
    })
```

| Who | Where | Gets |
|---|---|---|
| Mia (support) | the team channel | the help center |
| Mia (support) | a direct message | the help center and any order |
| Otto (warehouse) | a direct message | the help center |
| Sam (a guest) | anywhere | the help center |

### By voice

A voice clip in Slack is an audio file. Two settings of the chatbot, and two AIs:

```yaml title="intelligence.yml"
ais:
  # Voice: what turns a voice clip into text, and what speaks an answer.
  - name: transcriber
    provider: openai
    model: gpt-4o-mini-transcribe
    # …
  - name: speaker
    provider: openai
    model: gpt-4o-mini-tts
    # …

chatbots:
  - name: team
    # …
    # highlight-start
    # A voice clip becomes the text of its message; the answer to one is spoken too.
    transcription:
      model: transcriber
    speech:
      model: speaker
      voice: nova
    # highlight-end
    channels:
      - name: slack
        # …
        inbound:
          files:
            enabled: true
            maxBytes: 10000000
            allowedMimeTypes: [audio/*]
    uploadSecurity:
      allowedMimeTypes: [audio/*]
```

- **`transcription`** turns a recording attached to a message into the text of that message. The model answers it like
  a typed one; tools, skills and conditions don't change.
- **`speech`** speaks the answer to a voice message (`when: always`: every answer) and hands the recording over with
  the text. In Slack it arrives as an audio file in the conversation; the text is there as well.
- `inbound.files` lets audio in, and nothing else, with a size limit.

## Try it

The step's YAML has the workspace in memory, so the test is the quickest way to watch it:

```sh
yarn build && node --test dist/steps/28-in-slack-and-by-voice/step.test.js
```

With your own Slack app: create one at api.slack.com with **Socket Mode** on, the bot scopes `app_mentions:read`,
`chat:write`, `im:history`, `files:read`, `files:write`, `users:read` and `users:read.email`, and the events
`app_mention` and `message.im`. Then:

```sh
SLACK_BOT_TOKEN=xoxb-… SLACK_APP_TOKEN=xapp-… \
SUPPORT_TEAM=you@your-company.com TEAM_DOMAIN=your-company.com \
yarn step:28:slack
```

Mention the app in a channel, write it a direct message, ask for `A-1043` in both, and send it a voice clip.

## Test it

The memory connector takes Slack events as Slack would send them (`inject`), and keeps what the app sent (`outbox`):

```ts title="step.test.ts"
const outbox = () => slack(clientContext()).connector('teamSlack').outbox();
const inject = (id: string, type: string, payload: unknown) => slack(clientContext()).connector('teamSlack').inject({ id, type, payload });

test('a mention in a channel starts a thread; the support team gets no orders where others read along', async () => {
    await inject('mention-1', 'app.mentioned', { type: 'app_mention', channel: 'CSUPPORT', user: 'UMIA', text: '<@BVELO> how long is the return window?', ts: '100.000' });

    const answer = await answerIn('CSUPPORT');
    assert.equal(answer.thread_ts, '100.000');   // into the thread of the mention
    // highlight-next-line
    assert.deepEqual(toolsOfTeam(), [['search_help_center']]);
});

test('in a direct message, the support team may look up any order', async () => {
    // … the scripted model asks for A-1043
    await inject('dm-mia-1', 'message.created', { type: 'message', channel: 'DMIA', channel_type: 'im', user: 'UMIA', text: 'Status of A-1043?', ts: '200.000' });

    const answer = await answerIn('DMIA');
    assert.match(answer.text, /"status":"processing"/);
    // highlight-next-line
    assert.deepEqual(toolsOfTeam()[0], ['look_up_order', 'search_help_center']);
});

test('a voice clip is transcribed, and the answer to it is spoken too', async () => {
    ScriptedAI.reset(() => 'Yes, within five business days.');
    ScriptedAI.transcript = () => 'Do we ship to Austria?';
    await inject('dm-voice-1', 'message.created', {
        type: 'message', channel: 'DMIA', channel_type: 'im', user: 'UMIA', text: '', ts: '400.000', subtype: 'file_share',
        files: [{ id: 'FCLIP', name: 'audio_message.webm', mimetype: 'audio/webm', size: 11, contentBase64: clip }]
    });
    // … the model got the transcript; the answer went out as text, and as an audio file
    assert.deepEqual(ScriptedAI.spoken, ['Yes, within five business days.']);
});

test('a colleague outside support, and a guest of the workspace, get the help center only', async () => { /* … */ });
```

The scripted AI of the samples now transcribes (`ScriptedAI.transcript`) and speaks: its "audio" is the text as
bytes, so a test can read what would have been heard.

## In production

- **Slack's package is a `next` release.** `@3flows/connectors-slack` is at 0.2.0-next.12, on the same Platform and
  Intelligence versions as the desk. Pin it exactly.
- **Tokens from a vault**, not the environment: `botToken: { $vault: { path: slack-support, key: botToken } }`.
- **Who may write at all.** `inbound.channels` and `inbound.senders` (`allow: ['*@velo.example']`) limit the channel
  before any model is asked; an event that's refused is kept as ignored, and answered by nobody.
  In a runtime of many tenants, an entry can be the tenant's setting: `allow: [{ $setting: mail.allowedSenders }]`.
- **Voice costs, twice.** Transcription and speech are billed per minute and per character. `speech.when: voice` (the
  default) speaks only answers to voice clips; `maxCharacters` caps a long answer.
- **Other channels.** The same chatbot can have more connector channels: WhatsApp, a phone line, mail. Each adapter
  says where a turn is; the conditions on skills don't change.

## What you learned

- **A connector channel** puts a chatbot into Slack (or another connector) without code for Slack: the connector does
  Slack's side, the adapter turns events into turns.
- **Without a token, the application decides who a turn is for**: `ChatbotPrincipals.resolve`, with `verified:
  confirmed` for an identity the application vouches for, and roles from its own directory.
- **The place of a turn** (`private` or `shared`) comes from the channel. A skill can ask for it:
  `when: { roles: [support], place: private }`.
- **Voice is two settings**: `transcription` makes a recording a message, `speech` speaks the answer.

## Reviewer's view

> The support team's assistant in Slack: the help center for colleagues, any order for the support team in a direct
> message, and voice clips.

Three things to check. **The resolver**: whose identities does it accept, and would that still be right if guests
or customers joined the workspace? **The conditions**: personal data only in `private` places, and only for a role.
**The tokens and scopes**: from a vault, and no more scopes than the table above.

[Sample: step 28](https://github.com/3flows/intelligence-samples/tree/main/support-desk/steps/28-in-slack-and-by-voice) · Next: [Tasks](./tasks.md)
