---
title: 35. Skills in their own process
---

# 35. Skills in their own process

**Where we are:** the team's assistant in Slack has the desk's skills: the help center, orders, tasks. All of them run
in the desk's process, released with it.

**What we want:** the warehouse team has parcel tracking and knows its carriers. They want the support team to ask
*"where's the parcel of A-1042?"*, and they want to ship that skill themselves: their code, their release, their
data, without a release of the desk.

## The obvious way

The warehouse writes a service with a parcel API. The desk adds a tool that calls it over HTTP, with a shared API key,
and a skill with instructions for it in the desk's YAML.

## Where it breaks

- **Two releases for one skill.** The warehouse changes its API or its instructions; the desk has to follow with a
  release of its own. The skill lives in two places.
- **Who's asking is lost.** A shared API key says *the desk calls*, not *Mia, in a direct message, with the role
  support*. Either the warehouse trusts every call, or the desk re-implements the warehouse's rules.
- **A skill is more than a call.** Tools of a turn read its files, show cards, and need to know the session. Over a
  plain API, none of that exists.

## The concept: a skill group

A **skill group** is a process with skills of its own. The assistant (the **agent**) learns them at runtime, offers
them like its own, and calls their tools where they run, over JSON-RPC. What makes that safe is the **turn
envelope**: every call carries the turn it belongs to, signed by the agent.

| | Where |
|---|---|
| The skill: instructions, tools, version | described by the group (`IntelligenceSkillsService`, `skills.describe`) |
| Which skills are offered, to whom | the agent: `skills`, with conditions, as before |
| The tool's code | the group |
| Who asks, their roles, the place, the session | the envelope: a short-lived token, signed with the agent's private key |
| The turn's files and cards | the agent API (`IntelligenceAgentService`), which the group calls back |

The tool's code is the same as in the agent's process: `currentChatbotTurn()` returns the same turn, with the same
principal and place.

### The group

```ts title="shipping.ts"
@Register()
export class ShippingService extends IntelligenceService {
    handlers() {
        return [
            tool('trackParcel')
                .describe('Where the parcel of an order is: carrier, status and the last scan. null if it has not been shipped.')
                .input(t.object({ order: t.string().describe('Order number like A-1042') }))
                .output(Parcel.nullable())
                .reads()
                .tool({ name: 'track_parcel', tags: ['shipping'] })
                .do(async ({ order }) => {
                    // highlight-start
                    // The same turn as in the desk's process: the person, their roles, the place.
                    const turn = currentChatbotTurn();
                    if (!turn?.principal?.roles.includes('support')) return null;
                    // highlight-end
                    return PARCELS[order] ?? null;
                })
        ];
    }
}

/** The group's skill, described to whoever asks (`IntelligenceSkillsService`, `skills.describe`). */
SkillLibrary.define({
    name: 'shipping',
    version: '1.0.0',
    description: 'Where parcels are, from the warehouse',
    instructions: ['For where a parcel is, track it by its order number. Give the carrier and the last scan; never guess a delivery date.'],
    // Its tools are called where the group runs, over JSON-RPC, with the turn signed along.
    tools: [{ service: 'ShippingService', prefer: 'remote' }]
});
```

```yaml title="group.yml"
# The warehouse team's skill group: a process of its own (yarn group:35).
name: shipping-skills

services:
  - name: ShippingService
  - name: IntelligenceSkillsService   # skills.describe: the skills of this process, with their versions
    version: '1.0.0'

# Only the desk's assistant reaches this server.
https:
  - name: group
    port: 3010
    services:
      - name: ShippingService
        basepath: /shipping
      - name: IntelligenceSkillsService
        basepath: /skills

# highlight-start
turns:
  # The desk's public key: every call comes with the turn it belongs to, signed by the desk.
  verifyKey: ${{ TURNS_VERIFY_KEY }}
  # A tool call over HTTP without a valid envelope is refused. The envelope is the group's authentication.
  required: true
# highlight-end
```

The group has no chatbot, no model and no secret: only the agent's public key. A call without a valid envelope, with
an expired one, or with one made for another service is refused (`UNAUTHORIZED`).

### The agent

```yaml title="intelligence.yml"
services:
  # …
  - name: IntelligenceAgentService   # the agent API: where a skill group asks about the turn it works for

https:
  # …
  # Only the skill groups reach this one: the agent API.
  - name: cell
    port: 3005
    services:
      - name: IntelligenceAgentService
        basepath: /agent

# Services elsewhere: the warehouse's skill group, by its JSON-RPC address.
remotes:
  - name: ShippingService
    url: http://localhost:3010/shipping/.jsonrpc
  - name: IntelligenceSkillsService
    url: http://localhost:3010/skills/.jsonrpc

# highlight-start
# The turns of tools elsewhere: signed with the desk's private key, and where the agent API is.
turns:
  signingKey: ${{ TURNS_SIGNING_KEY }}
  callback: http://localhost:3005/agent/.jsonrpc
# highlight-end

chatbots:
  - name: team
    # …
    skills:
      # … order-desk, tasks
      # highlight-start
      # From the warehouse's skill group: described by the group, its tools run there.
      - skill: shipping
        when: { roles: [support] }
    # Where skills come from besides this process: the group, asked again once a minute.
    skillSources:
      - service: IntelligenceSkillsService
        prefer: remote
        refreshSeconds: 60
      # highlight-end
```

- **`remotes`** is the platform's: where a service that isn't in this process is. The skills come from the group's
  `IntelligenceSkillsService`, its tools from its `ShippingService`.
- **`skillSources`** asks the group for its skills before a turn, when the last look is older than `refreshSeconds`.
  A new version of the skill is offered from the next look on; a skill the group no longer describes is gone. A
  group that doesn't answer keeps what it gave last.
