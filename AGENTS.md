# Repository instructions

## Product invariants

- Address adults choosing activities for children aged 2–6; never make the product child-directed.
- Keep the curated recommendation flow deterministic, offline-first, and independent of OpenAI credentials.
- Never relax age, time, setting, accessibility, exclusion, editorial-status, or structured-hazard gates.
- Keep canonical enums and Zod schemas in `src/domain`; derive TypeScript types from them.
- Keep curated safety visible. AI may not change ages, supervision, hazards, mitigations, or stop conditions.
- Collect no names, birthdates, photos, health profiles, exact location, school details, or open child profiles.
- Preserve source provenance for migrated content. Never copy child photographs or EXIF metadata.
- Do not add accounts, D1/R2 storage, live events, weather, OAuth, third-party analytics, or deployment without explicit scope.
- Never commit `.env.local`, credentials, tokens, personal data, generated caches, or test artifacts.

## Working style

- Use English technical terms and German product copy.
- Prefer small, reviewable diffs and canonical constants over duplicated literals.
- Keep UI, state, exports, prompts, schemas, and tests synchronized.
- Reproduce defects, isolate root cause, then apply the smallest viable fix.

## Verification

Run before handoff:

```text
npm ci
npm run lint
npm run typecheck
npm test
npm run test:contract
npm run test:e2e
npm run build
npm run check
```

Report exact commands and actual results. Do not claim a check passed unless it ran successfully.
