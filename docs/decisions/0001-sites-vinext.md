# ADR 0001: Vinext App Router for the Sites-only MVP

Status: accepted and used for Sites releases

## Context

OpenAI documents the Sites project/version/deployment lifecycle but does not publish an exact starter `package.json` or archive layout. The callable Sites contract accepts a supported OpenNext or Vinext entrypoint. Current OpenAI Sites showcase apps identify Vinext as their stack. Vinext itself remains beta and documents compatibility gaps.

## Decision

Use a pinned Vinext App Router stack with standard Web APIs, no custom Cloudflare deployment configuration, and no persistent storage. Keep the deterministic domain layer framework-independent. Run `vinext check` and the full browser matrix before handoff.

## Consequences

The repository produces a Vinext production build and is bound to the opaque
Sites `project_id` in `.openai/hosting.json`. Each release still requires the
full local verification matrix, an intentional Git commit, a push of that exact
commit to the Sites source branch, a saved version and a separate private
production deployment. Runtime secrets are configured in Sites and excluded
from source archives and Git.
