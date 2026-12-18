---
title: Migrating from 0.9 to 0.9.7
---

# Migrating from 0.9 to 0.9.7

This guide moves an application from `@3flows/intelligence@0.9.0` to `0.9.7`. What's new is in
[What's new in 0.9.7](./whats-new-0.9.7.md). Most applications change their pins and nothing else.

## 1. Pin both packages

```json
"@3flows/intelligence": "0.9.7",
"@3flows/platform": "0.9.6"
```

Intelligence names the exact Platform it needs. Check after the install that there is exactly one:

```sh
find node_modules -path '*@3flows/platform/package.json' | xargs grep -H '"version"'
```

Platform has a [migration guide](https://3flows.github.io/platform-docs/docs/release/migration-0.9-to-0.9.6) of its own for 0.9 to 0.9.6; read it for what your services use of Platform.

## 2. Cedar policies need their engine

An application with `policies[].type: cedar` (an AI gateway's, for example) installs `@cedar-policy/cedar-wasm`,
a peer dependency of Platform:

```sh
yarn add @cedar-policy/cedar-wasm
```

## 3. Read error codes from `code`

An HTTP route that fails with a `PlatformError` answers with a problem (RFC 9457) whose `code` is the error's
code, and whose `title` is now the reason phrase of the status (`Forbidden`), no longer the code. A client that
read the code from `title` reads `code`. Invalid input also carries `errors` (paths and messages).

## 4. Skill instructions come with every turn

A chatbot's skills (`chatbots[].skills`) are in effect, for every chatbot type, and their instructions come with
each turn instead of being stored in a session's prompt when it starts: a skill switched on later reaches running
sessions. A chatbot that listed skills before 0.9.7 now gives their tools to the model: check the skills you list.

## 5. Nothing else is renamed

The fluent API, the `ais`, `prompts`, `chatbots`, `skills` and `agents` sections and the HTTP routes of 0.9.0 work as
they did. New sections (`gateways`, `things`, `turns`) are only needed where you use what they configure.

## Check

- `yarn build` and your offline tests.
- The startup validation: new warnings name configuration that now means something (see
  [Validation codes](../reference/validation.md)).
