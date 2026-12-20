# Android notification readiness

## What ships today

Pulse requests permission on an explicit click. It registers public/pulse-notify.js, uses showNotification, and focuses or opens the site on notification clicks. A desktop Notification constructor is the fallback. Alerts depend on a visible page running the spot scanner. The last 100 entries and settings stay in that browser. There is no closed-tab scan or prediction-contract push service.

## Unattended delivery design

1. Use a continuous server-side evaluator or a scheduler matched to the time horizon. A scan lasting several minutes is inadequate for short contracts. Check measured end-to-end delay before advertising a delivery target.
2. Subscribe after explicit opt-in using the [Push API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API) and a VAPID public key. Keep the private key server-side. Bind subscriptions to the authenticated owner, protect writes against cross-site requests and store endpoints and encryption material as sensitive data. Avoid endpoint logging.
3. Store only selected filters, watchlist symbols and notification preferences with consent. Allow revocation and delete expired endpoints on 404 or 410. Default to minimal lock-screen text.
4. Deduplicate by owner, subscription, ticker, direction, threshold and observation window. Retry transient failures with backoff. Limit message lifetime to the remaining market window. Drop stale events and distinguish new contracts after rollover.
5. Add a service worker push handler with event.waitUntil and showNotification. Keep the existing click behavior. Require sign-in on opening the site. Monitor dispatch latency separately from device receipt. Telegram is deferred.

## Android verification checklist

- In Chrome on HTTPS, enable notifications using the site control. Check the test alert, OS notification settings and click-through to Pulse. Test denied permission and revocation.
- With Pulse visible, verify one alert per threshold crossing. Verify disabled alerts remain silent after reload.
- For a future background service, repeat with a closed tab, locked screen, device offline, battery saver and an expired subscription. Verify expired alerts are discarded and retries do not duplicate delivery.
- Record browser, Android version, observed delay and pass or failure. No physical device result is claimed by this assessment.
