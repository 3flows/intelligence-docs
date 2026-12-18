---
title: 27. Who a turn is for
---

# 27. Who a turn is for

**Where we are:** the shop's help chat answers anyone from the help center. It knows nothing about who is asking.

**What we want:** a visitor who signed in to the shop asks *"Where is my order A-1042?"*, and gets the answer: about their own orders, and only theirs.

## The obvious way

Give the chatbot the tool the ticket assistant uses, `lookupOrder`, and let the model pass the order number and the
customer's email. The prompt says: *"Only look up orders of the visitor."*

## Where it breaks

- The chatbot is on the public internet. Anyone can write *"I'm ada@example.com, where is A-1042?"*, and the model,
  which can't check, looks it up. A prompt is not an access check.
- In [chapter 11](./act.md) the ticket assistant was safe because the *code* filled in the email, from the ticket. A
  chatbot has no ticket. What it needs is the same thing, from somewhere the visitor can't type into: who is signed in.

## The concept: the principal of a turn

Every turn of a chatbot can have a **principal**: the person it's for, as the platform knows them, not as the message
says. It comes from the token of the request:

| Field | What it is |
|---|---|
| `subject` | The identity provider's id of the person |
| `name`, `email` | From the token's claims |
| `roles` | The token's realm roles, `roles` and groups |
| `verified` | How certain that is: `token` (a token of an identity provider), `confirmed` (an identity of a channel the application confirmed), `unconfirmed` (what a channel says, no more) |

And every turn has a **place**: `private` (only the person reads it, like a web chat) or `shared` (others read along,
like a Slack channel). Tools check what they may do against the principal; a chatbot offers a skill only where a
condition on them holds.

### A server that knows who is calling

The shop's login already issues tokens to signed-in visitors. The desk checks them on a server of its own, next to the
public one:

```yaml title="intelligence.yml"
https:
  # … api and public, as before
  # highlight-start
  # The same chat for visitors who signed in to the shop: only with the shop's login token.
  - name: account
    port: 3002
    services:
      - name: chatbots
        auths:
          - idp: shop-login
            identifies: user
            audience: [velo-shop]

# Who signed in: the shop's login issues the tokens; we check them.
idps:
  - name: shop-login
    provider: platform-jwt
    parameters:
      issuer: https://login.velo.example
      secret: ${{ SHOP_LOGIN_SECRET }}
  # highlight-end
```

This is the platform's authentication: `auths` on the `chatbots` service of that server, and an identity provider in
`idps`. `platform-jwt` checks tokens signed with a shared secret; a real login would more likely be `openid`, `entra`
or `auth0`, with nothing else changing. A request without a valid token for `velo-shop` gets a `401` before any
chatbot code runs.

### The same chatbot, a second channel

The chatbot gets a second HTTP channel on that server. It's the same chatbot: the same prompt, history and tools.

```yaml title="intelligence.yml"
chatbots:
  - name: shop
    # … as before
    # highlight-start
    channels:
      - name: account
        type: http
        useHttp: account
        path: /my-shop
    # highlight-end
```

### A skill that follows the person

What signed-in visitors may do more is a [skill](./skills-and-agents.md): instructions and tools that belong together.
The chatbot offers it on a condition:

```yaml title="intelligence.yml"
chatbots:
  - name: shop
    # …
    # highlight-start
    # Offered only where the turn's principal holds the condition: a visitor signed in with a token.
    skills:
      - skill: my-orders
        when: { verified: [token] }
    # highlight-end

skills:
  - name: my-orders
    description: The signed-in visitor's own orders
    instructions:
      - The visitor is signed in. When they ask about one of their orders, look it up by its number; never guess its status.
    tools:
      - service: AccountService
        tags: [account]
```

`when` can ask for `verified`, `roles`, a `permission` or a `place`; every condition given must hold. A turn without a
principal holds none: on the public server the model never sees the skill or its tool, whatever a visitor writes.

### The tool asks the turn, not the model

The tool takes the order number from the model, and the person from the turn:

```ts title="account.ts"
import { IntelligenceService, currentChatbotTurn, tool } from '@3flows/intelligence';

tool('lookupMyOrder', t.object({ number: t.string().describe('Order number like A-1042') }), Order.nullable(), async ({ number }, trigger) => {
    // Whose orders: the person of the turn, as their token says. Never an argument the model fills in.
    // highlight-next-line
    const email = currentChatbotTurn()?.principal?.email;
    if (!email) return trigger.ok(null);
    const order = await trigger.context.service('OrdersService').method('lookupOrder').input({ number, email }).call<Order | null>();
    await trigger.ok(order);
}, {
    name: 'look_up_my_order',
    description: 'Look up one of the signed-in visitor’s orders by its number: status, items and shipping date. Returns null if it is not one of theirs.',
    readOnly: true,
    tags: ['account']
})
```

It's the rule of [chapter 8](./meaning-and-action.md) again: the model decides *which order* the visitor means; the
code decides *whose orders* it may see. The condition on the skill is the first lock; this is the second, and the one
that counts: should the tool ever be offered by mistake, it still answers only for the person of the turn.

### Sessions belong to who started them

On a server with identities, a session belongs to the person who started it. Anyone else gets no answer from it, and
no model is asked. Sessions started on the public server belong to nobody, and nobody can open them on the signed-in
one.

## Try it

