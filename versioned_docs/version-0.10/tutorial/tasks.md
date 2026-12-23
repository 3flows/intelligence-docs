---
title: 29. Tasks
---

# 29. Tasks

**Where we are:** the support team asks the assistant in Slack: the help center for everyone, orders for the support
team in a direct message.

**What we want:** Mia writes *"Which delivery tickets still wait for a shipment?"*, gets *"On it"* at once, sees how
far it is, and gets the answer in the same direct message a few minutes later, while she works on something else.

## The obvious way

Give the assistant `list_tickets` next to `look_up_order` and let one turn do it: list the delivery tickets, look up
each order, and answer.

## Where it breaks

- **One turn, one wait.** Forty tickets are forty-one tool calls. Mia's message gets no answer until the last one
  returns, Slack shows nothing in between, and a turn has a timeout and a limit of tool rounds that a long list
  exceeds.
- **Nothing to look at.** Is it still working, or stuck? Mia can't ask: the conversation is busy with the turn.
- **Code for a queue, again**: a job record, a worker, progress, a way to stop it, and a message when it's done, for
  every kind of long work.

## The concept: tasks

A **task** is work the chatbot does on its own, for the person of a conversation. A turn starts one with the tool
`start_task`; the turn answers at once, and the task runs in a session of its own:

- **As the same person, in the same place.** A task's turns have the principal, the place and the channel of the turn
  that started it. Conditions on skills hold as they did there: the task gets what Mia gets in her direct message, and
  nothing more.
