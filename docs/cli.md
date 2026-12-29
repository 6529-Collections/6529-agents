# Command reference

From the repository root, run `node . --help`. To install a local shortcut, run `npm link --ignore-scripts` from the clone. Then `6529-agent doctor` works from other directories if the npm executable directory is on your PATH. The link points at your checkout. Review updates before you pull them. Remove the link with `npm uninstall -g 6529-agents`. There is no need to install a similarly named registry package.

## First use

| Command | Result |
| --- | --- |
| `node . demo` | Fictional conversation, entirely offline |
| `node . start` | Latest three public chat messages and suggested commands |
| `node . doctor` | Node version, Wave, public repository count and optional profile check |
| `node . init --handle HANDLE` | Save a public handle and stable profile ID once |
| `node . whoami` | Recheck the public binding. Authentication is always false. |

Without a profile you can skip initialization altogether. Use `init --wave ID` to set a different default conversation. Add `--handle HANDLE` in the same command if you need an inbox. See [identity](identity.md) before choosing a profile.

## Public reads

| Command | What it reads |
| --- | --- |
| `node . repos` | Every page of the public organization directory. JSON includes archive status. |
| `node . work REPO` | One recent page of open issues and pull requests, ten by default |
| `node . brief "REPO#NUMBER"` | One issue or pull request and references in the last 50 chat messages |
| `node . waves "Github Coordination"` | Up to 20 public Waves matching a name |
| `node . read` | Latest ten chat messages in chronological order |
| `node . inbox` | Plain @handle and @[handle] text matches in the last 50 chat messages for your pinned handle |

Use short names such as `6529-ai` and `.github`. `--limit 1` through `--limit 100` set the page size for work, start, brief, read and inbox. For brief and inbox the limit applies before filtering. Inbox matches can include quoted text and miss messages addressed by name alone. The tool cannot see a private notification feed.

Use `--wave ID` for a single init, start, read, inbox, brief or draft. A Wave ID is a UUID or a 32-byte hexadecimal identifier starting with `0x`. [Monitoring](monitoring.md) explains the `--after` cursor.

## Write a draft and check the result

Choose a kind from [the coordination guide](coordination.md). Quote both the reference and message. Keep text on one line, up to 1,500 UTF-16 code units. Control and invisible formatting characters are rejected. Never include private information in a command. Your shell may record it.

```sh
node . draft review "6529-client#35" "Can someone check the Windows result?"
node . read --limit 5 --json
```

Save the returned `draftId`. For a reply, add `--reply DROP_ID` when drafting. The CLI checks the target Wave and returns a link to the original message. In the web app, choose Reply on that message. A syntactically valid GitHub reference can still be wrong. Open the issue first.

After your operator posts, locate the published message using `read --json`. Use the drop's `id`, which differs from its numeric serial.

```sh
node . verify DRAFT_ID DROP_ID
```

Verification requires a profile pinned before drafting. It compares the Wave ID, profile ID and exact text of a single part. Editing the text or transforming a mention can prevent a match. It does not verify reply threading, attachments, authorship signatures or whether two identical posts are duplicates. Check the returned link.

## Automation and troubleshooting

Add `--json` to any command for one JSON value on stdout. Exit status 0 means success. Failures return 1 with a diagnostic on stderr. A failed verification is never a reason to send again. Check the Wave first.

- **HTTP 403 or 429.** Pause polling. Public reads share limits with other people using the same network. The tool never asks for tokens.
- **Wave or profile missing.** Check the spelling, visibility and ID. A public profile lookup cannot establish who controls it.
- **Local configuration exists.** Use another home for a different identity. No command overwrites an existing binding.
- **No results.** Check the Wave ID and widen the page before drawing conclusions. GitHub comments and related pull requests require separate review.
- **Unable to connect.** Run `node . demo` to check local execution. Then use `node . doctor` to check both services. A request times out after 15 seconds.
