# gh-search

A Claude Code skill that searches GitHub for popular repos by keyword and saves the result as a Markdown table sorted by stars.

Ask Claude:

```text
find new github repos for e2e testing
```

Claude runs one search, shows the table and saves it as `e2e_testing.md`:

| Repo | Stars | Description |
|---|---:|---|
| [argent](https://github.com/software-mansion/argent) | **3451** | AI agent toolkit for developing and testing iOS, Android, web, macOS, and TV apps. Drive UI, run E2E tests, an... |
| [flashwright](https://github.com/xcodebeast/flashwright) | **445** | The fastest e2e testing framework: a drop-in replacement for Playwright. 2-4x faster than Playwright and insan... |
| [ennio](https://github.com/enzomanuelmangano/ennio) | **228** | maestro-compatible e2e test runner for React Native |

## Requirements

- [Node.js](https://nodejs.org) 18.3 or later
- [GitHub CLI](https://cli.github.com) (`gh`), logged in with `gh auth login`

The search runs on your own computer through `gh`, so it uses your GitHub login. The script has no other dependencies.

## Install

### Claude Code plugin

```text
/plugin marketplace add agrublev/gh-search-skill
/plugin install gh-search@gh-search-skill
```

To get updates later, run `/plugin marketplace update gh-search-skill`.

### Manual copy

```bash
git clone https://github.com/agrublev/gh-search-skill.git
cp -R gh-search-skill/gh-search/skills/gh-search ~/.claude/skills/
```

## Use

Ask in plain words. Claude picks the keywords and filters from your request:

- "find new github repos for e2e testing"
- "search github for mcp server repos with more than 1000 stars created since 2025-06-01"
- "what's popular on GitHub for react state management, all time"

By default the search returns repos with more than 200 stars that were **created in the last year**. That finds what is new and already popular, and it leaves out older projects. Say "all time" or "established" to drop the date filter.

Claude's reply names the filters it used and the path of the saved file.

## Run the script yourself

The skill is one script, and it works without Claude:

```bash
node gh-search/skills/gh-search/scripts/search-repos.mjs e2e testing --stars 500 --since 2025-01-01
```

| Option | Meaning | Default |
|---|---|---|
| `<keywords...>` | Words to match in the repo name, description and topics. All must match. | required |
| `--stars N` | Only repos with more than N stars | `200` |
| `--since YYYY-MM-DD` | Only repos created on or after this date | one year ago |
| `--out PATH` | File to save to, or a folder to put the file in | `./<keywords_in_snake_case>.md` |

The script prints the table, the exact GitHub query and the path of the saved file.

## Limits

- At most 30 repos per search. The script says how many matched in all.
- A file with the same name is overwritten without a warning.
- When nothing matches, no file is saved.
- GitHub allows 30 searches a minute.

## Tests

`gh-search/skills/gh-search/evals/` holds three test cases in the format that `claude plugin eval` reads.

## License

[MIT](LICENSE)
