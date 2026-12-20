# Refresh controls and signal interpretation

## Overview

Config is available in the header. Preferences are saved locally in the current browser. Instant, the default, renders each result as it arrives. Choose 1–30 seconds in one-second increments, 1 minute or 5 minutes to group incoming table changes. The first result appears immediately. Alert scanning, expiry guards, Momentum streams and Kalshi snapshots run independently. Adjust the delay between complete spot scans and the priority recheck option separately.

Refresh applies pending results and starts a new progressive scan with browser caching disabled. It does not synchronously fetch every coin. Last fetch shows local receipt of the latest successful spot request. Last update tracks table content changes in the DOM, including filtering and sorting. These timestamps describe the scanner and display. Per-row times identify the candle boundary.

Freeze rows keeps existing symbols in order while values continue changing. Newly matching symbols append at the bottom. A new sort or market selection establishes a fresh order. Filters and expired data can remove rows. Unfreeze to resume automatic sorting. Price highlights can be disabled independently.

## Momentum

Early requires a one-minute change of at least 0.02% in magnitude aligned with the three-minute direction. Confirmed replaces Early if the five- and fifteen-minute moves agree and relative volume reaches 1.5×. These are experimental screening criteria. Missing comparisons or stale volume suppress classification.

Scores combine four signed components, each clipped to the range from −1 to +1.

- One-minute percentage change divided by 0.25 percentage points
- One-minute change minus one third of the three-minute change, divided by 0.2 percentage points
- Average sign across the 1, 3, 5 and 15 minute windows
- Relative volume divided by three and signed by the one-minute direction

Balanced uses 30/20/25/25. Speed uses 50/20/20/10. Volume uses 20/10/25/45. Expand a score to inspect its contributions. These descriptive scores have not been calibrated against outcomes.

## Predictions

Expand Liquidity checks to adjust contract count, maximum spread, estimated slippage and the minimum estimated spot turnover. Contract slippage compares the average fill price for the selected size against the best visible price on each side, taking the larger deviation. The calculation uses at most five levels and excludes fees. The spot check is independent. Neither test guarantees an available exit.
