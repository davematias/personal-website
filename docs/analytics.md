# Analytics (GA4)

Analytics is off by default and only loads after explicit visitor consent. It is enabled only when
both conditions hold at build/runtime:

- `NEXT_PUBLIC_GA_MEASUREMENT_ID` is set to a valid GA4 measurement ID (`G-XXXXXXXXXX`), and
- `NODE_ENV` is `production`.

Local development (`next dev`), unit tests, and builds without the variable are inert: no GA script
is requested, no analytics cookies are set, no Google network requests are made, and the CSP does
not include Google origins.

## Setup

1. Create a GA4 property and web data stream for the site domain in Google Analytics.
2. In the stream's **Enhanced measurement** settings, turn off **Page changes based on browser
   history events** (the site sends its own `page_view` on route changes, so leaving it on can
   double-count).
3. Copy the **Measurement ID** (`G-...`) from **Admin → Data streams → your stream**.
4. Store it as a repository variable so the deploy workflow passes it to the build and Lambda:

   ```bash
   gh variable set WEBSITE_GA_MEASUREMENT_ID --repo davematias/personal-website --body G-XXXXXXXXXX
   ```

5. Run **Actions → Deploy website** on `main`.

For a manual deploy, export the same value before running the deploy:

```bash
export NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX
npm run deploy:aws -- --domain example.com --canonical-host example.com --region us-east-1
```

Replace the domain values with the site configuration from [deployment.md](deployment.md). To
disable analytics again, unset the repository variable and redeploy.

## Consent and privacy behavior

- First-time visitors see an **Analytics cookies** banner with **Accept analytics** and **Reject
  analytics**. Nothing Google-related loads before acceptance.
- The choice is persisted in `localStorage` under `personal-website-analytics-consent` (`granted`
  or `denied`). The footer **Cookie settings** button reopens the banner so visitors can change
  their mind at any time.
- Accepting injects `https://www.googletagmanager.com/gtag/js?id=...` and configures GA4 with
  `send_page_view: false`, `allow_google_signals: false`, and
  `allow_ad_personalization_signals: false`.
- Rejecting — or changing from accepted to rejected — sets Google's `ga-disable-<ID>` flag, updates
  consent mode to denied, and removes `_ga*` cookies. No measurement requests are sent before
  consent.
- GA4 first-party cookies may be set by Google only after acceptance. The consent preference itself
  is stored locally, not in a cookie.

## Events tracked

- `page_view` on the initial page and on every client-side route change, with `page_location`,
  `page_path`, and `page_title`.

## CSP

When analytics is enabled, the Content-Security-Policy keeps its existing restrictions and adds only
the required Google origins:

- `script-src`: `https://*.googletagmanager.com`
- `img-src`: `https://*.google-analytics.com`, `https://*.googletagmanager.com`
- `connect-src`: `https://*.google-analytics.com`, `https://*.analytics.google.com`,
  `https://*.googletagmanager.com`

No `https:` wildcard, doubleclick, or ad-network origins are allowed. When the measurement ID is
unset, those origins are absent from the policy. The live verifier expects the matching policy based
on `NEXT_PUBLIC_GA_MEASUREMENT_ID` in its environment, so the workflow verification stays in sync
with the build.

## Inspecting GA4

- **Realtime:** GA4 **Reports → Realtime** shows active users and events within seconds. Accept
  consent on the live site, visit `/` and `/styleguide`, and check `page_view` events.
- **DebugView:** install the **Google Analytics Debugger** Chrome extension or use Tag Assistant,
  enable debug mode, and open **Admin → Data display → DebugView**.
- Development mode intentionally does not enable analytics. To test locally with a real ID, build
  and start the production server:

  ```bash
  NEXT_PUBLIC_SITE_URL=http://localhost:3000 NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX \
    npm run build
  npm run start
  ```

- Clicks and pageviews are only sent when consent is `granted` and the GA4 property is set to receive
  them; if events do not appear, confirm the measurement ID, consent state, and that no content
  blocker is blocking `googletagmanager.com`.
