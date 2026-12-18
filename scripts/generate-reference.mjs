#!/usr/bin/env node
// Generates the parts of the reference that are read off a published @3flows/intelligence build, so that they
// cannot drift: the configuration keys of every section (from the .d.ts, with their doc comments), the
// validation codes, the metrics, and the gateway's error codes and configuration content (from the build).
//
//   node scripts/generate-reference.mjs [path to an installed @3flows/intelligence]
//
// Without a path: ../intelligence-samples/support-desk/node_modules/@3flows/intelligence (the samples pin the
// release the docs describe). The generated parts sit between `<!-- generated:<name>:start -->` and
// `<!-- generated:<name>:end -->` in the pages; everything around them is written by hand.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(dirname(new URL(import.meta.url).pathname), '..');
const pkg = resolve(process.argv[2] ?? join(root, '../intelligence-samples/support-desk/node_modules/@3flows/intelligence'));
if (!existsSync(join(pkg, 'package.json'))) throw new Error(`No @3flows/intelligence at ${pkg}`);
const version = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8')).version;
const require = createRequire(join(pkg, 'package.json'));
const ts = require(require.resolve('typescript', { paths: [pkg, join(pkg, '../../..')] }));
const dist = join(pkg, 'dist/src');

// ---------------------------------------------------------------- configuration keys from the .d.ts

const program = ts.createProgram([join(dist, 'index.d.ts')], { allowJs: false, skipLibCheck: true });
const checker = program.getTypeChecker();

/** A type alias or interface by name, in the declaration file of a module (`chatbots/configuration`). */
function declaration(file, name) {
    const source = program.getSourceFile(join(dist, `${file}.d.ts`));
    if (!source) throw new Error(`No ${file}.d.ts in ${dist}`);
    let found;
    ts.forEachChild(source, (node) => {
        if ((ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node)) && node.name.text === name) found = node;
    });
    if (!found) throw new Error(`No ${name} in ${file}.d.ts`);
    return found;
}

const doc = (symbol) =>
    ts
        .displayPartsToString(symbol.getDocumentationComment(checker))
        .replace(/\s*\n\s*/g, ' ')
        .replace(/\|/g, '\\|')
        .trim();

const short = (text) => (text.length > 90 ? `${text.slice(0, 87)}…` : text);

/** The named object types a type refers to, to be described in tables of their own. */
function namedObjects(type) {
    const found = [];
    const visited = new Set();
    const visit = (t) => {
        if (visited.has(t)) return;
        visited.add(t);
        if (t.isUnion()) return t.types.forEach(visit);
        if (checker.isArrayType(t)) return checker.getTypeArguments(t).forEach(visit);
        // A record of them (`Record<string, ThingsAccess>`): its values.
        if (t.flags & ts.TypeFlags.Object && !t.getProperties().length)
            for (const info of checker.getIndexInfosOfType(t)) visit(info.type);
        const alias = t.aliasSymbol?.name;
        const symbol = t.getSymbol();
        const name = alias ?? (symbol && symbol.flags & ts.SymbolFlags.Interface ? symbol.name : undefined);
        const declared = (t.aliasSymbol ?? symbol)?.declarations?.[0]?.getSourceFile().fileName ?? '';
        if (name && declared.startsWith(dist) && t.getProperties().length && /Configuration|Part|Access|Link|Reference$/.test(name))
            found.push({ name, type: t });
    };
    visit(type);
    return found;
}

function table(title, type) {
    const rows = [];
    const nested = [];
    for (const property of checker.getPropertiesOfType(type)) {
        const declarationNode = property.valueDeclaration ?? property.declarations?.[0];
        const propertyType = checker.getTypeOfSymbolAtLocation(property, declarationNode);
        const optional = Boolean(property.flags & ts.SymbolFlags.Optional);
        const typeText = checker
            .typeToString(propertyType, undefined, ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope)
            .replace(/ \| undefined$/, '')
            .replace(/\|/g, '\\|');
        rows.push(`| \`${property.name}\` | ${optional ? '' : 'yes'} | \`${short(typeText)}\` | ${doc(property)} |`);
        nested.push(...namedObjects(propertyType));
    }
    return {
        text: [`#### \`${title}\``, '', '| Key | Required | Type | Meaning |', '|---|---|---|---|', ...rows, ''].join('\n'),
        nested
    };
}

/** The tables of a root type and of the named object types it refers to, each once. */
function tables(file, name) {
    const node = declaration(file, name);
    const seen = new Set();
    const out = [];
    const queue = [{ name, type: checker.getTypeAtLocation(node) }];
    while (queue.length) {
        const next = queue.shift();
        if (seen.has(next.name)) continue;
        seen.add(next.name);
        const { text, nested } = table(next.name, next.type);
        out.push(text);
        queue.push(...nested);
    }
    return out.join('\n');
}

