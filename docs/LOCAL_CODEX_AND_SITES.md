# Local Codex and Sites operations

## Authoritative mapping

| Layer | Value |
| --- | --- |
| Codex local project | `Microactivity-Finder` |
| Native WSL folder | `/home/gerri/src/github.com/KleinerBaum/Microactivity-Finder` |
| GitHub repository | `KleinerBaum/Microactivity-Finder` |
| Sites title | `Microactivity Finder` |
| Sites URL | `https://microactivity-finder.gerri-f-aus-e.chatgpt.site` |
| Sites project | Value committed in `.openai/hosting.json` |
| Required access before release | Custom, owner-only |

Do not use `/mnt/wslg/distro/...` as a project folder. It is a read-only mirror
and breaks reliable Git and Codex operations.

## Add or repair the Codex project on Windows

1. In the ChatGPT desktop app, switch the Codex agent to **WSL** in Settings and
   restart the app if that mode is not already active.
2. Select **Add new project** or press **Ctrl+O**.
3. Enter `\\wsl$\Ubuntu-24.04\home\gerri\src\github.com\KleinerBaum\Microactivity-Finder`
   in the Windows file picker and select that folder.
4. Keep this repository as the primary folder. Codex discovers `AGENTS.md`,
   `.codex/config.toml`, and the local environment from the primary folder.
5. Run the generated **Quality gate** action once. It must select Node from
   `.nvmrc` and finish without changing tracked files.
6. Run **Install browser dependencies** once and enter the WSL sudo password.
   This installs Chromium's required Linux libraries; it does not publish the
   Site. Then run **Browser tests**.

## Local secrets

- `.env.local` is ignored, untracked, and must be mode `600` in WSL.
- Never copy its values into Git, Codex instructions, logs, screenshots, or
  `.openai/hosting.json`.
- The curated library works without OpenAI. `OPENAI_API_KEY` is needed only for
  the explicitly requested web-inspiration path and local development previews.

## Sites runtime checklist

Configure these non-secret values in Sites:

| Key | Production value |
| --- | --- |
| `DEFAULT_LOCALE` | `de-DE` |
| `DEFAULT_TIMEZONE` | `Europe/Berlin` |
| `ENABLE_AI_ADAPTATION` | `false` |
| `ENABLE_WEATHER` | `false` |
| `ENABLE_LIVE_EVENTS` | `false` |
| `ENABLE_WEB_INSPIRATION` | `true` only when the server-side key is configured |
| `OPENAI_MODEL_INSPIRATION` | Reviewed supported model |
| `OPENAI_WEB_SEARCH_TIMEOUT_MS` | `30000` |

Configure `OPENAI_API_KEY` as a **secret**, never as a normal variable.
`OPENAI_MODEL_ACTIVITY` and `OPENAI_REQUEST_TIMEOUT_MS` are local-preview
settings; production adaptation remains disabled in code.

## Release gate

1. Fetch `origin` and require a clean branch with no ahead/behind divergence.
2. Run `npm ci`, the full gate from `AGENTS.md`, and a local HTTP smoke test.
3. Confirm `.openai/hosting.json` still maps to the Site above and contains no
   runtime values or credentials.
4. Push the exact reviewed commit to GitHub and then to the short-lived Sites
   source repository without storing its credential in Git configuration.
5. Save one Sites version from that exact commit and deploy it only after a
   readback confirms custom owner-only access and no allowed groups.
6. Verify the production URL after the deployment reaches `succeeded`.

If production returns Cloudflare 522 while the same build returns local HTTP
200 and no application exception is logged, preserve the URL, UTC timestamp,
Ray ID, deployment data, screenshot, and sanitized HAR. Do not patch application
code or rotate secrets without evidence that they caused the failure.
