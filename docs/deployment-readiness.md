# PR #1 — deployment-readiness report

The pre-merge V2 missing-data and mobile-overflow blockers are resolved. The code is ready for owner review and explicit rollout approval, **not authorization to merge or deploy**.

## Behavior and verification

- First-load fetch failures and no verified economic actuals: V1 and V2 show **Insufficient Macro Data**. No combined V2 score, A/B/C setup grade, or macro confidence estimate is shown.
- D1, asset, market/Fed and risk inputs remain intact. D1 factors remain visible; position size and R:R still calculate from valid risk inputs without a trade recommendation.
- Zero is still valid when supplied as a real observation. Production never fills a missing observation with zero.
- Phone forms stack; economic indicator labels sit above three aligned numeric columns. Grid tracks and controls shrink rather than relying on hiding body overflow.
- **66 Node tests passed** (the prior 59 plus two missing-data tests and five publishing-policy/artifact tests).
- **28 Chromium browser checks passed**, plus nine viewport cases: 320×568, 375×812, 390×844, 430×932, 768×1024, 820×1180, 1024×768, 1280×900, 1920×1080.
- Viewport checks open metadata and manual-entry panels, enter a long source URL, check control bounds/economic-column alignment and verify D1/risk preservation.
- Project-path service worker registration and offline empty-snapshot behavior passed on phone and tablet.
- Push and PR CI checks for code commit `1d5993d03b9a1b218f28bf9477b6b96d484d8565` passed: [push](https://github.com/zawmyotun1111/macro-bias-engine/actions/runs/47654018446), [PR](https://github.com/zawmyotun1111/macro-bias-engine/actions/runs/47654022609). The latest PR head must also pass CI before merge; check the PR's Checks tab for final status.
- JSON/config validation and JavaScript syntax checks passed. Tests make no economic-provider requests and never modify production data.

These are Chromium mobile/touch viewport checks, not physical iOS Safari hardware certification.

## Current production state

A [secretless owner-only Actions audit](https://github.com/zawmyotun1111/macro-bias-engine/actions/runs/47654217182) confirmed:
- `AUTO_DATA_UPDATES_ENABLED`: unset, disabled.
- `PAGES_DEPLOYMENT_ENABLED`: unset, disabled.
- `PAGES_SOURCE_MODE`: unset; Actions-source acknowledgement disabled.

No flag, Pages setting, secret, environment protection rule, production branch or production workflow was enabled or changed. The current Pages source remains **main / (root)**. That existing branch deployment is independent of the new publisher's gates: **merging the PR into main will publish the new dashboard** unless an alternative source-transition plan is explicitly approved first.

## Prepared secure publication method

The collector's data-only `GITHUB_TOKEN` commit does not need to trigger a branch build. After a successful collector run, the separate `workflow_run` publisher:
1. Requires main, `PAGES_DEPLOYMENT_ENABLED=true` and `PAGES_SOURCE_MODE=actions`.
2. Revalidates repository, event, branch, upstream workflow path, success and same-repository provenance. Fork/PR/unrelated events fail closed.
3. Checks out trusted main; never consumes upstream workflow artifacts or provider secrets.
4. Re-runs tests and snapshot validation and stages only the exact public asset allowlist; malformed JSON, symlinks and unsafe staging paths are rejected.
5. Grants Pages write/OIDC permissions only to the dependent deployment job, behind the same gates and `github-pages` environment.

The supported artifact path requires a separately approved switch of Pages' publishing source to **GitHub Actions**. `PAGES_SOURCE_MODE` is an acknowledgement after that approved switch, not an API that changes settings. No PAT, `pull_request_target` or weakened fork restrictions are needed.

## Approval sequence and rollback

1. Review PR #1, the final CI results and this report. Accept the stated data/iOS limitations or request further work.
2. Explicitly approve the merge/live-publication plan, separately from collection and new publisher activation. With today's main/root settings, merge itself publishes.
3. Only after that approval, merge the reviewed commit under the agreed plan. Keep all activation variables unset until their actions are separately approved.
4. If using automatic artifact publication, approve and perform the Pages-source migration; only then set `PAGES_SOURCE_MODE=actions`.
5. When collection is approved, set `AUTO_DATA_UPDATES_ENABLED=true`, run one main collection and inspect validated data/metadata. Secrets remain Actions-only.
6. When publishing is approved, set `PAGES_DEPLOYMENT_ENABLED=true` and dispatch the publisher. Check live data, stale/manual labels, D1/risk behavior and offline PWA operation.

Backup branch: [backup/pre-pr1-main-d293b02](https://github.com/zawmyotun1111/macro-bias-engine/tree/backup/pre-pr1-main-d293b02), commit `d293b02bacb69fe0e223e0bd876844f2924bc4d2`. Full-tree restoration, original UI and old PWA cache were verified in the prior isolated rollback test. Any real rollback push/merge is a deployment under branch-based Pages and also requires explicit approval.

Remaining non-fabricated limitations: publication timestamps stay blank without official evidence; ISM/consensus forecasts require labelled manual entry; FRED is optional, disabled and untested live; live BLS/EIA provider smoke results predate these UI-only changes (provider code is unchanged). No merge, production deployment, source-setting change or scheduled update activation has been performed.
