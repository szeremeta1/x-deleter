# x-deleter

> A modern, interactive **TUI for bulk-deleting your X (Twitter) posts** — filter by post type, words, dates, engagement, or media, preview the matches, then delete with confidence.

```
   ┌────────────────────────────────────────────────────────────┐
   │  x-deleter                            step 5 of 7 · Preview │
   │  ────────────────────────────────────────────────────────── │
   │  3,142 matches · 3,140 will be deleted · 2 spared           │
   │                                                             │
   │     del  date         type      likes   text                │
   │  ▸  [x]  2017-04-12   reply     ♥1      @brand please…      │
   │     [x]  2017-05-30   original  ♥0      ugh monday          │
   │     [ ]  2018-08-08   original  ♥412    actually proud of…  │
   │     [x]  2019-02-14   retweet   ♥3      RT @news: breaking… │
   │     [x]  2019-11-23   reply     ♥2      lol same            │
   │     ...                                                     │
   │                                                             │
   │  ─────────────────────────────────────────────────────────  │
   │  ↑/↓ navigate · pgup/pgdn page · space=spare · enter=next   │
   └─────────────────────────────────────────────────────────────┘
```

Built with **Node + TypeScript + [Ink](https://github.com/vadimdemedes/ink)** (React-for-CLIs). It feels like a GUI but runs in your terminal.

---

## Table of contents

- [Why this exists](#why-this-exists)
- [Features](#features)
- [Install](#install)
- [Quick start](#quick-start)
- [Creating your X developer app](#creating-your-x-developer-app)
- [Filter reference](#filter-reference)
- [Safety rails](#safety-rails)
- [Pricing — what x-deleter actually costs you](#pricing--what-x-deleter-actually-costs-you)
- [Where your data lives](#where-your-data-lives)
- [Architecture](#architecture)
- [Development](#development)
- [FAQ / Troubleshooting](#faq--troubleshooting)
- [Limitations](#limitations)
- [Contributing](#contributing)
- [License](#license)

---

## Why this exists

The X API only returns your **last ~3,200 tweets**, and X now charges API credits per call (reads included), so even simple cleanup gets expensive fast. Off-the-shelf "delete all" tools are usually:

- **Dumb** — no preview, no granular filter (delete *everything* or nothing).
- **Paid** — $7–$15/month for a feature you'd run twice a year.
- **Sketchy** — closed-source, unclear what your API tokens do after.

`x-deleter` is a small, opinionated, free, scriptable alternative. You bring your own X dev app and tokens; the tool runs locally; nothing leaves your machine except the API calls themselves.

It also handles the **>3,200 tweets problem** by importing your downloaded **Twitter data archive** (`tweets.js`), so you can clean up posts from the early 2010s that the live API can't see.

## Features

### Filter dimensions

- **Post type** — multi-select: `original` / `reply` / `retweet (repost)` / `quote tweet`.
- **Words / phrases** — three lists, composable:
  - **Contains ANY** of (`["banger", "L take"]`)
  - **Contains ALL** of (`["thread", "1/"]`)
  - **Does NOT contain** (`["wedding", "name of person you don't want to delete"]`)
  - Modes: `plain` (substring) · `wholeWord` (boundaries) · `regex`
  - Toggles: case-sensitive on/off
  - **Profanity preset** — bundled list (`fuck`, `shit`, `bitch`, …) loadable with `p` so you can nuke every cussing tweet in one keystroke.
- **Date range** — `after YYYY-MM-DD`, `before YYYY-MM-DD`, or both.
- **Engagement** — delete posts with **fewer than N** likes, retweets, or replies (great for purging low-performing posts).
- **Media** — `any` / `photos only` / `videos only` / `no media`.
- **Mentions** — must contain `@user` / must NOT contain `@user`.

All filters are AND-composable. The Filter screen shows a live `matches: N` counter as you type.

### Sources

- **Live API** — pulls your most-recent ~3,200 tweets via `GET /2/users/:id/tweets`.
- **Archive** — parses the `tweets.js` from your downloaded Twitter data export, covering your **full** history.
- **Both** — combined and **deduped by tweet ID**, with API records preferred (they have engagement metrics).

### UI

- Full-screen wizard with persistent header and footer hints.
- Arrow-key navigation, space to toggle, enter to proceed.
- Gradient ASCII logo on welcome.
- Live progress bar with rate-limit display during deletion.
- Pause/resume the run (`p`), abort (`q`).

### Safety

- Dry-run by default.
- Audit log written **before** each delete.
- Pinned tweet automatically excluded.
- 5-second countdown before you can confirm a >1,000-tweet run.
- Per-tweet "spare" toggle on the Preview screen.

## Install

Requires **Node 20+**.

```bash
git clone https://github.com/szeremeta1/x-deleter.git
cd x-deleter
npm install
npm run build
npm link            # makes `x-deleter` available globally
```

Or run without linking:

```bash
node bin/x-deleter.js
```

## Quick start

```bash
x-deleter
```

You'll see the **Welcome** screen. Pick **Start a new deletion run** and the wizard walks you through:

1. **Auth** — paste your X dev app's Client ID + Secret. The tool opens your browser, you click **Authorize**, and you're back in the terminal.
2. **Source** — pick `Live API`, `Archive`, or `Both`. If you pick archive or both, paste the path to your `tweets.js`.
3. **Filters** — tab between sections, build your filter, watch the matches counter update.
4. **Preview** — scroll the matched tweets, hit space to spare any you want to keep.
5. **Confirm** — read the warning, type `DELETE`, hit enter.
6. **Delete** — watch the progress bar. Press `p` to pause, `q` to abort.

The first time through, **leave dry-run mode on** (default). Verify the audit log at `~/.config/x-deleter/runs/<timestamp>.jsonl` matches what you expected, then run again with dry-run off.

## Creating your X developer app

1. Go to <https://developer.x.com/portal/dashboard> and create a new project + app. (As of Feb 2026 there is no free tier for new accounts — you're on Pay-Per-Use. See [Pricing](#pricing--what-x-deleter-actually-costs-you) for what to expect.)
2. In your app's **Settings**:
   - Set **App permissions** to **Read and write**.
   - Under **Authentication settings**, enable **OAuth 2.0**.
   - Set **Type of App** to **Native App**.
   - Set **Callback URI** to exactly: `http://localhost:8765/callback`
   - Set **Website URL** to anything (e.g. `https://github.com/szeremeta1/x-deleter`).
3. Under **Keys and tokens**, generate **OAuth 2.0 Client ID and Client Secret** — copy these into x-deleter's Auth screen.
4. The required scopes are: `tweet.read`, `tweet.write`, `users.read`, `offline.access`. x-deleter requests these automatically.

> **You do not need API Key/Secret or v1.1 access.** Only OAuth 2.0 user-context.

## Filter reference

### Words and phrases

| List | Behavior |
|------|----------|
| Contains ANY | Tweet matches if its text contains **at least one** entry. |
| Contains ALL | Tweet matches only if its text contains **every** entry. |
| Does NOT contain | Tweet is excluded if its text contains **any** entry. |

Modes:

- `plain` — naive substring match.
- `wholeWord` — adds word boundaries, so `ass` won't match `class`.
- `regex` — needles are compiled as JavaScript regex; invalid regex silently fails to match instead of crashing.

The bundled **profanity preset** can be loaded with `p` while focused on the "Does NOT contain" field. It's a starting point — edit the list inline to taste.

### Engagement

`maxLikes`, `maxRetweets`, `maxReplies` — a tweet matches only if its metric is **≤** the threshold. Leave a field blank for "any."

### Media

| Mode | Matches |
|------|---------|
| `any` | every tweet (default) |
| `photosOnly` | tweets that have ≥1 photo and **zero** videos/gifs |
| `videosOnly` | tweets that have ≥1 video and **zero** photos |
| `noMedia` | text-only tweets |

### Always-spared

The pinned tweet on your account is **always** excluded from deletion. You can also spare individual tweets on the Preview screen by hitting space — they show up with a `[ ]` checkbox instead of `[x]`.

## Safety rails

### Dry-run mode

Every run starts in dry-run mode. The Delete screen still shows progress, still writes audit logs, but **no API delete calls are made**. Toggle with `d` on the Confirm screen.

### Audit log

Every run writes a JSONL log at `~/.config/x-deleter/runs/<timestamp>.jsonl`. Each line is one event:

```json
{"event":"planned","at":"2026-04-29T20:11:03.001Z","tweet":{"id":"123…","text":"…",…}}
{"event":"result","at":"2026-04-29T20:11:05.412Z","id":"123…","ok":true,"status":200,"dryRun":false}
```

The `planned` line is written **before** the API call, so even if you abort mid-run you have a complete record of what was about to happen.

### Final-count warning

If your filter matches more than 1,000 tweets and you're not in dry-run, the Confirm screen forces a 5-second countdown before unlocking the `DELETE` text input. Plenty of time to think.

## Pricing — what x-deleter actually costs you

X moved to a **Pay-Per-Use credits model** in February 2026. There is no longer a free tier for new developer accounts. Every API call is metered. The numbers below are pulled from [the X API pricing docs](https://docs.x.com/x-api/getting-started/pricing) and apply to most x-deleter users; check your Developer Console for your account-specific rate.

| Operation | Endpoint x-deleter uses | Price | When |
|-----------|------------------------|-------|------|
| Owned read | `GET /2/users/:id/tweets` | **$0.001 per tweet returned** (a 100-tweet page costs $0.10) | Source = "Live API" or "Both" |
| User read | `GET /2/users/me` | **$0.010 per call** (once per run, for pinned-tweet detection) | Live API or Both |
| Interaction delete | `DELETE /2/tweets/:id` | **$0.010 per call** | Every real delete |

**24-hour deduplication.** If you fetch the same tweet twice within 24 hours, X only charges you once. So aborting and resuming a fetch within a day is free for the already-fetched portion.

### Worked example — purging 3,200 tweets

| Step | Calls | Cost |
|------|------:|-----:|
| `GET /users/me` | 1 | $0.01 |
| `GET /users/:id/tweets` (32 pages × 100 tweets) | 32 | $3.20 |
| `DELETE /tweets/:id` × 3,200 | 3,200 | $32.00 |
| **Total** | | **$35.21** |

### Worked example — same purge but with **archive mode**

You request a Twitter data archive at <https://x.com/settings/download_your_data> (free, takes ~24 h to be ready). x-deleter reads the `tweets.js` from disk:

| Step | Calls | Cost |
|------|------:|-----:|
| Parse `tweets.js` locally | 0 | $0.00 |
| `DELETE /tweets/:id` × 3,200 | 3,200 | $32.00 |
| **Total** | | **$32.00** |

You save the $3.21 in read charges *and* you can also touch tweets older than the API's 3,200-tweet ceiling.

### Can it work for **completely** free?

For reads — **yes**, if you use archive mode. For actual deletes via the API — **no**. Every `DELETE /2/tweets/:id` is a $0.01 debit and there's no batch endpoint, no free quota, no API workaround.

The only zero-dollar way to delete X posts is to do it manually in the X mobile app or website. That's totally fine for ≤50 tweets. For anything more, the API at $0.01/delete is genuinely cheap compared to commercial services (TweetDelete et al. are ~$15/year subscriptions and use the same API underneath, so they're paying credits and reselling).

### What x-deleter does to minimize your bill

- **Archive mode skips all reads.** No `getMe`, no pagination — zero cents until you start deleting.
- **Confirm screen shows the exact cost** before you can type `DELETE`.
- **Dry-run mode** makes zero API calls. Use it freely to validate filters.
- **Token refresh on 401** so a long fetch doesn't die at 2,400/3,200 and force you to re-pay for the first 2,400.
- **Rate-limit pacing.** After every call, x-deleter reads `x-rate-limit-remaining` and sleeps until reset if you're near 0 — so you don't get 429'd and waste a billed call on an error response.

## Where your data lives

Nothing leaves your machine except the API calls themselves. Specifically:

| Path | What |
|------|------|
| `~/.config/x-deleter/credentials.json` | OAuth client ID/secret + access/refresh tokens. **Mode 0600.** |
| `~/.config/x-deleter/runs/*.jsonl` | Audit log of every run. Plain JSONL, safe to grep. |

The credentials file contains your access token. **Don't share it.** Revoke it any time at <https://x.com/settings/connected_apps>.

## Architecture

```
src/
├── cli.tsx                # Ink entry — render(<App />)
├── App.tsx                # screen router
├── api/
│   ├── client.ts          # X API v2 wrapper (fetch-based)
│   ├── auth.ts            # OAuth 2.0 PKCE w/ localhost callback
│   └── ratelimit.ts       # parses x-rate-limit-* headers
├── archive/
│   └── parser.ts          # parses tweets.js into the same Tweet shape
├── filters/
│   ├── types.ts           # Tweet, FilterCriteria, defaults, profanity preset
│   └── apply.ts           # pure fn: (tweets, criteria) => matches
├── store/
│   ├── credentials.ts     # ~/.config/x-deleter/ I/O, mode 0600
│   └── state.ts           # zustand store, cross-screen state
├── screens/               # one wizard step each
│   ├── Welcome.tsx
│   ├── Auth.tsx
│   ├── Source.tsx
│   ├── Filters.tsx
│   ├── Preview.tsx
│   ├── Confirm.tsx
│   └── Delete.tsx
├── components/            # reusable widgets
│   ├── AppShell.tsx       # header + content + footer
│   ├── Menu.tsx           # arrow-key list
│   ├── Checkbox.tsx       # multi-select toggles
│   ├── TextField.tsx      # labeled text input
│   ├── ProgressBar.tsx    # block-character bar
│   └── TweetCard.tsx      # one preview row
└── utils/
    ├── logger.ts          # JSONL audit logger
    └── format.ts          # date/text helpers
```

The **filters** layer is pure — no React, no I/O. It's the only thing with non-trivial logic, and it has 19 unit tests.

## Development

```bash
npm install        # install deps
npm run typecheck  # tsc --noEmit, no errors expected
npm run build      # tsc → dist/
npm test           # vitest, 26 tests
npm run dev        # tsc --watch
```

Tests live in `tests/` and cover the filter engine and the archive parser. Fixtures live in `fixtures/`.

To debug the TUI without burning rate limits, source from an archive only — that path doesn't hit the API at all.

## FAQ / Troubleshooting

### "OAuth callback timed out after 5 minutes"
Your browser didn't redirect to `localhost:8765/callback` within 5 minutes, or something is blocking the local port. Confirm port 8765 is free (`lsof -i :8765`) and the X app's callback URL is exactly `http://localhost:8765/callback`.

### "Token exchange failed (401)"
The Client Secret is wrong, or you didn't enable OAuth 2.0 in the X app settings, or the app is set to "Read only" instead of "Read and write."

### "deleteTweet failed (404)"
The tweet was already deleted — either by a prior run of this tool, manually, or by X. The audit log will mark these as failed; the tool continues.

### "getUserTweets failed (401)" mid-fetch
Your OAuth access token expired or was invalidated by X partway through the run. As of v0.1.x, x-deleter will automatically attempt one forced refresh on any 401 and retry the request — if you still see this error, the refresh token itself has expired (X allows up to 6 months) or X has revoked the app's authorization. Pick "Back to auth" and re-authorize.

Note: thanks to X's 24-hour resource deduplication, if you re-run a fetch within a day, the tweets you already paid for are free the second time around.

### "X account out of API credits" / 402 CreditsDepleted
X's Pay Per Use plan charges credits for every API call (reads included). When your balance hits zero, the tool stops gracefully and (on the Source screen) offers to switch to Archive mode, which runs entirely offline. Top up credits at **Billing → Credits** in the [Developer Console](https://developer.x.com/portal/dashboard) to keep deleting.

### "deleteTweet failed (429)"
You hit the per-window rate limit despite pacing. ctrl-c, wait for reset, run again — the audit log lets you reconstruct what's left.

### Where's the dark/light mode? Where's mouse support?
Ink doesn't currently do those. If you really want a fancier UI, I'd port to Textual (Python) — but the wizard model is tight enough that I doubt the upgrade is worth it.

### Can I delete other people's tweets?
No. The X API only allows deleting tweets owned by the authenticated user.

### Can I delete DMs / bookmarks / likes?
No. Those are different API surfaces and out of scope. Maybe in a v2.

## Limitations

- **3,200-tweet ceiling on the live API.** You need a Twitter archive to touch older tweets. X provides this via Settings → Your account → Download an archive of your data (it can take ~24 hours to be ready).
- **Deletes always cost $0.01 each.** No batch endpoint, no free quota, no API workaround — see [Pricing](#pricing--what-x-deleter-actually-costs-you). Free reads are possible via archive mode; free deletes are not.
- **Archive mode can't auto-spare your pinned tweet.** Manually exclude it on the Preview screen (the tool warns you about this when you pick archive).
- **No undo.** Deletion is permanent. The tool's safety rails (dry-run, audit log, preview, countdown) are there because of this — use them.
- **No scheduling.** This is a one-shot, foreground tool. If you want it to run nightly, wrap it in `cron` or `launchd`.

## Contributing

Issues and PRs welcome. The codebase is small (~25 files, ~1,500 lines including types) and the architecture is documented above. New filter dimensions go in `src/filters/`; new screens in `src/screens/`.

Run `npm run typecheck && npm test` before submitting.

## License

GPL-3.0. See [LICENSE](LICENSE).

---

Made with reluctance after spending too long manually deleting tweets one by one.