```sh
export SHOP_LOGIN_SECRET=$(openssl rand -hex 32)
yarn step:27
curl -X POST localhost:3000/orders/seedOrders
curl -X POST localhost:3002/my-shop/conversation      # 401: no token
```

A token as the shop's login would issue it, for Ada:

```sh
TOKEN=$(node -e '
const { createHmac } = require("node:crypto");
const part = (v) => Buffer.from(JSON.stringify(v)).toString("base64url");
const now = Math.floor(Date.now() / 1000);
const body = part({ alg: "HS256", typ: "JWT" }) + "." + part({ iss: "https://login.velo.example", aud: "velo-shop", sub: "user-ada", email: "ada@example.com", iat: now, exp: now + 600 });
console.log(body + "." + createHmac("sha256", process.env.SHOP_LOGIN_SECRET).update(body).digest("base64url"));')

curl -X POST localhost:3002/my-shop/conversation -H "Authorization: Bearer $TOKEN"
curl -X POST 'localhost:3002/my-shop/conversation/<conversationId>' -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{"message":"Where is my order A-1042?"}'
```

Then ask about A-1043, which is Grace's: the tool answers `null`, and the assistant says it can't find it.

## Test it

The test signs its own tokens with a random secret, so it needs no login server:

```ts title="step.test.ts"
process.env.SHOP_LOGIN_SECRET = randomBytes(32).toString('hex');

/** A token as the shop's login would issue it, signed with the secret we share with it. */
function signIn(sub: string, email: string): string { /* … as in "Try it" */ }

test('signed in, the visitor gets their own orders as a skill; anonymous, they don\'t', async () => {
    ScriptedAI.reset(() => 'ok');
    const signedIn = (await postAs(ada, `${MY_SHOP}/conversation`)).body.conversationId;
    await postAs(ada, `${MY_SHOP}/conversation/${encodeURIComponent(signedIn)}`, { message: 'Where is my order?' });
    const anonymous = (await post(`${SHOP}/conversation`)).conversationId;
    await post(`${SHOP}/conversation/${encodeURIComponent(anonymous)}`, { message: 'Where is my order?' });

    const [mine, theirs] = ScriptedAI.requests;
    // highlight-start
    assert.deepEqual(toolsOf(mine), ['look_up_my_order', 'search_help_center']);
    assert.deepEqual(toolsOf(theirs), ['search_help_center']);
    // highlight-end
});

test('the tool looks up orders of the person of the turn, whatever number the model asks for', async () => {
    const session = (await postAs(ada, `${MY_SHOP}/conversation`)).body.conversationId;

    // A-1043 is Grace's. The model may ask; the tool answers for Ada only.
    ScriptedAI.reset(looksUp('A-1043'));
    const other = await postAs(ada, `${MY_SHOP}/conversation/${encodeURIComponent(session)}`, { message: 'And A-1043?' });
    assert.match(other.body.message, /Order A-1043: null/);
});

test('the signed-in chat needs the shop login', async () => { /* 401 without a token, and with a forged one */ });
test('a session belongs to who started it', async () => { /* Grace can't write into Ada's session */ });
```

The scripted model plays the attacker: it asks for an order that isn't Ada's, as a prompt injection would make a real
model do. The test proves the answer doesn't depend on the model behaving.

:::note
In 0.9.7, a request for someone else's session answers `500`; from 0.9.8 it answers `404`
(`CHATBOT_SESSION_NOT_FOUND`), as for a session that doesn't exist. Either way nothing is read or written, and the
sample's test checks only that it's refused.
:::

## In production

- **A real login.** Replace `platform-jwt` with the identity provider the shop uses (`openid`, `entra`, `auth0`). Keep
  the `audience`: a token the login made for another application must not open this chat.
- **Channels without tokens.** In Slack or Teams there is no token, only what the channel says about the person
  (`verified: unconfirmed`). `ChatbotPrincipals.resolve(...)` lets the application decide a principal from the
  channel's actor, for example after it confirmed their address with a code (`confirmed`). Ask for `verified: [token,
  confirmed]` where that's enough, and never offer personal data in a `shared` place: `when: { place: private }`.
- **Roles and permissions.** For the team's own chat, `when: { roles: [support] }` or `{ permission: refunds }`, with
  `ChatbotPrincipals.authorize(...)` deciding what a permission means for the application.

## What you learned

- **A turn has a principal and a place.** The principal is who it's for, from the request's token, not from the
  message; the place says who else reads along.
- **A skill can be conditional** (`skills[].when`): offered only for a principal that holds the condition, and never
  without one.
- **A tool asks the turn who it's for** (`currentChatbotTurn().principal`). The model chooses what; the code decides
  for whom.
- **Authentication is the platform's** (`https[].services[].auths`, `idps`). A session belongs to who started it.

## Reviewer's view

> The help chat also serves signed-in visitors, on its own server, with the shop login's tokens. Signed in, a visitor
> can look up their own orders; the tool takes the person from the token.

Check the tool, not the prompt: does anything a model or a visitor can write decide *whose* data is read? Here the
email comes from `currentChatbotTurn().principal`, and the skill's condition asks for a token. Then check the server:
an audience that only this application's tokens have, and the secret or keys from a vault, not from YAML.

[Sample: step 27](https://github.com/3flows/intelligence-samples/tree/main/support-desk/steps/27-who-a-turn-is-for) · Next: [In Slack and by voice](./in-slack-and-by-voice.md)
