# Verified baseline

Date: 2026-07-20

## Facts

- Target: `KleinerBaum/Microactivity-Finder`, an empty GitHub repository on `main` when work began.
- Read-only source: `KleinerBaum/Miris-Mikroabenteuer-Guide-2026` at commit `c56c8deb4ff152e606f62923403c6cd38082f6ab`.
- The source contains 39 `MicroAdventure` records and six incompatible `ActivityLibraryItem` records.
- ChatGPT Sites is available to this workspace. Saving a version and deploying it are separate operations; every deployment URL is production.
- The current public Sites docs do not publish an exact starter manifest or archive tree. The Sites connector recognizes OpenNext or Vinext artifacts.
- The user requires every code write and Git operation to remain in the target GitHub repository. No Sites source repository or deployment is created in this work.

## Assumptions

- Vinext App Router is the best-supported local target because current OpenAI Sites showcase applications identify Vinext, and the connector explicitly recognizes Vinext artifacts.
- `.openai/hosting.json` starts without `project_id`; Sites must supply the opaque value in a separately authorized hosting workflow.
- AI adaptation uses the Responses API, Structured Outputs, `store: false`, an allowlisted DTO, and remains disabled by default.
- `gpt-5.6-terra` is the cost-conscious configurable default for the narrow adaptation task; current official guidance identifies Terra as the balanced lower-cost GPT-5.6 tier.

## Expected behavior

Adults can select age band, time, setting, child energy, caregiver energy, and supported constraints without typing. The app returns up to three deterministic, explained, approved matches, or an explicit `NO_SAFE_MATCH` outcome without relaxing safety. The core activity, variants, local favorites, feedback, and ICS work offline.

## Original behavior to avoid

The Streamlit reference exposes criteria that do not consistently affect ranking, embeds Düsseldorf assumptions, may generate on rerender, and falls back to the unfiltered catalogue when no hard-filter candidate remains.

## Verification commands

See `AGENTS.md` and `package.json`. Responsive E2E runs at 360, 768, and 1440 CSS pixels.