// ---------------------------------------------------------------- codes, metrics, gateway

function validationCodes() {
    const source = readFileSync(join(dist, 'kernel/validation.js'), 'utf8');
    const codes = new Map();
    for (const match of source.matchAll(/\b(warning|error)\(\s*'([a-z0-9-]+)'\s*,\s*(`[^`]*`|'[^']*')/g)) {
        const [, level, code, message] = match;
        const text = message
            .slice(1, -1)
            .replace(/\$\{[^}]*\}/g, '…')
            .replace(/\s*\n\s*/g, ' ')
            .replace(/\|/g, '\\|');
        const entry = codes.get(code) ?? { levels: new Set(), messages: new Set() };
        entry.levels.add(level);
        entry.messages.add(text);
        codes.set(code, entry);
    }
    const rows = [...codes.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([code, { levels, messages }]) => `| \`${code}\` | ${[...levels].join(', ')} | ${[...messages].join('<br/>')} |`);
    return ['| Code | Level | Message (… is filled in) |', '|---|---|---|', ...rows].join('\n');
}

function metrics() {
    const source = readFileSync(join(dist, 'metrics/prometheus.js'), 'utf8');
    const rows = [];
    for (const match of source.matchAll(/new (Counter|Histogram|Gauge)\(\{\s*name:\s*'([^']+)',\s*help:\s*'([^']+)',\s*labelNames:\s*\[([^\]]*)\]/g)) {
        const [, kind, name, help, labels] = match;
        const labelList = labels
            .split(',')
            .map((label) => label.trim().replace(/'/g, ''))
            .filter(Boolean)
            .map((label) => `\`${label}\``)
            .join(', ');
        rows.push(`| \`${name}\` | ${kind.toLowerCase()} | ${labelList} | ${help.replace(/\|/g, '\\|')} |`);
    }
    return ['| Metric | Kind | Labels | What it counts |', '|---|---|---|---|', ...rows].join('\n');
}

async function gateway() {
    const protocol = await import(pathToFileURL(join(dist, 'gateway/protocol.js')).href);
    const configuration = await import(pathToFileURL(join(dist, 'gateway/configuration.js')).href);
    const platform = await import(pathToFileURL(require.resolve('@3flows/platform')).href);
    const codes = Object.values(protocol.GatewayErrorCode)
        .map((code) => `| \`${code}\` | ${protocol.GatewayErrorStatus[code]} |`)
        .join('\n');
    const schema = platform.t.toJSONSchema(configuration.GatewayContentSchema, { reused: 'inline' });
    return {
        errors: ['| Code | Status |', '|---|---|', codes].join('\n'),
        content: ['```json', JSON.stringify(schema, null, 2), '```'].join('\n')
    };
}

// ---------------------------------------------------------------- writing into the pages

function fill(page, name, content) {
    const path = join(root, 'docs', page);
    const text = readFileSync(path, 'utf8');
    const start = `<!-- generated:${name}:start -->`;
    const end = `<!-- generated:${name}:end -->`;
    const at = text.indexOf(start);
    const until = text.indexOf(end);
    if (at < 0 || until < 0) throw new Error(`${page} has no ${start} … ${end}`);
    const note = `_Generated from \`@3flows/intelligence@${version}\` by \`scripts/generate-reference.mjs\`._`;
    writeFileSync(path, `${text.slice(0, at + start.length)}\n\n${note}\n\n${content}\n\n${text.slice(until)}`);
}

const sections = [
    ['configuration/ais.md', 'keys', [['ais/configuration', 'AIConfiguration']]],
    ['configuration/prompts.md', 'keys', [['prompts/configuration', 'PromptConfiguration']]],
    ['configuration/chatbots.md', 'keys', [['chatbots/configuration', 'ChatbotConfiguration']]],
    ['configuration/skills-and-agents.md', 'keys', [['skills/configuration', 'SkillConfiguration'], ['agents/configuration', 'AgentConfiguration']]],
    ['configuration/things.md', 'keys', [['things/configuration', 'ThingsConfiguration']]],
    ['configuration/turns.md', 'keys', [['chatbots/remote/envelope', 'TurnsConfiguration']]],
    ['configuration/gateways.md', 'keys', [['gateway/configuration', 'GatewayConfiguration']]],
    ['configuration/tracers.md', 'keys', [['observability/configuration', 'Configuration']]]
];
for (const [page, name, roots] of sections) fill(page, name, roots.map(([file, type]) => tables(file, type)).join('\n'));
fill('reference/validation.md', 'codes', validationCodes());
fill('reference/metrics.md', 'metrics', metrics());
const generated = await gateway();
fill('reference/errors.md', 'gateway', generated.errors);
fill('configuration/gateways.md', 'content', generated.content);
console.log(`reference generated from @3flows/intelligence@${version}`);
