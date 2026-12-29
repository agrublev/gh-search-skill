---
name: gh-search
description: Search GitHub for popular repositories by keyword and save a Markdown table (repo link, stars, description) sorted by stars. Use whenever the user wants to find, discover, list or compare GitHub repos, libraries, tools, frameworks or projects for a topic - "find repos for X", "what's popular on GitHub for Y", "best open source libraries for Z", "what's new in W this year", "gh-search", "github search" - even if they never say "search" or name this skill. Not for searching code, issues or pull requests, and not for looking inside one repo they already named.
compatibility: Needs Node 18.3+ and the GitHub CLI (gh), logged in.
---

# gh-search

Find GitHub repos for a topic and save them as a Markdown table sorted by stars. The bundled script does the search and writes the file, so the table has the same shape every time.

## Run it

```bash
node <this-skill-folder>/scripts/search-repos.mjs <keywords...> [--stars N] [--since YYYY-MM-DD] [--out PATH]
```

Example:

```bash
node scripts/search-repos.mjs e2e testing --stars 500 --since 2025-01-01
```

It prints the table, the exact query, and the path of the saved file. One call is enough: there is no need to read the file back or to call `gh` yourself.

## Choosing the inputs

**Keywords.** GitHub matches every word against the repo name, description and topics, and all words must match. So fewer words find more: `mcp server` beats `open source mcp server tools`. Use the 1 to 3 words that name the topic and leave out filler like "best", "library" or "github". Add the language or framework as a keyword only if the user asked for it.

**`--stars`** (default 200) means *more than* N stars. Use the user's number when they give one.

**`--since`** (default: one year ago) filters on the date the repo was **created**, not on its last update. The default therefore finds what is *new* and already popular. That is the tool's main use, but it hides every older project: with the default, a search for React state management misses zustand and mobx.

- User wants new, recent, trending, "this year": keep the default, or use the date they gave.
- User wants the best, most popular, established or "all time": pass `--since 2008-01-01` (before GitHub opened), so nothing is cut by age.
- Unclear: keep the default, and offer the all-time search in the reply.

**`--out`.** By default the file is saved in the current folder under the keywords in snake case (`e2e testing` becomes `e2e_testing.md`). Pass `--out` when the user names a file or a folder; for a folder (an existing one, or a path that ends in `/`), the file keeps its snake case name inside it. A file of the same name is overwritten without a warning, so before the run check that the name does not belong to a file from an earlier, different search that the user may want to keep.

## The reply

Keep it short, in this order:

1. The table, as the script printed it. Do not re-sort, trim or reword rows.
2. One line with the filters used and the saved file's path, for example: `More than 200 stars, created since 2025-12-29. Saved to e2e_testing.md.` The user cannot see the flags, and "created since" explains why a famous older repo may be absent.
3. Only if useful, one line that offers the obvious next search (all-time, a lower star count, or other keywords).

The table holds at most 30 repos. The script's last line says how many matched in all (`30 of 176 matching repos`). When there are more, say so, and raise `--stars` or add a keyword if the user wants a tighter list.

## Few or no results

When nothing matches, the script saves no file and says so. Loosen one filter at a time and run again: fewer keywords first, then an earlier `--since`, then a lower `--stars`. Tell the user which filter you changed, since it changes what the list means.

## Errors

- `gh` is not installed, or not logged in: the script says so. Pass the fix on to the user (`brew install gh`, then `gh auth login`). Do not fall back to web search, because those results would not be filtered or sorted the same way.
- Rate limit (GitHub allows 30 searches a minute): wait a minute and run again.
- A bad `--stars` or `--since` value: the script prints what was wrong and the usage text.
