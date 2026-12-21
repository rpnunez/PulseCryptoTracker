# Pulse Crypto Tracker

Pulse is a read-only USD crypto scanner for short-term price and volume changes. The published dashboard is private. This public repository contains source, tests, deployment snapshots and the [development roadmap](ROADMAP.md). Pushing to GitHub does not automatically publish the site.

## Use the dashboard

See [refresh controls, frozen rows, momentum signals and liquidity checks](docs/UPDATES.md).

- **History** stores reconstructed signals and Kalshi outcomes. See [recording and verification](docs/RECORDER.md).
- **Pause updates** holds Overview values until Resume. Freeze rows holds only the order. Scanning and alerts continue in both modes.
- **Predictions** shows open Kalshi contracts, countdowns, targets, terms and five levels of Yes and No depth. See [Phase 2](docs/PHASE-2.md) for freshness limits and outstanding live checks. See [notification readiness](docs/NOTIFICATIONS.md) for Android.

- **Overview** ranks 15-minute returns using completed one-minute candles. Sort by any column, filter by exchange, search, or star a coin. Robinhood is a US availability filter dated December 19, 2026. Coinbase and Kraken supply prices.
- **Momentum** compares 1, 3, 5, 15, 30 and 60 minutes. Click the same window twice to rank declines first. The default group includes BTC, ETH, SOL, XRP, DOGE, ADA, AVAX and LINK. The WebSocket subscription also includes up to 12 additional starred symbols. All coins includes scanned markets.
- **Alerts** tracks moves of 3%, 5% and 10% per exchange in either direction. Optional volume confirmation compares the latest 15 minutes with the average of the four preceding 15-minute intervals. Stars, settings and the last 100 alerts are local to the browser.
- **Browser notifications** require permission, a compatible browser and an active scan. Enabling sends a test. There is no unattended push server or Telegram integration.

## Data and timing

The scanner queries Coinbase Exchange and Kraken REST endpoints through app/api/market/route.ts with direct browser fallback. Each market has its own timestamp. A full pass can take several minutes. Overview omits snapshots older than ten minutes. UTC midnight sets daily boundaries. USD volume uses the last price as an estimate.

The Momentum view reads Coinbase ticker and Kraken trade WebSockets. It samples trades at one-second resolution and uses prior completed minute closes during warm-up or gaps. After 15 seconds without a fresh trade it falls back to minute snapshots. Momentum excludes quotes older than two minutes. Relative volume and alerts remain scan-based. A dash indicates insufficient history or unavailable data.

Spot moves are descriptive. Event contracts can use different benchmarks, averaging windows and closing rules. Phase 1 does not place orders, price prediction contracts or estimate win probabilities.

## Development and verification

Use Node.js 24 and npm. The unit suite needs no credentials or live market access.

```sh
node --test tests/*.test.mjs
npm ci
npm run dev
```

For a production build run `npm run build`. See the [original framework guide](docs/STARTER.md) for environment details. The original hosting manifest identifies an existing Sites project. Configure your own project before deploying a fork.

For manual QA, compare both venues, reverse each time column, switch back to Overview, verify starred symbols persist across refresh, and confirm stale streams fall back to snapshots. Test notifications only on a device where you intend to grant permission.

## Revision archive

| Sites revision | Contents | Build |
|---|---|---|
| c257f0b | Original scanner | Source in bundle |
| 309257d | Alerts and relative volume | [alerts.tar.gz](artifacts/alerts.tar.gz) |
| 97b12ad | Phase 1 streaming and browser notifications | [phase1.tar.gz](artifacts/phase1.tar.gz) |
| a66d047 | Phase 2 contracts | [phase2.tar.gz](artifacts/phase2.tar.gz) |
| 4b6ea61 | Phase 3 signals | [phase3.tar.gz](artifacts/phase3.tar.gz) |
| 97e635c | History and Pause | [recorder-initial.tar.gz](artifacts/recorder-initial.tar.gz) |
| cd4388c | Request pacing and retry | [recorder.tar.gz](artifacts/recorder.tar.gz) |

The [Git bundle](artifacts/pulse-sites.bundle) retains the Sites commit history. GitHub has separate descriptive commits with matching source trees. The archives contain compiled builds and their hosting manifests. Verify and restore the archived source from the repository root with Git and GNU coreutils.

```sh
(cd artifacts && sha256sum -c SHA256SUMS)
git bundle verify artifacts/pulse-sites.bundle
git clone artifacts/pulse-sites.bundle ../pulse-restored
```

Keep private keys, environment files, browser storage and local runtime state out of commits.
