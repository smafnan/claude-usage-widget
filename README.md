# Claude Usage Widget

A tiny always-on-top floating widget for **Windows and macOS** that shows your
Claude plan usage limits (session 5-hour window, weekly, and per-model weekly
caps) on top of whatever you're working on.

![Sundial environments using fictional readings](docs/environments.png)

## Download

Grab the latest build from the
[**Releases page**](https://github.com/smafnan/claude-usage-widget/releases/latest):

| Platform | File |
|---|---|
| Windows — portable | `Claude-Usage-Portable-<version>.exe` (no install, just run) |
| Windows — installer | `Claude-Usage-Setup-<version>.exe` |
| macOS — Intel + Apple Silicon | `Claude-Usage-<version>-mac.dmg` |

**The builds are unsigned**, so the OS will warn on first launch:

- **Windows** SmartScreen: click *More info* → *Run anyway*.
- **macOS** Gatekeeper: after copying to Applications, run
  `xattr -cr "/Applications/Claude Usage.app"` once (or right-click the app →
  *Open*).

## Features

- Frameless, draggable card that stays above all windows (even fullscreen apps)
- Live progress bars for every limit Claude reports, colored by severity
  (green → amber → red), with "resets in…" countdowns
- **Built-in Claude sign-in** — no other tools required (and if you already use
  Claude Code, it picks up that sign-in automatically)
- Updates the local countdown every second and adapts network retries to failures
- Collapsible to a slim one-line pill
- Tray icon: show/hide, refresh, start-at-login, quit
- Remembers its screen position

## Signing in

Two ways — whichever applies:

1. **You already use Claude Code** on this machine → nothing to do. The widget
   reuses Claude Code's sign-in automatically.
2. **Fresh machine** → click **Sign in with Claude** in the widget. Your
   browser opens claude.ai; sign in and authorize, copy the code shown on the
   final page, paste it into the widget, and hit *Complete sign-in*.

The sign-in uses the standard OAuth authorization-code + PKCE flow with
Claude's own client — the widget never sees your password, and tokens are
stored locally in Claude Code's own format/location
(`~/.claude/.credentials.json`, or the Keychain on macOS), so Claude Code and
the widget share one login.

## Sundial · 0.3.0 preview

Run `npm run preview` and open `dist/Sundial.html` to try fictional readings without Electron or credentials. The offline demo simulates notifications and keeps changes in memory. Use Normal, Low, Offline, Reset and Missing to inspect different states.

- Choose a landscape or Classic mode via the sliders. The sun follows elapsed time in a five-hour session. Choose the percentage for used or remaining and the clock for local reset time. Press **C** for compact mode.
- White marks on weekly meters show a steady pace. Choose a meter for details. Model and overall allowances can have different bases.
- The estimate divides remaining allowance by the average consumption rate over up to 45 minutes of the same session. It needs at least three readings spanning ten minutes, one percentage point of consumption and a reading within five minutes. Offline, stale and expired windows pause the estimate. Changes in activity can invalidate it.
- The bell offers opt-in 20%, 10% and 5% reminders and a reset notification. Crossing several thresholds together triggers the most urgent one. Quiet hours use local time and skip missed alerts. A new window must be observed within 30 minutes of reset for the reset alert. The app must be running. Notification delivery depends on OS permissions.
- The chart opens history. By default the last hour of samples is held in memory. Optional local retention of 1, 7 or 30 days stores timestamps, session percentages and reset times in the Electron profile. History is shared by this local app profile. Clear history before switching accounts. The last reset identifier and consumed alert levels are saved separately for duplicate suppression.
- Run `npm test` for offline logic tests.

## Refresh cadence

A successful check schedules another after 60 seconds. The tray, manual refresh and timer share one request. Temporary errors preserve the previous reading with a stale label. HTTP 429 starts a one-minute exponential backoff. Other network failures start at 15 seconds. Retries cap at 15 minutes, with longer Retry-After values honored up to 24 hours. Sign-in errors hide cached readings.

## How it works

1. Reads Claude Code-format OAuth credentials
   - Windows/Linux: `~/.claude/.credentials.json`
   - macOS: Keychain item `Claude Code-credentials` (file fallback)
2. If the access token is expired, refreshes it against
   `https://console.anthropic.com/v1/oauth/token` and **writes the rotated
   token back**, so Claude Code keeps working normally.
3. Queries `https://api.anthropic.com/api/oauth/usage` — the same endpoint the
   `/usage` command in Claude Code uses — and renders the `limits` array.

> ⚠️ This endpoint is unofficial/undocumented and may change without notice.
> The widget sends authentication and usage requests to Anthropic. The offline demo uses synthetic data.

## Run from source

Requires Node.js 20+.

```sh
npm install
npm start
```

If `npm start` fails with "Electron failed to install correctly", run
`node node_modules/electron/install.js` once and retry.

## Package locally

```sh
npm run dist:win   # Windows portable .exe + installer (run on Windows)
npm run dist:mac   # macOS .dmg (must be run on a Mac)
```

Tagged pushes (`v*`) build both platforms on GitHub Actions and attach the
binaries to a GitHub Release automatically.

## macOS notes

- The first read/write of the Keychain item may prompt you to allow access —
  choose "Always Allow" so background polling works.
- The app hides its Dock icon and lives in the menu bar; the menu-bar item
  also shows the worst limit percentage.

## Troubleshooting

| Symptom | Fix |
|---|---|
| "No Claude sign-in found" | Click *Sign in with Claude* in the widget (or sign in to Claude Code) |
| "Session expired" | Click *Sign in with Claude* again — your refresh token was revoked |
| Widget vanished | Click the tray icon, or delete `widget-state.json` in the app's userData folder to reset its position |
| Numbers look stale | Check the retry timer and last update. See *Refresh cadence*. |

## Dev

`WIDGET_CAPTURE=/path/to/out.png npm start` saves a PNG of the rendered widget
a few seconds after launch (used for screenshots/verification).
`CLAUDE_CREDENTIALS_PATH=/some/file npm start` overrides the credentials
location (useful for testing the signed-out state).
