#!/usr/bin/env node
// ats-check — CLI front-end over the shared scoring core (src/score.js).
// Usage: ats-check <resume-file> [job-description-file] [--json]
import { readFileSync } from 'node:fs';
import { analyze } from '../src/score.js';

const C = {
	reset: '\x1b[0m', bold: '\x1b[1m', dim: '\x1b[2m',
	green: '\x1b[32m', yellow: '\x1b[33m', red: '\x1b[31m', cyan: '\x1b[36m',
};
const useColor = process.stdout.isTTY;
const c = (code, s) => (useColor ? code + s + C.reset : s);

function usage(exit) {
	console.log(`ats-check — instant ATS resume score (offline, private)

Usage:
  ats-check <resume.txt> [job-description.txt] [--json]

Arguments:
  resume.txt            Plain-text resume (export your PDF/DOCX to .txt first)
  job-description.txt   Optional. Unlocks keyword match against the role.

Options:
  --json                Emit raw JSON (for CI / GitHub Action use)
  -h, --help            Show this help

Score: aim for 70+. 80+ is excellent.`);
	process.exit(exit);
}

const args = process.argv.slice(2);
if (args.includes('-h') || args.includes('--help') || args.length === 0) usage(0);

const asJson = args.includes('--json');
const files = args.filter(a => !a.startsWith('--'));
const [resumePath, jdPath] = files;

let resume, jd;
try {
	resume = readFileSync(resumePath, 'utf8');
} catch {
	console.error(c(C.red, `Error: cannot read resume file "${resumePath}"`));
	process.exit(2);
}
if (jdPath) {
	try { jd = readFileSync(jdPath, 'utf8'); }
	catch { console.error(c(C.red, `Error: cannot read job-description file "${jdPath}"`)); process.exit(2); }
}

const result = analyze(resume, jd);

if (asJson) {
	console.log(JSON.stringify(result, null, 2));
	process.exit(result.total >= 70 ? 0 : 1);
}

// ---- pretty print ----
const scoreColor = result.total >= 80 ? C.green : result.total >= 70 ? C.cyan : result.total >= 50 ? C.yellow : C.red;
const bar = (s, m) => {
	const w = 18, filled = Math.round((s / m) * w);
	return '█'.repeat(filled) + c(C.dim, '░'.repeat(w - filled));
};

console.log('');
console.log(c(C.bold, '  ATS Compatibility Score'));
console.log('  ' + c(scoreColor, c(C.bold, `${result.total}/100`)) + c(C.dim, `   (${result.wc} words · aim 70+)`));
console.log('');

for (const cat of result.cats) {
	const line = `  ${cat.key.padEnd(26)} ${bar(cat.score, cat.max)} ${String(cat.score).padStart(2)}/${cat.max}`;
	console.log(line);
}

if (result.kw) {
	console.log('');
	console.log(c(C.bold, `  Keyword match vs job description: `) + c(result.kw.pct >= 60 ? C.green : C.yellow, `${result.kw.pct}%`));
	console.log('  ' + c(C.green, 'Matched: ') + (result.kw.hit.join(', ') || c(C.dim, '(none)')));
	console.log('  ' + c(C.red, 'Missing: ') + (result.kw.miss.join(', ') || c(C.dim, '(none)')));
}

// top fixes — flatten tips, hi-priority first
const order = { hi: 0, me: 1, lo: 2 };
const fixes = result.cats.flatMap(cat => cat.tips.map(t => ({ ...t, cat: cat.key })))
	.sort((a, b) => (order[a.p] ?? 3) - (order[b.p] ?? 3));
if (fixes.length) {
	console.log('');
	console.log(c(C.bold, '  Top fixes:'));
	fixes.slice(0, 6).forEach((f, i) => {
		const tag = f.p === 'hi' ? c(C.red, '[high]') : f.p === 'me' ? c(C.yellow, '[med]') : c(C.dim, '[low]');
		console.log(`  ${i + 1}. ${tag} ${f.t}`);
	});
} else {
	console.log('\n  ' + c(C.green, 'No major issues flagged. Nice.'));
}
console.log('');
console.log(c(C.dim, '  Full checker + guides: https://hugounoclaw.github.io/ats-checker/'));
console.log('');

process.exit(result.total >= 70 ? 0 : 1);
