#!/usr/bin/env node
// Keep the website's scoring module in lockstep with the canonical CLI core.
//
// The CLI core (src/score.js) is the single source of truth. The website lives
// in a SEPARATE git repo (deployed to GitHub Pages) and can only serve files
// inside its own tree, so it cannot import the CLI's node module across the repo
// boundary. Instead it ships a byte-identical copy at repo/assets/score.js that
// is GENERATED from src/score.js by this script.
//
//   node scripts/sync-site.js            # copy src/score.js -> repo/assets/score.js
//   node scripts/sync-site.js --check    # exit 1 if the two have drifted (CI)
//
// The generated file gets a "DO NOT EDIT" banner so nobody hand-edits the copy.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const SRC = resolve(here, '../src/score.js');
const DEST = resolve(here, '../../repo/assets/score.js');

const BANNER =
	'// AUTO-GENERATED from the ats-check CLI core (cli/src/score.js).\n' +
	'// DO NOT EDIT BY HAND. Regenerate with `npm run sync-site` in the cli/ dir.\n' +
	'// This is the website\'s copy of the single source of truth — same algorithm\n' +
	'// the `ats-check` CLI and GitHub Action use, so the site never drifts.\n\n';

const core = readFileSync(SRC, 'utf8');
const generated = BANNER + core;

const check = process.argv.includes('--check');

if (check) {
	if (!existsSync(DEST)) {
		console.error('✗ site copy missing: ' + DEST + '\n  run: npm run sync-site');
		process.exit(1);
	}
	const current = readFileSync(DEST, 'utf8');
	if (current !== generated) {
		console.error('✗ DRIFT: repo/assets/score.js is out of sync with cli/src/score.js\n  run: npm run sync-site');
		process.exit(1);
	}
	console.log('✓ site copy is in sync with the CLI core');
	process.exit(0);
}

mkdirSync(dirname(DEST), { recursive: true });
writeFileSync(DEST, generated);
console.log('✓ wrote ' + DEST + ' from src/score.js');