- **It reports.** `report_progress` says the step and how many of how many; in Slack that's a card that changes in
  place. Its status is `running`, `waiting` (for the person's answer), `paused`, `done`, `failed` or `stopped`.
- **It reports back.** When it's done, the chatbot says the result in the conversation it was started from.
- **It only reads**, unless `tasks.act: true`; then a tool that changes something is shown to the person to confirm,
  and the task waits.
- **The conversation stays free.** While a task runs, Mia can ask *"how far are you?"* (`task_status`), *"stop that"*
  (`stop_task`), or answer what a waiting task asks (`answer_task`).

### The skill, for whom and where

Tasks are a skill, `tasks`, from the service `IntelligenceChatbotTasksService`. The team's chatbot offers it with the
same condition as the orders:

```yaml title="intelligence.yml"
services:
  # …
  # highlight-next-line
  - name: IntelligenceChatbotTasksService   # start_task, task_status, …: the skill `tasks`

chatbots:
  - name: team
    # …
    skills:
      - skill: order-desk
        when: { roles: [support], place: private }
      # highlight-start
      # Work it does on its own, for the same people in the same places: a task's turns are theirs.
      - skill: tasks
        when: { roles: [support], place: private }
    tasks:
      maxOpen: 2              # tasks of one person at once
      maxToolRounds: 30       # tool rounds of one turn of a task
      timeoutMs: 300000       # five minutes for one turn of a task
      # highlight-end
```

The task needs one more tool, the tickets, with the same check as `look_up_order`:

```ts title="team.ts"
/** Whether the turn is for the support team, where nobody reads along. A task's turns are those of whoever started it. */
const forTheTeam = () => {
    const turn = currentChatbotTurn();
    return Boolean(turn?.principal?.roles.includes('support') && turn.place === 'private');
};

tool('listTickets')
    .describe('List the support tickets, optionally only those about a topic: …')
    .input(t.object({ topic: Topic.optional().describe('Only tickets about this topic') }))
    .output(t.array(TicketLine))
    .reads()
    .tool({ name: 'list_tickets', tags: ['team'] })
    .do(async ({ topic }, { context }) => {
        // highlight-next-line
        if (!forTheTeam()) return [];
        const tickets = await context.doc().collection('tickets').find({}).limit(0).all<StoredTicket>();
        return tickets
            .filter((ticket) => !topic || ticket.triage?.topics.includes(topic))
            .map((ticket) => ({ id: ticket.id, email: ticket.email, subject: ticket.subject, status: ticket.status,
                orderNumber: ticket.triage?.orderNumber ?? null, summary: ticket.triage?.summary ?? null }));
    })
```

`TicketLine` is what a follow-up needs: id, email, subject, status, order number, summary. Not the ticket's body:
what a tool returns goes to the model, and the less personal data in a prompt, the better.

### When to start one

The model decides, from the tool's description and a line in the prompt:

```yaml title="intelligence.yml"
  - name: team.assistant
    version: v2
    template: |
      …
      # highlight-next-line
      - Work that needs many lookups (going through tickets, checking orders one by one) is a task: start it, say in one sentence that you will report back, and don't wait for it.
```

`start_task` takes a title and the task, *"completely, as you would hand it to a colleague"*: the task doesn't see the
conversation. That's on purpose. It works from what it was given, and its record says what that was.

## Try it

```sh
yarn build && node --test dist/steps/29-tasks/step.test.js
```

With your own Slack app, as in [chapter 28](./in-slack-and-by-voice.md) (`yarn step:29:slack`), and a few tickets
created with `createTicket`: write the app *"Which delivery tickets still wait for a shipment?"* in a
direct message. A card appears and changes as the task goes; then the answer arrives, naming you.

## Test it

The scripted model plays both: the conversation, which starts the task and later says the result, and the task's
turns, which report, list and look up:

```ts title="step.test.ts"
ScriptedAI.reset((request) => {
    if (!inTask(request)) {
        // The conversation: start the task, say so, and later say the result.
        if (now(request).includes('is done')) return 'Done: one customer still waits, Grace (A-1043, processing).';
        if (answered(request, 'call-start')) return 'On it. I\'ll report back here.';
        return { text: '', toolCalls: [call('call-start', 'start_task', { title: 'Deliveries', task: 'Go through the delivery tickets …' })] };
    }
    // The task's own turn: report, list the tickets, look up their orders, conclude.
    if (answered(request, 'call-orders')) return 'A-1043 (grace@example.com) is still processing; …';
    if (answered(request, 'call-list')) return { text: '', toolCalls: [call('call-orders', 'look_up_order', { number: 'A-1043' }), /* … */] };
    return { text: '', toolCalls: [
        call('call-progress', 'report_progress', { step: 'Checking orders', done: 0, total: 3, unit: 'tickets' }),
        call('call-list', 'list_tickets', { topic: 'delivery' })
    ] };
});

await inject('dm-task-1', 'message.created', { type: 'message', channel: 'DMIA', channel_type: 'im', user: 'UMIA', text: 'Which delivery tickets still wait for a shipment?', ts: '500.000' });

// Answered at once, the task finishes on its own, and the result is said where it was asked.
const [task] = await eventually(async () => { /* every task done */ }, 10000);
assert.match(task.result!.text, /A-1043 .* still processing/);
assert.deepEqual(task.progress, { done: 0, total: 3, unit: 'tickets' });
await eventually(async () => (await outbox()).messages.some((message) =>
    message.channel === 'DMIA' && message.text === '<@UMIA> Done: one customer still waits, Grace (A-1043, processing).'), 10000);

// highlight-start
// The task's turns were Mia's, in her direct message: so it had the team's tools, and no way to start a task itself.
const taskTools = toolsOf(ScriptedAI.requests.find(inTask)!);
assert.ok(taskTools?.includes('list_tickets') && taskTools.includes('look_up_order') && taskTools.includes('report_progress'));
assert.ok(!taskTools?.includes('start_task'));
// highlight-end
```

`ChatbotTasksRegistry.of('team')` lists and reads tasks from code, as an admin page would: `list({ owner })`,
`get(taskId)`. A second test checks that a mention in a channel offers no `start_task`.

## In production

- **Tasks are records.** They live in the `IntelligenceChatbot` domain (`ChatbotTask`) with their steps and result,
  and hold what the task found: here, customers' emails. There is no call to delete them yet; put them on the same
  retention as the chatbot's sessions ([chapter 26](./a-chatbot.md)) with a job of your own.
- **Several instances.** A task runs on the instance that started it; a stop or a pause from another one is seen
  within `watchMs` (5 s). A task whose instance stopped is marked `failed` (*"Interrupted: the assistant was
  restarted"*) and can be continued (`continue_task`) from its history.
- **Limits per person.** `maxOpen` (3 by default) keeps one person from starting a hundred; `maxToolRounds` and
  `timeoutMs` bound each turn of a task.
- **Cost.** A task is model calls nobody watches. Its turns are recorded as inference runs like any other
  ([chapter 24](./see-what-it-did.md)): watch what they cost.
- **Acting.** Before `act: true`, decide which tools a task may call with a confirmation, and test that a task without
  one only reads.

## What you learned

- **A task is work a chatbot does on its own** for the person of a conversation: started by a tool, answered at once,
  reported back when done.
- **A task's turns are the person's**: same principal, place and channel. Conditions on skills hold as in the turn
  that started it; a task starts no task.
- **Progress is the task's own word** (`report_progress`), shown where the channel can (a card in Slack).
- **Tasks are a skill** (`tasks`), offered by condition like any other.

## Reviewer's view

> The support team can hand the assistant long lookups in a direct message; it works on them in the background and
> reports back.

Check what a task can reach: its tools are those of the person, where they asked, so review the conditions of the
skills, not the task. Check that no tool returns more than a follow-up needs. And decide who looks at failed tasks.

[Sample: step 29](https://github.com/3flows/intelligence-samples/tree/main/support-desk/steps/29-tasks) · Next: [Rehearse before release](./rehearse-before-release.md)
