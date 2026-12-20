# Prediction markets and settlement

## Data path

Open Predictions for BTC 5-minute and twelve 15-minute series. The list of series lives in app/contracts.ts. The read-only server route limits requests to supported identifiers. It checks active binary contracts against their open and close timestamps and lists failed series. The 5-minute view can be empty. Market cards refresh ten seconds after each response. A contract disappears at its scheduled close and a matching series is selected again when the next listing arrives.

The selected ticker has a separate five-level order book. A Yes ask is one dollar minus the No bid at the same size. The reverse gives a No ask. Quantities are contracts, including fractions. Missing sides stay blank. Never treat displayed sizes as guaranteed fills. The depth poll waits 3.5 seconds between responses and hides data after 12 seconds. Market lists expire after 30 seconds. Displayed times are local receipt times, subject to upstream caching and clock differences. Fees and account eligibility are outside this view.

See [Kalshi order books](https://docs.kalshi.com/api-reference/market/get-market-orderbook) and [market listings](https://docs.kalshi.com/api-reference/market/get-markets).

## Settlement guard

Read the market's primary and secondary rules. A floor strike can become available after the market opens. The comparison operator, rounding and reference index must agree with the current rule before showing any estimate. A Coinbase or Kraken trade cannot substitute for the contract index.

The authenticated [Kalshi WebSocket](https://docs.kalshi.com/getting_started/quick_start_websockets) requires a server-side signer. Use a read-only market-data credential stored in a secret manager. Verify index availability and permission for the specific contract. Do not place keys in client code or repository files. Keep the live estimate disabled pending an authorized feed, gap and rollover checks, and comparison against actual outcomes. Never use a generic rolling minute average as a partial final window.

## Verification

Run these from a checkout with dependencies installed under Node 24.

```sh
node --test tests/*.test.mjs
node --import tsx tests/kalshi-live.ts
npx tsc --noEmit
```

The live smoke test calls the production public API without trading access. It requires an active market. Repeat immediately before and after a quarter-hour close. Check for partial coverage, the new ticker and a fresh order book. An empty interval at rollover is possible.

For release review, open the private site on desktop and Android Chrome. Test Overview, Momentum, Watchlist and Alerts before and after entering Predictions. Switch duration, inspect terms, select a second contract, and check the ticker changes with its book. Confirm no old book remains after closing time. Disable connectivity and confirm prices disappear. Check portrait layout and horizontal scrolling at 360 and 412 pixels. Record outstanding results in issue #5.
