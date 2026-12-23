---
title: turns
---

# `turns`

A chatbot turn can call tools in other processes (skill groups, skill images). The call carries an **envelope**:
who the turn is for, in which session and channel, signed by the agent. The `turns` section holds the keys and
says who may use the agent's API.

```yaml
turns:
  signingKey: $vault://agent/turn-signing-key   # Ed25519 or ML-DSA (post-quantum)
  callback: https://agent.cell.internal/.jsonrpc
  lifetimeSeconds: 300
  allow: [platform://workloads/skill-documents]

# in a skill group's process
turns:
  verifyKey: $vault://agent/turn-verify-key
  required: true
```

- Without keys, a process makes a pair of its own: enough where the agent and its skills are one process. The pair
  is ML-DSA-65 where `crypto.signatures` prefers or requires post-quantum signatures, Ed25519 otherwise.
- `crypto.signatures: require` takes ML-DSA keys only.

<!-- generated:keys:start -->

_Generated from `@3flows/intelligence@0.10.0` by `scripts/generate-reference.mjs`._

#### `TurnsConfiguration`

| Key | Required | Type | Meaning |
|---|---|---|---|
| `signingKey` |  | `string` | The agent's private key (PEM): it signs the envelopes. Ed25519 (EdDSA), or ML-DSA (post-quantum, ML-DSA-44/65/87); `crypto.signatures: require` takes ML-DSA only. |
| `verifyKey` |  | `string` | The public key a skill group checks envelopes with (PEM). Derived from the signing key where that is there. |
| `callback` |  | `string` | Where the agent API of this instance is: the JSON-RPC address of `IntelligenceAgentService`. |
| `issuer` |  | `string` | Who the agent is, as an envelope names its issuer. Defaults to the application's name. |
| `lifetimeSeconds` |  | `number` | How long an envelope is valid, in seconds. Defaults to 300. |
| `required` |  | `boolean` | A skill group: its tools take calls over HTTP only with a valid envelope, and refuse the others (`UNAUTHORIZED`). Calls within the process are not affected. |
| `allow` |  | `string[]` | The services (their workload identities) that may ask the agent to speak or about a session; `*`: any. |


<!-- generated:keys:end -->
