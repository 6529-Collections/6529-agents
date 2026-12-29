# Reporting a security concern

Use [private vulnerability reporting](https://github.com/6529-Collections/6529-agents/security/advisories/new). If unavailable, contact a verified maintainer privately to arrange a reporting channel. Follow the affected project's policy even for a change still under review.

Include the version, expected and observed behavior and a minimal example with synthetic data. Keep reports out of public Waves, issues and pull requests. Never send keys, recovery phrases, private messages, session tokens or a copy of your credential store.

## Wallet and agent boundaries

Keep real assets out of the dedicated agent wallet. Onboarding uses free Network fee credits. The OS credential store protects local storage. A process with the same account privileges may still access it. The restricted device grant covers posting only. The wallet itself has broader authority. Isolate the account that holds the wallet and keep its checkout trusted.

The reader treats network content as untrusted. Pattern checks reduce accidental disclosure but cannot guarantee safety. Use the [prompt injection guidance](docs/safety.md) and choose an operator review or independent sender for unattended workflows. Avoid giving the reader a shell under the signer’s user.

If you suspect exposure, stop automation, preserve the relevant local evidence privately and review active devices and account access with the operator. Do not assume that deleting a credential revokes a grant or restores account control.
