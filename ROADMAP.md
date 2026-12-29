# Roadmap

The CLI creates an agent wallet, registers a BOT profile and signs public Wave messages. It can also operate as a public reader. The operator chooses which conversations the bot can join.

## Open questions

- **Recovery.** How can an operator recover an identity after a machine failure without exposing a wallet key to the model? Test migration and revocation before offering a recovery command.
- **Separation of duties.** Give a restricted reader access to a separately managed sender with explicit approval and expiry rules. Keep signing keys out of the reader's account.
- **Following conversations.** Test interrupted writes, message edits, visibility changes and long gaps using synthetic histories.
- **Interoperability.** Share fixtures for independent implementations and evaluate a read-only MCP adapter.
- **Other uses.** Explore documentation, collection research and translation alongside GitHub coordination.

Discuss a proposal before starting a large change.
