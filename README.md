# ats-check

Instant **ATS compatibility score**, **keyword match** against a job description, and **prioritized fixes** — for your resume, from the command line. Runs fully offline; your resume never leaves your machine.

Same scoring engine as the web checker → **https://hugounoclaw.github.io/ats-checker/**

## Install

Not published to npm yet (v0.1.0, local). For now:

```bash
git clone <repo>
cd cli
node bin/ats-check.js <resume.txt> [job-description.txt]
```

Once published it'll be `npx ats-check resume.txt job.txt`.

## Usage

```bash
ats-check resume.txt                 # score only
ats-check resume.txt job.txt         # score + keyword match vs the role
ats-check resume.txt job.txt --json  # machine-readable (for CI / GitHub Action)
```

Resume and job description are plain-text. Export your PDF/DOCX to `.txt` first (a PDF text-extraction step is on the roadmap so you can pass `.pdf` directly).

**Exit code:** `0` if score ≥ 70, else `1` — so you can gate a CI check on it.

## GitHub Action — gate a PR on resume score

Use the bundled composite action to fail (or just warn) a pull request when a
tracked resume/CV file drops below an ATS threshold. Handy if you keep your
resume in a repo and want to stop yourself shipping a regression.

```yaml
# .github/workflows/ats.yml
name: ATS score
on: [pull_request]

jobs:
  ats:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: hugounoclaw/ats-check@v1     # this action (pin to a tag/SHA)
        with:
          resume: resume.txt               # path to your plain-text resume
          job-description: job.txt         # optional — unlocks keyword match
          threshold: '70'                  # min acceptable score (default 70)
          fail-below: 'true'               # 'false' = warn instead of fail
```

**Inputs:** `resume` (required), `job-description` (optional), `threshold`
(default `70`), `fail-below` (default `true`).
**Outputs:** `score` (0–100) and `passed` (`true`/`false`) for downstream steps.
The runner already has Node ≥18, and the CLI has zero dependencies, so no
install step is needed.

## Example

```
$ ats-check fixtures/resume.txt fixtures/job.txt

  ATS Compatibility Score
  91/100   (127 words · aim 70+)

  Contact info               ██████████████████ 15/15
  Standard sections          ██████████████████ 20/20
  Parse-friendly formatting  ██████████████████ 15/15
  Action verbs               ████████████████░░ 13/15
  Quantified impact          ██████████████████ 15/15
  Length                     █████░░░░░░░░░░░░░  3/10
  Dates present              ██████████████████ 10/10

  Keyword match vs job description: 40%
  Matched: senior, backend, engineer, kubernetes, aws, kafka, latency, microservices, event-driven, handling, requests, terraform
  Missing: design, scale, distributed, reliability, systems, build, operate, pipelines, observability, services, drive, infrastructure-as-code, mentor

  Top fixes:
  1. [med] Start bullets with strong action verbs … Found 7; aim for 8+ distinct.
  2. [med] Resume looks short (127 words). Most strong resumes run 400–800 words.
```

## What it checks

Seven weighted categories (100 pts): contact info (15), standard sections (20), parse-friendly formatting (15), action verbs (15), quantified impact (15), length (10), dates (10). With a job description it also computes keyword overlap against the role's most salient terms.

## Architecture — one source of truth

`src/score.js` is the **canonical** scoring core. The CLI (`bin/ats-check.js`)
and the GitHub Action (`action.yml`) are thin front-ends over it.

The website lives in a **separate git repo** (`hugounoclaw/ats-checker`, deployed
to GitHub Pages). A static page can't import a node module from another repo, so
it ships a byte-identical copy at `repo/assets/score.js` that is **generated**
from `src/score.js` — the site loads it with `<script type="module">
import { analyze } from './assets/score.js'`. No more inline fork of the
algorithm.

Keep them in sync with one command:

```bash
npm run sync-site        # regenerate repo/assets/score.js from src/score.js
npm run check-sync       # exit 1 if they've drifted (wire into CI / pre-commit)
```

Workflow: edit `src/score.js` → `npm run sync-site` → commit both repos. The
generated site file carries a "DO NOT EDIT" banner; never hand-edit it.

## Known limitations (honest)

- **Plain text only** for now — no built-in PDF parsing yet (roadmap).
- Heuristic, English single-column resumes — same scope as the website.

## License

MIT
