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
