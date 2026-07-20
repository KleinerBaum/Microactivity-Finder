# ADR 0001: Vinext App Router for the Sites-only MVP

Status: accepted for local implementation

## Context

OpenAI documents the Sites project/version/deployment lifecycle but does not publish an exact starter `package.json` or archive layout. The callable Sites contract accepts a supported OpenNext or Vinext entrypoint. Current OpenAI Sites showcase apps identify Vinext as their stack. Vinext itself remains beta and documents compatibility gaps.

## Decision

Use a pinned Vinext App Router stack with standard Web APIs, no custom Cloudflare deployment configuration, and no persistent storage. Keep the deterministic domain layer framework-independent. Run `vinext check` and the full browser matrix before handoff.

## Consequences

The repository can produce a local Vinext production build. A hosted Sites version still requires a separately authorized Sites project/source workflow, an opaque `project_id`, exact pushed commit provenance, and the currently callable packaging contract. This task does not create or deploy one.
