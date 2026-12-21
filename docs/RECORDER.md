# Signal history

History shows the latest 100 matching observations. Choose a coin or filter to minutes with a settled contract quote. Record now runs the same collector as the hourly task. The database is private to this deployment. Keep the Site owner-only as the recording endpoint relies on that access boundary.

## Unattended collection

1. Use Sites get_site for the linked project. Verify its private owner access and current live origin. Use only its provided service credential in the OAI-Sites-Authorization bearer header for that origin. Pass through memory or non-echoed stdin. Never print or persist credentials, follow redirects or request interactive login.
2. POST {} as application/json to /api/history. Allow up to 85 seconds. The worker retrieves Kraken USD candles with Coinbase fallback and Kalshi public settled 15-minute markets and minute quotes for BTC, ETH, SOL, XRP, DOGE, ADA, HYPE and ZEC.
3. GET /api/history and verify last.id matches the returned minute or later, last.finished is recent and counts.total is positive. Inspect the report JSON and warnings. Retry once on transient network or server failure. Report failures and new gaps, without repeating known missing series every hour. Make no trades, code changes or deployments.

Each run covers three hours of completed candles. Repeated runs reuse successful same-minute captures and ignore existing keys. Outages longer than this window can leave gaps. No automatic deletion is configured. Monitor database capacity. Timestamps use Unix seconds.

The recorder reconstructs Balanced signals from historical bars. Browser preferences, intraminute alerts and order fills cannot be inferred. Settlement results are stored separately and joined after scoring. A quote represents the minute close before expiration. It provides no guarantee of execution or depth. Missing outcomes remain unknown.

Run node --test tests/*.test.mjs for deterministic checks and node --import tsx tests/recorder-live.ts for an optional public API check. The hosting workflow applies the committed D1 migration.

## Phase 4A live snapshots

Config enables 15-second recording by default while a Pulse tab is visible. This setting applies to the current browser. Overview pause and display batching are independent. POST /api/samples requests current public market data on the server. Tabs share a unique UTC interval and series key. Each fresh hourly history run also attempts one snapshot. Hidden tabs, slow feeds and outages leave gaps, and historical minute candles cannot reconstruct the missing order books.

History → Depth snapshots shows recorded intervals in the past hour (240 possible), saved books, and the latest coverage per series. BTC has both 5m and 15m slots, so its spot quote may appear twice. Other tracked symbols use 15m only. A slot with missing data still counts as a collection attempt. Use status and individual receipt timestamps for replay. Source time is the HTTP Date, not a guaranteed trade event timestamp. The spot feed supplies last trade price and current bid/ask. Prices are in USD. Depth stores up to five levels per side in contracts. The Yes ask is one dollar minus the No bid, with the corresponding size. Treat missing or stale data and receipt times over five seconds apart as unsuitable for paired replay. Never infer fills from a snapshot.

## CSV downloads

In History, choose a coin or All tracked, a dataset and one UTC date. The export reads the day in pages and creates a single file in the browser. Empty fields represent missing information. The latest 100 preview rows do not limit exports.

- Signals & outcomes uses minute close time and supports With contracts only. Inputs, quote and outcome recording times are separate. Settlement columns are for evaluation only.
- Depth snapshots uses interval start and includes the actual timestamps, market identifiers, coverage notes and bid/ask sizes. A missing slot has no row.
- Settlements uses contract close time and includes settled 15m markets even when no spot observation matched.

A full day of visible sampling can add 51,840 series rows. Monitor database capacity. No retention or automatic deletion policy is enabled.
