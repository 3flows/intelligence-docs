# 3flows Intelligence Docs

Documentation site for `@3flows/intelligence`.

## Development

```bash
npm install
npm run start
```

## Versions

| URL | What | Source |
|---|---|---|
| `/docs/…` | The released version, `0.9.7` | `versioned_docs/version-0.9.7` |
| `/docs/next/…` | The next one, from the `next` builds | `docs/` |
| `/docs/0.9/…` | 0.9.0, as it was released | `versioned_docs/version-0.9` |

Write in `docs/` (it is `next`). A fix that also holds for the release goes into `versioned_docs/version-0.9.7` too.
At a release: `npx docusaurus docs:version <version>`, set `lastVersion` and the `versions` labels in
`docusaurus.config.js`, and keep the previous release as an archive (or drop it from `versions.json`).

## Generated reference

The configuration keys of every section, the validation codes, the metrics and the gateway's error codes and
configuration schema are read off a published build, between `<!-- generated:… -->` markers:

```bash
npm run reference                                  # from ../intelligence-samples/support-desk (the pinned release)
npm run reference -- path/to/@3flows/intelligence  # from another installed build
```

Everything outside the markers is written by hand. Run it after every pin change of the samples.

## Build

```bash
npm run build
```

## Deployment

The repository is configured for GitHub Pages deployment through GitHub Actions.
Update `docusaurus.config.js` if the GitHub organization, repository name, custom domain, or base URL changes.