- **The condition stays the agent's.** The group describes the skill; whether Mia gets it is `when: { roles: [support] }`
  in the desk's YAML, decided as for any skill.
- **`turns.signingKey`** signs the envelopes (Ed25519, or ML-DSA with `crypto.signatures: require`); `callback`
  says where the group reaches the agent API of the instance that runs the turn.

## Try it

One key pair: the private half for the desk, the public half for the group.

```sh
openssl genpkey -algorithm ed25519 -out turns.pem && openssl pkey -in turns.pem -pubout -out turns.pub.pem
TURNS_VERIFY_KEY="$(cat turns.pub.pem)" yarn group:35          # the warehouse's skill group, port 3010
TURNS_SIGNING_KEY="$(cat turns.pem)" yarn step:35              # the desk
```

The group describes its skill to anyone who asks, and refuses a tool call without a turn:

```sh
curl -s -X POST localhost:3010/skills/.jsonrpc -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"skills.describe","params":{}}'
curl -s -X POST localhost:3010/shipping/.jsonrpc -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"trackParcel","params":{"order":"A-1042"}}'
```

```json
{"jsonrpc":"2.0","id":1,"error":{"code":"UNAUTHORIZED","message":"trackParcel is called in a turn only: the call has no turn (x-intelligence-turn)","data":{"status":401}}}
```

With your own Slack app (`yarn step:35:slack`), ask the assistant in a direct message where the parcel of A-1042 is.

## Test it

The step's test runs the desk and the group in one process, as two would run: the group's server is up, the desk
reaches it by its `remotes`, and the tool is called over JSON-RPC with the envelope:

```ts title="step.test.ts"
async function runDeskAndGroup(): Promise<void> {
    await Intelligence.run({
        load: async () => {
            const desk = Configuration.parse(await readFile(`${step}/intelligence.yml`, 'utf8')).toRawJSON() as any;
            const group = Configuration.parse(await readFile(`${step}/group.yml`, 'utf8')).toRawJSON() as any;
            desk.services = [...desk.services, ...group.services];
            desk.https = [...desk.https, ...group.https];
            desk.turns = { ...desk.turns, ...group.turns };
            desk.ais = desk.ais.map((ai: any) => ({ ...ai, provider: 'scripted', connection: {} }));
            return new Configuration(desk);
        }
    });
}

test('the team gets the warehouse’s skill: described by the group, its tool run there, as the person who asked', async () => {
    // … the scripted model calls track_parcel for A-1042
    await inject('dm-parcel-1', { channel: 'DMIA', user: 'UMIA', text: 'Where is the parcel of A-1042?', ts: '100.000' });

    const answer = await answerIn('DMIA');
    assert.match(answer.text, /"carrier":"DHL".*"status":"in transit"/);
    // highlight-start
    // The tool saw Mia, with her role, in her direct message: the turn came along, signed.
    assert.deepEqual(seen, [{ subject: 'slack:UMIA', roles: ['support'], place: 'private', chatbot: 'team' }]);
    // highlight-end
});

test('outside support, the skill is not offered', async () => { /* Otto: no track_parcel */ });
test('the group describes its skills, with their versions', async () => { /* skills.describe: shipping 1.0.0 */ });
test('a call without the desk’s signed turn is refused: the envelope is the group’s authentication', async () => { /* … */ });
```

The key pair is made by the test (`generateKeyPairSync('ed25519')`) and set as `TURNS_SIGNING_KEY` and
`TURNS_VERIFY_KEY`.

## In production

- **Keys from a vault.** The private key only in the agent; the group needs only the public one. A new key pair
  means the new public key in every group: plan the change of both together.
- **Envelopes are short-lived** (`turns.lifetimeSeconds`, 300 by default) and for one service: a group can't use one
  to call another group as the person.
- **Groups that come and go.** With [discovery](https://3flows.github.io/platform-docs/docs/configuration/registries-discovery),
  `skillSources: [{ service: IntelligenceSkillsService, discover: true }]` asks every instance that registers, and
  calls a tool at the group and version its skill came from. `offer: all` offers a new skill of a group with its own
  condition, without a change of the agent's YAML; `ChatbotSkills.gate` lets the application switch one off at once.
- **Calls with an effect run once.** A tool that isn't `readOnly` gets the tool call's id as its idempotency key: a
  call that arrives twice runs once (kept in the memory of the group's process, for ten minutes).
- **Rehearse across groups.** [Chapter 30](./rehearse-before-release.md)'s cases run against the chatbot as it is,
  with the group's skills: a new release of the group is worth a rehearsal of the agent.

## What you learned

- **A skill group** is a process with skills of its own: described at runtime (`skills.describe`), offered by the
  agent by its own conditions, its tools run where the group is.
- **The turn envelope** carries who asks, where, and in which session, signed by the agent: the group checks it with
  the public key, and `turns.required` makes it the group's authentication.
- **The tool's code doesn't change**: `currentChatbotTurn()` is the same turn as in the agent's process.
- **The agent API** (`IntelligenceAgentService`) is where a group reaches the turn's files and cards.

## Reviewer's view

> The warehouse's parcel tracking, as a skill group of its own: offered to the support team by the desk, its tool run
> in the warehouse's process with the person's turn signed along.

Check the agent's conditions for the group's skills: the group describes, the agent decides. Check that the group
refuses calls without an envelope (`turns.required`), and that only the agent reaches its server and only the groups
reach the agent API. And check where the private key lives.

[Sample: step 35](https://github.com/3flows/intelligence-samples/tree/main/support-desk/steps/35-skills-in-their-own-process) · Next: [A console for the team](./a-console.md)
