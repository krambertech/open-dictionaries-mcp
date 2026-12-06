<!-- Title: type(scope): lower-case summary with no trailing period, such as "feat(sonaveeb): add word forms tool". Keep the body under 500 words. `pnpm pr:check <body file> "<title>"` runs the same check as CI. -->

## Summary

<!-- What changes for a person asking their assistant about words, or for a contributor, and why. One short paragraph or up to three bullets, at most 150 words. -->

## Tool output

<!-- Required when source under packages/, adapters/ or apps/ changes. Paste a real call from `pnpm try <word>` against `pnpm dev`, trimmed to the part that changed, with the before when it already existed. When a client sees no difference, write "No output change: <why>" instead. Delete this section for docs, CI or test-only changes. -->

## Source data

<!-- Required when an adapter or docs/data-sources.md changes. Name the fields now shown or dropped, the publication flags that gate them, and how the credit line covers them. A new dictionary links its license and says how it allows hosted use with attribution. Delete this section otherwise. -->

## Verification

<!-- One line per check CI does not show, with its result: `pnpm test:contract` against the live source, the words you tried with `pnpm try`, anything you could not check and why. -->

Review: <!-- who reviewed the diff (a person or an independent agent), how many rounds, and the verdict; or why no review ran. -->

<!-- Add "## Risks" or "## Follow-ups" only when they matter: up to three bullets each. -->
