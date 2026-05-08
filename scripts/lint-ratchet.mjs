#!/usr/bin/env node
/**
 * ESLint warning ratchet. Runs eslint and compares the warning count to
 * .eslint-warning-baseline. Fails when the count goes UP, succeeds when it
 * goes down or stays the same. The baseline is committed to git; once a PR
 * lowers it, update the baseline file in the same commit.
 *
 * Usage:
 *   node scripts/lint-ratchet.mjs            # check
 *   node scripts/lint-ratchet.mjs --update   # rewrite baseline to current count
 *
 * Tailored for ESLint v9 flat config — no --ext flag (the config decides
 * which files to lint).
 */
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

const BASELINE_PATH = resolve(process.cwd(), '.eslint-warning-baseline');
const ESLINT_TARGET = process.env.LINT_TARGET ?? '.';
const args = process.argv.slice(2);
const updateMode = args.includes('--update');

let lintOutput;
const lintOutputPath = resolve(tmpdir(), `mesh-map-eslint-${process.pid}.json`);
try {
    execSync(
        `./node_modules/.bin/eslint ${ESLINT_TARGET} --format json --output-file "${lintOutputPath}"`,
        {
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'pipe'],
            maxBuffer: 64 * 1024 * 1024,
            shell: '/bin/bash',
        },
    );
} catch (err) {
    if (existsSync(lintOutputPath)) {
        lintOutput = readFileSync(lintOutputPath, 'utf8');
    } else {
        lintOutput = err.stdout?.toString() || '';
    }
}
if (!lintOutput && existsSync(lintOutputPath)) {
    lintOutput = readFileSync(lintOutputPath, 'utf8');
}
if (existsSync(lintOutputPath)) {
    try {
        unlinkSync(lintOutputPath);
    } catch {
        /* noop */
    }
}

let parsed;
try {
    parsed = JSON.parse(lintOutput || '[]');
} catch (err) {
    console.error('[lint-ratchet] could not parse eslint output as JSON');
    console.error(err);
    process.exit(2);
}

let current = 0;
let errors = 0;
for (const fileResult of parsed) {
    current += fileResult.warningCount || 0;
    errors += fileResult.errorCount || 0;
}

if (errors > 0) {
    console.error(`[lint-ratchet] FAIL: ${errors} eslint error(s). Errors are never allowed (only warnings ratchet).`);
    process.exit(1);
}

if (updateMode) {
    writeFileSync(BASELINE_PATH, `${current}\n`, 'utf8');
    console.log(`[lint-ratchet] baseline updated to ${current}`);
    process.exit(0);
}

if (!existsSync(BASELINE_PATH)) {
    writeFileSync(BASELINE_PATH, `${current}\n`, 'utf8');
    console.log(`[lint-ratchet] baseline file missing — initialised at ${current}`);
    process.exit(0);
}

const baseline = parseInt(readFileSync(BASELINE_PATH, 'utf8').trim(), 10);
if (Number.isNaN(baseline)) {
    console.error(`[lint-ratchet] cannot parse baseline at ${BASELINE_PATH}`);
    process.exit(2);
}

if (current > baseline) {
    console.error(`[lint-ratchet] FAIL: eslint warnings increased ${baseline} -> ${current} (+${current - baseline}).`);
    console.error('Either fix the new warnings or, if intentional, run: pnpm lint:ratchet:update');
    process.exit(1);
}

if (current < baseline) {
    console.log(`[lint-ratchet] OK: eslint warnings decreased ${baseline} -> ${current} (-${baseline - current}).`);
    console.log('Lower the baseline in the same commit: pnpm lint:ratchet:update');
    process.exit(0);
}

console.log(`[lint-ratchet] OK: eslint warnings unchanged at ${current}.`);
process.exit(0);
