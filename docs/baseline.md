# Verified baseline

Date: 2026-07-30

## Facts

- Target: `KleinerBaum/Microactivity-Finder`, an empty GitHub repository on `main` when work began.
- Read-only source: `KleinerBaum/Miris-Mikroabenteuer-Guide-2026` at commit `c56c8deb4ff152e606f62923403c6cd38082f6ab`.
- The source contains 39 `MicroAdventure` records and six incompatible `ActivityLibraryItem` records.
- ChatGPT Sites is available to this workspace. Saving a version and deploying it are separate operations; every deployment URL is production.
- The current public Sites docs do not publish an exact starter manifest or archive tree. The Sites connector recognizes OpenNext or Vinext artifacts.
- The current release is explicitly authorized for Sites build, hosting and a
  production deployment. Access remains owner-only; no public or workspace
  sharing is added.

## Assumptions

- Vinext App Router is the best-supported local target because current OpenAI Sites showcase applications identify Vinext, and the connector explicitly recognizes Vinext artifacts.
- Sites supplied the opaque `project_id`; it is persisted unchanged in
  `.openai/hosting.json`. D1 and R2 stay `null`.
- AI adaptation uses the Responses API, Structured Outputs, `store: false`, an allowlisted DTO, and remains disabled by default.
- `gpt-5.6-terra` is the configurable default and passed the live structured
  web-search smoke test on 2026-07-30.
- Web inspiration uses the Responses API web-search tool, trusted domains,
  visible source URLs, structured output and nine hard-gated editorial
  blueprints. Protected fields never come from the model.

## Expected behavior

Adults can select age band, time, setting, budget, child energy, caregiver
energy, themes and supported constraints without typing. The app returns up to
three deterministic, explained, approved matches, or an explicit
`NO_SAFE_MATCH` outcome without relaxing safety. The core activity, variants,
local favorites, feedback and ICS remain independent of OpenAI. A separate
consent button can request three sourced Web-Impulse in the same protected
format.

## Original behavior to avoid

The Streamlit reference exposes criteria that do not consistently affect ranking, embeds Düsseldorf assumptions, may generate on rerender, and falls back to the unfiltered catalogue when no hard-filter candidate remains.

## Verification commands

See `AGENTS.md` and `package.json`. Responsive E2E runs at 360, 768, and 1440 CSS pixels.
