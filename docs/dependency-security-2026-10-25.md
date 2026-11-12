# Dependency review: 2026-10-25

This review covers the private `l30-library` release candidate. It changes
source dependency declarations and lockfiles. It does not update running stacks,
merge the release PR, or make either repository public.

## Critical alert entries

GitHub's default-branch alert snapshot contained 137 open entries, including 12
marked critical. Comparing **every resolved version**, including nested npm
packages, with the snapshot's affected ranges finds no remaining critical match
on this branch. These alerts will remain open on GitHub until the corrected
files reach the default branch and GitHub reevaluates them.

| Package | Critical entries | Updated resolved version | Where used |
|---|---:|---|---|
| Pillow | 5 | 13.0.0 | Backend image handling, including cover decoding/resizing |
| PyJWT | 1 | 2.15.1 | Backend token creation and verification |
| certifi | 1 | 2026.10.23 | HTTP-client CA bundle |
| sentence-transformers | 1 | 5.7.0 | Production image's optional catalog reranker |
| DOMPurify | 1 | 3.4.17 | Browser HTML sanitization |
| Storybook and @storybook/core | 2 | 8.6.19 | Development server; not the served production website |
| proxy-addr | 1 | 2.0.8 | Development tooling dependency |

Python minimums now require Pillow 13, PyJWT 2.15, certifi 2026.10.19 and
sentence-transformers 5.6. The reranker remains on the 5.x API. The Python
lockfile refresh targets packages named by existing alerts and their necessary
dependencies. Frontend updates use compatible ranges without `audit fix --force`.

These are dependency findings, not evidence of successful exploitation.
For example, the [DOMPurify advisory](https://github.com/cure53/DOMPurify/security/advisories/GHSA-cg2g-xh64-v4q7)
is marked critical by the repository alert snapshot but low by the upstream
advisory. It describes non-default shadow-DOM/template settings; this source
review found no `SAFE_FOR_TEMPLATES` configuration in L30. The dependency is
patched regardless. The [PyJWT advisory](https://github.com/jpadilla/pyjwt/security/advisories/GHSA-ffc3-869f-jxw9)
concerns mixed symmetric/asymmetric algorithm allow-lists; L30's inspected
verification calls supply a single configured algorithm. That limits this
specific trigger and does not substitute for the package update.

## Remaining findings

After the refresh, 128 of the original 137 GitHub alert entries no longer match
the resolved versions. Nine original entries still match:

| Package | Severity in snapshot | Entries | Dependency scope |
|---|---|---:|---|
| happy-dom | High | 1 | Development/test DOM |
| zod | High | 1 | Development tools |
| basic-ftp | High | 1 | Development tools |
| extract-zip | High | 2 | Development tools; no patched version listed |
| uuid | Medium | 1 | Development tools |
| postcss-selector-parser | Medium | 1 | CSS build dependency, classified runtime in package metadata |
| react-router | Medium | 2 | Browser routing |

The production frontend image serves built assets through Nginx; it does not
run npm's build or development servers. Classification as development does not
make a vulnerable package safe to run in a developer's environment.

A separate npm audit of the updated lockfile reports 23 affected package
entries (13 high, 10 moderate), including parent dependency paths. Its
`--omit=dev` result is four moderate entries and **zero high or critical**.
These counts use a different unit from GitHub advisory entries. Remediation
suggestions for remaining tool paths include major changes or downgrades;
none were forced or dismissed during this review. React Router's suggested
fix is a 7.x migration and requires application compatibility work.

`pip-audit` of the complete, resolved Python runtime requirements, including
all optional extras, reports **no known vulnerabilities across 137 entries**.
Separately, none of the original GitHub Python affected-version ranges match
the updated lockfile. This is a dated dependency audit, not whole-application
security clearance. Container OS packages and downloaded model weights are
outside these package-manager results.

## Verification

- Clean npm installation from the patched lockfile.
- 17 browser sanitizer/editor tests passed.
- 50 backend sanitizer, JWT-rotation and reranker unit tests passed; one real
  model test was intentionally skipped. These pure tests ran without database
  conftest fixtures; they do not establish live-model accuracy or performance.
- A tiny local random BERT model passed real CrossEncoder loading and the
  prediction API used by L30, with external model downloads disabled. This
  verifies API compatibility, not production-model quality or performance.
- Container installation and PostgreSQL regression results are recorded in
  [the private release PR](https://github.com/luminarynerds/l30-library/pull/11).

Primary patch references: [Pillow decoding](https://github.com/python-pillow/Pillow/security/advisories/GHSA-5x8w-8jj5-q52h),
[certifi CA bundle](https://github.com/certifi/python-certifi/security/advisories/GHSA-6q48-6c7w-9gw2),
[reranker local-model loading](https://github.com/advisories/GHSA-jhr6-gm9c-rqjv),
[Storybook origin validation](https://github.com/storybookjs/storybook/security/advisories/GHSA-f2ph-cmg5-wxc8),
[proxy-addr](https://github.com/jshttp/proxy-addr/security/advisories/GHSA-jqcg-44mw-7w3h).
