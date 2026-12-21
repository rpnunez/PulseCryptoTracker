# Pulse roadmap

Pulse supports both directions on short-duration crypto event contracts, from under five minutes through an hour. Keep Overview, exchange filters, search, watchlist, historical prices, volume, sparklines and 15-minute alerts intact throughout.

## Phase 1 — Faster spot monitoring

Add Momentum alongside Overview. Stream Coinbase and Kraken trades on majors and prioritized stars. Rank moves over 1, 3, 5, 15, 30 and 60 minutes. Label snapshot fallback and stale data. Provide opt-in Android and desktop notifications during visible scans.

## Phase 2 — Prediction contracts

Start with Kalshi listings, executable Yes and No quotes, contract depth, time to close, price to beat, and verified benchmark access. Identify the actual trading venue before computing executable prices and fees. Match the settlement rule for each contract. Only display a final-minute tracker for applicable contracts with a validated feed. Show missing data explicitly. Investigate unattended Web Push with server-side monitoring and deduplication. Defer Telegram.

## Phase 3 — Signal quality

Separate Early and Confirmed views. Rank both directions with transparent contributions. Prioritize majors, allowing smaller assets when spot volume and contract liquidity meet configurable thresholds. Treat scores as descriptive until validated.

## Phase 4 — Validation

Timestamp inputs, alerts, quotes and outcomes. Paper trade both early exits and settlements with spread, fees, slippage and latency. Evaluate out-of-sample performance, sample size, drawdowns and calibration by horizon and regime.

## Phase 5 — Net value

Compare validated estimates with executable quotes after costs. Separate early-exit and hold-to-settlement scenarios. Suppress estimates when history or current depth is insufficient.

## Phase 2 delivery notes

The Predictions view implements read-only Kalshi discovery, countdowns, terms and order books. See [market verification](docs/PHASE-2.md) and [Android notification readiness](docs/NOTIFICATIONS.md). The authenticated benchmark and live final-minute estimate remain pending [#4](https://github.com/rpnunez/PulseCryptoTracker/issues/4). Track hosted and Android checks in [#5](https://github.com/rpnunez/PulseCryptoTracker/issues/5).

[All implementation issues](https://github.com/rpnunez/PulseCryptoTracker/issues?q=is%3Aissue) cover Phase 2 (#1–6), Phase 3 (#7–9), Phase 4 (#10–12) and Phase 5 (#13–15).

## Overview and Phase 3

[Refresh and signal controls](docs/UPDATES.md) document the Overview configuration, row order, experimental scores, signal filters and independent liquidity checks. Keep the contract-depth display under hosted review. Validate thresholds and weights against held-out observations before making predictive claims.

## Phase 4 recording

[Signal history](docs/RECORDER.md) covers minute observations and settled Kalshi contracts. Replay and performance evaluation remain separate work.

## Pulse Intelligence milestones

Create these milestones manually. Existing parent issues keep their assignments until reviewed. The links below describe dependencies and intended grouping.

| Milestone | Deliverable | Issues |
|---|---|---|
| Phase 4A — High-resolution history and CSV | Timestamped spot and Kalshi depth samples, gap reporting and filtered downloads | [#19](https://github.com/rpnunez/PulseCryptoTracker/issues/19), [#20](https://github.com/rpnunez/PulseCryptoTracker/issues/20) |
| Phase 4B — Historical replay | Versioned replay with latency, costs, partial fills and settlement, with future information withheld | [#21](https://github.com/rpnunez/PulseCryptoTracker/issues/21), [#11](https://github.com/rpnunez/PulseCryptoTracker/issues/11) |
| Phase 4C — Performance analytics | Held-out results, net P&L, drawdown, rejected setups, sample sizes and regime breakdowns | [#22](https://github.com/rpnunez/PulseCryptoTracker/issues/22), [#12](https://github.com/rpnunez/PulseCryptoTracker/issues/12) |
| Phase 5A — Intelligence checks | Momentum, volume integrity, depth, pressure, venue confirmation, settlement distance, net value and risk | [#23](https://github.com/rpnunez/PulseCryptoTracker/issues/23) |
| Phase 5B — Probability and net value | Calibrated estimates by direction and horizon, benchmark-aware and after costs | [#24](https://github.com/rpnunez/PulseCryptoTracker/issues/24), [#13](https://github.com/rpnunez/PulseCryptoTracker/issues/13), [#14](https://github.com/rpnunez/PulseCryptoTracker/issues/14) |
| Phase 5C — Opportunities and alerts | Explainable Yes, No or Wait decisions, selectable profiles, notifications and release checks | [#25](https://github.com/rpnunez/PulseCryptoTracker/issues/25), [#15](https://github.com/rpnunez/PulseCryptoTracker/issues/15) |
| Phase 6A — Strategy research | AI-assisted review of mistakes with reproducible candidate rules | [#26](https://github.com/rpnunez/PulseCryptoTracker/issues/26) |
| Phase 6B — Strategy comparison | Shadow evaluation on unseen data, manual approval and rollback | [#27](https://github.com/rpnunez/PulseCryptoTracker/issues/27) |

[Deferred Paper Trading](https://github.com/rpnunez/PulseCryptoTracker/issues/28) is a separate future feature. Simulate the orders Intelligence would submit using actual observed prices and virtual cash. Allow manual top-ups and balance replacement after losses, including depletion to zero. Preserve a separate adjustment ledger and never route live orders. No implementation during Phase 4A.

Conservative, Balanced and Aggressive profiles must be evaluated on equivalent observations. Missing evidence must be explicit. Checks requiring [#4](https://github.com/rpnunez/PulseCryptoTracker/issues/4), [#8](https://github.com/rpnunez/PulseCryptoTracker/issues/8) or Phase 5B must abstain until their dependencies are validated. Keep scores distinct from win probabilities. Never promote new code based on a single profitable hour.
