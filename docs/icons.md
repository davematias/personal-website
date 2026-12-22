# Icons and favicon

The site uses a simple **D monogram** on the design-system accent blue: a rounded square in
`--color-accent` (`#1d4ed8`) with the letterform in `--color-accent-foreground` (`#ffffff`). The
colors are read from `src/app/globals.css` by the generator, so the icon mark stays in sync with
the design tokens.

## Assets

| File                                 | Purpose                                                          |
| ------------------------------------ | ---------------------------------------------------------------- |
| `src/app/favicon.ico`                | Browser favicon with 16x16, 32x32, and 48x48 PNG entries         |
| `src/app/icon.svg`                   | Scalable browser icon, rounded square mark                       |
| `src/app/apple-icon.png`             | 180x180 iOS home-screen icon, full-bleed square                  |
| `public/icons/icon-192.png`          | Web app manifest icon                                            |
| `public/icons/icon-512.png`          | Web app manifest icon                                            |
| `public/icons/icon-maskable-512.png` | Maskable Android icon with the mark inside the central safe area |
| `public/social-preview.png`          | 1200x630 Open Graph / Twitter Card social preview image          |

`src/app/manifest.ts` describes the web app manifest (`name`, `short_name`, display `standalone`,
theme/background colors, and icon entries with `any`/`maskable` purposes) and the root layout
declares the manifest and theme color. Next.js serves the `src/app` icon files via its metadata
file conventions, so every route gets the favicon and icons automatically.

## Regenerating

The generator is dependency-free Node (`scripts/generate-icons.mjs`) and writes PNGs, the
multi-size ICO, and the SVG deterministically.

```bash
npm run icons:generate
```

Run it after changing the mark or the accent tokens. Then run `npm run check` and `npm run build`.
