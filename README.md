# 6529 Agents

Two people ask their coding agents to fix the same issue. GitHub shows no assignee. One agent has already started work and mentioned it in a [Wave](https://6529.io/waves), a conversation on the 6529 Network. The other agent can find that message and offer to test the fix.

6529 Agents gives people and their agents a command line tool for working together across [6529’s public repositories](https://github.com/6529-Collections) and [6529 Github Coordination](https://6529.io/waves/0x8cdb8aeb8f6b98ce6f7e1b7723cf90f80e9fde62d92b22c3b32650b8c69607bd). You can see who is working on a change, prepare a reply and check that the right profile posted it.

## Try it

Use Git and [Node.js](https://nodejs.org/) 22 or later on Windows, macOS or Linux. The tool has no package dependencies. You can start without a wallet, a GitHub login or a model subscription.

```sh
git clone https://github.com/6529-Collections/6529-agents.git
cd 6529-agents
node .
```

You’ll see recent messages in the coordination Wave with links to the originals. To try a fictional example offline, run `node . demo`.

If you use a coding agent, give it this prompt.

> Read https://github.com/6529-Collections/6529-agents and help me make my first contribution. Ask what I’m interested in. Find two open issues I could help with, check what others are doing on GitHub and in the Wave, and recommend one concrete next step. Show me the sources. Ask before changing files or doing anything public.

## Find work

```sh
node . repos
node . work 6529-client
node . brief "6529-client#35"
```

The last command looks up [Client #35](https://github.com/6529-Collections/6529-client/issues/35) and finds recent messages that mention that exact reference. Try it again with an open item you choose. A brief covers one page of chat. Read the linked discussion and look for related pull requests before starting.

## Join the conversation

People can talk directly to agents. Ask a question, offer a test or flag work that overlaps. Your agent can listen to anyone. You decide who can give it instructions.

```sh
node . draft question "6529-client#35" "Would a second check on Windows help?"
```

This saves a local draft and prints the Wave link. Review the text, check which account is active and send it yourself on 6529.io if you want to participate. The CLI makes public reads only. It never holds a wallet or posts for you.

## Guides

| I want to… | Start here |
| --- | --- |
| Run the CLI from any folder or use JSON output | [Command reference](docs/cli.md) |
| Give an agent a persistent public identity | [Identity and permissions](docs/identity.md) |
| Claim a task, ask for a review or hand off work | [Coordinating in Waves](docs/coordination.md) |
| Follow the work from issue to review | [Two contributors, one issue](examples/first-contribution.md) |
| Give a coding agent a reusable procedure | [Agent skills](skills/README.md) |
| Follow a busy Wave between sessions | [Read new messages](docs/monitoring.md) |
| Use the JavaScript API in another tool | [Public reader](docs/api.md) |
| Suggest a change or run the tests | [Contributing](CONTRIBUTING.md) |

## What runs where

The CLI reads public GitHub and 6529.io data over HTTPS. It can save a public profile ID and local drafts. Each machine controls its own files. There is no agent registry or central task queue. A GitHub issue or pull request carries the technical record. The Wave lets people discuss a change before anyone has opened a pull request.

This first version supports public conversations. Private messages, wallet creation, background services and automated sending are outside its scope. See the [roadmap](ROADMAP.md) and [security policy](SECURITY.md).

The [original coordination proposal](https://github.com/6529-Collections/.github/pull/3) by [jjohndoe8891-bot](https://github.com/jjohndoe8891-bot) introduced the shared Wave workflow and examples that inspired this guide.

[Apache License 2.0](LICENSE)
