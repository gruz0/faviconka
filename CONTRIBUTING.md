# Contributing to Faviconka

Contributions should keep its central promise: the SVG is read and the icons are made entirely on the user's device, with the same result in the browser and in the command line.

## Prerequisites

- [Bun](https://bun.sh/) 1.4.2
- Google Chrome, only when regenerating the Open Graph image

## Local setup

```bash
bun install
bun run dev
```

## Project layout

| Path | Purpose |
| --- | --- |
| `src/core/generate.ts` | `generate()`: one SVG in, every file, the HTML tags and warnings out. Pure: the renderer is passed in |
| `src/core/svg.ts` | Reads the viewBox, title and tile colour; puts the artwork on a square canvas |
| `src/core/ico.ts` | Packs PNG frames into an `.ico` |
| `src/core/manifest.ts`, `snippet.ts` | The web app manifest and the `<head>` tags |
| `src/core/rasterize.ts` | resvg-wasm start-up and SVG to PNG |
| `src/core/test-support.ts` | Test helpers, including a small PNG decoder for pixel checks |
| `src/components`, `src/hooks`, `src/lib` | The browser app |
| `src/lib/site.ts`, `src/components/site-footer.tsx` | Author, repository and Say42 links, and the footer that shows them |
| `src/analytics.ts` | Umami loader and the fixed, property-free events |
| `cli/` | The command-line version; `cli/args.ts` is the option parsing |
| `public/` | The app's own icons, made with its own CLI, and `og-image.png` |

`src/core` must not import from the DOM, Node or Bun, so it keeps working in both places.

## Project scripts

| Command | Purpose |
| --- | --- |
| `bun run build` | Type-check and create a production build |
| `bun run check` | Check formatting, lint rules, unused code, and dependencies |
| `bun run check:fix` | Apply safe Biome formatting and lint fixes |
| `bun run dev` | Start the Vite development server |
| `bun run faviconka <icon.svg>` | Generate the favicon files and print the tags (see `--help`) |
| `bun run test` | Run the test suite once |
| `bun run capture:og` | Recreate `public/og-image.png` (1200×630) from the running app |

## Before submitting a change

```bash
bun run check
bun run test
bun run build
```

Add or update tests when anything in `src/core` changes. Keep dependencies pinned to exact versions and commit `bun.lock` when dependency resolution changes.

If the app's own icon changes, regenerate its files and look at them:

```bash
bun run faviconka public/favicon.svg --base '%BASE_URL%' --theme-color-meta
```

`bun run preview` serves the build with base `/`, so the built assets 404. Use `bunx vite preview --base /faviconka/` to check a production build.

## Using it on another project

Point the CLI at the project's `public/favicon.svg`. After changing the SVG, run it again from this repo:

```bash
bun run faviconka <path to the project>/public/favicon.svg --base '%BASE_URL%'
```

The first time, paste the printed tags into the project's `index.html`. After that only the generated files change.

## Deployment

Pull requests targeting `master` run the quality checks in `.github/workflows/ci.yml`. Merges to `master` update the Release Please pull request. Merging it creates a version tag and GitHub release, then builds and deploys that exact release to GitHub Pages at `https://gruz0.github.io/faviconka/`.

Release Please uses Conventional Commit prefixes: `fix:` is a patch, `feat:` a minor, and `!` or a `BREAKING CHANGE:` footer a major release.

This repository needs its own `RELEASE_PLEASE_TOKEN` secret (a token created in the owner's GitHub profile), so that release pull requests trigger CI. The workflow falls back to `GITHUB_TOKEN` without it. A manual run can rebuild and redeploy an existing `vMAJOR.MINOR.PATCH` tag.
