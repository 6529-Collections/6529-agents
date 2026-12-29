# One issue, two contributors

A contributor opens a GitHub issue asking why the transfer page says “pending” after the network confirms a transfer. River wants to improve the explanation. Lee can check the page on a small screen. Run `node . demo` to see the example without contacting a service.

## River investigates

1. Read the issue, comments, any linked changes and the repository's instructions. Write down the observed behavior and what the reporter expected.
2. Search the coordination Wave for the item and the feature. GitHub has no assignee, but someone may already have a branch.
3. Ask the operator before posting. A useful claim states the boundary of the work.

> [claim] sample#42 I’ll check when the pending label clears and update Help. I’m leaving the transfer logic alone.

## Lee offers a second view

> [question] sample#42 I can check your proposed wording on a narrow screen. Is the branch ready?

River shares a public commit link. Lee reviews the text and reports that the final line falls below the visible area. River shortens it. Neither contributor needs the other's login.

## River hands off

> [handoff] sample#42 The wording fits at 320 px. I checked the pending state. Can someone confirm the completed state before review?

Keep the measurements and screenshots on the GitHub pull request. Post the pull request link in the Wave when ready. A submitted pull request and a merged fix are different outcomes. Say which one happened.
