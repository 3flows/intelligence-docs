---
title: What's next
---

# What's next

You built an AI support desk, in ten parts:

1. **Build it**: an intelligent service that reaches the model through its trigger context, with prompts as versioned configuration, on any model, tested without one.
2. **Understand it**: tickets turned into data, routed, tagged, flagged, scored and extracted, with business rules in code.
3. **Talk and act**: a chat on every ticket, with its history as the desk's own record, streamed, that looks up the customer's orders.
4. **Know things**: attachments, a help center searched by meaning, reranked, and cited.
5. **Prove it**: an evaluation set, improvements with numbers before and after, and judges for free text.
6. **Guard it**: checks before and after the model, and people for everything uncertain, whose corrections feed the evaluation.
7. **Run it**: one model per job and reasoning where it pays, work off the request path, a record of every call, and a production configuration that can't drift.
8. **Give it a role**: a chatbot for the shop's website, for signed-in visitors and for the team in Slack, tasks it does on its own, rehearsals before a release, an agent that prepares cases, and the intake as a workflow.
9. **Grow it**: a second agent that knows the rules, an action that waits for a yes, a skill from another team's process, a console that shows the assistant at work, and a batch over every ticket.
10. **Govern it**: one AI gateway for every model, a policy and budgets before every call, and a record of every call that can be trusted.

Look back at where the code grew. The calls to the model stayed short: a capability, some context, a question, a verb. What grew was `triage.ts` (the decisions, in words), `rules.ts` (what we do with them), `judges.ts` and `guardrails.ts` (the red lines), the evaluation sets (what *good* means), and YAML. That's the split this library is built around: **the model decides what the text means; your code decides what happens; evaluations say how well it works.**

## Coming next in this tutorial

These chapters are in preparation:

- **Evaluations in CI:** a nightly run against the production models, failing when a metric drops below its baseline.

## Learn more

- [Why 3flows Intelligence](../why.md)
- [Models for application developers](../concepts/models-for-developers.md)
- [Turning language into data](../concepts/language-into-data.md)
- [Owning an AI feature](../concepts/responsibility.md)
- [Fluent API reference](../api/overview.md)
- [Configuration reference](../configuration/overview.md)
- What's new in [0.9.8](../release/whats-new-0.9.8.md) and [0.9.7](../release/whats-new-0.9.7.md), and [Migrating from 0.9](../release/migration-0.9-to-0.9.7.md)
- [Known gaps](../guides/known-gaps.md)
