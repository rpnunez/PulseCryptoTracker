# Signal history

History shows the latest 100 matching observations. Choose a coin or filter to minutes with a settled contract quote. Record now runs the same collector as the hourly task. The database is private to this deployment. Keep the Site owner-only as the recording endpoint relies on that access boundary.

## Unattended collection

1. Use Sites get_site for the linked project. Verify its private owner access and current live origin. Use only its provided service credential in the OAI-Sites-Authorization bearer header for that origin. Pass through memory or non-echoed stdin. Never print or persist credentials, follow redirects or request interactive login.
2. POST {} as application/json to /api/history. Allow up to 85 seconds. The worker retrieves Kraken USD candles with Coinbase fallback and Kalshi public settled 15-minute markets and minute quotes for BTC, ETH, SOL, XRP, DOGE, ADA, HYPE and ZEC.
3. GET /api/history and verify last.id matches the returned minute or later, last.finished is recent and counts.total is positive. Inspect the report JSON and warnings. Retry once on transient network or server failure. Report failures and new gaps, without repeating known missing series every hour. Make no trades, code changes or deployments.

Each run covers three hours of completed candles. Repeated runs reuse successful same-minute captures and ignore existing keys. Outages longer than this window can leave gaps. No automatic deletion is configured. Monitor database capacity. Timestamps use Unix seconds.

The recorder reconstructs Balanced signals from historical bars. Browser preferences, intraminute alerts and order fills cannot be inferred. Settlement results are stored separately and joined after scoring. A quote represents the minute close before expiration. It provides no guarantee of execution or depth. Missing outcomes remain unknown.

Run node --test tests/*.test.mjs for deterministic checks and node --import tsx tests/recorder-live.ts for an optional public API check. The hosting workflow applies the committed D1 migration.
