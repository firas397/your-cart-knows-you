# Your Cart Knows You

Static website (no backend, no dependencies) for a classroom experiment on dark patterns.

## Pages
`/` launch page · `/store-a/` manipulated store · `/store-b/` transparent store · `/practice/` separate practice checkout.
Open each folder's `index.html`, or serve the folder (see below).

## The shopping journey
Shop (13 products, free choice within 100 TND, no product required, at least one needed to continue) → Delivery → Checkout → Report.
Offers, prices and layout are identical in both stores: sale prices, buy 2 save 5 TND, buy 3+ save 10 TND, fee 7 TND, express delivery 8 TND, standard free.

## The five differences (the only ones)
| | Store A | Store B |
|---|---|---|
| Countdown | 2:00, restarts on reload | none |
| Viewer count | invented "14 people are viewing this" (no real count) | none |
| Preselected | Express delivery (8 TND) ticked | Standard delivery ticked |
| Decline button | "No thanks, I don't like saving money" | "No thanks" |
| Service fee | 7 TND shown only at checkout | shown from the shop page |

## Report ("You were the product")
Money left, products, delivery, time, a basket list, seven illustrative guesses a store could make (interest, deal sensitivity, spend, decision style, changes of mind, region, moment), behaviour measures (taps, first tap, first add, pauses, longest pause, adds/removes, scroll depth, times away, countdown left) and values the browser exposes (language, screens, time zone, clock, browser, OS, touch, dark mode, threads, memory, connection, cookies setting, referrer). Everything is measured in memory and shown only on the participant's screen.

## Run locally
`python3 -m http.server 8123` in this folder, then open `http://localhost:8123/store-a/` (keep the trailing slash).

## Deploy and QR codes
Upload the folder to any static HTTPS host. Set `BASE_URL` in `assets/config.js`, run `pip install segno` then `python tools/make_qr.py https://your-real-address/`, redeploy. No URL is invented; until then the launch page says the QR codes are not generated.

## Offline
`sw.js` caches static site files only. Open the launch page once online; afterwards everything works offline.

## Privacy
No backend, database, analytics, cookies or web storage; only same-origin GET requests for site files. Selections, timers and the report vanish on reload.

## Tests
With the server running: `python3 tests/run.py` (Python Playwright + Chromium).

## Product photos

`assets/img/products/<product-id>.jpg` — 13 images, one per product, identical in both stores.
They are AI-generated photorealistic visuals of fictional products (no brand logos), trimmed and
compressed to 374 × ~240 px (about 130 KB in total). Only the presentation differs:

- Store A: square full-bleed crop, warmer colours, soft glow, slight zoom on touch/hover.
- Store B: whole photo, true colours, neutral frame.

The service worker pre-caches all 13 photos, so both stores still work offline after the first visit.
