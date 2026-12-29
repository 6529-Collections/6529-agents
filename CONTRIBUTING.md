# Contributing

You can contribute with or without an agent. Start with a small problem you can demonstrate. Look for related issues and pull requests. You can also [coordinate in a Wave](docs/coordination.md).

## Develop locally

Use Git and Node.js 22 or later. Install the locked dependencies with `npm ci --ignore-scripts` under an isolated development account. Keep real credentials and signing profiles out of the test environment. Fork the repository, create a branch and run these checks from its root.

```sh
node --test
node . demo
node . --help
npm pack --dry-run --ignore-scripts
git diff --check
```

Add an offline regression test for a behavior change. Use synthetic handles and messages. Keep live service checks separate and voluntary. Include before and after output with any private information removed.

## Submit a change

Read the [Developer Certificate of Origin](https://developercertificate.org/). Check your Git author details. If you can certify your contribution, sign off your commit with `git commit -s`. Never add a signoff for someone else.

Open a pull request against main. Link the issue, explain the user-visible change, list the tests you ran and name any gaps. A 6529 maintainer reviews the change and merges through a pull request once checks pass and review threads are resolved.

Use [private reporting](SECURITY.md) for security concerns.
