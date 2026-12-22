# Site content model

The typed content model lives in `src/content/types.ts`. Content is stored as Provisionless content
entries and validated/mapped by `src/content/mappers.ts`; server code reads it through
`src/content/site-content.ts`.

## Content types

Create these content types in the Provisionless admin (the slugs must match exactly):

| Content type slug | Multiple entries? | Fields                                                                                                                                                                                                                       |
| ----------------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `profile`         | Single            | `name` (string, required), `role` (string, required), `headline`, `summary`, `about`, `location`, `email`, `contactNote`                                                                                                     |
| `social-link`     | Yes               | `label` (string, required), `url` (string URL, required)                                                                                                                                                                     |
| `experience`      | Yes               | `company` (string, required), `title` (string, required), `startDate`, `endDate`, `location`, `summary`, `highlights`                                                                                                        |
| `skill`           | Yes               | `name` (string, required), `category`, `featured` (boolean)                                                                                                                                                                  |
| `certification`   | Yes               | `name` (string, required), `issuer`, `issuedDate`, `credentialUrl`                                                                                                                                                           |
| `language`        | Yes               | `name` (string, required), `proficiency`                                                                                                                                                                                     |
| `interest`        | Yes               | `name` (string, required), `description`                                                                                                                                                                                     |
| `education`       | Yes               | `institution` (string, required), `degree` (string, required), `startDate`, `endDate`, `location`, `description`, `url`                                                                                                      |
| `project`         | Yes               | `slug` (string, required, lowercase kebab-case and unique), `title` (string, required), `summary` (string, required), `role`, `contributions`, `technologies`, `outcome`, `category`, `url`, `repoUrl`, `featured` (boolean) |

Text fields are trimmed; empty optional fields become `undefined`. For the single `profile` content
type, the most recently updated entry wins.

Images are intentionally not part of the model yet: Provisionless has no image/media field type or
admin image picker, so we will not fake them with plain URL text fields. Add profile/project image
fields once the image field type and picker ship in Provisionless.

## Ordering

- `experience`: `startDate` descending, then `title`
- `skills`: `featured` first, then `category`, then `name`
- `certifications`: `issuedDate` descending, then `name`
- `languages`: `name` ascending
- `interests`: `name` ascending
- `education`: `endDate` descending, then `degree`
- `projects`: `featured` first, then `title`
- `social-link`: order returned by the API

## Data access

```ts
import { getSiteContent } from "@/content/site-content";

const content = await getSiteContent();
```

- Fetches all collections in parallel through the authenticated `@provisionless/api-client`
  transport from `src/content/provisionless-client.ts`.
- A missing content type (`404`) is treated as an empty collection, so the site can deploy before
  every type exists.
- Successful content is cached in memory for 300 seconds by default; use
  `createSiteContentRepository({ revalidateSeconds, source, now })` for a custom instance or
  `getSiteContent({ fresh: true })` / `invalidateSiteContentCache()` to refresh.
- Concurrent loads share one in-flight request.
- API, configuration, or content-model failures return stale cached content when available, or a
  safe fallback profile plus empty collections, so pages render gracefully instead of crashing.
- Page components receive this typed `SiteContent` (or slices of it) through props and never call
  `fetch`, the API client, or the Provisionless API directly.
