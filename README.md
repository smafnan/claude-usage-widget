# <img src="assets/tray.png" width="36" alt=""> Claude Usage Widget

Keep Claude’s five-hour session and weekly limits visible while you work on Windows or macOS. See when each allowance resets, track your pace and choose a design that fits your desktop.

**Sundial 0.3.1** adds a five-hour usage bar in both views, a smaller footprint and a new sunrise icon. [Download the latest published version](https://github.com/smafnan/claude-usage-widget/releases/latest).

## Choose a design

Click the **palette** beside the chevron in either view. Select a thumbnail to apply it immediately. The desktop app remembers your choice. The preview uses fictional data and starts fresh when reloaded.

<p align="center">
  <img src="docs/sundial.png" width="345" alt="Sundial showing session and weekly limits, with a palette button in the header">
  <img src="docs/design-picker.png" width="345" alt="Six designs with Japanese countryside selected">
</p>

The five illustrated designs are **Mountain sunset**, **Japanese countryside**, **Arctic aurora**, **Cyberpunk skyline** and **Minimal monochrome**. The sun follows the session clock. For a simpler view of usage bars, choose **Classic**.

### Which limit am I seeing?

**All models** is your overall weekly allowance. When Claude supplies a separate model allowance, the expanded widget labels it as a limit. For example, **Sonnet limit** refers to a quota. It doesn't identify the model running in your conversation. The widget leaves out model rows when Claude supplies none.

The bar below the session percentage shows five-hour capacity. It follows the **left** or **used** setting. The sun tracks elapsed time separately. Press **C** or click the chevron for compact mode. **Week** always means the combined weekly limit. If that limit is unavailable, the widget leaves the field out.

<img src="docs/compact.png" width="360" alt="Compact view showing five-hour capacity, reset countdown, weekly capacity and the palette button">

## Download

Grab the latest build from the
[**Releases page**](https://github.com/smafnan/claude-usage-widget/releases/latest):

| Platform | File |
|---|---|
| Windows — portable | `Claude-Usage-Portable-<version>.exe` (no install, just run) |
| Windows — installer | `Claude-Usage-Setup-<version>.exe` |
| macOS — Intel + Apple Silicon | `Claude-Usage-<version>-mac.dmg` |

The builds are unsigned. Download only from a release you trust. If your device requires signed apps, build from reviewed source or consult your administrator.

## Features

- Frameless, draggable card that stays above ordinary windows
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

## Sundial preview

Run `npm run preview` and open `dist/Sundial.html` to try fictional readings without Electron or credentials. The offline demo simulates notifications and keeps changes in memory. Use Normal, Low, Offline, Reset and Missing to inspect different states.

- In Sundial, select the percentage to switch between used and remaining. Select the countdown to see local reset time.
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

The app, tray and header share one icon. Edit `assets/sundial.svg` and run `npm run icons` to regenerate both PNG sizes.
