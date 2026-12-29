#!/usr/bin/env node
// Search GitHub repos by keyword and save a Markdown table sorted by stars.
// Flag-driven version of gh-search for agents: no prompts, no dependencies.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const PER_PAGE = 30;
const DESC_MAX = 110;
const DEFAULT_STARS = 200;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const EXIT_FAILED = 1;
const EXIT_BAD_INPUT = 2;

const USAGE = `Usage: search-repos.mjs <keywords...> [--stars N] [--since YYYY-MM-DD] [--out PATH]

  <keywords...>  words to match in repo name, description and topics (all must match)
  --stars N      only repos with more than N stars (default ${DEFAULT_STARS})
  --since DATE   only repos created on or after DATE (default: one year ago)
  --out PATH     file to save the table to, or a folder to put it in
                 (default: ./<keywords_in_snake_case>.md)`;

/** A mistake in the arguments, reported with the usage text. */
class InputError extends Error {}

/** @returns {string} date one year ago as YYYY-MM-DD */
const oneYearAgo = () => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 1);
  return d.toISOString().slice(0, 10);
};

/**
 * @param {string} v
 * @returns {boolean} true for a real calendar date written as YYYY-MM-DD
 */
const isDate = (v) => {
  if (!DATE_RE.test(v)) return false;
  const t = Date.parse(v);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === v;
};

/** @param {string} s */
const snake = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

/**
 * @param {string | undefined} out value of --out: a file, a folder, or nothing
 * @param {string} name file name to use when --out does not give one
 * @returns {string} absolute path of the file to write
 */
const outPath = (out, name) => {
  if (!out) return resolve(name);
  const isFolder = /[\\/]$/.test(out) || (existsSync(out) && statSync(out).isDirectory());
  return isFolder ? resolve(out, name) : resolve(out);
};

/**
 * @param {string[]} argv arguments after the script name
 * @returns {{help: boolean, keywords: string, stars: number, since: string, file: string}}
 */
const parseInput = (argv) => {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        stars: { type: 'string', default: String(DEFAULT_STARS) },
        since: { type: 'string', default: oneYearAgo() },
        out: { type: 'string' },
        help: { type: 'boolean', short: 'h', default: false },
      },
    });
  } catch (err) {
    throw new InputError(err.message);
  }
  const { values, positionals } = parsed;
  const keywords = positionals.join(' ').trim();
  if (values.help) return { help: true, keywords, stars: DEFAULT_STARS, since: values.since, file: '' };
  if (!keywords) throw new InputError('Enter at least one keyword');
  if (!/^\d+$/.test(values.stars)) throw new InputError(`--stars must be a whole number, got "${values.stars}"`);
  if (!isDate(values.since)) throw new InputError(`--since must be a real date as YYYY-MM-DD, got "${values.since}"`);
  const file = outPath(values.out, `${snake(keywords) || 'repos'}.md`);
  return { help: false, keywords, stars: Number(values.stars), since: values.since, file };
};

/**
 * @param {string} q GitHub search query
 * @returns {{items: Array<object>, total: number}} repos on the first page, and how many matched in all
 */
const search = (q) => {
  let out;
  try {
    out = execFileSync(
      'gh',
      ['api', '-X', 'GET', 'search/repositories', '-f', `q=${q}`, '-f', 'sort=stars', '-f', 'order=desc', '-f', `per_page=${PER_PAGE}`],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
  } catch (err) {
    if (err.code === 'ENOENT') {
      throw new Error('GitHub CLI (gh) is not installed. Install it from https://cli.github.com (macOS: brew install gh), then run: gh auth login');
    }
    throw new Error(err.stderr?.toString().trim() || err.message);
  }
  const body = JSON.parse(out);
  const items = body.items ?? [];
  return { items, total: body.total_count ?? items.length };
};

/** @param {string} s */
const shorten = (s) => (s.length > DESC_MAX ? `${s.slice(0, DESC_MAX)}...` : s);

/** @param {Array<object>} items */
const toTable = (items) => {
  const rows = items.map((r) => {
    const desc = shorten((r.description ?? '').replace(/\s+/g, ' ').trim()).replaceAll('|', '\\|');
    return `| [${r.name}](${r.html_url}) | **${r.stargazers_count}** | ${desc} |`;
  });
  return ['| Repo | Stars | Description |', '|---|---:|---|', ...rows].join('\n') + '\n';
};

const main = () => {
  const { help, keywords, stars, since, file } = parseInput(process.argv.slice(2));
  if (help) {
    console.log(USAGE);
    return;
  }
  const q = `${keywords} in:name,description,topics stars:>${stars} created:>=${since}`;
  const { items, total } = search(q);
  if (items.length === 0) {
    console.log(`No repos matched, nothing saved.\nQuery: ${q}`);
    return;
  }
  const table = toTable(items);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, table);
  process.stdout.write(table);
  console.log(`\nQuery: ${q}`);
  console.log(`Created ${file} (${items.length} of ${total} matching repos)`);
};

try {
  main();
} catch (err) {
  if (err instanceof InputError) {
    console.error(`Error: ${err.message}\n\n${USAGE}`);
    process.exit(EXIT_BAD_INPUT);
  }
  console.error(`Error: ${err.message || err}`);
  process.exit(EXIT_FAILED);
}
