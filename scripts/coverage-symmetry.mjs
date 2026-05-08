#!/usr/bin/env node
/**
 * Vue-aware coverage symmetry: walks src/ and reports `.vue` components
 * without a matching `*.test.ts` file, and `.ts` source files without a
 * matching `*.test.ts` file. Tests live under src/__tests__/ mirroring
 * the source layout (src/components/Foo.vue → src/__tests__/components/Foo.test.ts;
 * src/utils.ts → src/__tests__/utils.test.ts).
 *
 * Output is a JSON object written to .symmetry-coverage.json plus a
 * stdout summary. mesh-map has no Storybook, so componentsMissingStories
 * stays at 0 — the symmetry-ratchet still tracks it for future adoption.
 */
import { readdirSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';

const SRC = resolve(process.cwd(), 'src');
const TESTS = resolve(SRC, '__tests__');
const OUT = resolve(process.cwd(), '.symmetry-coverage.json');

const SKIP_DIRS = new Set(['__tests__', 'node_modules', 'dist', '__generated__']);
const SOURCE_RE = /\.(vue|ts)$/;
const TEST_RE = /\.test\.(ts|tsx|js|jsx)$/;
const DECLARATION_RE = /\.d\.ts$/;

function walk(dir, acc = []) {
    let entries;
    try {
        entries = readdirSync(dir);
    } catch {
        return acc;
    }
    for (const entry of entries) {
        const p = join(dir, entry);
        const st = statSync(p);
        if (st.isDirectory()) {
            if (SKIP_DIRS.has(entry)) continue;
            walk(p, acc);
        } else {
            acc.push(p);
        }
    }
    return acc;
}

const sources = walk(SRC).filter(
    (p) => SOURCE_RE.test(p) && !TEST_RE.test(p) && !DECLARATION_RE.test(p) && !p.includes('vite-env'),
);

// Build set of test stems anchored in src/ (i.e. strip the __tests__/ segment
// so src/__tests__/components/Foo.test.ts → src/components/Foo).
const tests = new Set(
    walk(TESTS)
        .filter((p) => TEST_RE.test(p))
        .map((p) => p.replace(TEST_RE, '').replace(`${TESTS}/`, `${SRC}/`)),
);

const componentsMissingStories = []; // always empty — no Storybook in mesh-map yet
const sourcesMissingTests = [];
const componentsTotal = sources.filter((p) => extname(p) === '.vue').length;

for (const src of sources) {
    const stem = src.replace(SOURCE_RE, '');
    if (!tests.has(stem)) {
        sourcesMissingTests.push(relative(process.cwd(), src));
    }
}

const report = {
    componentsTotal,
    sourcesTotal: sources.length,
    componentsMissingStoriesCount: 0,
    sourcesMissingTestsCount: sourcesMissingTests.length,
    componentsMissingStories,
    sourcesMissingTests: sourcesMissingTests.sort(),
};

writeFileSync(OUT, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(
    `[symmetry] components=${report.componentsTotal} missingStories=${report.componentsMissingStoriesCount} sources=${report.sourcesTotal} missingTests=${report.sourcesMissingTestsCount}`,
);
console.log(`[symmetry] wrote ${relative(process.cwd(), OUT)}`);
