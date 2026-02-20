# ADR-0001: UTC Normalization and Cache Invalidation Documentation Standard

- **Status:** Accepted
- **Date:** 2026-02-20

## Context

Core backend utility modules provide shared behavior used by API endpoints,
background jobs, and cache workflows. Two recurring maintenance issues were
identified:

1. Public helper signatures and docstrings drifted (for example, functions that
   accepted `None` at runtime but did not document that behavior).
2. Side effects were implicit (for example, warning/error logging and broad
   wildcard cache invalidation) and easy to miss during integration work.

Without explicit documentation, contributors can unintentionally introduce
inconsistent timezone handling or overly broad cache invalidation behavior.

## Decision

Adopt a documentation baseline for shared utility modules:

1. Public helper signatures must match runtime behavior, including `None`
   handling where applicable.
2. Public docs must explicitly call out side effects such as logging, cache
   invalidation, and non-raising failure paths.
3. Scale claims in module-level comments should be descriptive and avoid stale,
   hard-coded metrics unless those metrics are automatically maintained.
4. Documentation changes to shared utilities should add an entry to
   `CHANGELOG.md` under `Unreleased`.

## Consequences

### Positive

- Lower onboarding friction for contributors changing shared utilities.
- Reduced risk of subtle production regressions caused by misunderstood helper
  behavior.
- Better traceability for architecture-level documentation decisions.

### Trade-offs

- Slightly more review overhead for utility-module changes.
- Contributors must maintain ADR/changelog links when evolving shared docs.
