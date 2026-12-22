# SEO launch checklist

Use this checklist after deploying a content-complete site to
`https://davematiasei.provisionless.dev`.

## Search Console and Bing Webmaster Tools

1. Create a Google Search Console **URL-prefix** property for
   `https://davematiasei.provisionless.dev` (or a Domain property via DNS).
2. Create a Bing Webmaster Tools site for the same URL (import from Google if available).
3. Choose the HTML-tag verification method for each, copy only the `content` token, and set the
   repository variables:
   ```bash
   gh variable set NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION --repo davematias/personal-website --body <token>
   gh variable set NEXT_PUBLIC_BING_SITE_VERIFICATION --repo davematias/personal-website --body <token>
   ```
4. Run **Actions → Deploy website** on `main` and confirm the verification meta tags are live.
5. Click **Verify** in Google Search Console and Bing Webmaster Tools.
6. Submit `https://davematiasei.provisionless.dev/sitemap.xml` in both tools.
7. Record a baseline in Search Console (Performance → Queries/Pages) and Bing Webmaster Tools a
   week after submission.

## Performance and Core Web Vitals

- Lighthouse CI runs on every pull request and push to `main` using mobile budgets in
  `.lighthouserc.json` (Performance, Accessibility, Best Practices, SEO ≥ 95; LCP ≤ 2.5s;
  CLS ≤ 0.1; TBT ≤ 200ms as the lab INP proxy).
- Run the same check locally with:
  ```bash
  NEXT_PUBLIC_SITE_URL=https://davematiasei.provisionless.dev npm run build
  NEXT_PUBLIC_SITE_URL=https://davematiasei.provisionless.dev npx lhci autorun
  ```
- After launch, monitor field Core Web Vitals in Search Console (Experience → Core Web Vitals)
  and PageSpeed Insights; target LCP ≤ 2.5s, CLS ≤ 0.1, and INP ≤ 200ms.

## Off-page and profile consistency

- [ ] Update LinkedIn (profile website/contact info) to link to `https://davematiasei.provisionless.dev`.
- [ ] Update GitHub profile (website field, pinned repositories/README links) to the new domain.
- [ ] Update any other public profiles (X, Mastodon, dev.to, Stack Overflow, etc.) that currently
      link to the old PortfolioV2 site or old AWS URLs.
- [ ] Keep the name, role/title, headshot/avatar, and bio consistent across the site and profiles.
- [ ] Confirm `sameAs` in the structured data includes the public profiles you want associated
      with the `Person` entity (currently GitHub; add LinkedIn when content entries are populated).
- [ ] Ask a few trusted peers/communities to link to the new site where appropriate.
- [ ] After deploying content, request indexing for the homepage in Search Console and check that
      `/sitemap.xml` lists `/`, `/experience`, `/projects`, and every `/projects/[slug]` page.
- [ ] Re-check `/llms.txt` and `/llms-full.txt` after content updates.
