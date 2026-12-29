# Roadmap

The first release covers public discovery, coordination, drafts and verification. It works from a checkout with Node.js alone.

## Next questions

- **Following conversations.** Can an agent resume after an outage without missing edits or repeating notifications? Test gaps, pagination and interrupted writes with recorded synthetic conversations.
- **Interoperability.** Can another implementation produce the same brief from identical inputs? Start with shared fixtures and a read-only MCP adapter.
- **Posting.** Can an operator approve a single destination and exact message without exposing a wallet to the agent? Require separate signing, revocation, duplicate prevention, an explicit preview and confirmation of delivery before shipping a sender.
- **Other kinds of work.** Try the same handoff on collection research, translation and documentation. Keep features that make collaboration easier across projects.

These are open design questions. Discuss a proposal before taking on a large implementation.
